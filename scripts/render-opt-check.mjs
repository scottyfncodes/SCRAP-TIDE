// D10 B2 (docs/perf/D10.md §17): do the render optimizations (src/world/renderOpt.ts) leave every pixel as it was?
//
// Opens the built game on a phone-sized screen (iPhone 13 portrait) on the shipped path with in-session switching
// (`?opt=none`), pins a scene, lets the game run, then takes over drawing and, in one tick with nothing updated in
// between, draws the frame on the shipped path and with each optimization, reads every pixel back and compares. A second
// shipped draw must match the first (the harness itself is deterministic). Conditions: noon, dusk and night; calm and
// storm; still and moving; the wake; shallows (silt, caustics, oil); near and far fog; the ship's lamp and fill light
// switching on through dusk and off through dawn.
//
// ocean, stars and the two together must change zero pixels. lights (and so all three) cannot: any edit to the lit
// materials' program, even a branch that is always taken (LIGHTS_CONTROL=1 below), changes how this GPU's compiler
// rounds a few unrelated operations, and a handful of pixels per frame move by 1/255 (§17). The skip itself adds exactly
// what the shipped shader adds for a dark light, zero. So lights is held to that signature instead: at most 1/255 on any
// channel and at most 0.01% of the frame; a real lighting change (a lit light skipped) is far outside it and fails.
//
//   LIGHTS_CONTROL=1 node scripts/render-opt-check.mjs ...   also compares the shipped frame with lit materials whose
//                                                           point-light guard is always true (nothing skipped)
//
// Coverage: a probe pass (render target, no MSAA) marks which side of each of the sea shader's zero guards every visible
// sea pixel is on, so the run proves its frames contain both sides of every boundary, not just one. It also counts
// shader programs linked while the lights switch on and off through dusk and dawn: there must be none.
//
//   node scripts/render-opt-check.mjs [built dist folder, default dist] [output folder, default render-opt-check]
//
// Software rendering (SwiftShader): an exact, deterministic reference for pixels, never for device speed.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  console.error('render-opt-check: Playwright is not installed (npm i --no-save playwright && npx playwright install chromium)');
  process.exit(2);
}
const dist = resolve(process.argv[2] ?? 'dist');
const out = resolve(process.argv[3] ?? 'render-opt-check');
mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try {
    const body = await readFile(join(dist, p));
    res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));

const HARBOUR = { x: 4, z: 128 };
const STORM = { x: 60, z: -260 };
const SHALLOWS = { x: -118, z: 128 }; // off Turtle Atoll's shelf: sand, silt, caustics and oil in one view
// tod: 0.5 noon, 0.76 dusk, 0 midnight. moving: under way at speed for a few seconds of game time (a live wake).
const CONDITIONS = [
  { id: 'noon calm, still', ship: 'brig', at: HARBOUR, h: 0, tod: 0.5, storm: 0 },
  { id: 'noon calm, moving (wake)', ship: 'brig', at: HARBOUR, h: 0, tod: 0.5, storm: 0, moving: true },
  { id: 'noon calm, moving, side view (wake edges)', ship: 'sloop', at: HARBOUR, h: 0.4, tod: 0.5, storm: 0, moving: true, view: 0.9 },
  { id: 'dusk calm, still (lamp and fill on)', ship: 'brig', at: HARBOUR, h: 0, tod: 0.76, storm: 0 },
  { id: 'dusk calm, moving', ship: 'brig', at: HARBOUR, h: 0, tod: 0.76, storm: 0, moving: true },
  { id: 'night calm, still (stars)', ship: 'brig', at: HARBOUR, h: 0, tod: 0, storm: 0 },
  { id: 'night calm, moving', ship: 'sloop', at: HARBOUR, h: 0.4, tod: 0, storm: 0, moving: true, view: 0.9 },
  { id: 'night, half storm (stars dimmed, not off)', ship: 'brig', at: STORM, h: 0, tod: 0.97, storm: 0.5 },
  { id: 'storm noon, still (far fog close)', ship: 'ironwake', at: STORM, h: 0, tod: 0.5, storm: 1 },
  { id: 'storm dusk, moving', ship: 'ironwake', at: STORM, h: 0, tod: 0.74, storm: 1, moving: true },
  { id: 'shallows noon, still (silt, caustics, oil)', ship: 'brig', at: SHALLOWS, h: -1.2, tod: 0.5, storm: 0, view: 0.6 },
  { id: 'shallows dusk, moving', ship: 'sloop', at: SHALLOWS, h: -1.2, tod: 0.77, storm: 0, moving: true },
  { id: 'widest camera noon (distant fog)', ship: 'ironwake', at: HARBOUR, h: 0, tod: 0.5, storm: 0, zoom: 1.8 },
];
// the lamp (night * 3 + storm * 1.2) and the fill (as the sun drops below 1.6) switch on through dusk, off through dawn
const DUSK = [0.7, 0.72, 0.735, 0.742, 0.746, 0.75, 0.76, 0.8];
const DAWN = [0.2, 0.225, 0.24, 0.248, 0.252, 0.256, 0.27, 0.3];
const CONFIGS = [['ocean'], ['stars'], ['ocean', 'stars'], ['lights'], ['ocean', 'lights', 'stars']];
const EXACT = new Set(['ocean', 'stars', 'ocean+stars']); // must change nothing
const ROUNDING = { maxDiff: 1, share: 0.0001 }; // lights' compiler-rounding signature (see above)
const PROBE_FLAGS = ['past fog far', 'silt (depth < 4)', 'caustics (depth < 6)', 'oil', 'whitecap crest', 'in wake box', 'wake', 'hull collar', 'spindrift (depth > 2)'];

const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/?ship=brig&upgrades=all&opt=none`);
await page.waitForFunction(() => window.__game?.ship && window.__renderOpt, null, { timeout: 240000 });
await page.getByText('SET SAIL').click({ timeout: 120000 }).catch(() => {});
await page.waitForFunction(() => window.__game.started && !!window.__game.captain.char, null, { timeout: 240000 });

// the harness: a pin held every frame, a takeover of drawing, pixel reads, the probe and a program-link counter
await page.evaluate(() => {
  const G = window.__game, R = G.renderer, gl = R.getContext(), O = window.__renderOpt, THREE = O.THREE;
  G.ui.queueReveal = () => {};
  document.querySelectorAll('.reveal .r-ok').forEach((b) => b.click());
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
  G.flip.pinned = true;
  let links = 0;
  const link = gl.linkProgram.bind(gl);
  gl.linkProgram = (p) => (links++, link(p));
  const real = R.render.bind(R);
  let held = false;
  R.render = (s, c) => (held ? undefined : real(s, c));
  const pin = { s: null, placed: false, frozen: [] };
  const hold = () => {
    const s = pin.s;
    if (s) {
      G.atmo.time = s.tod;
      G.atmo.storm = G.atmo.squall = s.storm;
      G.store.data.hull = G.store.stats.hullMax;
      G.ui.joy.x = G.ui.joy.y = 0;
      for (const r of G.raiders.list) if (r.state === 'chase') Object.assign(r, { state: 'patrol', timer: 99 });
      for (const [r, p] of pin.frozen) Object.assign(r, p);
      G.mode = 'sail';
      Object.assign(G.boat, { docked: false, anchored: false, heading: s.h });
      if (!s.moving || !pin.placed) Object.assign(G.boat, { x: s.at.x, z: s.at.z, speed: s.moving ? 7 : 0 });
      else G.boat.speed = 7;
      pin.placed = true;
      G.camYaw = s.h + (s.view ?? 0);
      G.zoom = s.zoom ?? 1;
    }
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);
  const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const set = (on) => { for (const k of ['ocean', 'lights', 'stars']) O.set(k, on.includes(k)); };
  const draw = (on) => {
    set(on);
    real(G.scene, G.camera);
    const px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  };
  const diff = (a, b) => {
    let pixels = 0, channels = 0, max = 0;
    for (let i = 0; i < a.length; i += 4) {
      let d = false;
      for (let c = 0; c < 3; c++) {
        const x = Math.abs(a[i + c] - b[i + c]);
        if (x) { d = true; channels++; if (x > max) max = x; }
      }
      if (d) pixels++;
    }
    return { pixels, channels, maxDiff: max };
  };
  // the probe: the shipped sea shader writing which side of each zero guard the pixel is on instead of a colour
  // (R: 128 = sea drawn, then 7 flags; G: 2 flags), into a target without MSAA so no flag is blended with a neighbour
  const ocean = G.ocean;
  ocean.optimize(true);
  ocean.optimize(false); // the lean material now exists, with the wake box it fills in at draw time
  const lean = ocean.leanMat, shipped = ocean.shippedMat;
  let f = shipped.fragmentShader;
  const rep = (a, b) => { if (f.split(a).length !== 2) throw new Error('probe: the sea shader text changed: ' + a.slice(0, 50)); f = f.replace(a, b); };
  rep('uniform vec2 uWakeShape;', 'uniform vec2 uWakeShape;\nuniform vec4 uWakeBox;');
  rep('  if (uHullSize.x > 0.0) {\n    vec2 hd', '  float pCollar = 0.0;\n  if (uHullSize.x > 0.0) {\n    vec2 hd');
  rep('    float churn', '    pCollar = collar;\n    float churn');
  rep('  gl_FragColor = vec4(col, alpha);\n  #include <colorspace_fragment>', `  float r = 128.0;
  if (length(cameraPosition - vWorld) >= uFogFar) r += 64.0;
  if (depth < 4.0) r += 32.0;
  if (depth < 6.0) r += 16.0;
  if (oil > 0.0) r += 8.0;
  if (crest > 0.0) r += 4.0;
  if (all(greaterThan(p, uWakeBox.xy)) && all(lessThan(p, uWakeBox.zw))) r += 2.0;
  if (wk > 0.0) r += 1.0;
  float g = (pCollar > 0.0 ? 128.0 : 0.0) + (depth > 2.0 ? 64.0 : 0.0);
  gl_FragColor = vec4(r / 255.0, g / 255.0, 0.0, 1.0);`);
  const probeMat = new THREE.ShaderMaterial({ uniforms: lean.uniforms, vertexShader: shipped.vertexShader, fragmentShader: f, depthWrite: false, blending: THREE.NoBlending });
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 0, depthBuffer: true });
  const probe = () => {
    set([]);
    const vis = ocean.mesh.visible;
    // depth of everything in front of the sea, then the flags where the sea shows
    ocean.mesh.visible = false;
    R.setRenderTarget(rt);
    real(G.scene, G.camera);
    const clear = R.getClearColor(new THREE.Color()), clearA = R.getClearAlpha();
    R.setClearColor(0x000000, 1);
    R.clear(true, false, false);
    ocean.mesh.visible = vis;
    ocean.mesh.material = lean; // computes this frame's wake box
    ocean.mesh.onBeforeRender(R, G.scene, G.camera, ocean.mesh.geometry, lean);
    ocean.mesh.material = probeMat;
    // the sea alone, on a layer of its own (the scene graph is left as it is)
    // (a colour background makes three.js clear before drawing whatever autoClear says: keep the depth just drawn)
    const cam = G.camera.layers.mask, keep = [R.autoClear, R.autoClearColor, R.autoClearDepth, R.autoClearStencil];
    ocean.mesh.layers.enable(31);
    G.camera.layers.set(31);
    R.autoClear = R.autoClearColor = R.autoClearDepth = R.autoClearStencil = false;
    real(G.scene, G.camera);
    [R.autoClear, R.autoClearColor, R.autoClearDepth, R.autoClearStencil] = keep;
    G.camera.layers.mask = cam;
    ocean.mesh.layers.disable(31);
    ocean.mesh.material = shipped;
    const px = new Uint8Array(W * H * 4);
    R.readRenderTargetPixels(rt, 0, 0, W, H, px);
    R.setRenderTarget(null);
    R.setClearColor(clear, clearA);
    const n = new Array(9).fill(0);
    let sea = 0;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1];
      if (r < 128) continue;
      sea++;
      for (let b = 0; b < 7; b++) if (r & (64 >> b)) n[b]++;
      if (g & 128) n[7]++;
      if (g & 64) n[8]++;
    }
    return { sea, on: n };
  };
  const lightState = () => {
    const out = [];
    G.scene.traverse((o) => o.isPointLight && o.visible && out.push(+o.intensity.toFixed(3)));
    return out;
  };
  const programs = () => R.info.programs.length;
  window.__h = { pin, draw, diff, held: (v) => (held = v), links: () => links, probe, lightState, programs, set };
});

if (process.env.LIGHTS_CONTROL)
  // before the lights variant first compiles: its guard becomes always true, so nothing is skipped
  await page.evaluate(() => {
    const C = window.__renderOpt.THREE.ShaderChunk;
    const before = C.lights_fragment_begin;
    C.lights_fragment_begin = before.replaceAll('any( notEqual( pointLights[ i ].color, vec3( 0.0 ) ) )', 'pointLights[ i ].distance >= 0.0');
    if (C.lights_fragment_begin === before) throw new Error('LIGHTS_CONTROL: guard not found');
  });
const sec = (ms) => page.waitForTimeout(ms);
/** let game time pass: the headless renderer runs a few frames a second and the game caps each step. The limit is only
 * for a game that has stopped: four game seconds took over three minutes on a slow hosted runner */
const gameSeconds = async (s) => {
  const t0 = await page.evaluate(() => window.__game.renderT);
  await page.waitForFunction((t) => window.__game.renderT >= t, t0 + s, { timeout: 600000, polling: 100 });
};
const fails = [];
const rows = [];
let litMax = 0;
const allFlags = PROBE_FLAGS.map(() => ({ on: false, off: false }));
let ship = 'brig';

async function goTo(c) {
  if (c.ship !== ship) {
    await page.evaluate((v) => {
      const G = window.__game;
      G.store.data.vessel = v;
      if (!G.store.data.vesselsOwned.includes(v)) G.store.data.vesselsOwned.push(v);
      G.rebuildShip();
    }, c.ship);
    ship = c.ship;
    await sec(4000); // the vessel's model streams in and the ship rebuilds with it
  }
  await page.evaluate((c) => {
    const h = window.__h;
    h.pin.placed = false;
    h.pin.frozen = [];
    h.pin.s = c;
  }, c);
  await gameSeconds(c.moving ? 4 : 2);
  await page.evaluate(() => {
    const G = window.__game;
    window.__h.pin.frozen = G.raiders.list.map((r) => [r, { x: r.x, z: r.z, heading: r.heading, speed: r.speed }]);
  });
  await gameSeconds(0.5);
}

/** one tick: shipped twice (the harness's own determinism), then each configuration against it */
async function compare(label, configs = CONFIGS) {
  return page.evaluate(
    ({ configs }) => {
      const h = window.__h;
      h.held(true);
      const a = h.draw([]);
      const again = h.diff(a, h.draw([]));
      const res = configs.map((on) => ({ on: on.join('+'), ...h.diff(a, h.draw(on)) }));
      h.set([]);
      h.held(false);
      const G = window.__game;
      return { again, res, total: a.length / 4, lights: h.lightState(), night: +G.atmo.night.toFixed(3), storm: +G.atmo.storm.toFixed(3), fogFar: Math.round(G.atmo.fogFar), boat: [G.boat.x, G.boat.z, G.boat.speed].map((v) => +v.toFixed(1)) };
    },
    { configs }
  ).then((r) => {
    if (r.again.pixels) fails.push(`${label}: the shipped frame drawn twice differs (${r.again.pixels} px): the comparison is not deterministic`);
    for (const x of r.res) {
      if (!EXACT.has(x.on)) litMax = Math.max(litMax, x.maxDiff);
      if (EXACT.has(x.on) ? x.pixels : x.maxDiff > ROUNDING.maxDiff || x.pixels > ROUNDING.share * r.total)
        fails.push(`${label}: ${x.on} changed ${x.pixels} pixels (max channel difference ${x.maxDiff})${EXACT.has(x.on) ? '' : ', beyond compiler rounding'}`);
    }
    return r;
  });
}

const t0 = Date.now();
for (const c of CONDITIONS) {
  await goTo(c);
  const p = await page.evaluate(() => window.__h.probe());
  const r = await compare(c.id);
  const share = p.on.map((k) => (p.sea ? +(k / p.sea).toFixed(3) : 0));
  share.forEach((s, i) => {
    if (s > 0) allFlags[i].on = true;
    if (s < 1) allFlags[i].off = true;
  });
  // a screenshot of the shipped frame for a person to look at (the comparison itself is the pixel read above)
  await page.screenshot({ path: join(out, `${c.id.replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '')}.png`) });
  rows.push({ condition: c.id, changedPixels: r.res.map((x) => `${x.on}:${x.pixels}`).join(' '), repeatable: r.again.pixels === 0, pointLights: r.lights.join('/'), night: r.night, storm: r.storm, fogFar: r.fogFar, seaPx: p.sea, guards: Object.fromEntries(PROBE_FLAGS.map((f, i) => [f, share[i]])) });
  console.log(`${c.id}: ${r.res.map((x) => `${x.on} ${x.pixels}px`).join(', ')}; lights ${r.lights.join('/')}; sea ${p.sea}px; guards ${share.join(' ')}`);
}

// the lamp and fill light switching on through dusk and off through dawn: same-tick pixels at each step, and every
// program link counted while the game draws normally through the whole sweep, on the shipped path and with all three
const sweeps = [];
await goTo({ ...CONDITIONS[0], tod: 0.7 });
for (const [name, tods] of [['dusk (lights on)', DUSK], ['dawn (lights off)', DAWN]]) {
  for (const on of [[], ['ocean', 'lights', 'stars']]) {
    await page.evaluate((on) => window.__h.set(on), on);
    await gameSeconds(0.5); // drawn once in this configuration before counting
    const l0 = await page.evaluate(() => window.__h.links());
    const steps = [];
    for (const tod of tods) {
      await page.evaluate((t) => (window.__h.pin.s = { ...window.__h.pin.s, tod: t }), tod);
      await gameSeconds(0.3);
      const L = await page.evaluate(() => window.__h.lightState());
      steps.push({ tod, lights: L.join('/') });
    }
    const linked = (await page.evaluate(() => window.__h.links())) - l0;
    sweeps.push({ sweep: name, config: on.length ? 'all' : 'shipped', programsLinked: linked, steps: steps.map((s) => `${s.tod}:${s.lights}`).join(' ') });
    if (linked) fails.push(`${name}, ${on.length ? 'all three' : 'shipped'}: ${linked} shader programs linked while the lights switched`);
  }
  for (const tod of tods) {
    await page.evaluate((t) => (window.__h.pin.s = { ...window.__h.pin.s, tod: t }), tod);
    await gameSeconds(0.3);
    const r = await compare(`${name} @${tod}`, [['lights'], ['ocean', 'stars'], ['ocean', 'lights', 'stars']]);
    rows.push({ condition: `${name} @${tod}`, changedPixels: r.res.map((x) => `${x.on}:${x.pixels}`).join(' '), repeatable: r.again.pixels === 0, pointLights: r.lights.join('/'), night: r.night, storm: r.storm, fogFar: r.fogFar });
  }
  console.log(`${name}: swept`);
}

// both sides of every guard must have been drawn somewhere
PROBE_FLAGS.forEach((f, i) => {
  if (!allFlags[i].on || !allFlags[i].off) fails.push(`coverage: no frame showed ${allFlags[i].on ? 'the outside' : 'the inside'} of "${f}"`);
});
const lightsSeen = rows.map((r) => String(r.pointLights ?? '').split('/').map(Number));
if (!lightsSeen.some((l) => l.some((x) => x === 0))) fails.push('coverage: no frame had a dark point light');
if (!lightsSeen.some((l) => l.some((x) => x > 0))) fails.push('coverage: no frame had a lit point light');
if (!rows.some((r) => r.night === 0)) fails.push('coverage: no frame by day (stars skipped)');
if (!rows.some((r) => r.night > 0 && r.storm < 1)) fails.push('coverage: no frame with stars showing');
if (errors.length) fails.push(...errors.map((e) => `page error: ${e}`));

await browser.close();
server.close();
const summary = { pass: !fails.length, lightsControl: !!process.env.LIGHTS_CONTROL, fails, minutes: +((Date.now() - t0) / 60000).toFixed(1), coverage: Object.fromEntries(PROBE_FLAGS.map((f, i) => [f, allFlags[i]])), rows, sweeps };
writeFileSync(join(out, 'render-opt-check.json'), JSON.stringify(summary, null, 2));
console.table(rows.map(({ guards, ...r }) => r));
console.table(sweeps);
const lit = rows.flatMap((r) => r.changedPixels.split(' ').filter((x) => x.startsWith('lights:') || x.startsWith('ocean+lights+stars:')).map((x) => +x.split(':')[1]));
console.log(`lights${process.env.LIGHTS_CONTROL ? ' (CONTROL: guard always true, nothing skipped)' : ''}: ${lit.filter(Boolean).length} of ${lit.length} comparisons moved pixels, ${Math.max(0, ...lit)} pixels at most, by at most ${litMax}/255`);
console.log(fails.length ? `FAIL\n- ${fails.join('\n- ')}` : `PASS: ocean, stars and ocean+stars changed zero pixels in ${rows.length} frames; lights within compiler rounding; no programs linked through dusk and dawn (${out}/)`);
process.exit(fails.length ? 1 : 0);
