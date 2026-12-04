// D10 §7, evaluated from a `?dev=perf&diag=1` run (docs/perf/D10.md §7, §22). Pure functions, unit tested
// (tests/gate7.test.ts), so the phone's export carries the verdicts and nobody computes them by hand.
//
// Two separate questions, never merged into one:
//   1. ABSOLUTE COMPLIANCE: does each §7 stop meet its thresholds on this run?
//   2. NON-REGRESSION: comparing an ocean run with a shipped run, does any stop that meets its thresholds on the shipped
//      renderer miss them with ocean? §7: "A batch that moves any stop below threshold is not accepted until fixed."
// The thresholds below are §7's, copied, not reinterpreted.

export type StopClass = 'everyday' | 'heavy';
export const GATE = {
  everyday: { onTimePctMin: 90, p95MsMax: 25 },
  heavy: { onTimePctMin: 75, p95MsMax: 34 },
  cpuP95MsMax: 8,
} as const;

/**
 * The §7 stops and their class. Everyday: every vessel at the harbour approach and the widest camera, both on-foot
 * places; heavy: raiders, storm. The `*_wide` stops for the skiff, Trimaran and barge are measured too, because §7's
 * "the widest camera" can be read as every vessel's; their class and whether they count is the owner's reading.
 */
export const GATE_STOPS: { id: string; cls: StopClass; reading?: 'every-vessel-wide' }[] = [
  { id: 'skiff', cls: 'everyday' },
  { id: 'trimaran', cls: 'everyday' },
  { id: 'barge', cls: 'everyday' },
  { id: 'ironwake', cls: 'everyday' },
  { id: 'ironwake_wide', cls: 'everyday' },
  { id: 'skiff_wide', cls: 'everyday', reading: 'every-vessel-wide' },
  { id: 'trimaran_wide', cls: 'everyday', reading: 'every-vessel-wide' },
  { id: 'barge_wide', cls: 'everyday', reading: 'every-vessel-wide' },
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
  frame: { p95: number };
  cpu: { p95: number };
}

export interface StopVerdict {
  stop: string;
  cls: StopClass;
  reading?: string;
  measured: boolean;
  valid: boolean;
  /** exact, from the frame counts (not the rounded display figure) */
  onTimePct: number | null;
  p95Ms: number | null;
  cpuP95Ms: number | null;
  onTime: boolean | null;
  p95: boolean | null;
  cpu: boolean | null;
  /** all three criteria met */
  meets: boolean | null;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/**
 * Absolute compliance, stop by stop. Each stop is judged on its first unablated row, the one measured before any
 * ablation touched that scene (the barge's is the start-of-run control). A row taken while the page was hidden is
 * invalid and gives no verdict.
 */
export function absolute(rows: DiagRow[]): StopVerdict[] {
  return GATE_STOPS.map(({ id, cls, reading }) => {
    const r = rows.find((x) => x.stop === id && x.ablation === 'base');
    const t = GATE[cls];
    if (!r || !r.frames) return { stop: id, cls, reading, measured: false, valid: false, onTimePct: null, p95Ms: null, cpuP95Ms: null, onTime: null, p95: null, cpu: null, meets: null };
    const valid = r.valid !== false;
    const onTimePct = r2((r.buckets.onTime / r.frames) * 100);
    const onTime = valid ? onTimePct >= t.onTimePctMin : null;
    const p95 = valid ? r.frame.p95 <= t.p95MsMax : null;
    const cpu = valid ? r.cpu.p95 <= GATE.cpuP95MsMax : null;
    return { stop: id, cls, reading, measured: true, valid, onTimePct, p95Ms: r.frame.p95, cpuP95Ms: r.cpu.p95, onTime, p95, cpu, meets: valid ? !!(onTime && p95 && cpu) : null };
  });
}

/** One line for the whole run: which stops meet §7 and which do not, per reading of "the widest camera". */
export function absoluteSummary(v: StopVerdict[]) {
  const core = v.filter((x) => !x.reading);
  const line = (xs: StopVerdict[]) => {
    const missing = xs.filter((x) => !x.measured || !x.valid).map((x) => x.stop);
    const fail = xs.filter((x) => x.meets === false).map((x) => x.stop);
    if (missing.length) return `INCOMPLETE: no valid measurement for ${missing.join(', ')}`;
    return fail.length ? `DOES NOT MEET §7 at: ${fail.join(', ')}` : 'MEETS §7 at every stop';
  };
  return { ironwakeWideOnly: line(core), everyVesselWide: line(v) };
}

/**
 * Non-regression of the ocean run against the shipped run, in §7's words: a stop that meets its thresholds on shipped
 * and misses them with ocean has been moved below threshold. Criterion-level changes (a stop already below threshold
 * that newly misses another criterion) are listed separately as information; they are not §7's test.
 */
export function nonRegression(shipped: StopVerdict[], ocean: StopVerdict[]) {
  const rows = shipped.map((s) => {
    const o = ocean.find((x) => x.stop === s.stop)!;
    const comparable = s.valid && o.valid;
    const movedBelow = comparable && s.meets === true && o.meets === false;
    const newlyMissed = comparable ? (['onTime', 'p95', 'cpu'] as const).filter((k) => s[k] === true && o[k] === false) : [];
    return {
      stop: s.stop,
      reading: s.reading,
      comparable,
      shippedMeets: s.meets,
      oceanMeets: o.meets,
      movedBelowThreshold: comparable ? movedBelow : null,
      criteriaNewlyMissed: newlyMissed,
      delta: comparable ? { onTimePct: r2(o.onTimePct! - s.onTimePct!), p95Ms: r2(o.p95Ms! - s.p95Ms!), cpuP95Ms: r2(o.cpuP95Ms! - s.cpuP95Ms!) } : null,
    };
  });
  const verdict = (xs: typeof rows) => {
    const blind = xs.filter((x) => !x.comparable).map((x) => x.stop);
    const moved = xs.filter((x) => x.movedBelowThreshold).map((x) => x.stop);
    if (moved.length) return `REGRESSION: ocean moves ${moved.join(', ')} below threshold`;
    if (blind.length) return `INCOMPLETE: not comparable at ${blind.join(', ')}`;
    const tested = xs.filter((x) => x.shippedMeets).map((x) => x.stop);
    // §7's batch rule can only catch a stop the shipped renderer passes; say how many that was, so an empty test is
    // never read as a clean bill
    if (!tested.length) return 'NOTHING TO TEST: shipped meets §7 at no stop, so no stop can be moved below threshold; see the per-stop deltas';
    return `NO REGRESSION: every stop that meets §7 on shipped also meets it with ocean (${tested.length}: ${tested.join(', ')})`;
  };
  return { ironwakeWideOnly: verdict(rows.filter((x) => !x.reading)), everyVesselWide: verdict(rows), rows };
}
