// D10 §7 as the diag=1 export evaluates it (src/game/gate7.ts, docs/perf/D10.md §22). The numerical thresholds are §7's;
// every vessel's widest camera is a stop; the heavy stops' "never two consecutive missed refreshes" is its own
// criterion; absolute compliance and non-regression stay separate; NOTHING TO TEST is inconclusive, never a pass.
import { describe, expect, it } from 'vitest';
import { absolute, absoluteSummary, nonRegression, GATE, GATE_STOPS, TWO_MISSED_MS, type DiagRow } from '../src/game/gate7';
import { DIAG_PLAN } from '../src/game/perfDiag';
import { PERF_TOUR } from '../src/game/perfRun';

const row = (stop: string, onTime: number, p95: number, cpu: number, extra: Partial<DiagRow> = {}): DiagRow => ({ stop, ablation: 'base', frames: 1000, buckets: { onTime: Math.round(onTime * 10) }, framesMissingTwoRefreshes: 0, frame: { p95 }, cpu: { p95: cpu }, ...extra });
const passing = () => GATE_STOPS.map((s) => (s.cls === 'heavy' ? row(s.id, 80, 30, 5) : row(s.id, 95, 20, 5)));
const failing = () => GATE_STOPS.map((s) => row(s.id, 10, 60, 5, { framesMissingTwoRefreshes: 40 }));
const at = <T extends { stop: string }>(xs: T[], id: string) => xs.find((x) => x.stop === id)!;

describe('§7 as configured', () => {
  it('keeps the approved numerical floors and adds only the zero-frames rule for heavy stops', () => {
    expect(GATE).toEqual({ everyday: { onTimePctMin: 90, p95MsMax: 25 }, heavy: { onTimePctMin: 75, p95MsMax: 34, framesMissingTwoRefreshesMax: 0 }, cpuP95MsMax: 8 });
    expect(TWO_MISSED_MS).toBe(37.5);
  });
  it('has twelve stops: every vessel at the harbour and at its widest camera, both on foot, raiders and storm', () => {
    expect(GATE_STOPS.map((s) => s.id).sort()).toEqual(['barge', 'barge_wide', 'driftholm_foot', 'ironwake', 'ironwake_wide', 'raiders', 'skiff', 'skiff_wide', 'storm', 'trimaran', 'trimaran_wide', 'turtle_foot']);
    for (const s of PERF_TOUR) expect(GATE_STOPS.some((g) => g.id === s.id), s.id).toBe(true);
    expect(GATE_STOPS.filter((s) => s.cls === 'heavy').map((s) => s.id)).toEqual(['raiders', 'storm']);
    for (const g of GATE_STOPS) expect(DIAG_PLAN.some((d) => d.stop === g.id && d.ablation === 'base'), g.id).toBe(true);
  });
});

describe('absolute compliance', () => {
  it('passes a run that meets every criterion at all twelve stops', () => {
    expect(absoluteSummary(absolute(passing()))).toBe('MEETS §7 at all 12 stops');
  });
  it('judges each criterion at its boundary: 90 % and 25 ms pass, 89.6 % fails (no rounding up)', () => {
    const v = absolute([row('skiff', 90, 25, 8), row('barge', 89.6, 20, 5)]);
    expect(at(v, 'skiff').meets).toBe(true);
    expect(at(v, 'barge')).toMatchObject({ onTimePct: 89.6, onTime: false, p95: true, cpu: true, meets: false });
  });
  it('a widest-camera stop counts like any other', () => {
    const rs = passing().map((r) => (r.stop === 'skiff_wide' ? row('skiff_wide', 50, 40, 5) : r));
    expect(absoluteSummary(absolute(rs))).toBe('DOES NOT MEET §7 at 1 of 12 stops: skiff_wide');
  });
  it('fails a heavy stop on a single frame that missed two refreshes, even with on-time and P95 met', () => {
    const v = absolute([row('storm', 90, 30, 5, { framesMissingTwoRefreshes: 1 })]);
    expect(at(v, 'storm')).toMatchObject({ onTime: true, p95: true, cpu: true, twoMissed: false, meets: false });
  });
  it('does not apply the two-refresh rule to everyday stops', () => {
    expect(at(absolute([row('skiff', 95, 20, 5, { framesMissingTwoRefreshes: 3 })]), 'skiff')).toMatchObject({ twoMissed: null, meets: true });
  });
  it('applies the heavy floors to raiders and storm only', () => {
    const v = absolute([row('storm', 76, 33, 5), row('ironwake', 76, 33, 5)]);
    expect(at(v, 'storm').meets).toBe(true);
    expect(at(v, 'ironwake').meets).toBe(false);
  });
  it('fails a stop on CPU P95 alone', () => {
    expect(at(absolute([row('skiff', 99, 17, 8.1)]), 'skiff')).toMatchObject({ cpu: false, meets: false });
  });
  it('uses the first unablated window: the barge start control, not ablations or the end control', () => {
    const rs = [row('barge', 99, 17, 3), row('barge', 0, 40, 9, { ablation: 'shadow_pass_off' }), row('barge', 0, 40, 9)];
    expect(at(absolute(rs), 'barge').meets).toBe(true);
  });
  it('gives no verdict for a hidden-page window or a missing stop, and says which', () => {
    const rs = passing().map((r) => (r.stop === 'turtle_foot' ? { ...r, valid: false } : r)).filter((r) => r.stop !== 'barge_wide');
    const v = absolute(rs);
    expect(at(v, 'turtle_foot').meets).toBeNull();
    expect(absoluteSummary(v)).toBe('INCOMPLETE: no valid measurement for barge_wide, turtle_foot');
  });
});

describe('non-regression against the shipped renderer', () => {
  it('is a regression when a stop that meets §7 on shipped misses it with ocean', () => {
    const ocean = absolute(passing().map((r) => (r.stop === 'driftholm_foot' ? row('driftholm_foot', 88, 20, 5) : r)));
    expect(nonRegression(absolute(passing()), ocean).verdict).toBe('REGRESSION: ocean moves driftholm_foot below threshold');
  });
  it('catches a heavy stop moved below threshold by the two-refresh rule alone', () => {
    const ocean = absolute(passing().map((r) => (r.stop === 'raiders' ? { ...r, framesMissingTwoRefreshes: 2 } : r)));
    const n = nonRegression(absolute(passing()), ocean);
    expect(n.verdict).toMatch(/moves raiders below/);
    expect(at(n.rows, 'raiders').criteriaNewlyMissed).toEqual(['twoMissed']);
  });
  it('NOTHING TO TEST is inconclusive, never a pass, and still reports every per-metric delta', () => {
    const shipped = absolute(failing());
    const ocean = absolute(failing().map((r) => (r.stop === 'storm' ? row('storm', 30, 45, 6, { framesMissingTwoRefreshes: 10 }) : r)));
    const n = nonRegression(shipped, ocean);
    expect(n.verdict).toMatch(/^INCONCLUSIVE \(NOTHING TO TEST\)/);
    expect(n.verdict).not.toMatch(/NO REGRESSION/);
    expect(at(n.rows, 'storm').deltas).toEqual({
      onTimePct: { shipped: 10, ocean: 30, delta: 20, reads: 'improved' },
      p95Ms: { shipped: 60, ocean: 45, delta: -15, reads: 'improved' },
      cpuP95Ms: { shipped: 5, ocean: 6, delta: 1, reads: 'deteriorated' },
      framesMissingTwoRefreshes: { shipped: 40, ocean: 10, delta: -30, reads: 'improved' },
    });
    expect(n.byMetric.cpuP95Ms).toMatchObject({ improved: 0, deteriorated: 1, unchanged: 11, deterioratedAt: ['storm'] });
    expect(n.byMetric.onTimePct).toMatchObject({ improved: 1, deteriorated: 0 });
  });
  it('a stop below threshold on both is judged from its deltas, a newly missed criterion is listed', () => {
    const base = passing().map((r) => (r.stop === 'barge' ? row('barge', 50, 33, 5) : r));
    const n = nonRegression(absolute(base), absolute(base.map((r) => (r.stop === 'barge' ? row('barge', 60, 30, 9) : r))));
    expect(n.verdict).toBe('NO REGRESSION at the 11 stops shipped passes (skiff, trimaran, ironwake, skiff_wide, trimaran_wide, barge_wide, ironwake_wide, driftholm_foot, turtle_foot, raiders, storm); the other 1 are below threshold on both and are judged from the deltas');
    expect(at(n.rows, 'barge')).toMatchObject({ movedBelowThreshold: false, criteriaNewlyMissed: ['cpu'] });
  });
  it('all stops passing on both is a full pass', () => {
    expect(nonRegression(absolute(passing()), absolute(passing())).verdict).toBe('NO REGRESSION: every stop meets §7 on shipped and with ocean');
  });
  it('cannot clear a stop that one run did not measure validly', () => {
    const ocean = absolute(passing().map((r) => (r.stop === 'storm' ? { ...r, valid: false } : r)));
    expect(nonRegression(absolute(passing()), ocean).verdict).toBe('INCOMPLETE: not comparable at storm');
  });
});
