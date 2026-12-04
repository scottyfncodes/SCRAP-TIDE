// D10 production-selection test (docs/perf/D10.md §20, `?dev=perf&diag=4`): the order windows run in and how they are
// judged. Pure functions, unit tested (tests/abcStats.test.ts), so the rules the phone applies are the rules written
// down.
//
// Three conditions: A = shipped, B = ocean alone, C = all three optimizations. Each scene runs SEQUENCES: the six
// orders of A, B and C. Every condition comes first, second and third twice, and directly follows each other condition
// twice (a Williams design, balanced for position and for the condition before it). Each sequence is one block of three
// adjacent windows, so every comparison is paired inside a block and slow drift cancels within it.

export type Cond = 'A' | 'B' | 'C';
export const SEQUENCES: readonly Cond[][] = [
  ['A', 'B', 'C'],
  ['B', 'C', 'A'],
  ['C', 'A', 'B'],
  ['C', 'B', 'A'],
  ['A', 'C', 'B'],
  ['B', 'A', 'C'],
];

/** The smallest incremental gain (C over B, delivered fps, median over blocks) that counts as meaningful. */
export const MEANINGFUL_PCT = 3;

/** One measured window, reduced to the two primary metrics. */
export interface WinStat {
  cond: Cond;
  /** delivered frames ÷ seconds */
  fps: number;
  /** 95th-percentile frame time, ms */
  p95: number;
  /** seconds since the run began, for drift */
  at: number;
  valid: boolean;
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Exact two-sided sign-test p for k of n going one way (ties excluded before calling). */
export function signTestP(k: number, n: number) {
  if (!n) return 1;
  const tail = Math.min(k, n - k);
  let p = 0;
  for (let i = 0; i <= tail; i++) p += binom(n, i);
  return Math.min(1, (2 * p) / 2 ** n);
}
function binom(n: number, k: number) {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c;
}

export interface Pair {
  /** per block: (to − from) ÷ from × 100, delivered fps */
  fpsPct: number[];
  /** per block: to − from, P95 ms (lower is better) */
  p95Ms: number[];
  blocks: number;
  fpsUp: number;
  p95NoWorse: number;
  p95NoBetter: number;
  medianFpsPct: number;
  /** smallest and largest per-block change, % (null with no valid block) */
  rangeFpsPct: [number, number] | null;
  medianP95Ms: number;
  signP: number;
  verdict: 'BETTER' | 'WORSE' | 'NO PROVEN DIFFERENCE' | 'INCOMPLETE';
}

/**
 * Compare `to` against `from`, block by block. BETTER only if delivered fps is higher in every block and P95 is no
 * worse in any (P95 snaps to display refreshes, so ties are common and are not counted against). WORSE mirrors it.
 * Anything else, or fewer than all blocks valid, is not a result.
 */
export function comparePair(blocks: WinStat[][], from: Cond, to: Cond, expected = SEQUENCES.length): Pair {
  const fpsPct: number[] = [], p95Ms: number[] = [];
  for (const b of blocks) {
    const f = b.find((w) => w.cond === from), t = b.find((w) => w.cond === to);
    if (!f || !t || !f.valid || !t.valid || !f.fps) continue;
    fpsPct.push(((t.fps - f.fps) / f.fps) * 100);
    p95Ms.push(t.p95 - f.p95);
  }
  const n = fpsPct.length;
  const fpsUp = fpsPct.filter((x) => x > 0).length, fpsDown = fpsPct.filter((x) => x < 0).length;
  const p95NoWorse = p95Ms.filter((x) => x <= 0).length, p95NoBetter = p95Ms.filter((x) => x >= 0).length;
  const verdict: Pair['verdict'] =
    n < expected ? 'INCOMPLETE' : fpsUp === n && p95NoWorse === n ? 'BETTER' : fpsDown === n && p95NoBetter === n ? 'WORSE' : 'NO PROVEN DIFFERENCE';
  return {
    fpsPct: fpsPct.map(r1),
    p95Ms: p95Ms.map(r1),
    blocks: n,
    fpsUp,
    p95NoWorse,
    p95NoBetter,
    medianFpsPct: r1(median(fpsPct)),
    // the per-block extremes; never padded with 0, so a gain in every block shows its true smallest gain
    rangeFpsPct: n ? [r1(Math.min(...fpsPct)), r1(Math.max(...fpsPct))] : null,
    medianP95Ms: r1(median(p95Ms)),
    signP: Math.round(signTestP(fpsUp, fpsUp + fpsDown) * 1000) / 1000,
    verdict,
  };
}

/** Drift of the shipped path across the scene: least-squares slope of A's fps over time, and first vs last A. */
export function driftOf(blocks: WinStat[][]) {
  const a = blocks.flat().filter((w) => w.cond === 'A' && w.valid);
  if (a.length < 2) return { shippedFpsPerMin: null, shippedFirstToLastPct: null };
  const mx = a.reduce((s, w) => s + w.at, 0) / a.length, my = a.reduce((s, w) => s + w.fps, 0) / a.length;
  const sxx = a.reduce((s, w) => s + (w.at - mx) ** 2, 0), sxy = a.reduce((s, w) => s + (w.at - mx) * (w.fps - my), 0);
  return { shippedFpsPerMin: sxx ? r1((sxy / sxx) * 60) : 0, shippedFirstToLastPct: r1(((a[a.length - 1].fps - a[0].fps) / a[0].fps) * 100) };
}

/** One scene's three comparisons and what they say about the production choice. */
export function judgeScene(blocks: WinStat[][]) {
  const oceanVsShipped = comparePair(blocks, 'A', 'B');
  const allVsShipped = comparePair(blocks, 'A', 'C');
  const allVsOcean = comparePair(blocks, 'B', 'C');
  const meaningful = allVsOcean.verdict === 'BETTER' && allVsOcean.medianFpsPct >= MEANINGFUL_PCT;
  const increment =
    allVsOcean.verdict === 'INCOMPLETE'
      ? 'INCOMPLETE'
      : meaningful
        ? `MEANINGFUL: all three beat ocean alone in every block, median +${allVsOcean.medianFpsPct}% delivered fps (≥ ${MEANINGFUL_PCT}%)`
        : allVsOcean.verdict === 'WORSE'
          ? 'NEGATIVE: all three are slower than ocean alone in every block'
          : allVsOcean.verdict === 'BETTER'
            ? `PROVEN BUT SMALL: all three beat ocean alone in every block, median +${allVsOcean.medianFpsPct}% (< ${MEANINGFUL_PCT}%)`
            : 'NONE PROVEN: ocean alone captures the combined gain here';
  return { oceanVsShipped, allVsShipped, allVsOcean, incrementOfStarsAndLights: increment, drift: driftOf(blocks) };
}

/** Across scenes: keep stars and lights only if they earn a meaningful increment somewhere and cost nothing anywhere. */
export function recommend(scenes: Record<string, ReturnType<typeof judgeScene>>, controlScene?: string) {
  const all = Object.entries(scenes);
  if (!all.length || all.some(([, s]) => s.allVsOcean.verdict === 'INCOMPLETE' || s.oceanVsShipped.verdict === 'INCOMPLETE')) return 'INCOMPLETE: not every scene finished with all blocks valid';
  const oceanFails = all.filter(([, s]) => s.oceanVsShipped.verdict !== 'BETTER').map(([k]) => k);
  const earns = all.filter(([k, s]) => k !== controlScene && s.incrementOfStarsAndLights.startsWith('MEANINGFUL')).map(([k]) => k);
  const costs = all.filter(([, s]) => s.allVsOcean.verdict === 'WORSE').map(([k]) => k);
  const control = controlScene && scenes[controlScene] && scenes[controlScene].allVsOcean.verdict !== 'NO PROVEN DIFFERENCE' ? ` Caution: the ${controlScene} control (where stars and lights skip almost nothing) also separated C from B (${scenes[controlScene].allVsOcean.verdict}), so carry-over or bias may be present.` : '';
  const ocean = oceanFails.length ? `Ocean alone is not proven better than shipped in: ${oceanFails.join(', ')}.` : 'Ocean alone is proven better than shipped in every scene.';
  const extra = costs.length
    ? `Stars and lights cost frames in: ${costs.join(', ')}. Do not retain them.`
    : earns.length
      ? `Stars and lights add a meaningful increment in: ${earns.join(', ')}. Candidates to retain; this test cannot say which of the two earns it (the single-switch B3 blocks are the only per-switch data).`
      : 'Stars and lights add no meaningful increment in any scene. Ship ocean alone.';
  return `${ocean} ${extra}${control}`;
}

// ── cold starts (§20): one fresh page per load ──────────────────────────────────────────────────────────────────
export interface ColdTotals {
  programsLinked: number;
  blockedInCompileMs: number;
  inFramesThatLinkedMs: number;
  worstFrameMs: number;
  framesOver50ms: number;
  programs: number | null;
}
export interface ColdRow {
  step: number;
  cond: Cond;
  config: string;
  opt: string;
  scored: boolean;
  valid: boolean;
  navToInitMs: number;
  navToPlayMs: number;
  atInit: { programsLinked: number; blockedInCompileMs: number };
  untilPlay: { frames: number; worstFrameMs: number; framesOver50ms: number; programsLinked: number; blockedInCompileMs: number; inFramesThatLinkedMs: number };
  windows: { label: string; valid: boolean; frames: number; worstFrameMs: number; framesOver50ms: number; programsLinked: number; blockedInCompileMs: number; inFramesThatLinkedMs: number; assetLoads: number }[];
  totals: ColdTotals;
}

/** Cold starts by configuration: means of the scored loads, each against shipped, and first load against repeat. */
export function coldSummary(rows: ColdRow[]) {
  const KEYS = ['navToInitMs', 'navToPlayMs', 'programsLinked', 'blockedInCompileMs', 'inFramesThatLinkedMs', 'worstFrameMs', 'framesOver50ms'] as const;
  type K = (typeof KEYS)[number];
  const val = (r: ColdRow, k: K) => (k === 'navToInitMs' || k === 'navToPlayMs' ? r[k] : r.totals[k]);
  const byCond: Partial<Record<Cond, { loads: number; mean: Record<K, number>; perLoad: Record<K, number>[] }>> = {};
  for (const c of ['A', 'B', 'C'] as Cond[]) {
    const loads = rows.filter((r) => r.scored && r.valid && r.cond === c);
    if (!loads.length) continue;
    byCond[c] = {
      loads: loads.length,
      mean: Object.fromEntries(KEYS.map((k) => [k, r1(loads.reduce((a, r) => a + val(r, k), 0) / loads.length)])) as Record<K, number>,
      perLoad: loads.map((r) => Object.fromEntries(KEYS.map((k) => [k, val(r, k)])) as Record<K, number>),
    };
  }
  // B and C against A: the mean difference, and whether every load of one is above every load of the other
  const vsShipped = Object.fromEntries(
    (['B', 'C'] as Cond[])
      .filter((c) => byCond[c] && byCond.A)
      .map((c) => {
        const x = byCond[c]!, a = byCond.A!;
        return [
          c,
          Object.fromEntries(
            KEYS.map((k) => {
              const xs = x.perLoad.map((p) => p[k]), as = a.perLoad.map((p) => p[k]);
              const reads = Math.min(...xs) > Math.max(...as) ? 'higher in every load' : Math.max(...xs) < Math.min(...as) ? 'lower in every load' : 'overlapping';
              return [k, { delta: r1(x.mean[k] - a.mean[k]), reads }];
            })
          ),
        ];
      })
  );
  const firstVsRepeat = Object.fromEntries(
    Object.entries(byCond)
      .filter(([, v]) => v!.loads >= 2)
      .map(([c, v]) => [c, { blockedInCompileMs: [v!.perLoad[0].blockedInCompileMs, v!.perLoad[1].blockedInCompileMs], inFramesThatLinkedMs: [v!.perLoad[0].inFramesThatLinkedMs, v!.perLoad[1].inFramesThatLinkedMs] }])
  );
  return { byCond, vsShipped, firstVsRepeat };
}
