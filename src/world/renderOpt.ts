// D10 B2 (docs/perf/D10.md §17): three rendering optimizations that only skip work whose result is exactly zero, so
// every pixel stays as it was. Each one switches on and off on its own:
//   ocean  - the sea shader skips terms that contribute nothing where they are skipped (ocean.ts, leanOceanFrag)
//   lights - lit materials skip a point light whose colour is exactly zero (the ship's lamp and fill light by day)
//   stars  - the sky dome skips the star field while it is multiplied by zero (by day, and in a full storm) (sky.ts)
//
// The shipped rendering path is the default and the A/B control. Without `?opt=` (or the B3 test) nothing here runs and
// no shader text changes.
//   ?opt=all  ?opt=ocean,stars  ?opt=lights ...   start with those on; switchable in-session (window.__renderOpt)
//   ?opt=none                                    the shipped path, switchable in-session (the visual check uses it)
//   ?dev=perf&diag=3                             the B3 device A/B test (src/game/perfAB.ts); starts on the shipped path
//   ?dev=perf&diag=4                             the production-selection A/B/C test (perfAB.ts); starts on the shipped
//   ?dev=perf&diag=4&phase=cold                  path; its cold-start reloads start on their `?opt=` as production would
//                                                (none: not switchable, the shipped path exactly)
import * as THREE from 'three';

export const OPTS = ['ocean', 'lights', 'stars'] as const;
export type Opt = (typeof OPTS)[number];

export interface OptPlan {
  /** false: the shipped path, nothing patched (every normal visit) */
  switchable: boolean;
  /** what the page starts with */
  on: Set<Opt>;
}

/** What a query string asks for. Unknown names are ignored; the warm device tests always start on the shipped path. */
export function parseOpt(search: string): OptPlan {
  const qs = new URLSearchParams(search);
  const diag = qs.get('diag');
  const b3 = qs.get('dev')?.trim().toLowerCase() === 'perf' && (diag === '3' || (diag === '4' && qs.get('phase') !== 'cold'));
  const raw = qs.get('opt');
  const on = new Set<Opt>();
  if (raw === null && !b3) return { switchable: false, on };
  if (!b3)
    for (const p of (raw ?? '').toLowerCase().split(',')) {
      const k = p.trim();
      if (k === 'all') OPTS.forEach((o) => on.add(o));
      else if ((OPTS as readonly string[]).includes(k)) on.add(k as Opt);
    }
  return { switchable: true, on };
}

// ── lights ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// A point light whose colour (colour × intensity) is exactly zero adds exactly zero: every lighting model multiplies
// the light's contribution by it. The shipped shaders still evaluate it per pixel: the distance falloff, the light
// direction and the toon or physical BRDF, for the ship's lamp and fill light all day. The patch skips that work with
// a branch on the light's own uniform, the same for every pixel of a draw (no divergence), and never changes the
// number of lights, so nothing recompiles when a lamp comes on at dusk or goes off at dawn (hiding a light instead
// would change NUM_POINT_LIGHTS and recompile every lit material at each transition).
//
// three.js does not put chunk text in its program cache key, so the chunk is patched once, before anything compiles,
// and holds both variants behind a preprocessor switch. In-session switching (the B3 test, the visual check) sets a
// define on the lit materials, which is part of the key: each material keeps both programs, so after the first switch
// nothing compiles again. Without the define every material gets the page's starting variant.
export const SKIP_DEFINE = 'D10_SKIP_DARK_POINT_LIGHTS'; // turns the skip on (pages that start with it off)
export const KEEP_DEFINE = 'D10_SHIPPED_POINT_LIGHTS'; // turns the skip off (pages that start with it on)

const POINT_START = '#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )';
const SPOT_START = '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )';
// whitespace-tolerant: three.js's source has blank lines its bundled build strips
const LOOP_OPEN = /(for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{\n)/g;
const LOOP_CLOSE = /(RE_Direct\( directLight, [^\n]*reflectedLight \);\n)(\s*\}\s*#pragma unroll_loop_end)/g;

const occurrences = (s: string, x: RegExp) => s.match(x)?.length ?? 0;

/** three.js's lights_fragment_begin with the point-light loop body behind `if (colour != 0)`, under a define switch. */
export function patchPointLights(chunk: string, startOn: boolean): string {
  const a = chunk.indexOf(POINT_START), b = chunk.indexOf(SPOT_START);
  if (a < 0 || b < a) throw new Error('renderOpt: three.js lights_fragment_begin changed (point-light block not found)');
  const block = chunk.slice(a, b);
  if (occurrences(block, LOOP_OPEN) !== 1 || occurrences(block, LOOP_CLOSE) !== 1) throw new Error('renderOpt: three.js point-light loop changed');
  const guard = startOn ? `#ifndef ${KEEP_DEFINE}` : `#ifdef ${SKIP_DEFINE}`;
  const patched = block
    .replace(LOOP_OPEN, `$1\t\t${guard}\n\t\tif ( any( notEqual( pointLights[ i ].color, vec3( 0.0 ) ) ) ) {\n\t\t#endif\n`)
    .replace(LOOP_CLOSE, `$1\t\t${guard}\n\t\t}\n\t\t#endif\n$2`);
  return chunk.slice(0, a) + patched + chunk.slice(b);
}

/** Materials three.js compiles with the lights chunk (WebGLRenderer's materialNeedsLights). */
export function isLit(m: THREE.Material) {
  const x = m as THREE.Material & Record<string, unknown>;
  return !!(x.isMeshLambertMaterial || x.isMeshToonMaterial || x.isMeshPhongMaterial || x.isMeshStandardMaterial || x.isShadowMaterial || (x.isShaderMaterial && x.lights));
}

function litMaterials(root: THREE.Object3D) {
  const out = new Set<THREE.Material>();
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (m) for (const x of ([] as THREE.Material[]).concat(m)) if (isLit(x)) out.add(x);
  });
  return out;
}

// ── state ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const plan: OptPlan = { switchable: false, on: new Set() };
/** What each optimization is set to now. */
export const optState = { ocean: false, lights: false, stars: false } as Record<Opt, boolean>;
let lightsStart = false;

/**
 * Read the page's `?opt=` and, when there is one, patch the lights chunk. Call once, before anything compiles (the
 * Game constructor's first line). A normal visit returns at once and leaves three.js untouched.
 */
export function initRenderOpt(search = typeof location === 'undefined' ? '' : location.search) {
  const p = parseOpt(search);
  plan.switchable = p.switchable;
  plan.on = p.on;
  if (!p.switchable) return plan;
  lightsStart = p.on.has('lights');
  THREE.ShaderChunk.lights_fragment_begin = patchPointLights(THREE.ShaderChunk.lights_fragment_begin, lightsStart);
  for (const o of OPTS) optState[o] = p.on.has(o);
  return plan;
}
export const renderOptPlan = () => plan;

/** Lit materials under `root` not on the lights variant asked for (materials created after a switch get the page's start). */
export function lightVariantMismatches(root: THREE.Object3D, on = optState.lights) {
  let n = 0;
  for (const m of litMaterials(root)) if (lightsOn(m) !== on) n++;
  return n;
}
const lightsOn = (m: THREE.Material) => {
  const d = (m as THREE.Material & { defines?: Record<string, unknown> }).defines ?? {};
  return lightsStart ? !(KEEP_DEFINE in d) : SKIP_DEFINE in d;
};

/** Point every lit material under `root` at the lights variant asked for. Returns how many changed. */
function setLights(root: THREE.Object3D, on: boolean) {
  const name = lightsStart ? KEEP_DEFINE : SKIP_DEFINE;
  const want = on !== lightsStart; // the define is the exception to the page's starting variant
  let n = 0;
  for (const m of litMaterials(root)) {
    const x = m as THREE.Material & { defines?: Record<string, unknown> };
    if ((name in (x.defines ?? {})) === want) continue;
    x.defines = { ...(x.defines ?? {}) };
    if (want) x.defines[name] = '';
    else delete x.defines[name];
    m.needsUpdate = true;
    n++;
  }
  return n;
}

export interface OptTargets {
  scene: THREE.Scene;
  ocean: { optimize(on: boolean): void };
  sky: { optimize(on: boolean): void };
}

/** Switch one optimization in-session (switchable pages only). */
export function setOpt(t: OptTargets, opt: Opt, on: boolean) {
  if (!plan.switchable) throw new Error('renderOpt: this page is on the shipped path (add ?opt= to switch)');
  optState[opt] = on;
  if (opt === 'ocean') t.ocean.optimize(on);
  else if (opt === 'stars') t.sky.optimize(on);
  else setLights(t.scene, on);
}

/** Apply the page's starting set once the ocean and sky exist. */
export function applyStartOpts(t: OptTargets) {
  if (!plan.switchable) return;
  t.ocean.optimize(optState.ocean);
  t.sky.optimize(optState.stars);
}
