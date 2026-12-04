// D10 B3 device A/B test (docs/perf/D10.md §17-18): `?dev=perf&diag=3`. Measures the three render optimizations
// (src/world/renderOpt.ts) on the phone against the shipped path, in one session, A-B-B-A. Development only, loaded on
// that link alone, a sandbox visit: nothing saved. The baseline tour and diag=1/2 are unchanged.
//
// What it runs, in order (about 15 minutes; every test is listed in the results, run or not):
//   warm-up      every scene in every configuration once, so each shader is compiled before anything is timed
//   visual       same-tick pixel comparisons on this GPU: each optimization against the shipped frame, five scenes
//   A-B-B-A      A = shipped, B = optimized. Sustained: all three, 60 s windows (early session). Then each one alone,
//                ocean + stars, and all three in the storm, among raiders and at midnight; last, all three again, 30 s
//                windows (late session). Each window reports actual average FPS (frames ÷ seconds) and median-derived
//                FPS (1000 ÷ the median frame time), the frame-time distribution, pacing, missed refreshes, hitches,
//                CPU, draws and triangles in all passes, shader programs linked and GPU resources.
//   lights       the lamp and fill light switching on through dusk and off through dawn, shipped and optimized:
//                hitches and shader programs linked while they switch
//   resources    twelve vessel changes: do geometry, texture and program counts reach a plateau (B1) on this device?
// A-B-B-A cancels a linear drift (warming up, slowly throttling) across a block; it does not cancel a nonlinear one (a
// clock step part-way through). Each block reports its own drift (A1→A2) so a difference smaller than it reads as
// inconclusive rather than as a result. Decision rule (§15): B is better only if it beats A in all four A-B pairings on
// both P95 frame time and average fps.
//
// `?dev=perf&diag=4` (§20) is the production-selection test built on the same instruments: A = shipped, B = ocean
// alone, C = all three, in the storm at dusk, among raiders and at midnight, six balanced A/B/C orders per scene
// (src/game/abcStats.ts), then seven reloads that measure what each configuration costs a cold start: shader
// compilation is reported, not hidden behind a warm-up.
import { hasModel, loadReport } from '../world/assets';
import { optState, setOpt, lightVariantMismatches, type Opt } from '../world/renderOpt';
import { PERF_TOUR } from './perfRun';
import { SEQUENCES, judgeScene, recommend, coldSummary, MEANINGFUL_PCT, type Cond, type WinStat, type ColdRow } from './abcStats';
import type { BootMeter } from './bootMeter';

// 'ocean+stars' is the pixel-identical pair; lights changes a few pixels by 1/255 through compiler rounding (§17)
type Config = 'shipped' | 'all' | 'ocean+stars' | Opt;
const CONFIG_OPTS: Record<Config, Opt[]> = { shipped: [], all: ['ocean', 'lights', 'stars'], 'ocean+stars': ['ocean', 'stars'], ocean: ['ocean'], lights: ['lights'], stars: ['stars'] };
const COMPARED: Config[] = ['ocean', 'stars', 'ocean+stars', 'lights', 'all'];

interface Scene {
  id: string;
  vessel: 'dinghy' | 'sloop' | 'brig' | 'ironwake';
  fitted: boolean;
  crew: string[];
  sea: { x: number; z: number; h: number };
  tod: number;
  storm: number;
  moving?: boolean;
}
const barge = PERF_TOUR.find((s) => s.id === 'barge')!;
const storm = PERF_TOUR.find((s) => s.id === 'storm')!;
const raiders = PERF_TOUR.find((s) => s.id === 'raiders')!;
const SCENES: Record<string, Scene> = {
  day: { id: 'barge, noon, calm', vessel: barge.vessel, fitted: true, crew: barge.crew, sea: barge.sea!, tod: 0.5, storm: 0 },
  storm: { id: 'Ironwake, storm, dusk', vessel: storm.vessel, fitted: true, crew: storm.crew, sea: storm.sea!, tod: storm.tod!, storm: 1 },
  night: { id: 'barge, midnight, calm', vessel: barge.vessel, fitted: true, crew: barge.crew, sea: barge.sea!, tod: 0, storm: 0 },
  raiders: { id: 'Trimaran, Rustfang Graveyard, raiders near', vessel: raiders.vessel, fitted: true, crew: raiders.crew, sea: raiders.sea!, tod: 0.5, storm: 0 },
};
const VISUAL: Scene[] = [
  SCENES.day,
  { ...SCENES.day, id: 'barge, noon, under way (wake)', moving: true },
  { ...SCENES.day, id: 'barge, dusk (lamp and fill on)', tod: 0.76 },
  SCENES.night,
  SCENES.storm,
];

interface Test {
  id: string;
  title: string;
  kind: 'warmup' | 'visual' | 'abba' | 'lights' | 'resources' | 'abc';
  scene?: keyof typeof SCENES;
  config?: Config;
  ms?: number;
}
export const AB_PLAN: Test[] = [
  { id: 'warmup', title: 'Warm-up: compile every configuration in every scene', kind: 'warmup' },
  { id: 'visual', title: 'Same-tick pixel comparisons on this GPU', kind: 'visual' },
  { id: 'abba-all-early', title: 'Sustained: all three, noon, 60 s windows (early session)', kind: 'abba', scene: 'day', config: 'all', ms: 60000 },
  { id: 'abba-ocean', title: 'Ocean alone, noon', kind: 'abba', scene: 'day', config: 'ocean', ms: 10000 },
  { id: 'abba-lights', title: 'Lights alone, noon', kind: 'abba', scene: 'day', config: 'lights', ms: 10000 },
  { id: 'abba-stars', title: 'Stars alone, noon', kind: 'abba', scene: 'day', config: 'stars', ms: 10000 },
  { id: 'abba-ocean-stars', title: 'Ocean + stars (the pixel-identical pair), noon', kind: 'abba', scene: 'day', config: 'ocean+stars', ms: 10000 },
  { id: 'abba-storm', title: 'All three, storm at dusk', kind: 'abba', scene: 'storm', config: 'all', ms: 10000 },
  { id: 'abba-raiders', title: 'All three, raiders near', kind: 'abba', scene: 'raiders', config: 'all', ms: 10000 },
  { id: 'abba-night', title: 'All three, midnight (lights lit, stars out: little to skip)', kind: 'abba', scene: 'night', config: 'all', ms: 10000 },
  { id: 'lights-transition', title: 'Lamp and fill switching on (dusk) and off (dawn)', kind: 'lights', scene: 'day', ms: 10000 },
  { id: 'resources', title: 'GPU resources over twelve vessel changes (the B1 plateau, on this device)', kind: 'resources' },
  { id: 'abba-all-late', title: 'All three, noon, 30 s windows (late session)', kind: 'abba', scene: 'day', config: 'all', ms: 30000 },
];

// §20: A = shipped, B = ocean alone, C = all three; the slow scenes, storm first
const COND: Record<Cond, Config> = { A: 'shipped', B: 'ocean', C: 'all' };
export const ABC_PLAN: Test[] = [
  { id: 'warmup', title: 'Warm-up: compile shipped, ocean and all three in every scene', kind: 'warmup' },
  { id: 'abc-storm', title: 'Storm at dusk: A shipped · B ocean · C all three, six balanced orders', kind: 'abc', scene: 'storm', ms: 8000 },
  { id: 'abc-raiders', title: 'Raiders near: A · B · C, six balanced orders', kind: 'abc', scene: 'raiders', ms: 8000 },
  { id: 'abc-night', title: 'Midnight (the control: stars and lights skip almost nothing): A · B · C', kind: 'abc', scene: 'night', ms: 8000 },
];
/** Cold starts, one reload each: a priming load (not scored), then A B C C B A. `opt` is what the page starts with. */
export const COLD_STEPS: { cond: Cond; opt: string | null; scored: boolean }[] = [
  { cond: 'A', opt: null, scored: false },
  ...(['A', 'B', 'C', 'C', 'B', 'A'] as Cond[]).map((cond) => ({ cond, opt: cond === 'A' ? null : cond === 'B' ? 'ocean' : 'all', scored: true })),
];
const ABC_KEY = 'scraptide.d10.abc';

const ON_TIME_MS = 20.8; // 1.25 × a 60 Hz refresh: the §7 gate, defined for a 60 Hz display
const HITCH_MS = 50; // three or more refreshes missed
const BUCKETS: [string, number][] = [
  ['≤20.8 ms (on time at 60 Hz)', 20.8],
  ['≤37.5 (1 refresh missed)', 37.5],
  ['≤54.2 (2 missed)', 54.2],
  ['≤104 (3-5 missed)', 104],
  ['>104 ms', Infinity],
];
const KEY = 'scraptide.d10.ab';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise<number>((r) => requestAnimationFrame(r));
const q = (xs: number[], p: number) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
};
const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

// the run so far, kept for the tab (never the save) so a page the browser reloads can still hand it over; the tab's
// window.name is the fallback where storage is blocked (it survives a same-tab navigation)
const tabStore = (key: string) => ({
  get(): unknown {
    let v: unknown = null;
    try {
      v = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    } catch {
      /* try window.name */
    }
    if (!v && window.name.startsWith(`${key}:`))
      try {
        v = JSON.parse(window.name.slice(key.length + 1));
      } catch {
        /* nothing carried */
      }
    return v;
  },
  set(v: unknown) {
    const json = JSON.stringify(v);
    let ok = false;
    try {
      sessionStorage.setItem(key, json);
      ok = true;
    } catch {
      /* storage blocked */
    }
    try {
      window.name = `${key}:${json}`;
      ok = true;
    } catch {
      /* neither: the copy button still has everything */
    }
    return ok;
  },
});

/** 'b3': `diag=3` (§18). 'abc': `diag=4`, the warm A/B/C part (§20). 'cold': one of `diag=4`'s cold-start reloads. */
export type TourMode = 'b3' | 'abc' | 'cold';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function runABTour(g: any, allUpgrades: string[], mode: TourMode = 'b3', meter?: BootMeter) {
  const keep = tabStore(mode === 'b3' ? KEY : ABC_KEY);
  const PLAN = mode === 'b3' ? AB_PLAN : ABC_PLAN;
  const previous = mode === 'b3' ? (keep.get() as { status?: string } | null) : null;
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99;background:rgba(8,28,38,.93);color:#eee5cf;font:11px/1.35 ui-monospace,Menlo,monospace;padding:10px 12px;border-radius:8px;max-height:84vh;overflow:auto';
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px';
  const text = document.createElement('div');
  text.style.whiteSpace = 'pre-wrap';
  panel.append(bar, text);
  document.body.append(panel);
  const say = (t: string) => (text.textContent = t);
  const btn = (label: string, bg: string, on: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = `padding:10px 14px;border:0;border-radius:6px;background:${bg};color:#10202a;font:600 14px system-ui`;
    b.onclick = on;
    bar.append(b);
    return b;
  };

  g.ui.queueReveal = () => {};
  document.querySelectorAll<HTMLElement>('.reveal .r-ok').forEach((b) => b.click());
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
  g.flip.pinned = true;
  g.flip.quality = 'high';
  const gl = g.renderer.getContext() as WebGL2RenderingContext;

  // ── instruments ────────────────────────────────────────────────────────────────────────────────────────────────
  let cpuFrame = 0, drawsFrame = 0, trisFrame = 0, linksFrame = 0, links = 0;
  const upd = g.update.bind(g);
  g.update = (dt: number) => {
    const a = performance.now();
    upd(dt);
    cpuFrame += performance.now() - a;
  };
  // every draw the GPU receives, shadow pass included (three.js resets renderer.info after its shadow pass)
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
    const f = (gl[n] as (...a: unknown[]) => void).bind(gl);
    const arrays = n.startsWith('drawArrays'), instanced = n.endsWith('Instanced');
    (gl as unknown as Record<string, unknown>)[n] = (...a: number[]) => {
      drawsFrame++;
      if (a[0] === gl.TRIANGLES) trisFrame += ((arrays ? a[2] : a[1]) / 3) * (instanced ? a[arrays ? 3 : 4] : 1);
      return f(...a);
    };
  }
  // a shader program linked = one compiled (three.js links each new program once; the stall lands on its first use)
  const link = gl.linkProgram.bind(gl);
  gl.linkProgram = (p: WebGLProgram) => {
    links++;
    linksFrame++;
    link(p);
  };
  const real = g.renderer.render.bind(g.renderer);
  let held = false;
  g.renderer.render = (s: unknown, c: unknown) => {
    if (held) return;
    const a = performance.now();
    real(s, c);
    cpuFrame += performance.now() - a;
  };
  let hidden = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hidden = true;
  });
  let wakeLock = 'unavailable';
  try {
    const wl = (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<unknown> } }).wakeLock;
    if (wl) wakeLock = (await Promise.race([wl.request('screen').then(() => 'held'), wait(2000).then(() => 'no answer')])) as string;
  } catch {
    wakeLock = 'refused';
  }

  // ── the pinned scene ───────────────────────────────────────────────────────────────────────────────────────────
  let pin: (Scene & { placed?: boolean }) | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let frozen: [any, { x: number; z: number; heading: number; speed: number }][] = [];
  const hold = () => {
    const s = pin;
    if (s) {
      g.atmo.time = s.tod;
      g.atmo.storm = g.atmo.squall = s.storm;
      g.store.data.hull = g.store.stats.hullMax;
      g.ui.joy.x = g.ui.joy.y = 0;
      for (const r of g.raiders.list) if (r.state === 'chase') Object.assign(r, { state: 'patrol', timer: 99 });
      for (const [r, p] of frozen) Object.assign(r, p);
      g.mode = 'sail';
      Object.assign(g.boat, { docked: false, anchored: false, heading: s.sea.h });
      if (!s.moving || !s.placed) Object.assign(g.boat, { x: s.sea.x, z: s.sea.z, speed: s.moving ? 7 : 0 });
      else g.boat.speed = 7;
      s.placed = true;
      g.camYaw = s.sea.h;
      g.zoom = 1;
    }
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);
  const VESSEL_FILE = { dinghy: 'tb_patchwork_skiff', sloop: 'tb_scrap_trimaran', brig: 'tb_salt_barge', ironwake: 'tb_ironwake' } as const;
  const goTo = async (s: Scene, settle = true) => {
    const d = g.store.data;
    const upgrades = s.fitted ? allUpgrades : [];
    if (d.vessel !== s.vessel || d.crew.join() !== s.crew.join() || d.upgrades.length !== upgrades.length) {
      d.vessel = s.vessel;
      if (!d.vesselsOwned.includes(s.vessel)) d.vesselsOwned.push(s.vessel);
      d.upgrades = [...upgrades];
      d.crew = [...s.crew];
      g.rebuildShip();
    }
    const same = pin && pin.id === s.id;
    pin = { ...s };
    for (let k = 0; k < 80 && !(hasModel(VESSEL_FILE[s.vessel]) && (!s.fitted || hasModel('tb_gear_kit'))); k++) await wait(250);
    if (same || !settle) return;
    frozen = [];
    await settleMs(s.moving ? 4000 : 2500);
    frozen = g.raiders.list.map((r: { x: number; z: number; heading: number; speed: number }) => [r, { x: r.x, z: r.z, heading: r.heading, speed: r.speed }]);
  };
  const settleMs = async (ms: number) => {
    const until = performance.now() + ms;
    while (performance.now() < until) await nextFrame();
  };
  const configure = (c: Config) => {
    for (const o of ['ocean', 'stars'] as Opt[]) if (optState[o] !== CONFIG_OPTS[c].includes(o)) setOpt(g, o, CONFIG_OPTS[c].includes(o));
    // lights always: a vessel's materials that were out of the scene at the last switch (a rebuilt ship, kept for reuse)
    // come back on the variant they left on; this brings them in line, and touches nothing already right
    setOpt(g, 'lights', CONFIG_OPTS[c].includes('lights'));
  };
  const configOf = (): string => {
    const on = (['ocean', 'lights', 'stars'] as Opt[]).filter((o) => optState[o]);
    return on.length ? on.join('+') : 'shipped';
  };
  const resources = () => {
    const info = g.renderer.info;
    let lights = 0, dark = 0;
    g.scene.traverse((o: { isPointLight?: boolean; visible: boolean; intensity: number }) => {
      if (o.isPointLight && o.visible) {
        lights++;
        if (o.intensity === 0) dark++;
      }
    });
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return { geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? null, pointLights: lights, darkPointLights: dark, jsHeapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : 'unavailable', assetLoads: loadReport.length };
  };

  // ── one measured window ────────────────────────────────────────────────────────────────────────────────────────
  const t0 = performance.now();
  const measure = async (label: string, ms: number, during?: (k: number) => void) => {
    hidden = document.hidden;
    const dts: number[] = [], cpus: number[] = [], draws: number[] = [], tris: number[] = [];
    const compileFrames: { at: number; dt: number; programs: number }[] = [];
    const links0 = links, sync0 = meter?.syncMs ?? 0;
    let last = await nextFrame();
    cpuFrame = drawsFrame = trisFrame = linksFrame = 0;
    const start = last, end = last + ms;
    while (last < end && !stopped()) {
      during?.((last - start) / ms);
      const now = await nextFrame();
      const dt = now - last;
      dts.push(dt);
      cpus.push(cpuFrame);
      draws.push(drawsFrame);
      tris.push(trisFrame);
      if (linksFrame) compileFrames.push({ at: r1((now - t0) / 1000), dt: r1(dt), programs: linksFrame });
      cpuFrame = drawsFrame = trisFrame = linksFrame = 0;
      last = now;
    }
    const n = Math.max(1, dts.length), secs = (last - start) / 1000;
    const hitches = dts.filter((x) => x > HITCH_MS).length;
    const p50 = q(dts, 0.5);
    return {
      label,
      config: configOf(),
      startedAtS: r1((start - t0) / 1000),
      valid: !hidden,
      ...(hidden ? { invalid: 'INVALID: the page was hidden (screen locked or app switched) during this window' } : {}),
      frames: dts.length,
      seconds: r2(secs),
      actualAvgFps: r1(dts.length / secs),
      medianDerivedFps: r1(1000 / p50),
      // p5 is the fastest frames this window delivered: not the display's refresh (that is device.displayRefreshMs)
      frameMs: { p5: r1(q(dts, 0.05)), p50: r1(p50), p90: r1(q(dts, 0.9)), p95: r1(q(dts, 0.95)), p99: r1(q(dts, 0.99)), max: r1(Math.max(...dts)) },
      distribution: Object.fromEntries(BUCKETS.map(([name, hi], i) => [name, dts.filter((x) => x <= hi && (i === 0 || x > BUCKETS[i - 1][1])).length])),
      onTimePct: r1((dts.filter((x) => x <= ON_TIME_MS).length / n) * 100),
      farFromMedianPct: r1((dts.filter((x) => Math.abs(x - p50) > 4).length / n) * 100),
      hitches: { over50ms: hitches, over100ms: dts.filter((x) => x > 100).length, perMinute: r1(hitches / (secs / 60)), pctOfFrames: r1((hitches / n) * 100) },
      cpuMs: { p50: r1(q(cpus, 0.5)), p95: r1(q(cpus, 0.95)) },
      drawsAllPasses: Math.round(mean(draws)),
      trianglesAllPasses: Math.round(mean(tris)),
      effects: { quality: g.flip.quality, locked: g.flip.pinned, shadowMap: g.renderer.shadowMap.enabled, storm: pin?.storm ?? null, timeOfDay: r2(g.atmo.time) },
      shaderPrograms: { linked: links - links0, framesWithLinks: compileFrames.length, inFramesThatLinkedMs: r1(compileFrames.reduce((a, f) => a + f.dt, 0)), worst: compileFrames.sort((a, b) => b.dt - a.dt).slice(0, 4), ...(meter ? { blockedInCompileMs: r1(meter.syncMs - sync0) } : {}) },
      lightVariantMismatches: lightVariantMismatches(g.scene),
      resources: resources(),
    };
  };
  type Win = Awaited<ReturnType<typeof measure>>;

  // ── A-B-B-A ────────────────────────────────────────────────────────────────────────────────────────────────────
  const abba = async (t: Test) => {
    await goTo(SCENES[t.scene!]);
    const order: Config[] = ['shipped', t.config!, t.config!, 'shipped'];
    const w: Win[] = [];
    for (let i = 0; i < 4 && state !== 'stopped'; i++) {
      configure(order[i]);
      status(`${t.title}: window ${i + 1}/4 (${i === 0 || i === 3 ? 'A shipped' : `B ${t.config}`})`);
      await settleMs(1500); // the switch's one-frame material update, then steady
      w.push(await measure(`${'ABBA'[i]}${i < 2 ? 1 : 2} ${order[i]}`, t.ms!));
    }
    configure('shipped');
    if (w.length < 4) return null;
    const [A1, B1, B2, A2] = w;
    const pick = (x: Win) => ({ actualAvgFps: x.actualAvgFps, medianDerivedFps: x.medianDerivedFps, p95: x.frameMs.p95, p99: x.frameMs.p99, onTimePct: x.onTimePct, hitchesPerMin: x.hitches.perMinute, hitchPct: x.hitches.pctOfFrames, cpuP50: x.cpuMs.p50 });
    const keys = Object.keys(pick(A1)) as (keyof ReturnType<typeof pick>)[];
    const higherBetter = new Set(['actualAvgFps', 'medianDerivedFps', 'onTimePct']);
    const compare = Object.fromEntries(
      keys.map((k) => {
        const a = (pick(A1)[k] + pick(A2)[k]) / 2, b = (pick(B1)[k] + pick(B2)[k]) / 2;
        const lo = Math.min(pick(A1)[k], pick(A2)[k]), hi = Math.max(pick(A1)[k], pick(A2)[k]);
        const bLo = Math.min(pick(B1)[k], pick(B2)[k]), bHi = Math.max(pick(B1)[k], pick(B2)[k]);
        const better = higherBetter.has(k) ? bLo > hi : bHi < lo;
        const worse = higherBetter.has(k) ? bHi < lo : bLo > hi;
        const drift = pick(A2)[k] - pick(A1)[k];
        return [k, { A: r2(a), B: r2(b), delta: r2(b - a), pct: a ? r1(((b - a) / a) * 100) : null, driftA1toA2: r2(drift), reads: better ? 'B better in both windows' : worse ? 'B worse in both windows' : 'overlapping: not separable from noise and drift' }];
      })
    );
    // §15's rule: B is better only if it beats A in all four A-B pairings on both P95 frame time and average fps
    const p95 = compare.p95.reads, fps = compare.actualAvgFps.reads;
    const decision = p95 === 'B better in both windows' && fps === 'B better in both windows' ? 'B BETTER: 4 of 4 pairings on P95 frame time and on average fps' : p95 === 'B worse in both windows' && fps === 'B worse in both windows' ? 'B WORSE: 4 of 4 pairings on P95 frame time and on average fps' : 'NO PROVEN DIFFERENCE';
    return { scene: SCENES[t.scene!].id, optimization: t.config, valid: w.every((x) => x.valid), decision, compare, windows: w };
  };

  // ── A/B/C, six balanced orders (§20) ───────────────────────────────────────────────────────────────────────────
  const abc = async (t: Test) => {
    await goTo(SCENES[t.scene!]);
    const blocks: WinStat[][] = [];
    const windows: Record<string, unknown>[] = [];
    for (const [bi, seq] of SEQUENCES.entries()) {
      const block: WinStat[] = [];
      for (const [pi, c] of seq.entries()) {
        if (stopped()) return null;
        configure(COND[c]);
        status(`${t.title}\nblock ${bi + 1}/${SEQUENCES.length}, window ${pi + 1}/3: ${c} (${COND[c]})`);
        await settleMs(1500);
        const w = await measure(`block ${bi + 1} · ${c} ${COND[c]}`, t.ms!);
        // a warmed comparison: a window that compiled anything, or ran a lit material on the wrong variant, is not one
        const why = !w.valid ? 'page hidden' : w.shaderPrograms.linked ? `${w.shaderPrograms.linked} shader programs linked` : w.lightVariantMismatches ? `${w.lightVariantMismatches} lit materials on the wrong lights variant` : '';
        block.push({ cond: c, fps: w.actualAvgFps, p95: w.frameMs.p95, at: w.startedAtS, valid: !why });
        windows.push({ block: bi + 1, position: pi + 1, cond: c, ...(why ? { invalid: why } : {}), ...w });
      }
      blocks.push(block);
    }
    configure('shipped');
    return { scene: SCENES[t.scene!].id, valid: blocks.flat().every((w) => w.valid), ...judgeScene(blocks), windows };
  };

  // ── same-tick pixel comparisons ────────────────────────────────────────────────────────────────────────────────
  const W = () => gl.drawingBufferWidth, H = () => gl.drawingBufferHeight;
  const grab = () => {
    real(g.scene, g.camera);
    const px = new Uint8Array(W() * H() * 4);
    gl.readPixels(0, 0, W(), H(), gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  };
  const diff = (a: Uint8Array, b: Uint8Array) => {
    let pixels = 0, max = 0;
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
      if (d) {
        pixels++;
        if (d > max) max = d;
      }
    }
    return { changedPixels: pixels, maxChannelDiff: max };
  };
  type Diff = ReturnType<typeof diff>;
  const visual = async () => {
    const rows: ({ scene: string; framebuffer: string; shippedDrawnTwice: Diff } & Record<string, unknown>)[] = [];
    for (const s of VISUAL) {
      if (stopped()) return null;
      status(`Pixel comparisons: ${s.id}`);
      await goTo(s);
      configure('shipped');
      await settleMs(500);
      held = true;
      const a = grab();
      const repeat = diff(a, grab());
      const res: Record<string, unknown> = {};
      for (const c of COMPARED) {
        configure(c);
        res[c] = diff(a, grab());
        configure('shipped');
      }
      held = false;
      rows.push({ scene: s.id, framebuffer: `${W()}×${H()}`, shippedDrawnTwice: repeat, ...res });
      await nextFrame();
    }
    const repeatable = rows.every((r) => !r.shippedDrawnTwice.changedPixels);
    // per optimization, over every scene: identical, or how far from it
    const verdict = Object.fromEntries(
      COMPARED.map((c) => {
        const d = rows.map((r) => r[c] as Diff);
        const px = Math.max(...d.map((x) => x.changedPixels)), max = Math.max(...d.map((x) => x.maxChannelDiff));
        return [c, !repeatable ? 'INCONCLUSIVE: the shipped frame drawn twice differs on this device' : !px ? 'IDENTICAL: zero changed pixels in every scene' : `CHANGED: up to ${px} pixels per frame, by up to ${max}/255${max <= 1 ? ' (the compiler-rounding signature)' : ' (beyond rounding: report it)'}`];
      })
    );
    return { verdict, rows };
  };

  // ── warm-up: every program compiled before anything is timed ──────────────────────────────────────────────────
  const warmup = async () => {
    const rows = [];
    const scenes = mode === 'b3' ? (['day', 'storm', 'raiders', 'night'] as const) : (['storm', 'raiders', 'night'] as const);
    const configs: Config[] = mode === 'b3' ? ['shipped', ...COMPARED] : ['shipped', 'ocean', 'all'];
    for (const k of scenes) {
      await goTo(SCENES[k]);
      for (const c of configs) {
        if (stopped()) return null;
        status(`Warm-up: ${SCENES[k].id}, ${c}`);
        configure(c);
        const w = await measure(`warm-up ${k} ${c}`, 700);
        rows.push({ scene: SCENES[k].id, config: c, programsLinked: w.shaderPrograms.linked, worstFrameMs: w.frameMs.max });
      }
    }
    configure('shipped');
    return { rows, programsAfter: g.renderer.info.programs?.length ?? null };
  };

  // ── the lamp and fill light switching through dusk and dawn ───────────────────────────────────────────────────
  const lightsTransition = async (t: Test) => {
    await goTo(SCENES.day);
    const out: Record<string, unknown> = {};
    for (const c of ['shipped', 'all', 'all', 'shipped'] as Config[]) {
      for (const [name, from, to] of [['dusk: switching on', 0.7, 0.8], ['dawn: switching off', 0.22, 0.3]] as const) {
        if (stopped()) return null;
        configure(c);
        pin!.tod = from;
        status(`${t.title}: ${name}, ${c}`);
        await settleMs(1500);
        const w = await measure(`${name} ${c}`, t.ms!, (k) => (pin!.tod = from + (to - from) * k));
        const key = `${name} · ${c}`;
        out[out[key] ? `${key} (2nd)` : key] = { valid: w.valid, actualAvgFps: w.actualAvgFps, medianDerivedFps: w.medianDerivedFps, frameMs: w.frameMs, hitches: w.hitches, shaderPrograms: w.shaderPrograms, resources: w.resources };
      }
    }
    configure('shipped');
    pin!.tod = SCENES.day.tod;
    return { valid: Object.values(out).every((x) => (x as { valid: boolean }).valid), windows: out };
  };

  // ── GPU resources over vessel changes: B1's plateau on this device ───────────────────────────────────────────
  const resourcesTest = async () => {
    const STOPS = [
      { vessel: 'dinghy', crew: ['tomas'] },
      { vessel: 'sloop', crew: ['juno', 'tomas'] },
      { vessel: 'brig', crew: ['kai', 'bram', 'ines'] },
      { vessel: 'ironwake', crew: ['juno', 'tomas', 'mara', 'ines'] },
    ] as const;
    pin = { ...SCENES.day };
    const rows: { round: number; vessel: string; rebuildMs: number; geometries: number; textures: number; programs: number | null }[] = [];
    for (let round = 1; round <= 3; round++)
      for (const s of STOPS) {
        if (stopped()) return null;
        status(`GPU resources: round ${round}/3, ${s.vessel}`);
        const d = g.store.data;
        d.vessel = s.vessel;
        if (!d.vesselsOwned.includes(s.vessel)) d.vesselsOwned.push(s.vessel);
        d.upgrades = [...allUpgrades];
        d.crew = [...s.crew];
        const a = performance.now();
        g.rebuildShip();
        const rebuildMs = r1(performance.now() - a);
        for (let k = 0; k < 40 && !(hasModel(VESSEL_FILE[s.vessel]) && hasModel('tb_gear_kit')); k++) await wait(250);
        await settleMs(1000);
        const r = resources();
        rows.push({ round, vessel: s.vessel, rebuildMs, geometries: r.geometries, textures: r.textures, programs: r.programs });
      }
    // round 1 may still be loading models; from round 2 a leak-free build holds the same counts at each vessel
    const at = (round: number, vessel: string) => rows.find((r) => r.round === round && r.vessel === vessel);
    const flat = STOPS.every((s) => {
      const a = at(2, s.vessel), b = at(3, s.vessel);
      return !!a && !!b && a.geometries === b.geometries && a.textures === b.textures && a.programs === b.programs;
    });
    pin = null;
    return { plateau: flat ? 'PLATEAU: rounds 2 and 3 hold the same geometry, texture and program counts at every vessel' : 'NO PLATEAU: counts still change between rounds 2 and 3', rows };
  };

  // ── the run ────────────────────────────────────────────────────────────────────────────────────────────────────
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  // The display's own refresh interval: frame intervals with nothing drawn (the GPU idle), so a slow scene cannot pose
  // as the refresh. The fastest frames of a loaded window (frameMs.p5) are not this: when every frame misses, they are
  // slow frames.
  const idleRefresh = async () => {
    held = true;
    const dts: number[] = [];
    let last = await nextFrame();
    for (let k = 0; k < 90; k++) {
      const now = await nextFrame();
      dts.push(now - last);
      last = now;
    }
    held = false;
    return r2(q(dts, 0.5));
  };
  const displayRefreshMs = mode === 'cold' ? null : await idleRefresh();
  const device = {
    when: new Date().toISOString(),
    ua: navigator.userAgent,
    viewport: `${innerWidth}×${innerHeight} @${devicePixelRatio}x`,
    framebuffer: `${gl.drawingBufferWidth}×${gl.drawingBufferHeight} @${g.renderer.getPixelRatio()}x, MSAA ${gl.getContextAttributes()?.antialias ? 'on' : 'off'}`,
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    gpuTimerQueries: gl.getExtension('EXT_disjoint_timer_query_webgl2') ? 'available (not used)' : 'unavailable',
    screenWakeLock: wakeLock,
    cast: new URLSearchParams(location.search).get('cast') ?? 'default',
    ...(displayRefreshMs === null
      ? {}
      : {
          displayRefreshMs,
          displayRefreshNote:
            Math.abs(displayRefreshMs - 1000 / 60) <= 1.5
              ? 'about 60 Hz: onTimePct’s 20.8 ms basis matches this display'
              : `this display delivers a frame every ${displayRefreshMs} ms with nothing drawn, not 60 Hz: onTimePct stays on its 60 Hz basis (the §7 gate), so read it with that in mind`,
        }),
  };
  const notes = {
    primary: 'Primary metrics: actualAvgFps (delivered) and the frame-time percentiles. onTimePct, farFromMedianPct and medianDerivedFps are secondary.',
    fps: 'actualAvgFps = frames ÷ seconds in the window (what was delivered, every hitch included). medianDerivedFps = 1000 ÷ the median frame time (the typical frame; hitches do not move it). They differ when frame times are uneven.',
    refresh: 'device.displayRefreshMs = the median frame interval with nothing drawn: the display’s refresh as the browser paces animation frames. frameMs.p5 = the fastest 5% of frames in a window; it equals the refresh only when some frames are on time, and is a slow frame when none are.',
    onTime: `onTimePct = the share of frames ≤ ${ON_TIME_MS} ms (1.25 × a 60 Hz refresh): the §7 acceptance gate. A 60 Hz criterion, not a measurement of the display.`,
    farFromMedian: 'farFromMedianPct = the share of frames more than 4 ms from the window’s median frame time (previously pacingOffPct). It is dispersion, not display pacing: when frames alternate between one and two refreshes it counts that quantisation, and it can fall when a path gets slower and every frame misses alike.',
    abba: 'A-B-B-A cancels a linear drift across a block (A1→A2), not a nonlinear one such as a clock step part-way through. A difference smaller than the block’s own A1→A2 drift is inconclusive. Nothing here confirms or rules out thermal throttling.',
    control: 'A is the shipped rendering path: the shipped sea and sky materials, and lit materials compiled without the point-light switch (the same GLSL as shipped after preprocessing). B adds only the optimization named.',
    hitches: `hitch = a frame over ${HITCH_MS} ms (3+ refreshes missed at 60 Hz). hitches.perMinute counts slow frames per minute; hitches.pctOfFrames (hitchPct) is their share of all frames. When most frames are slow, a faster path delivers more frames and so more slow frames per minute: judge that case by hitchPct and the P95.`,
    gpuTime: 'GPU timer queries are not exposed by Safari; frame times and CPU times are what can be measured here.',
    ...(mode === 'b3'
      ? {}
      : {
          abc: `A = shipped, B = ocean alone, C = all three. Per scene, six blocks of three adjacent ${ABC_PLAN[1].ms! / 1000} s windows in the six orders of A, B and C (each first, second and third twice; each directly after each other twice). Every comparison is paired inside a block, so slow drift cancels within it. A window that linked a shader program or ran a lit material on the wrong lights variant is invalid: every comparison is warmed.`,
          abcRule: `BETTER = delivered fps higher in all 6 blocks and P95 no worse in any (two-sided sign test p = 0.031); WORSE mirrors it; anything else is NO PROVEN DIFFERENCE. Stars and lights are worth keeping only if C beats B by that rule with a median gain of at least ${MEANINGFUL_PCT}% delivered fps. Midnight is the control: stars and lights skip almost nothing there, so C against B should show no difference.`,
          cold: 'Cold starts: a fresh page per load, starting on the configuration as production would ship it (A loads with no ?opt= at all). One priming load (not scored) fills the HTTP cache, then A B C C B A. blockedInCompileMs = time the page was blocked inside compileShader, linkProgram and getProgramParameter; inFramesThatLinkedMs = the length of every frame that linked a program. If the browser keeps compiled shaders across reloads, a configuration’s second load is cheaper than its first: firstVsRepeat shows it. The priming load runs A, so any such cache favours A: B and C’s costs are, if anything, overstated. framesOver50ms is a count in fixed-length windows: a faster path that is still slow delivers more frames and so more slow ones; judge compile cost by blockedInCompileMs, inFramesThatLinkedMs and programsLinked.',
        }),
  };
  const results: Record<string, unknown> = {};
  let state: 'running' | 'complete' | 'stopped' = 'running';
  const stopped = () => state === 'stopped'; // (STOP sets it from a click, between awaits)
  let current = '';
  let currentTest = '';
  const abcSummary = () => {
    const ids = ABC_PLAN.filter((t) => t.kind === 'abc');
    if (!ids.every((t) => results[t.id])) return { recommendation: 'INCOMPLETE: not every scene ran' };
    const scenes = Object.fromEntries(ids.map((t) => [t.scene!, results[t.id] as ReturnType<typeof judgeScene>]));
    const brief = (x: { verdict: string; medianFpsPct: number; medianP95Ms: number; fpsUp: number; blocks: number }) => `${x.verdict}: median ${x.medianFpsPct > 0 ? '+' : ''}${x.medianFpsPct}% fps, P95 ${x.medianP95Ms > 0 ? '+' : ''}${x.medianP95Ms} ms, faster in ${x.fpsUp}/${x.blocks} blocks`;
    return {
      recommendation: recommend(scenes, 'night'),
      perScene: Object.fromEntries(Object.entries(scenes).map(([k, s]) => [k, { oceanVsShipped: brief(s.oceanVsShipped), allVsShipped: brief(s.allVsShipped), allVsOcean: brief(s.allVsOcean), increment: s.incrementOfStarsAndLights, drift: s.drift }])),
    };
  };
  const exportAll = () => ({
    kind: mode === 'b3' ? 'd10-b3-ab' : 'd10-abc',
    status: state === 'complete' ? 'COMPLETE: every test ran' : stopped() ? `INCOMPLETE: stopped by hand during ${currentTest || 'the wrap-up'}` : `INCOMPLETE: still running ("${current}")`,
    device,
    notes,
    ...(mode === 'b3' ? {} : { summary: abcSummary() }),
    tests: PLAN.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.id in results ? ((results[t.id] as { valid?: boolean }).valid === false ? 'COMPLETE BUT INVALID (see the windows marked invalid)' : 'COMPLETE') : t.id === currentTest ? (stopped() ? 'INCOMPLETE: stopped part-way' : 'INCOMPLETE: in progress') : 'NOT RUN',
      result: results[t.id] ?? null,
    })),
    ...(mode === 'b3' ? { earlyVsLate: earlyVsLate() } : { coldStarts: 'NOT RUN YET: the cold-start reloads follow this page' }),
    previousInterruptedRun: previous && previous.status && !String(previous.status).startsWith('COMPLETE') ? 'present (use COPY PREVIOUS RUN)' : 'none',
  });
  function earlyVsLate() {
    const e = results['abba-all-early'] as { compare: Record<string, { A: number; B: number; delta: number }> } | undefined;
    const l = results['abba-all-late'] as { compare: Record<string, { A: number; B: number; delta: number }> } | undefined;
    if (!e || !l) return 'NOT AVAILABLE: needs both the early and the late all-three blocks';
    return Object.fromEntries(
      ['actualAvgFps', 'medianDerivedFps', 'p95', 'onTimePct', 'hitchesPerMin', 'hitchPct', 'cpuP50'].map((k) => [k, { shippedEarly: e.compare[k].A, shippedLate: l.compare[k].A, optimizedEarly: e.compare[k].B, optimizedLate: l.compare[k].B, gainEarly: e.compare[k].delta, gainLate: l.compare[k].delta }])
    );
  }
  // the export a COPY hands over: this page's own, or on a cold-start page everything carried so far plus this load
  let exportNow: () => unknown = exportAll;
  const copyBtn = btn('COPY ALL RESULTS', '#E5C65E', () => {
    const json = JSON.stringify(exportNow());
    const fallback = () => {
      // clipboard refused: show the JSON selected, to copy by hand
      const ta = document.createElement('textarea');
      ta.value = json;
      ta.style.cssText = 'width:100%;height:30vh;font:10px ui-monospace,monospace';
      text.before(ta);
      ta.select();
      copyBtn.textContent = 'COPY FAILED: the results are selected below';
    };
    if (!navigator.clipboard) return fallback();
    navigator.clipboard.writeText(json).then(() => (copyBtn.textContent = /^COMPLETE/.test(String((exportNow() as { status?: string }).status)) ? 'COPIED (complete)' : 'COPIED (incomplete: marked inside)'), fallback);
  });
  btn('DOWNLOAD JSON', '#cfd8dc', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(exportNow(), null, 1)], { type: 'application/json' }));
    a.download = `scraptide-d10-${mode === 'b3' ? 'b3' : 'abc'}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
  const stopBtn = btn('STOP', '#9aa7ad', () => {
    state = 'stopped';
    stopBtn.disabled = true;
  });
  if (previous && previous.status && !String(previous.status).startsWith('COMPLETE'))
    btn('COPY PREVIOUS RUN (interrupted)', '#7fd3dc', () => navigator.clipboard?.writeText(JSON.stringify(previous)));
  const lines: string[] = [];
  const heading = mode === 'b3' ? 'SCRAP TIDE D10 B3: shipped (A) vs optimized (B)' : 'SCRAP TIDE D10 §20: A shipped · B ocean · C all three';
  const minutes = mode === 'b3' ? 'About 15 minutes.' : 'About 9 minutes here, then 7 reloads (about 5 minutes) on their own.';
  function status(s: string) {
    current = s;
    say(`${heading}\nNow: ${s}\nKeep the phone still, plugged in or not but the same every run, screen on. ${minutes}\n${device.framebuffer} · ${device.gpu} · wake lock ${wakeLock}${displayRefreshMs === null ? '' : ` · display ${displayRefreshMs} ms`}\n\n${lines.join('\n')}`);
  }
  const fmt = (t: Test, r: Record<string, unknown>) => {
    if (t.kind === 'visual') return `${t.id}: ${Object.entries(r.verdict as Record<string, string>).map(([k, v]) => `${k} ${v.split(':')[0]}`).join(' · ')}`;
    if (t.kind === 'resources') return `${t.id}: ${String(r.plateau).split(':')[0]}`;
    if (t.kind === 'abc') {
      const j = r as unknown as ReturnType<typeof judgeScene>;
      const one = (x: ReturnType<typeof judgeScene>['allVsOcean']) => `${x.medianFpsPct > 0 ? '+' : ''}${x.medianFpsPct}% ${x.verdict === 'NO PROVEN DIFFERENCE' ? 'n.s.' : x.verdict}`;
      return `${t.id}: B/A ${one(j.oceanVsShipped)} · C/A ${one(j.allVsShipped)} · C/B ${one(j.allVsOcean)}`;
    }
    if (t.kind !== 'abba') return `${t.id}: done`;
    const c = (r as { compare: Record<string, { A: number; B: number; reads: string }> }).compare;
    return `${t.id}: avg ${c.actualAvgFps.A}→${c.actualAvgFps.B} · med ${c.medianDerivedFps.A}→${c.medianDerivedFps.B} · p95 ${c.p95.A}→${c.p95.B} ms · hitches ${c.hitchPct.A}→${c.hitchPct.B}% of frames · ${String(r.decision).split(':')[0]}`;
  };

  if (mode === 'cold') return coldStart();

  for (const t of PLAN) {
    if (stopped()) break;
    currentTest = t.id;
    status(t.title);
    const r = t.kind === 'warmup' ? await warmup() : t.kind === 'visual' ? await visual() : t.kind === 'lights' ? await lightsTransition(t) : t.kind === 'resources' ? await resourcesTest() : t.kind === 'abc' ? await abc(t) : await abba(t);
    if (stopped() || !r) break; // a test cut short by STOP is reported as interrupted, not as a result
    results[t.id] = r;
    lines.push(fmt(t, r as Record<string, unknown>));
    if (mode === 'b3') keep.set(exportAll());
  }
  if (!stopped()) {
    state = 'complete';
    currentTest = '';
  }
  pin = null;
  held = false;
  configure('shipped');
  stopBtn.remove();
  (window as unknown as { __perf: unknown }).__perf = exportAll();
  if (mode === 'b3') {
    keep.set(exportAll());
    status(state === 'complete' ? 'done: tap COPY ALL RESULTS' : 'stopped: tap COPY ALL RESULTS (incomplete tests are marked)');
    return exportAll();
  }
  // §20: the warm part is done; the cold starts follow on fresh pages, carrying these results with them
  if (state !== 'complete') {
    status('stopped: tap COPY ALL RESULTS (incomplete tests are marked; the cold starts were not run)');
    return exportAll();
  }
  const carried = keep.set({ warm: exportAll(), cold: [] });
  if (!carried) {
    status('Warm part done. This browser cannot carry results across a reload: tap COPY ALL RESULTS now. The cold starts were not run.');
    return exportAll();
  }
  let go = true;
  btn('SKIP THE COLD STARTS', '#9aa7ad', () => {
    go = false;
    status('Warm part done; cold starts skipped: tap COPY ALL RESULTS');
  });
  for (let k = 5; k > 0 && go; k--) {
    status(`Warm part done. Cold starts next: ${COLD_STEPS.length} reloads, about 5 minutes, no taps needed. Starting in ${k} s…`);
    await wait(1000);
  }
  if (go) location.assign(coldUrl(0));
  return exportAll();

  // ── a cold start: this page loaded fresh on one configuration (§20) ────────────────────────────────────────────
  async function coldStart() {
    const step = Number(new URLSearchParams(location.search).get('step') ?? 0);
    const plan = COLD_STEPS[step] ?? COLD_STEPS[0];
    const carried = (keep.get() as { warm?: unknown; cold?: unknown[] } | null) ?? { warm: 'NOT CARRIED: this page was opened without the warm part, or the browser lost it', cold: [] };
    const rows = (carried.cold ?? []) as ColdRow[];
    const playAt = performance.now();
    const m = meter!;
    const init = m.marks.init ?? { at: NaN, links: NaN, syncMs: NaN };
    const bootFrames = m.frames.filter((f) => f[0] <= playAt);
    const linking = bootFrames.filter((f) => f[2] > 0);
    const row: ColdRow = {
      step,
      cond: plan.cond,
      config: COND[plan.cond],
      opt: plan.opt ?? '(none: the production path)',
      scored: plan.scored,
      valid: true,
      navToInitMs: r1(init.at),
      navToPlayMs: r1(playAt),
      atInit: { programsLinked: init.links, blockedInCompileMs: r1(init.syncMs) },
      untilPlay: { frames: bootFrames.length, worstFrameMs: bootFrames.length ? Math.max(...bootFrames.map((f) => f[1])) : 0, framesOver50ms: bootFrames.filter((f) => f[1] > HITCH_MS).length, programsLinked: m.links, blockedInCompileMs: r1(m.syncMs), inFramesThatLinkedMs: r1(linking.reduce((a, f) => a + f[1], 0)) },
      windows: [],
      totals: { programsLinked: 0, blockedInCompileMs: 0, inFramesThatLinkedMs: 0, worstFrameMs: 0, framesOver50ms: 0, programs: null },
    };
    const all = (): ColdRow[] => [...rows, row];
    exportNow = () => ({ kind: 'd10-abc', status: `INCOMPLETE: cold start ${step}/${COLD_STEPS.length - 1} in progress`, warm: carried.warm, coldStarts: { notes: notes.cold, rows: all(), summary: coldSummary(all()) } });
    say(`${heading}\nCold start ${step}/${COLD_STEPS.length - 1}${plan.scored ? '' : ' (priming: not scored)'}: ${plan.cond} ${COND[plan.cond]}. Hands off: the page reloads on its own.`);
    const win = (w: Win) => ({ label: w.label, valid: w.valid, frames: w.frames, worstFrameMs: w.frameMs.max, framesOver50ms: w.hitches.over50ms, programsLinked: w.shaderPrograms.linked, blockedInCompileMs: w.shaderPrograms.blockedInCompileMs ?? 0, inFramesThatLinkedMs: w.shaderPrograms.inFramesThatLinkedMs, assetLoads: w.resources.assetLoads });
    row.windows.push(win(await measure('first 4 s of play', 4000)));
    for (const k of ['storm', 'raiders', 'night'] as const) {
      if (stopped()) break;
      const going = goTo(SCENES[k], false); // measured from the moment the scene is set: its first frames are the point
      row.windows.push(win(await measure(`first visit: ${SCENES[k].id}`, 6000)));
      await going;
    }
    pin = null;
    row.valid = row.windows.every((w) => w.valid) && row.windows.length === 4;
    const w = row.windows;
    row.totals = {
      programsLinked: m.links,
      blockedInCompileMs: r1(m.syncMs),
      inFramesThatLinkedMs: r1(row.untilPlay.inFramesThatLinkedMs + w.reduce((a, x) => a + x.inFramesThatLinkedMs, 0)),
      worstFrameMs: Math.max(row.untilPlay.worstFrameMs, ...w.map((x) => x.worstFrameMs)),
      framesOver50ms: row.untilPlay.framesOver50ms + w.reduce((a, x) => a + x.framesOver50ms, 0),
      programs: g.renderer.info.programs?.length ?? null,
    };
    const last = step >= COLD_STEPS.length - 1;
    const result = (status: string) => ({ kind: 'd10-abc', status, warm: carried.warm, coldStarts: { notes: notes.cold, rows: all(), summary: coldSummary(all()) } });
    let done = result(`IN PROGRESS: cold start ${step} of ${COLD_STEPS.length - 1} done; the next load follows`);
    exportNow = () => done;
    const carriedOn = !last && !stopped() && keep.set({ warm: carried.warm, cold: all() });
    if (carriedOn) {
      say(`${heading}\nCold start ${step}/${COLD_STEPS.length - 1} done. Next load in 2 s…`);
      await wait(2000);
      if (!stopped()) {
        location.assign(coldUrl(step + 1));
        return done;
      }
    }
    done = result(last && !stopped() ? 'COMPLETE: the warm part and every cold start ran' : stopped() ? `INCOMPLETE: stopped by hand at cold start ${step}` : `INCOMPLETE: the results could not be carried past cold start ${step}`);
    (window as unknown as { __perf: unknown }).__perf = done;
    keep.set({ warm: carried.warm, cold: all() });
    stopBtn.remove();
    const s = done.coldStarts.summary;
    say(`${heading}\n${last && !stopped() ? 'Done: tap COPY ALL RESULTS (everything, warm part included).' : 'Stopped: tap COPY ALL RESULTS (what ran is inside).'}\n\nCold starts, mean of two loads each:\n${(['A', 'B', 'C'] as Cond[]).map((c) => `${c} ${COND[c]}: ${JSON.stringify(s.byCond[c]?.mean ?? 'not run')}`).join('\n')}`);
    return done;
  }
}

/** The URL of cold start `step`: this page's parameters, the step, and the configuration the page starts on. */
function coldUrl(step: number) {
  const u = new URL(location.href);
  u.searchParams.set('phase', 'cold');
  u.searchParams.set('step', String(step));
  const opt = COLD_STEPS[step].opt;
  if (opt) u.searchParams.set('opt', opt);
  else u.searchParams.delete('opt');
  return u.toString();
}
