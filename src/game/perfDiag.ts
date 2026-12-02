// The D10 diagnostic tour (docs/perf/D10.md): `?dev=perf&diag=1`. The baseline tour (perfRun.ts) is unchanged; this one
// reuses its stops (same vessels, crew, upgrades, places and cameras), so its base rows compare directly with the
// recorded baseline. Per frame it records the interval between frames and the JavaScript time the frame took (update
// plus render submission: measured CPU), and runs controlled ablations one variable at a time, restoring the baseline
// between them, to attribute what the CPU time does not explain (inferred GPU cost). Development only: loaded on that
// link alone, a sandbox visit, nothing saved.
import { hasModel, loadReport } from '../world/assets';
import { PERF_TOUR } from './perfRun';

type Ablation =
  | 'base'
  | 'sails_hidden' // the vessel's alpha-tested sails not drawn (their GPU cost, all passes)
  | 'sails_unblended' // the same sails drawn as cut-outs without blending (transparent off, alphaTest kept)
  | 'shadow_pass_off' // the shadow map not re-rendered (last one kept: no shader changes, receivers still sample it)
  | 'crew_hidden' // the deck crew not drawn
  | 'raiders_hidden' // raiders and their runners not drawn; their AI and poses still run
  | 'raiders_paused' // raiders drawn, their AI, poses and mixers not run
  | 'rain_off' // the rain sheets and rain streaks not drawn
  | 'storm_decks_off' // the storm clouds not drawn
  | 'stormwall_off'; // the Stormwall's ring of blended cloud columns not drawn

interface Step {
  stop: string;
  ablation: Ablation;
  label: string;
  ms?: number;
}

const ON_TIME_MS = 20.8; // 1.25 × a 60 Hz refresh: a frame that did not miss a refresh
const SETTLE_MS = 1500;
const SAMPLE_MS = 5000;

/** Barge first and last (thermal control); every original stop at its base; the three slow scenes with ablations. */
export const DIAG_PLAN: Step[] = [
  { stop: 'barge', ablation: 'base', label: 'barge (control, start)' },
  { stop: 'skiff', ablation: 'base', label: 'skiff' },
  { stop: 'trimaran', ablation: 'base', label: 'trimaran' },
  ...(['base', 'sails_hidden', 'sails_unblended', 'shadow_pass_off', 'crew_hidden', 'base'] as Ablation[]).map((a, i) => ({ stop: 'ironwake', ablation: a, label: `ironwake ${i === 5 ? 'base again' : a}` })),
  { stop: 'ironwake_wide', ablation: 'base', label: 'ironwake wide' },
  { stop: 'driftholm_foot', ablation: 'base', label: 'driftholm on foot', ms: 8000 },
  { stop: 'turtle_foot', ablation: 'base', label: 'turtle atoll on foot', ms: 8000 },
  ...(['base', 'raiders_hidden', 'raiders_paused', 'stormwall_off', 'shadow_pass_off', 'base'] as Ablation[]).map((a, i, all) => ({ stop: 'raiders', ablation: a, label: `raiders ${i === all.length - 1 ? 'base again' : a}` })),
  ...(['base', 'rain_off', 'storm_decks_off', 'stormwall_off', 'sails_hidden', 'shadow_pass_off', 'base'] as Ablation[]).map((a, i, all) => ({ stop: 'storm', ablation: a, label: `storm ${i === all.length - 1 ? 'base again' : a}` })),
  { stop: 'barge', ablation: 'base', label: 'barge (control, end)' },
];

const VESSEL_FILE = { dinghy: 'tb_patchwork_skiff', sloop: 'tb_scrap_trimaran', brig: 'tb_salt_barge', ironwake: 'tb_ironwake' } as const;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise<number>((r) => requestAnimationFrame(r));
/** At least `ms` and at least `frames` rendered frames: on a phone the time governs, on a slow renderer the frames. */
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function runDiagTour(g: any, allUpgrades: string[]) {
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99;background:rgba(8,28,38,.93);color:#eee5cf;font:11px/1.35 ui-monospace,Menlo,monospace;padding:10px 12px;border-radius:8px;max-height:84vh;overflow:auto;white-space:pre';
  document.body.append(panel);
  const say = (t: string) => (panel.textContent = t);
  g.ui.queueReveal = () => {};
  document.querySelectorAll<HTMLElement>('.reveal .r-ok').forEach((b) => b.click());
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
  // the effects budget is locked for the whole tour: no governor drop between comparisons
  g.flip.pinned = true;
  g.flip.quality = 'high';

  // measured CPU: the JavaScript each frame spends in update and in render submission
  let cpuFrame = 0;
  const upd = g.update.bind(g);
  g.update = (dt: number) => {
    const a = performance.now();
    upd(dt);
    cpuFrame += performance.now() - a;
  };
  // ablations that the game would undo during update are applied right before each render
  let ab: Ablation = 'base';
  const hidden: { o: { visible: boolean }; v: boolean }[] = [];
  const hide = (o: { visible: boolean } | null | undefined) => {
    if (!o) return;
    if (!hidden.some((h) => h.o === o)) hidden.push({ o, v: o.visible });
    o.visible = false;
  };
  const sailMeshes = () => {
    const out: { visible: boolean; material: unknown }[] = [];
    g.ship.group.traverse((o: { material?: unknown; visible: boolean }) => {
      const ms = o.material ? ([] as { alphaTest?: number }[]).concat(o.material as never) : [];
      if (ms.some((m) => (m.alphaTest ?? 0) > 0)) out.push(o as never);
    });
    return out;
  };
  const rnd = g.renderer.render.bind(g.renderer);
  g.renderer.render = (s: unknown, c: unknown) => {
    if (ab === 'sails_hidden') for (const m of sails) hide(m);
    if (ab === 'crew_hidden') for (const c2 of g.ship.crew) hide(c2.root);
    if (ab === 'raiders_hidden') for (const r of g.raiders.list) hide(r.obj);
    if (ab === 'rain_off') {
      hide(g.sky.rain);
      for (const l of g.flip.rain ?? []) hide(l.mesh);
    }
    if (ab === 'storm_decks_off') for (const m of g.sky.stormDecks ?? []) hide(m);
    if (ab === 'stormwall_off') for (const m of wall) hide(m);
    const a = performance.now();
    rnd(s, c);
    cpuFrame += performance.now() - a;
  };
  let sails: { visible: boolean; material: unknown }[] = []; // collected once per ablation, not every frame
  let wall: { visible: boolean }[] = [];
  let pausedUpdate: unknown = null;
  const unblended: { m: { transparent: boolean; needsUpdate: boolean }; t: boolean }[] = [];
  const apply = (a: Ablation) => {
    ab = a;
    if (a === 'sails_hidden') sails = sailMeshes();
    if (a === 'stormwall_off') {
      wall = [];
      g.scene.traverse((o: { material?: unknown; visible: boolean }) => o.material === g.sky.wallMat && wall.push(o));
    }
    if (a === 'shadow_pass_off') g.renderer.shadowMap.autoUpdate = false;
    if (a === 'raiders_paused') {
      pausedUpdate = g.raiders.update;
      g.raiders.update = () => {};
    }
    if (a === 'sails_unblended')
      for (const o of sailMeshes())
        for (const m of ([] as { transparent: boolean; needsUpdate: boolean }[]).concat(o.material as never)) {
          unblended.push({ m, t: m.transparent });
          m.transparent = false;
          m.needsUpdate = true;
        }
  };
  const restore = () => {
    ab = 'base';
    for (const h of hidden.splice(0)) h.o.visible = h.v;
    g.renderer.shadowMap.autoUpdate = true;
    if (pausedUpdate) {
      g.raiders.update = pausedUpdate;
      pausedUpdate = null;
    }
    for (const u of unblended.splice(0)) {
      u.m.transparent = u.t;
      u.m.needsUpdate = true;
    }
  };

  // the stop being held: the same pinning as the baseline tour (perfRun.ts), every frame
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
      // the raiders are frozen where they were when the stop began (their AI and poses still run every frame), so every
      // measurement of a stop frames the same scene
      for (const [r, p] of frozen) Object.assign(r, p);
      if (s.foot) {
        g.mode = 'foot';
        g.boat.anchored = true;
        Object.assign(g.foot, { x: s.foot.x, z: s.foot.z, heading: s.foot.heading, speed: 0, vel: 0 });
        g.camYaw = s.foot.heading;
        g.zoom = 1;
      } else if (s.sea) {
        g.mode = 'sail';
        Object.assign(g.boat, { docked: false, anchored: false, x: s.sea.x, z: s.sea.z, heading: s.sea.h, speed: 0 });
        g.camYaw = s.sea.h;
        g.zoom = s.sea.zoom ?? 1;
      }
    }
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);

  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < DIAG_PLAN.length; i++) {
    const step = DIAG_PLAN[i];
    const s = PERF_TOUR.find((x) => x.id === step.stop)!;
    say(`SCRAP TIDE D10 diagnostics\n${i + 1}/${DIAG_PLAN.length}: ${step.label}…\nKeep the phone still and the screen on.\n\n${rows.map(line).join('\n')}`);
    const d = g.store.data;
    const upgrades = s.fitted ? allUpgrades : [];
    if (d.vessel !== s.vessel || d.crew.join() !== s.crew.join() || d.upgrades.length !== upgrades.length) {
      d.vessel = s.vessel;
      if (!d.vesselsOwned.includes(s.vessel)) d.vesselsOwned.push(s.vessel);
      d.upgrades = [...upgrades];
      d.crew = [...s.crew];
      g.rebuildShip();
    }
    pin = s;
    for (let k = 0; k < 80 && !(hasModel(VESSEL_FILE[s.vessel]) && (!s.fitted || hasModel('tb_gear_kit'))); k++) await wait(250);
    const first = i === 0 || DIAG_PLAN[i - 1].stop !== step.stop;
    if (first) {
      frozen = [];
      await settle(SETTLE_MS * 2, 30); // the new scene builds (vessel, upgrades, weather) before anything is frozen or timed
      frozen = g.raiders.list.map((r: { x: number; z: number; heading: number; speed: number }) => [r, { x: r.x, z: r.z, heading: r.heading, speed: r.speed }]);
    }
    apply(step.ablation);
    await settle(SETTLE_MS, 10); // shader changes compile, the scene settles: by time and by frames, whichever is longer
    // sample
    const dts: number[] = [], cpus: number[] = [], longs: Record<string, number>[] = [];
    let calls = 0, tris = 0;
    const info = g.renderer.info;
    let last = await nextFrame();
    cpuFrame = 0;
    let prog = info.programs?.length ?? 0, geo = info.memory.geometries, tex = info.memory.textures, loads = loadReport.length;
    const t0 = last, end = last + (step.ms ?? SAMPLE_MS);
    while (last < end) {
      const now = await nextFrame();
      const dt = now - last, cpu = cpuFrame;
      cpuFrame = 0;
      last = now;
      dts.push(dt);
      cpus.push(cpu);
      calls += info.render.calls;
      tris += info.render.triangles;
      const p2 = info.programs?.length ?? 0, g2 = info.memory.geometries, t2 = info.memory.textures, l2 = loadReport.length;
      if (dt > 25) longs.push({ at: r1((now - t0) / 1000), dt: r1(dt), cpu: r1(cpu), newPrograms: p2 - prog, geometries: g2 - geo, textures: t2 - tex, assetLoads: l2 - loads });
      prog = p2;
      geo = g2;
      tex = t2;
      loads = l2;
    }
    restore();
    const n = Math.max(1, dts.length);
    const onTime = dts.filter((x) => x <= ON_TIME_MS).length / n;
    rows.push({
      step: step.label,
      stop: step.stop,
      ablation: step.ablation,
      frames: dts.length,
      fps: Math.round(1000 / q(dts, 0.5)),
      onTimePct: Math.round(onTime * 100),
      frame: { p50: r1(q(dts, 0.5)), p95: r1(q(dts, 0.95)), p99: r1(q(dts, 0.99)), max: r1(Math.max(...dts)) },
      buckets: { onTime: dts.filter((x) => x <= ON_TIME_MS).length, missed1: dts.filter((x) => x > ON_TIME_MS && x <= 37.5).length, missed2: dts.filter((x) => x > 37.5 && x <= 54).length, worse: dts.filter((x) => x > 54).length },
      cpu: { p50: r1(q(cpus, 0.5)), p95: r1(q(cpus, 0.95)), p99: r1(q(cpus, 0.99)) },
      draws: Math.round(calls / n),
      tris: Math.round(tris / n),
      effects: { quality: g.flip.quality, locked: g.flip.pinned, rainSheets: (g.flip.rain ?? []).filter((l: { mesh: { visible: boolean } }) => l.mesh.visible).length, shadowMap: g.renderer.shadowMap.enabled, storm: s.storm ?? 0, pixelRatio: g.renderer.getPixelRatio() },
      longFrames: longs.sort((a, b) => b.dt - a.dt).slice(0, 8),
    });
  }
  pin = null;
  function line(r: Record<string, unknown>) {
    const f = r.frame as { p95: number }, c = r.cpu as { p95: number };
    return `${String(r.fps).padStart(3)}fps ${String(r.onTimePct).padStart(3)}% p95 ${String(Math.round(f.p95)).padStart(3)} cpu95 ${String(c.p95).padStart(4)}  ${r.step}`;
  }
  const gl = g.renderer.getContext() as WebGL2RenderingContext;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const device = {
    when: new Date().toISOString(),
    ua: navigator.userAgent,
    viewport: `${innerWidth}×${innerHeight} @${devicePixelRatio}x`,
    renderPixelRatio: g.renderer.getPixelRatio(),
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    cast: new URLSearchParams(location.search).get('cast') ?? 'default',
    onTimeMs: ON_TIME_MS,
  };
  const out = { kind: 'd10-diag', device, rows };
  say(`SCRAP TIDE D10 diagnostics: done\n${device.viewport} · ${device.gpu}\nTap COPY RESULTS and paste them into the chat (or screenshot this card).\nfps · on-time % · p95 frame ms · p95 CPU ms · step\n\n${rows.map(line).join('\n')}\n`);
  const copy = document.createElement('button');
  copy.textContent = 'COPY RESULTS';
  copy.style.cssText = 'display:block;margin:0 0 8px;padding:10px 14px;border:0;border-radius:6px;background:#E5C65E;color:#10202a;font:600 14px system-ui';
  copy.onclick = () => navigator.clipboard?.writeText(JSON.stringify(out)).then(() => (copy.textContent = 'COPIED'), () => (copy.textContent = 'COPY FAILED: screenshot this instead'));
  panel.prepend(copy);
  (window as unknown as { __perf: unknown }).__perf = out;
  return out;
}
