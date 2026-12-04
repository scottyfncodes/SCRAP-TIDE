// The D10 diagnostic tour (docs/perf/D10.md): `?dev=perf&diag=1`. The baseline tour (perfRun.ts) is unchanged; this one
// reuses its stops (same vessels, crew, upgrades, places and cameras), so its base rows compare directly with the
// recorded baseline. Per frame it records the interval between frames and the JavaScript time the frame took (update
// plus render submission: measured CPU), and runs controlled ablations one variable at a time, restoring the baseline
// between them, to attribute what the CPU time does not explain (inferred GPU cost). Development only: loaded on that
// link alone, a sandbox visit, nothing saved.
import { hasModel, loadReport } from '../world/assets';
import { PERF_TOUR, type Stop } from './perfRun';
import { renderOptPlan, optState } from '../world/renderOpt';
import { absolute, absoluteSummary, nonRegression, GATE, TWO_MISSED_MS, type StopVerdict } from './gate7';

// §7: "every vessel at the harbour approach and the widest camera". The tour measured the widest camera on the Ironwake
// alone; every vessel's widest camera is a §7 stop (owner ruling, docs/perf/D10.md §22). Same place and camera as
// ironwake_wide.
const WIDE_STOPS: Stop[] = (['skiff', 'trimaran', 'barge'] as const).map((id) => {
  const s = PERF_TOUR.find((x) => x.id === id)!;
  return { ...s, id: `${id}_wide`, label: `${s.label.split(',')[0]}, widest camera`, sea: { ...s.sea!, zoom: 1.8 } };
});
const STOPS = [...PERF_TOUR, ...WIDE_STOPS];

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
  { stop: 'skiff_wide', ablation: 'base', label: 'skiff wide' },
  { stop: 'trimaran_wide', ablation: 'base', label: 'trimaran wide' },
  { stop: 'barge_wide', ablation: 'base', label: 'barge wide' },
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

// the two §7 runs (shipped and ocean) are combined automatically: each finished run is kept for the tab (never the
// save), in sessionStorage and the tab's window.name, so the second run's export carries the first and the comparison
const GATE_KEY = 'scraptide.d10.gate7';
type Kept = Partial<Record<'shipped' | 'ocean' | 'other', { device: Record<string, unknown>; rows: Record<string, unknown>[] }>>;
const kept = {
  get(): Kept {
    try {
      const v = JSON.parse(sessionStorage.getItem(GATE_KEY) ?? 'null');
      if (v) return v;
    } catch {
      /* try window.name */
    }
    try {
      if (window.name.startsWith(`${GATE_KEY}:`)) return JSON.parse(window.name.slice(GATE_KEY.length + 1));
    } catch {
      /* nothing kept */
    }
    return {};
  },
  set(v: Kept) {
    const json = JSON.stringify(v);
    try {
      sessionStorage.setItem(GATE_KEY, json);
    } catch {
      /* storage blocked */
    }
    try {
      window.name = `${GATE_KEY}:${json}`;
    } catch {
      /* neither: the copy button still has this run */
    }
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function runDiagTour(g: any, allUpgrades: string[]) {
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99;background:rgba(8,28,38,.93);color:#eee5cf;font:11px/1.35 ui-monospace,Menlo,monospace;padding:10px 12px;border-radius:8px;max-height:84vh;overflow:auto;white-space:pre';
  const text = document.createElement('div');
  text.style.whiteSpace = 'pre-wrap'; // verdict lines wrap on a phone; the per-stop columns are short enough not to
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;white-space:normal';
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
  // which renderer this run is on, read from the page itself, never from what the tester remembers
  const plan = renderOptPlan();
  const renderer = !plan.switchable ? 'shipped' : optState.ocean && !optState.lights && !optState.stars ? 'ocean' : 'other';
  const rendererDetail = {
    path: renderer,
    opt: plan.switchable ? new URLSearchParams(location.search).get('opt') : null,
    switches: { ...optState },
    seaShader: g.ocean?.mesh?.material?.fragmentShader?.includes('uWakeBox') ? 'lean (ocean optimization)' : 'shipped',
    note: renderer === 'shipped' ? 'no ?opt=: the production path, nothing patched' : renderer === 'ocean' ? 'ocean alone, as the proposed default would start' : 'not one of the two §7 runs (shipped or ocean alone)',
  };
  let pageHidden = document.hidden;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pageHidden = true;
  });
  let done = false;
  // eslint-disable-next-line prefer-const
  let exportNow: () => unknown;
  const copyBtn = btn('COPY RESULTS', '#E5C65E', () => {
    const json = JSON.stringify(exportNow());
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = json;
      ta.style.cssText = 'width:100%;height:30vh;font:10px ui-monospace,monospace';
      text.before(ta);
      ta.select();
      copyBtn.textContent = 'COPY FAILED: the results are selected below';
    };
    if (!navigator.clipboard) return fallback();
    navigator.clipboard.writeText(json).then(() => (copyBtn.textContent = done ? 'COPIED (complete)' : 'COPIED (incomplete: marked inside)'), fallback);
  });
  btn('DOWNLOAD JSON', '#cfd8dc', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(exportNow(), null, 1)], { type: 'application/json' }));
    a.download = `scraptide-d10-gate7-${renderer}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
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
  exportNow = () => ({ kind: 'd10-diag', status: `INCOMPLETE: ${rows.length} of ${DIAG_PLAN.length} steps done`, renderer: rendererDetail, gate7: { summary: 'NOT EVALUATED: the run did not finish' }, rows });
  for (let i = 0; i < DIAG_PLAN.length; i++) {
    const step = DIAG_PLAN[i];
    const s = STOPS.find((x) => x.id === step.stop)!;
    say(`SCRAP TIDE D10 §7 run · renderer: ${renderer.toUpperCase()}\n${i + 1}/${DIAG_PLAN.length}: ${step.label}…\nKeep the phone still and the screen on. About 5 minutes.\n\n${rows.map(line).join('\n')}`);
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
    pageHidden = document.hidden;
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
    // late frames back to back (each over the on-time bound): kept beside the §7 count in case it is ever read that way
    let lateRuns = 0;
    for (let k = 1; k < dts.length; k++) if (dts[k] > ON_TIME_MS && dts[k - 1] > ON_TIME_MS) lateRuns++;
    const onTime = dts.filter((x) => x <= ON_TIME_MS).length / n;
    rows.push({
      step: step.label,
      stop: step.stop,
      ablation: step.ablation,
      frames: dts.length,
      fps: Math.round(1000 / q(dts, 0.5)),
      valid: !pageHidden,
      ...(pageHidden ? { invalid: 'INVALID: the page was hidden (screen locked or app switched) during this window' } : {}),
      onTimePct: r1(onTime * 100),
      frame: { p50: r1(q(dts, 0.5)), p95: r1(q(dts, 0.95)), p99: r1(q(dts, 0.99)), max: r1(Math.max(...dts)) },
      framesMissingTwoRefreshes: dts.filter((x) => x > TWO_MISSED_MS).length,
      consecutiveLateFramePairs: lateRuns,
      // every frame of an unablated window, so any §7 quantity can be recomputed from the export without another run
      ...(step.ablation === 'base' ? { seq: { frameMs: dts.map(r1), cpuMs: cpus.map(r1) } } : {}),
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
  const gateOf = (rs: Record<string, unknown>[]) => {
    const v = absolute(rs as never);
    return { thresholds: GATE, summary: absoluteSummary(v), stops: v };
  };
  const out = { kind: 'd10-diag', status: 'COMPLETE: every step ran', device, renderer: rendererDetail, gate7: gateOf(rows), rows };
  done = true;
  // keep this run for the tab; when the other §7 run is already kept, carry it and compare
  const all = kept.get();
  all[renderer] = { device: { ...device, renderer: rendererDetail }, rows };
  kept.set(all);
  const pair =
    all.shipped && all.ocean
      ? nonRegression(absolute(all.shipped.rows as never), absolute(all.ocean.rows as never))
      : `NOT AVAILABLE YET: needs both the shipped and the ocean run in this tab (have: ${Object.keys(all).join(', ')}). Open the other link in this same tab.`;
  const combined = { ...out, bothRuns: all.shipped && all.ocean ? { shipped: { ...all.shipped, gate7: gateOf(all.shipped.rows) }, ocean: { ...all.ocean, gate7: gateOf(all.ocean.rows) } } : null, nonRegression: pair };
  exportNow = () => combined;
  const verdicts = (v: StopVerdict[]) => v.map((x) => `${x.meets === null ? ' -- ' : x.meets ? 'MEET' : 'MISS'} ${String(x.onTimePct ?? '-').padStart(5)}% p95 ${String(x.p95Ms ?? '-').padStart(5)} cpu95 ${String(x.cpuP95Ms ?? '-').padStart(4)}${x.cls === 'heavy' ? ` 2miss ${x.framesMissingTwoRefreshes ?? '-'}` : ''}  ${x.stop}`).join('\n');
  const metrics = typeof pair === 'string' ? '' : Object.entries(pair.byMetric).map(([m, c]) => `  ${m} (${c.better} is better): ${c.improved} improved, ${c.deteriorated} deteriorated${c.deteriorated ? ` (${c.deterioratedAt.join(', ')})` : ''}, ${c.unchanged} unchanged`).join('\n');
  say(
    `SCRAP TIDE D10 §7 run · renderer: ${renderer.toUpperCase()} · done\n${device.viewport} · ${device.gpu}\nTap COPY RESULTS and paste them into the chat.\n\n` +
      `ABSOLUTE §7 (this run)\n  ${out.gate7.summary}\n${verdicts(out.gate7.stops)}\n  (2miss: frames over ${TWO_MISSED_MS} ms, heavy stops must have 0)\n\n` +
      `NON-REGRESSION vs the other run (ocean − shipped)\n  ${typeof pair === 'string' ? pair : `${pair.verdict}\n${metrics}`}\n\nAll steps: fps · on-time % · p95 frame ms · p95 CPU ms\n${rows.map(line).join('\n')}\n`
  );
  (window as unknown as { __perf: unknown }).__perf = combined;
  return combined;
}
