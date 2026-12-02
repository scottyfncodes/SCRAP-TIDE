// Developer measurement visits (not a player feature, and linked from nowhere): `?dev=measure` exposes the hooks the
// measurement scripts read (scripts/jury-measure.mjs, jury-shots.mjs, jury-profile.mjs, jury-leak.mjs):
// `window.__probe` (three.js, the asset loaders, the grade uniforms, the kit builders) and the Signal Stack's probe
// (`env.probe`), and compiles the plastic-accent extension into every world material so the accent-mask render can
// black out untagged surfaces. Nothing a player sees changes.
//
// Like an `?exp=` experiment, a measurement visit is a sandbox: it runs on an in-memory copy of the save and never
// writes to localStorage (`&fresh=1`: a brand-new game in memory). Without the parameter none of this exists.
//
// It replaces `?look=jury` (retired in Phase 3, Batch 4, docs/reforged/phase3/): everything that look showed is the
// normal game, so the old parameter is ignored and opens the normal game on the real save.

// `?dev=perf` (D10, docs/visual-audit/) runs the device performance baseline tour (src/game/perfRun.ts) once play starts.
export type DevFlag = 'measure' | 'perf';
const FLAGS: readonly DevFlag[] = ['measure', 'perf'];

/** The developer flag a query string asks for (null = none). Unknown values are ignored. */
export function parseDev(search: string): DevFlag | null {
  const v = new URLSearchParams(search).get('dev')?.trim().toLowerCase();
  return v && (FLAGS as readonly string[]).includes(v) ? (v as DevFlag) : null;
}

/** This page's developer flag (null outside a browser or without `?dev=`). Read once: it never changes mid-visit. */
export const DEV: DevFlag | null = typeof location === 'undefined' ? null : parseDev(location.search);

/** Is this a measurement visit (the hooks are exposed)? Always false in normal play. */
export const measuring = () => DEV === 'measure';
