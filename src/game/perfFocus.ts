// D10 focused diagnostic (docs/perf/D10.md §9): `?dev=perf&diag=2`. Answers one question the first diagnostic could
// not: is the sustained slow-down thermal or browser behaviour (time), the scene changes the tour makes (transitions and
// what they leave behind), or pixel work (resolution)? Three parts in one run, then an optional "hot reload" re-check on
// a fresh page. Development only, loaded on that link alone, a sandbox visit: nothing saved. The baseline tour
// (perfRun.ts) and the first diagnostic (perfDiag.ts, diag=1) are unchanged.
import { hasModel, loadReport } from '../world/assets';
import { PERF_TOUR } from './perfRun';

interface Window {
  part: 'sustained' | 'transitions' | 'pixelRatio' | 'hotReload';
  stop: string;
  pixelRatio?: number;
  ms: number;
  label: string;
}

const ON_TIME_MS = 20.8; // 1.25 × a 60 Hz refresh: no missed refresh
const DPR_BARGE = [2, 1.5, 1.25, 1.75, 2]; // counterbalanced, 2.0 at both ends
const DPR_STORM = [2, 1.25, 1.75, 1.5, 2];

/** Part 1: one scene, no transitions, 60 s. Part 2: scene changes with interleaved barge controls. Part 3: resolution. */
export const FOCUS_PLAN: Window[] = [
  ...[1, 2, 3, 4, 5, 6].map((k) => ({ part: 'sustained' as const, stop: 'barge', ms: 10000, label: `sustained barge ${k * 10 - 10}-${k * 10}s` })),
  ...['ironwake', 'barge', 'raiders', 'barge', 'storm', 'barge', 'ironwake', 'barge'].map((s, i) => ({ part: 'transitions' as const, stop: s, ms: 5000, label: `transition ${i + 1}: ${s}` })),
  ...DPR_BARGE.map((r) => ({ part: 'pixelRatio' as const, stop: 'barge', pixelRatio: r, ms: 4000, label: `barge @${r}x` })),
  ...DPR_STORM.map((r) => ({ part: 'pixelRatio' as const, stop: 'storm', pixelRatio: r, ms: 4000, label: `storm @${r}x` })),
];
/** On a fresh page, straight after the main run, while the phone is still warm. */
export const HOT_PLAN: Window[] = [1, 2].map((k) => ({ part: 'hotReload' as const, stop: 'barge', ms: 10000, label: `hot reload barge ${k * 10 - 10}-${k * 10}s` }));

// carries the main run's rows across the reload, never the save: sessionStorage, and the tab's window.name as a fallback
// (it survives a same-tab navigation even where storage is blocked)
const KEY = 'scraptide.d10.focus';
const VESSEL_FILE = { dinghy: 'tb_patchwork_skiff', sloop: 'tb_scrap_trimaran', brig: 'tb_salt_barge', ironwake: 'tb_ironwake' } as const;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise<number>((r) => requestAnimationFrame(r));
const settle = async (ms: number, frames: number) => {
  const until = performance.now() + ms;
  for (let k = 0; k < frames || performance.now() < until; k++) await nextFrame();
};
const q = (xs: number[], p: number) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
};
const r1 = (x: number) => Math.round(x * 10) / 10;
const store = {
  get(): unknown {
    let v: unknown = null;
    try {
      v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    } catch {
      /* fall through to window.name */
    }
    if (!v && window.name.startsWith(`${KEY}:`)) {
      try {
        v = JSON.parse(window.name.slice(KEY.length + 1));
      } catch {
        /* nothing carried */
      }
    }
    if (window.name.startsWith(`${KEY}:`)) window.name = '';
    return v;
  },
  set(v: unknown) {
    const json = JSON.stringify(v);
    let ok = false;
    try {
      sessionStorage.setItem(KEY, json);
      ok = true;
    } catch {
      /* try window.name */
    }
    try {
      window.name = `${KEY}:${json}`;
      ok = true;
    } catch {
      /* neither */
    }
    return ok;
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function runFocusTour(g: any, allUpgrades: string[], phase: 'main' | 'hot') {
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99;background:rgba(8,28,38,.93);color:#eee5cf;font:11px/1.35 ui-monospace,Menlo,monospace;padding:10px 12px;border-radius:8px;max-height:84vh;overflow:auto;white-space:pre';
  document.body.append(panel);
  const say = (t: string) => (panel.textContent = t);
  g.ui.queueReveal = () => {};
  document.querySelectorAll<HTMLElement>('.reveal .r-ok').forEach((b) => b.click());
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
  g.flip.pinned = true;
  g.flip.quality = 'high';
  const nativeRatio = g.renderer.getPixelRatio();
  const gl = g.renderer.getContext() as WebGL2RenderingContext;

  // GPU time, where the browser supports timer queries (Safari does not expose them): reported as unavailable otherwise
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  const pending: WebGLQuery[] = [];
  let gpuDone: number[] = [];
  // measured CPU per frame (update + render submission), and every draw the GPU receives (shadow pass included:
  // three.js resets renderer.info after its shadow pass, so info.render.calls never counted those)
  let cpuFrame = 0, drawsFrame = 0;
  const upd = g.update.bind(g);
  g.update = (dt: number) => {
    const a = performance.now();
    upd(dt);
    cpuFrame += performance.now() - a;
  };
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
    const f = (gl[n] as (...a: unknown[]) => void).bind(gl);
    (gl as unknown as Record<string, unknown>)[n] = (...a: unknown[]) => {
      drawsFrame++;
      return f(...a);
    };
  }
  const rnd = g.renderer.render.bind(g.renderer);
  g.renderer.render = (s: unknown, c: unknown) => {
    let qy: WebGLQuery | null = null;
    if (timer) {
      qy = gl.createQuery();
      if (qy) gl.beginQuery(timer.TIME_ELAPSED_EXT, qy);
    }
    const a = performance.now();
    rnd(s, c);
    cpuFrame += performance.now() - a;
    if (timer && qy) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      pending.push(qy);
    }
    // collect finished GPU timings (they arrive a few frames late)
    while (timer && pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const done = pending.shift()!;
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) gpuDone.push(Number(gl.getQueryParameter(done, gl.QUERY_RESULT)) / 1e6);
      gl.deleteQuery(done);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let pin: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let frozen: [any, { x: number; z: number; heading: number; speed: number }][] = [];
  const hold = () => {
    if (pin) {
      const s = pin;
      g.atmo.time = s.tod ?? 0.5;
      g.atmo.storm = g.atmo.squall = s.storm ?? 0;
      g.store.data.hull = g.store.stats.hullMax;
      g.ui.joy.x = g.ui.joy.y = 0;
      for (const r of g.raiders.list) if (r.state === 'chase') Object.assign(r, { state: 'patrol', timer: 99 });
      for (const [r, p] of frozen) Object.assign(r, p);
      g.mode = 'sail';
      Object.assign(g.boat, { docked: false, anchored: false, x: s.sea.x, z: s.sea.z, heading: s.sea.h, speed: 0 });
      g.camYaw = s.sea.h;
      g.zoom = s.sea.zoom ?? 1;
    }
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);

  const setRatio = (r: number) => {
    if (Math.abs(g.renderer.getPixelRatio() - r) < 1e-3) return;
    g.renderer.setPixelRatio(r);
    g.resize(); // the game's own resize: same canvas size, new drawing buffer
  };
  const resources = () => {
    const info = g.renderer.info;
    let objs = 0, meshes = 0, lights = 0;
    g.scene.traverse((o: { isMesh?: boolean; isLight?: boolean }) => {
      objs++;
      if (o.isMesh) meshes++;
      if (o.isLight) lights++;
    });
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return { sceneObjects: objs, meshes, lights, sceneChildren: g.scene.children.length, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? null, jsHeapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : 'unavailable', assetLoads: loadReport.length };
  };

  const plan = phase === 'hot' ? HOT_PLAN : FOCUS_PLAN;
  const rows: Record<string, unknown>[] = [];
  const t0 = performance.now();
  for (let i = 0; i < plan.length; i++) {
    const w = plan[i];
    const s = PERF_TOUR.find((x) => x.id === w.stop)!;
    say(`SCRAP TIDE D10 focused diagnostic${phase === 'hot' ? ' (hot reload)' : ''}\n${i + 1}/${plan.length}: ${w.label}…\nKeep the phone still and the screen on.\n\n${rows.map(line).join('\n')}`);
    const d = g.store.data;
    const upgrades = s.fitted ? allUpgrades : [];
    const change = d.vessel !== s.vessel || d.crew.join() !== s.crew.join() || d.upgrades.length !== upgrades.length;
    const newScene = i === 0 || plan[i - 1].stop !== w.stop;
    if (change) {
      d.vessel = s.vessel;
      if (!d.vesselsOwned.includes(s.vessel)) d.vesselsOwned.push(s.vessel);
      d.upgrades = [...upgrades];
      d.crew = [...s.crew];
      g.rebuildShip();
    }
    pin = s;
    for (let k = 0; k < 80 && !(hasModel(VESSEL_FILE[s.vessel]) && (!s.fitted || hasModel('tb_gear_kit'))); k++) await wait(250);
    setRatio(w.pixelRatio ?? nativeRatio);
    if (newScene) {
      frozen = [];
      await settle(3000, 30);
      frozen = g.raiders.list.map((r: { x: number; z: number; heading: number; speed: number }) => [r, { x: r.x, z: r.z, heading: r.heading, speed: r.speed }]);
    } else await settle(w.part === 'pixelRatio' ? 1000 : 0, w.part === 'pixelRatio' ? 10 : 0);
    const dts: number[] = [], cpus: number[] = [], draws: number[] = [];
    const longs: Record<string, number>[] = [];
    gpuDone = [];
    let last = await nextFrame();
    cpuFrame = drawsFrame = 0;
    const end = last + w.ms;
    while (last < end) {
      const now = await nextFrame();
      const dt = now - last;
      dts.push(dt);
      cpus.push(cpuFrame);
      draws.push(drawsFrame);
      if (dt > 25 && longs.length < 6) longs.push({ at: r1((now - t0) / 1000), dt: r1(dt), cpu: r1(cpuFrame) });
      cpuFrame = drawsFrame = 0;
      last = now;
    }
    const n = Math.max(1, dts.length);
    rows.push({
      part: w.part,
      label: w.label,
      stop: w.stop,
      startedAtS: r1((end - w.ms - t0) / 1000),
      sceneChange: change,
      frames: dts.length,
      fps: Math.round(1000 / q(dts, 0.5)),
      onTimePct: Math.round((dts.filter((x) => x <= ON_TIME_MS).length / n) * 100),
      frame: { p50: r1(q(dts, 0.5)), p95: r1(q(dts, 0.95)), p99: r1(q(dts, 0.99)), max: r1(Math.max(...dts)) },
      cpu: { p50: r1(q(cpus, 0.5)), p95: r1(q(cpus, 0.95)), p99: r1(q(cpus, 0.99)) },
      gpu: timer ? (gpuDone.length ? { p50: r1(q(gpuDone, 0.5)), p95: r1(q(gpuDone, 0.95)), samples: gpuDone.length } : 'no samples') : 'unavailable',
      drawsAllPasses: Math.round(draws.reduce((a, b) => a + b, 0) / n),
      framebuffer: { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, pixelRatio: g.renderer.getPixelRatio(), msaa: gl.getContextAttributes()?.antialias ?? null },
      effects: { quality: g.flip.quality, locked: g.flip.pinned, shadowMap: g.renderer.shadowMap.enabled, storm: s.storm ?? 0 },
      resources: resources(),
      longFrames: longs,
    });
  }
  pin = null;
  setRatio(nativeRatio);
  function line(r: Record<string, unknown>) {
    const f = r.frame as { p95: number }, c = r.cpu as { p95: number };
    return `${String(r.fps).padStart(3)}fps ${String(r.onTimePct).padStart(3)}% p95 ${String(Math.round(f.p95)).padStart(3)} cpu95 ${String(c.p95).padStart(4)}  ${r.label}`;
  }
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const device = {
    when: new Date().toISOString(),
    ua: navigator.userAgent,
    viewport: `${innerWidth}×${innerHeight} @${devicePixelRatio}x`,
    nativeRenderPixelRatio: nativeRatio,
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    gpuTimerQueries: timer ? 'available' : 'unavailable',
    cast: new URLSearchParams(location.search).get('cast') ?? 'default',
    onTimeMs: ON_TIME_MS,
  };
  const prev = phase === 'hot' ? (store.get() as { device: unknown; rows: unknown[] } | null) : null;
  // the copy always says what is missing, so a result without step 2 can never pass for a complete one
  const out =
    phase === 'hot'
      ? { kind: 'd10-focus', main: prev ?? 'NOT CARRIED OVER: copy the first page\u2019s results separately', hot: { device, rows } }
      : { kind: 'd10-focus', main: { device, rows }, hot: 'NOT RUN: this copy is the main run only. Tap STEP 2, then copy from the second page (it carries both)' };
  const saved = phase === 'main' ? store.set(out.main) : false;
  const all = phase === 'hot' && prev ? [...(prev.rows as Record<string, unknown>[]), ...rows] : rows;
  say(`SCRAP TIDE D10 focused diagnostic: ${phase === 'hot' ? 'done' : 'main run done'}\n${device.viewport} · ${device.gpu} · GPU timers ${device.gpuTimerQueries}\nfps · on-time % · p95 frame ms · p95 CPU ms · window\n\n${all.map(line).join('\n')}\n`);
  const btn = (text: string, bg: string, on: () => void) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.style.cssText = `display:block;margin:0 0 8px;padding:10px 14px;border:0;border-radius:6px;background:${bg};color:#10202a;font:600 14px system-ui`;
    b.onclick = on;
    return b;
  };
  const label = phase === 'main' ? 'COPY MAIN RUN ONLY (step 2 not run)' : prev ? 'COPY RESULTS (both runs)' : 'COPY RESULTS (step 2 only: copy the first page too)';
  const copy = btn(label, phase === 'main' ? '#9aa7ad' : '#E5C65E', () => navigator.clipboard?.writeText(JSON.stringify(out)).then(() => (copy.textContent = 'COPIED'), () => (copy.textContent = 'COPY FAILED: screenshot this instead')));
  panel.prepend(copy);
  if (phase === 'main') {
    // always offered: if the results could not be stored for the next page, say so instead of hiding the step
    const u = new URL(location.href);
    u.searchParams.set('phase', 'hot');
    const text = saved ? 'STEP 2: RELOAD AND RE-CHECK (tap now, while warm)' : 'STEP 2 (copy first: this browser could not carry the results over)';
    panel.prepend(btn(text, '#7fd3dc', () => location.assign(u.toString())));
  }
  (window as unknown as { __perf: unknown }).__perf = out;
  return out;
}
