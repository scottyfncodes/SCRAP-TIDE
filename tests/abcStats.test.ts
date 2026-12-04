// D10 §20: the rules the production-selection test (`?dev=perf&diag=4`) applies on the phone. The order must be
// balanced, the verdicts must need every block, a scene where stars and lights earn nothing must say "ship ocean
// alone", and the cold-start summary must compare like with like.
import { describe, expect, it } from 'vitest';
import { SEQUENCES, comparePair, judgeScene, recommend, signTestP, driftOf, coldSummary, MEANINGFUL_PCT, type Cond, type WinStat, type ColdRow } from '../src/game/abcStats';
import { parseOpt } from '../src/world/renderOpt';

/** Six blocks in the design's orders; fps(cond, block) gives each window's delivered fps. */
const run = (fps: (c: Cond, b: number) => number, p95: (c: Cond, b: number) => number = () => 33.4): WinStat[][] =>
  SEQUENCES.map((seq, b) => seq.map((cond, i) => ({ cond, fps: fps(cond, b), p95: p95(cond, b), at: (b * 3 + i) * 9.5, valid: true })));

describe('the balanced order', () => {
  it('runs all six orders of A, B and C', () => {
    expect(new Set(SEQUENCES.map((s) => s.join(''))).size).toBe(6);
    for (const s of SEQUENCES) expect([...s].sort().join('')).toBe('ABC');
  });
  it('puts each condition in each position twice', () => {
    for (const c of ['A', 'B', 'C'] as Cond[]) for (let p = 0; p < 3; p++) expect(SEQUENCES.filter((s) => s[p] === c).length).toBe(2);
  });
  it('has each condition directly follow each other one twice (carry-over balanced)', () => {
    const pairs: Record<string, number> = {};
    for (const s of SEQUENCES) for (let i = 1; i < 3; i++) pairs[s[i - 1] + s[i]] = (pairs[s[i - 1] + s[i]] ?? 0) + 1;
    expect(pairs).toEqual({ AB: 2, AC: 2, BA: 2, BC: 2, CA: 2, CB: 2 });
  });
});

describe('a pair of conditions', () => {
  it('six of six is p = 0.031, five of six is not significant', () => {
    expect(signTestP(6, 6)).toBeCloseTo(0.03125, 5);
    expect(signTestP(5, 6)).toBeCloseTo(0.21875, 5);
    expect(signTestP(0, 0)).toBe(1);
  });
  it('is BETTER only when every block is faster and no P95 is worse', () => {
    const r = comparePair(run((c) => (c === 'B' ? 42 : 35)), 'A', 'B');
    expect(r.verdict).toBe('BETTER');
    expect(r.medianFpsPct).toBe(20);
    expect(r.blocks).toBe(6);
  });
  it('counts a P95 tie (snapped to the same refresh) as no worse, a worse P95 as disqualifying', () => {
    expect(comparePair(run((c) => (c === 'B' ? 42 : 35)), 'A', 'B').verdict).toBe('BETTER');
    const worseOnce = run((c) => (c === 'B' ? 42 : 35), (c, b) => (c === 'B' && b === 3 ? 50 : 33.4));
    expect(comparePair(worseOnce, 'A', 'B').verdict).toBe('NO PROVEN DIFFERENCE');
  });
  it('one block the other way is no proven difference, however large the rest', () => {
    expect(comparePair(run((c, b) => (c === 'B' ? (b === 2 ? 34 : 50) : 35)), 'A', 'B').verdict).toBe('NO PROVEN DIFFERENCE');
  });
  it('reports the true per-block range: an all-positive gain does not show a minimum of 0', () => {
    const r = comparePair(run((c, b) => (c === 'B' ? 40 + b : 35)), 'A', 'B');
    expect(r.rangeFpsPct).toEqual([14.3, 28.6]);
    const down = comparePair(run((c, b) => (c === 'C' ? 30 - b : 35)), 'A', 'C');
    expect(down.rangeFpsPct).toEqual([-28.6, -14.3]);
    expect(comparePair([], 'A', 'B').rangeFpsPct).toBeNull();
  });
  it('is WORSE when every block is slower and no P95 is better', () => {
    expect(comparePair(run((c) => (c === 'C' ? 33 : 35)), 'B', 'C').verdict).toBe('WORSE');
  });
  it('an invalid window takes its block out, and fewer than six blocks is INCOMPLETE', () => {
    const blocks = run((c) => (c === 'B' ? 42 : 35));
    blocks[4][0].valid = false;
    expect(comparePair(blocks, 'A', 'B').verdict).toBe('INCOMPLETE');
  });
});

describe('a scene and the production choice', () => {
  it('ocean captures the gain when all three add nothing over it', () => {
    const j = judgeScene(run((c, b) => (c === 'A' ? 35 : 42 + (b % 2 ? 0.2 : -0.2))));
    expect(j.oceanVsShipped.verdict).toBe('BETTER');
    expect(j.incrementOfStarsAndLights).toMatch(/^NONE PROVEN/);
    expect(recommend({ storm: j, raiders: j, night: j }, 'night')).toMatch(/Ship ocean alone/);
  });
  it('a consistent but small increment is not enough to keep stars and lights', () => {
    const j = judgeScene(run((c) => ({ A: 35, B: 42, C: 42 + (42 * (MEANINGFUL_PCT - 1)) / 100 })[c]));
    expect(j.allVsOcean.verdict).toBe('BETTER');
    expect(j.incrementOfStarsAndLights).toMatch(/^PROVEN BUT SMALL/);
  });
  it('a meaningful increment outside the control makes stars and lights candidates', () => {
    const earns = judgeScene(run((c) => ({ A: 35, B: 42, C: 45 })[c]));
    const flat = judgeScene(run((c, b) => (c === 'A' ? 35 : 42 + (b % 2 ? 0.2 : -0.2))));
    expect(recommend({ storm: earns, raiders: flat, night: flat }, 'night')).toMatch(/meaningful increment in: storm/);
  });
  it('a cost anywhere rules them out', () => {
    const earns = judgeScene(run((c) => ({ A: 35, B: 42, C: 45 })[c]));
    const costs = judgeScene(run((c) => ({ A: 35, B: 42, C: 40 })[c]));
    expect(recommend({ storm: earns, raiders: costs, night: earns }, 'night')).toMatch(/cost frames in: raiders/);
  });
  it('the midnight control separating C from B is flagged', () => {
    const earns = judgeScene(run((c) => ({ A: 35, B: 42, C: 45 })[c]));
    expect(recommend({ storm: earns, raiders: earns, night: earns }, 'night')).toMatch(/Caution: the night control/);
  });
  it('an unfinished scene gives no recommendation', () => {
    const blocks = run((c) => (c === 'B' ? 42 : 35)).slice(0, 4);
    expect(recommend({ storm: judgeScene(blocks) }, 'night')).toMatch(/^INCOMPLETE/);
  });
  it('reports the shipped path drifting across the scene', () => {
    const d = driftOf(run((c, b) => (c === 'A' ? 36 - b : 42)));
    expect(d.shippedFpsPerMin!).toBeLessThan(0);
    expect(d.shippedFirstToLastPct).toBeCloseTo(-13.9, 1);
  });
});

describe('cold starts', () => {
  const row = (step: number, cond: Cond, syncMs: number, scored = true): ColdRow => ({
    step, cond, config: cond, opt: '', scored, valid: true, navToInitMs: 4000, navToPlayMs: 6000,
    atInit: { programsLinked: 40, blockedInCompileMs: syncMs / 2 },
    untilPlay: { frames: 100, worstFrameMs: 300, framesOver50ms: 3, programsLinked: 40, blockedInCompileMs: syncMs, inFramesThatLinkedMs: syncMs },
    windows: [],
    totals: { programsLinked: 50, blockedInCompileMs: syncMs, inFramesThatLinkedMs: syncMs, worstFrameMs: 300, framesOver50ms: 3, programs: 50 },
  });
  it('leaves the priming load out and compares B and C with shipped', () => {
    const s = coldSummary([row(0, 'A', 9999, false), row(1, 'A', 1000), row(2, 'B', 1100), row(3, 'C', 2500), row(4, 'C', 2400), row(5, 'B', 1050), row(6, 'A', 980)]);
    expect(s.byCond.A!.loads).toBe(2);
    expect(s.byCond.A!.mean.blockedInCompileMs).toBe(990);
    expect(s.vsShipped.C.blockedInCompileMs).toEqual({ delta: 1460, reads: 'higher in every load' });
    expect(s.vsShipped.B.blockedInCompileMs.reads).toBe('higher in every load');
    expect(s.firstVsRepeat.C.blockedInCompileMs).toEqual([2500, 2400]);
  });
});

describe('which page starts where', () => {
  it('the warm A/B/C test starts on the shipped path, switchable', () => {
    expect(parseOpt('?dev=perf&diag=4&opt=all')).toEqual({ switchable: true, on: new Set() });
  });
  it('a cold start starts as production would: its ?opt=, or nothing patched at all', () => {
    expect([...parseOpt('?dev=perf&diag=4&phase=cold&step=3&opt=all').on].sort()).toEqual(['lights', 'ocean', 'stars']);
    expect([...parseOpt('?dev=perf&diag=4&phase=cold&step=2&opt=ocean').on]).toEqual(['ocean']);
    expect(parseOpt('?dev=perf&diag=4&phase=cold&step=1')).toEqual({ switchable: false, on: new Set() });
  });
});
