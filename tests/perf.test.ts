// D10 (docs/visual-audit/): the device performance baseline. `?dev=perf` is a sandbox developer visit that runs one fixed
// tour (src/game/perfRun.ts); scripts/perf-baseline.mjs runs the same tour headless.
import { describe, expect, it } from 'vitest';
import { parseDev } from '../src/state/dev';
import { PERF_TOUR } from '../src/game/perfRun';
import { CREW_MAP } from '../src/data/crew';
import { VESSELS } from '../src/data/ship';

describe('the performance baseline tour', () => {
  it('runs only on a ?dev=perf visit', () => {
    expect(parseDev('?dev=perf')).toBe('perf');
    expect(parseDev('')).toBeNull();
    expect(parseDev('?dev=measure')).toBe('measure');
  });
  it('covers every vessel, both on-foot places, raiders and a storm, with real crew', () => {
    const ids = PERF_TOUR.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(PERF_TOUR.map((s) => s.vessel))).toEqual(new Set(Object.keys(VESSELS)));
    expect(PERF_TOUR.filter((s) => s.foot).length).toBe(2);
    expect(PERF_TOUR.some((s) => s.storm)).toBe(true);
    for (const s of PERF_TOUR) {
      expect(!!s.sea !== !!s.foot, s.id).toBe(true);
      for (const c of s.crew) expect(CREW_MAP[c], `${s.id}: ${c}`).toBeTruthy();
    }
  });
});

describe('the D10 diagnostic tour (?dev=perf&diag=1)', async () => {
  const { DIAG_PLAN } = await import('../src/game/perfDiag');
  it('starts and ends on the Salt Barge as a thermal control', () => {
    expect(DIAG_PLAN[0]).toMatchObject({ stop: 'barge', ablation: 'base' });
    expect(DIAG_PLAN[DIAG_PLAN.length - 1]).toMatchObject({ stop: 'barge', ablation: 'base' });
  });
  it('measures every baseline stop at its base, so it compares directly with the recorded baseline', () => {
    for (const s of PERF_TOUR) expect(DIAG_PLAN.some((d) => d.stop === s.id && d.ablation === 'base'), s.id).toBe(true);
  });
  it('changes one variable at a time and measures the base again after the ablations of each slow scene', () => {
    for (const stop of ['ironwake', 'raiders', 'storm']) {
      const steps = DIAG_PLAN.filter((d) => d.stop === stop);
      expect(steps[0].ablation, stop).toBe('base');
      expect(steps[steps.length - 1].ablation, stop).toBe('base');
      const abl = steps.slice(1, -1).map((d) => d.ablation);
      expect(abl.length, stop).toBeGreaterThan(1);
      expect(new Set(abl).size, stop).toBe(abl.length); // each ablation once
      expect(abl).not.toContain('base');
    }
  });
});

describe('the D10 focused diagnostic (?dev=perf&diag=2)', async () => {
  const { FOCUS_PLAN, HOT_PLAN } = await import('../src/game/perfFocus');
  it('holds one scene for a minute with no transitions (the sustained control)', () => {
    const s = FOCUS_PLAN.filter((w) => w.part === 'sustained');
    expect(new Set(s.map((w) => w.stop))).toEqual(new Set(['barge']));
    expect(s.reduce((a, w) => a + w.ms, 0)).toBe(60000);
    expect(FOCUS_PLAN.indexOf(s[0])).toBe(0); // first, on a phone that has not yet run anything
  });
  it('interleaves a barge control between the other scenes, so transitions are not confounded with order', () => {
    const t = [FOCUS_PLAN.filter((w) => w.part === 'sustained').at(-1)!, ...FOCUS_PLAN.filter((w) => w.part === 'transitions')];
    for (let i = 0; i < t.length; i++) expect(t[i].stop === 'barge', `${i}: ${t[i].stop}`).toBe(i % 2 === 0);
    for (const s of ['ironwake', 'raiders', 'storm']) expect(t.some((w) => w.stop === s), s).toBe(true);
  });
  it('sweeps pixel ratio 2, 1.75, 1.5, 1.25 on the barge and the storm, counterbalanced, 2.0 at both ends', () => {
    for (const stop of ['barge', 'storm']) {
      const r = FOCUS_PLAN.filter((w) => w.part === 'pixelRatio' && w.stop === stop).map((w) => w.pixelRatio);
      expect(new Set(r)).toEqual(new Set([2, 1.75, 1.5, 1.25]));
      expect(r[0]).toBe(2);
      expect(r.at(-1)).toBe(2);
    }
  });
  it('re-checks the barge on a fresh page (the hot reload)', () => {
    expect(HOT_PLAN.every((w) => w.stop === 'barge' && w.part === 'hotReload')).toBe(true);
  });
});
