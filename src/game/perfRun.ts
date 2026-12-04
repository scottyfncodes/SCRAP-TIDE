// The device performance baseline (D10, docs/visual-audit/): `?dev=perf` runs one fixed tour of the game's heaviest
// everyday frames and reports frame time, draw calls and triangles for each, on whatever device opens the link. The same
// tour runs headless (scripts/perf-baseline.mjs) for the software numbers; on a phone it gives the frame times software
// rendering never can. A sandbox visit: nothing is saved. Linked from nowhere; loaded only on this visit.
import { hasModel } from '../world/assets';

const VESSEL_FILE = { dinghy: 'tb_patchwork_skiff', sloop: 'tb_scrap_trimaran', brig: 'tb_salt_barge', ironwake: 'tb_ironwake' } as const;

export interface Stop {
  id: string;
  label: string;
  vessel: 'dinghy' | 'sloop' | 'brig' | 'ironwake';
  fitted: boolean;
  crew: string[];
  sea?: { x: number; z: number; h: number; zoom?: number };
  foot?: { x: number; z: number; heading: number };
  tod?: number;
  storm?: number;
}

/** The tour: every vessel at the harbour approach (the town, the Toll and the sea in frame), the two on-foot places, raiders, a storm. */
export const PERF_TOUR: Stop[] = [
  { id: 'skiff', label: 'Skiff, as found, harbour approach', vessel: 'dinghy', fitted: false, crew: ['tomas'], sea: { x: 4, z: 128, h: 0 } },
  { id: 'trimaran', label: 'Trimaran, fully fitted, harbour approach', vessel: 'sloop', fitted: true, crew: ['juno', 'tomas'], sea: { x: 4, z: 128, h: 0 } },
  { id: 'barge', label: 'Salt Barge, fully fitted, harbour approach', vessel: 'brig', fitted: true, crew: ['kai', 'bram', 'ines'], sea: { x: 4, z: 128, h: 0 } },
  { id: 'ironwake', label: 'Ironwake, fully fitted, four crew', vessel: 'ironwake', fitted: true, crew: ['juno', 'tomas', 'mara', 'ines'], sea: { x: 4, z: 128, h: 0 } },
  { id: 'ironwake_wide', label: 'Ironwake, widest camera', vessel: 'ironwake', fitted: true, crew: ['juno', 'tomas', 'mara', 'ines'], sea: { x: 4, z: 128, h: 0, zoom: 1.8 } },
  { id: 'driftholm_foot', label: 'Driftholm on foot, on the pier', vessel: 'dinghy', fitted: false, crew: ['tomas'], foot: { x: 0, z: 214, heading: 0 } },
  { id: 'turtle_foot', label: 'Turtle Atoll on foot', vessel: 'dinghy', fitted: false, crew: ['tomas'], foot: { x: -140, z: 98, heading: Math.PI } },
  { id: 'raiders', label: 'Rustfang Graveyard, raiders near', vessel: 'sloop', fitted: true, crew: ['juno', 'tomas'], sea: { x: 236, z: 560, h: 0.75 } },
  { id: 'storm', label: 'Storm at sea, dusk', vessel: 'ironwake', fitted: true, crew: ['juno', 'tomas', 'mara', 'ines'], sea: { x: 60, z: -260, h: 0 }, tod: 0.74, storm: 1 },
];

const SETTLE_MS = 1500;
const SAMPLE_MS = 5000;

export interface StopResult {
  id: string;
  label: string;
  frames: number;
  medianMs: number;
  p95Ms: number;
  worstMs: number;
  fps: number;
  calls: number;
  tris: number;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise<number>((r) => requestAnimationFrame(r));
const pct = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
};

/** Run the tour on a started game; resolves with a result per stop and shows them on screen. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function runPerfTour(g: any, allUpgrades: string[]): Promise<{ device: Record<string, unknown>; stops: StopResult[] }> {
  const panel = document.createElement('div');
  panel.className = 'perf-panel';
  panel.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:99;background:rgba(8,28,38,.92);color:#eee5cf;font:12px/1.4 ui-monospace,Menlo,monospace;padding:10px 12px;border-radius:8px;max-height:80vh;overflow:auto;white-space:pre-wrap';
  document.body.append(panel);
  const say = (t: string) => (panel.textContent = t);
  // nothing may cover or interrupt a timed frame: story cards are held back, any open one is closed
  g.ui.queueReveal = () => {};
  document.querySelectorAll<HTMLElement>('.reveal .r-ok').forEach((b) => b.click());
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
  const stops: StopResult[] = [];
  let pin: Stop | null = null;
  // the frame is pinned every frame (cheap: a few assignments) so nothing drifts while it is timed
  const hold = () => {
    if (!pin) return;
    const s = pin;
    g.atmo.time = s.tod ?? 0.5;
    g.atmo.storm = g.atmo.squall = s.storm ?? 0;
    g.store.data.hull = g.store.stats.hullMax;
    g.ui.joy.x = g.ui.joy.y = 0;
    for (const r of g.raiders.list) if (r.state === 'chase') Object.assign(r, { state: 'patrol', timer: 99 });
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
  };
  let holding = true;
  const loop = () => {
    hold();
    if (holding) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  for (let i = 0; i < PERF_TOUR.length; i++) {
    const s = PERF_TOUR[i];
    say(`SCRAP TIDE performance baseline\nMeasuring ${i + 1}/${PERF_TOUR.length}: ${s.label}…\nKeep the phone still and the screen on.`);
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
    g.ui.closePanel?.();
    // vessel, upgrade and gear models stream in lazily (the ship rebuilds as each lands): wait for hers, then settle
    for (let k = 0; k < 80 && !(hasModel(VESSEL_FILE[s.vessel]) && (!s.fitted || hasModel('tb_gear_kit'))); k++) await wait(250);
    await wait(SETTLE_MS * 2);
    const dts: number[] = [];
    let calls = 0, tris = 0;
    let last = await nextFrame();
    const end = last + SAMPLE_MS;
    while (last < end) {
      const now = await nextFrame();
      dts.push(now - last);
      last = now;
      calls += g.renderer.info.render.calls;
      tris += g.renderer.info.render.triangles;
    }
    const n = Math.max(1, dts.length);
    const med = pct(dts, 0.5);
    stops.push({ id: s.id, label: s.label, frames: dts.length, medianMs: +med.toFixed(1), p95Ms: +pct(dts, 0.95).toFixed(1), worstMs: +Math.max(...dts).toFixed(1), fps: +(1000 / med).toFixed(0), calls: Math.round(calls / n), tris: Math.round(tris / n) });
  }
  holding = false;
  pin = null;

  const gl = g.renderer.getContext() as WebGL2RenderingContext;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  const device = {
    when: new Date().toISOString(),
    ua: navigator.userAgent,
    viewport: `${innerWidth}×${innerHeight} @${devicePixelRatio}x`,
    renderPixelRatio: g.renderer.getPixelRatio(),
    gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    cast: new URLSearchParams(location.search).get('cast') ?? 'default',
    programs: g.renderer.info.programs?.length ?? null,
    geometries: g.renderer.info.memory.geometries,
    textures: g.renderer.info.memory.textures,
    jsHeapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null,
  };
  // one line per stop, so the whole card fits a phone screen: fps (median), p95 frame time, draws, triangles, where
  const table = stops.map((r) => `${String(r.fps).padStart(3)} fps  p95 ${String(Math.round(r.p95Ms)).padStart(3)}ms  ${String(r.calls).padStart(3)}dr ${String(Math.round(r.tris / 1000)).padStart(3)}k  ${r.id}`).join('\n');
  const json = JSON.stringify({ device, stops });
  say(`SCRAP TIDE performance baseline: done\n${device.viewport} · ${device.gpu}\nTap COPY RESULTS and paste them into the chat (or screenshot this card).\n\n${table}\n`);
  const copy = document.createElement('button');
  copy.textContent = 'COPY RESULTS';
  copy.style.cssText = 'display:block;margin:8px 0 0;padding:10px 14px;border:0;border-radius:6px;background:#E5C65E;color:#10202a;font:600 14px system-ui';
  copy.onclick = () => navigator.clipboard?.writeText(json).then(() => (copy.textContent = 'COPIED'), () => (copy.textContent = 'COPY FAILED: screenshot this instead'));
  panel.prepend(copy);
  const out = { device, stops };
  (window as unknown as { __perf: unknown }).__perf = out;
  return out;
}
