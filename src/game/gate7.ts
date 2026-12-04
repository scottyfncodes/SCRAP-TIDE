// D10 §7, evaluated from a `?dev=perf&diag=1` run (docs/perf/D10.md §7, §22). Pure functions, unit tested
// (tests/gate7.test.ts), so the phone's export carries the verdicts and nobody computes them by hand.
//
// Two separate questions, never merged into one:
//   1. ABSOLUTE COMPLIANCE: does each §7 stop meet its thresholds on this run?
//   2. NON-REGRESSION: comparing an ocean run with a shipped run, does any stop that meets its thresholds on the shipped
//      renderer miss them with ocean? §7: "A batch that moves any stop below threshold is not accepted until fixed."
//
// The numerical thresholds are §7's, copied unchanged. Owner rulings of 4 December (§22): every vessel's widest camera
// is a §7 stop; the heavy stops' "never two consecutive missed refreshes" is a criterion of its own.

export type StopClass = 'everyday' | 'heavy';

/** 60 Hz, the basis of §7's numbers */
export const REFRESH_MS = 1000 / 60;
/**
 * A frame that missed two consecutive refreshes lasted three or more: longer than 2.25 refreshes (37.5 ms), the same
 * quarter-refresh tolerance §7's on-time bound uses (20.8 ms = 1.25 refreshes).
 */
export const TWO_MISSED_MS = 37.5;

export const GATE = {
  everyday: { onTimePctMin: 90, p95MsMax: 25 },
  heavy: { onTimePctMin: 75, p95MsMax: 34, framesMissingTwoRefreshesMax: 0 },
  cpuP95MsMax: 8,
} as const;

/** The §7 stops. Everyday: every vessel at the harbour approach and at its widest camera, both on-foot places. */
export const GATE_STOPS: { id: string; cls: StopClass }[] = [
  { id: 'skiff', cls: 'everyday' },
  { id: 'trimaran', cls: 'everyday' },
  { id: 'barge', cls: 'everyday' },
  { id: 'ironwake', cls: 'everyday' },
  { id: 'skiff_wide', cls: 'everyday' },
  { id: 'trimaran_wide', cls: 'everyday' },
  { id: 'barge_wide', cls: 'everyday' },
  { id: 'ironwake_wide', cls: 'everyday' },
  { id: 'driftholm_foot', cls: 'everyday' },
  { id: 'turtle_foot', cls: 'everyday' },
  { id: 'raiders', cls: 'heavy' },
  { id: 'storm', cls: 'heavy' },
];

/** The fields of a diag=1 row the gate reads. */
export interface DiagRow {
  stop: string;
  ablation: string;
  frames: number;
  valid?: boolean;
  buckets: { onTime: number };
  /** frames longer than TWO_MISSED_MS */
  framesMissingTwoRefreshes: number;
  frame: { p95: number };
  cpu: { p95: number };
}

type Criterion = 'onTime' | 'p95' | 'cpu' | 'twoMissed';
export interface StopVerdict {
  stop: string;
  cls: StopClass;
  measured: boolean;
  valid: boolean;
  /** exact, from the frame counts (not a rounded display figure) */
  onTimePct: number | null;
  p95Ms: number | null;
  cpuP95Ms: number | null;
  framesMissingTwoRefreshes: number | null;
  /** per criterion: met, missed, or null (no valid measurement; twoMissed is null at everyday stops, not a criterion) */
  onTime: boolean | null;
  p95: boolean | null;
  cpu: boolean | null;
  twoMissed: boolean | null;
  /** every criterion of its class met */
  meets: boolean | null;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Absolute compliance, stop by stop, each judged on its first unablated window (the barge's is the start-of-run
 * control). A window taken while the page was hidden is invalid and gives no verdict.
 */
export function absolute(rows: DiagRow[]): StopVerdict[] {
  return GATE_STOPS.map(({ id, cls }) => {
    const r = rows.find((x) => x.stop === id && x.ablation === 'base');
    if (!r || !r.frames) return { stop: id, cls, measured: false, valid: false, onTimePct: null, p95Ms: null, cpuP95Ms: null, framesMissingTwoRefreshes: null, onTime: null, p95: null, cpu: null, twoMissed: null, meets: null };
    const valid = r.valid !== false;
    const t = GATE[cls];
    const onTimePct = r2((r.buckets.onTime / r.frames) * 100);
    const v = (ok: boolean) => (valid ? ok : null);
    const onTime = v(onTimePct >= t.onTimePctMin);
    const p95 = v(r.frame.p95 <= t.p95MsMax);
    const cpu = v(r.cpu.p95 <= GATE.cpuP95MsMax);
    const twoMissed = cls === 'heavy' ? v(r.framesMissingTwoRefreshes <= GATE.heavy.framesMissingTwoRefreshesMax) : null;
    const meets = valid ? !!(onTime && p95 && cpu && (cls !== 'heavy' || twoMissed)) : null;
    return { stop: id, cls, measured: true, valid, onTimePct, p95Ms: r.frame.p95, cpuP95Ms: r.cpu.p95, framesMissingTwoRefreshes: r.framesMissingTwoRefreshes, onTime, p95, cpu, twoMissed, meets };
  });
}

/** One line for the whole run. */
export function absoluteSummary(v: StopVerdict[]) {
  const missing = v.filter((x) => !x.measured || !x.valid).map((x) => x.stop);
  const fail = v.filter((x) => x.meets === false).map((x) => x.stop);
  if (missing.length) return `INCOMPLETE: no valid measurement for ${missing.join(', ')}${fail.length ? `; does not meet §7 at ${fail.join(', ')}` : ''}`;
  return fail.length ? `DOES NOT MEET §7 at ${fail.length} of ${v.length} stops: ${fail.join(', ')}` : `MEETS §7 at all ${v.length} stops`;
}

// per metric, which direction is better
const METRICS = {
  onTimePct: 'higher',
  p95Ms: 'lower',
  cpuP95Ms: 'lower',
  framesMissingTwoRefreshes: 'lower',
} as const;
type Metric = keyof typeof METRICS;

/**
 * Non-regression of the ocean run against the shipped run, in §7's words: a stop that meets its thresholds on shipped
 * and misses them with ocean has been moved below threshold. The rule can only catch a stop shipped passes: if shipped
 * passes none, the result is INCONCLUSIVE, never a pass. Per-stop, per-metric deltas (ocean − shipped) are always
 * reported, each marked improved, deteriorated or unchanged, so improvement and deterioration can be judged on their own.
 */
export function nonRegression(shipped: StopVerdict[], ocean: StopVerdict[]) {
  const rows = shipped.map((s) => {
    const o = ocean.find((x) => x.stop === s.stop)!;
    const comparable = s.valid && o.valid;
    const criteriaNewlyMissed = comparable ? (['onTime', 'p95', 'cpu', 'twoMissed'] as Criterion[]).filter((k) => s[k] === true && o[k] === false) : [];
    const deltas = comparable
      ? Object.fromEntries(
          (Object.keys(METRICS) as Metric[]).map((m) => {
            const d = r2((o[m] as number) - (s[m] as number));
            const better = METRICS[m] === 'higher' ? d > 0 : d < 0;
            return [m, { shipped: s[m], ocean: o[m], delta: d, reads: d === 0 ? 'unchanged' : better ? 'improved' : 'deteriorated' }];
          })
        )
      : null;
    return { stop: s.stop, cls: s.cls, comparable, shippedMeets: s.meets, oceanMeets: o.meets, movedBelowThreshold: comparable ? s.meets === true && o.meets === false : null, criteriaNewlyMissed, deltas };
  });
  const blind = rows.filter((x) => !x.comparable).map((x) => x.stop);
  const moved = rows.filter((x) => x.movedBelowThreshold).map((x) => x.stop);
  const tested = rows.filter((x) => x.comparable && x.shippedMeets).map((x) => x.stop);
  const verdict = moved.length
    ? `REGRESSION: ocean moves ${moved.join(', ')} below threshold`
    : blind.length
      ? `INCOMPLETE: not comparable at ${blind.join(', ')}`
      : !tested.length
        ? 'INCONCLUSIVE (NOTHING TO TEST): shipped meets §7 at no stop, so §7’s rule cannot be applied; judge from the per-metric deltas'
        : tested.length < rows.length
          ? `NO REGRESSION at the ${tested.length} stops shipped passes (${tested.join(', ')}); the other ${rows.length - tested.length} are below threshold on both and are judged from the deltas`
          : 'NO REGRESSION: every stop meets §7 on shipped and with ocean';
  // per metric across stops: how many improved, deteriorated, unchanged
  const byMetric = Object.fromEntries(
    (Object.keys(METRICS) as Metric[]).map((m) => {
      const c = { improved: [] as string[], deteriorated: [] as string[], unchanged: [] as string[] };
      for (const r of rows) if (r.deltas) c[r.deltas[m].reads as keyof typeof c].push(r.stop);
      return [m, { better: METRICS[m], improved: c.improved.length, deteriorated: c.deteriorated.length, unchanged: c.unchanged.length, deterioratedAt: c.deteriorated }];
    })
  );
  return { verdict, byMetric, rows };
}
