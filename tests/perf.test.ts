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
