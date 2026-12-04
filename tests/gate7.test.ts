// D10 §7 as the diag=1 export evaluates it (src/game/gate7.ts, docs/perf/D10.md §22): absolute compliance and
// non-regression are separate answers, the thresholds are §7's, and on-time share comes from the frame counts, so a
// borderline 89.6 % is never rounded into a pass.
import { describe, expect, it } from 'vitest';
import { absolute, absoluteSummary, nonRegression, GATE, GATE_STOPS, type DiagRow } from '../src/game/gate7';
import { DIAG_PLAN } from '../src/game/perfDiag';
import { PERF_TOUR } from '../src/game/perfRun';

const row = (stop: string, onTime: number, p95: number, cpu: number, extra: Partial<DiagRow> = {}): DiagRow => ({ stop, ablation: 'base', frames: 1000, buckets: { onTime: Math.round(onTime * 10) }, frame: { p95 }, cpu: { p95: cpu }, ...extra });
const passing = () => GATE_STOPS.map((s) => (s.cls === 'heavy' ? row(s.id, 80, 30, 5) : row(s.id, 95, 20, 5)));

describe('§7 thresholds', () => {
  it('are the approved floors, unchanged', () => {
    expect(GATE).toEqual({ everyday: { onTimePctMin: 90, p95MsMax: 25 }, heavy: { onTimePctMin: 75, p95MsMax: 34 }, cpuP95MsMax: 8 });
  });
  it('cover every tour stop, raiders and storm as heavy, and are all measured by diag=1', () => {
    for (const s of PERF_TOUR) expect(GATE_STOPS.find((g) => g.id === s.id)?.cls, s.id).toBe(s.id === 'raiders' || s.id === 'storm' ? 'heavy' : 'everyday');
    for (const g of GATE_STOPS) expect(DIAG_PLAN.some((d) => d.stop === g.id && d.ablation === 'base'), g.id).toBe(true);
  });
});

describe('absolute compliance', () => {
  it('passes a run that meets every threshold, under both readings of "the widest camera"', () => {
    expect(absoluteSummary(absolute(passing()))).toEqual({ ironwakeWideOnly: 'MEETS §7 at every stop', everyVesselWide: 'MEETS §7 at every stop' });
  });
  it('judges each criterion at its boundary: 90 % and 25 ms pass, 89.6 % fails (no rounding up)', () => {
    const v = absolute([row('skiff', 90, 25, 8), row('barge', 89.6, 20, 5)]);
    expect(v.find((x) => x.stop === 'skiff')!.meets).toBe(true);
    const barge = v.find((x) => x.stop === 'barge')!;
    expect(barge.onTimePct).toBe(89.6);
    expect(barge).toMatchObject({ onTime: false, p95: true, cpu: true, meets: false });
  });
  it('applies the heavy floors to raiders and storm only', () => {
    const v = absolute([row('storm', 76, 33, 5), row('ironwake', 76, 33, 5)]);
    expect(v.find((x) => x.stop === 'storm')!.meets).toBe(true);
    expect(v.find((x) => x.stop === 'ironwake')!.meets).toBe(false);
  });
  it('fails a stop on CPU P95 alone', () => {
    expect(absolute([row('skiff', 99, 17, 8.1)]).find((x) => x.stop === 'skiff')).toMatchObject({ cpu: false, meets: false });
  });
  it('uses the first unablated row: the barge start control, not ablations or the end control', () => {
    const rs = [row('barge', 99, 17, 3), row('barge', 0, 40, 9, { ablation: 'shadow_pass_off' }), row('barge', 0, 40, 9)];
    expect(absolute(rs).find((x) => x.stop === 'barge')!.meets).toBe(true);
  });
  it('gives no verdict for a hidden-page window or a missing stop, and says so', () => {
    const rs = passing().map((r) => (r.stop === 'turtle_foot' ? { ...r, valid: false } : r)).filter((r) => r.stop !== 'barge_wide');
    const v = absolute(rs);
    expect(v.find((x) => x.stop === 'turtle_foot')!.meets).toBeNull();
    expect(absoluteSummary(v).ironwakeWideOnly).toBe('INCOMPLETE: no valid measurement for turtle_foot');
    expect(absoluteSummary(v).everyVesselWide).toMatch(/barge_wide/);
  });
  it('keeps the readings apart: a failing extra wide stop fails only the every-vessel reading', () => {
    const rs = passing().map((r) => (r.stop === 'skiff_wide' ? row('skiff_wide', 50, 40, 5) : r));
    expect(absoluteSummary(absolute(rs))).toEqual({ ironwakeWideOnly: 'MEETS §7 at every stop', everyVesselWide: 'DOES NOT MEET §7 at: skiff_wide' });
  });
});

describe('non-regression against the shipped renderer', () => {
  it('is a regression only when a stop that meets §7 on shipped misses it with ocean', () => {
    const shipped = absolute(passing());
    const ocean = absolute(passing().map((r) => (r.stop === 'driftholm_foot' ? row('driftholm_foot', 88, 20, 5) : r)));
    expect(nonRegression(shipped, ocean).ironwakeWideOnly).toBe('REGRESSION: ocean moves driftholm_foot below threshold');
  });
  it('a stop already below threshold on shipped is not "moved below", but a newly missed criterion is listed', () => {
    const base = passing().map((r) => (r.stop === 'barge' ? row('barge', 50, 33, 5) : r));
    const shipped = absolute(base);
    const ocean = absolute(base.map((r) => (r.stop === 'barge' ? row('barge', 60, 30, 9) : r)));
    const n = nonRegression(shipped, ocean);
    expect(n.ironwakeWideOnly).toMatch(/^NO REGRESSION: .*\(8: /);
    expect(n.rows.find((x) => x.stop === 'barge')).toMatchObject({ movedBelowThreshold: false, criteriaNewlyMissed: ['cpu'] });
  });
  it('is no regression when no passing stop fails, and reports deltas', () => {
    const n = nonRegression(absolute(passing()), absolute(passing().map((r) => ({ ...r, frame: { p95: r.frame.p95 - 2 } }))));
    expect(n.everyVesselWide).toMatch(/^NO REGRESSION/);
    expect(n.rows[0].delta).toEqual({ onTimePct: 0, p95Ms: -2, cpuP95Ms: 0 });
  });
  it('says so when shipped passes no stop, rather than reporting a clean pass', () => {
    const failing = () => GATE_STOPS.map((s) => row(s.id, 10, 60, 5));
    expect(nonRegression(absolute(failing()), absolute(failing())).ironwakeWideOnly).toMatch(/^NOTHING TO TEST/);
  });
  it('cannot clear a stop that one run did not measure validly', () => {
    const ocean = absolute(passing().map((r) => (r.stop === 'storm' ? { ...r, valid: false } : r)));
    expect(nonRegression(absolute(passing()), ocean).ironwakeWideOnly).toBe('INCOMPLETE: not comparable at storm');
  });
});
