// Steering probe (docs/steering/README.md): how sensitive the helm feels, measured on every vessel by driving the real
// Game.update(dt) with scripted stick input (physics only, steady 60 Hz), with and without the Wide-Blade Rudder:
//  - gain: the steady yaw rate a held stick angle gives at cruising speed (15, 30 and 45 degrees off the bow), the
//    number a captain feels as "how much she turns for how much wheel";
//  - onset: how far she has turned 0.25 s and 0.5 s after a 30-degree touch of the wheel (snappy vs smooth);
//  - hard: how far she turns in her first second of hard rudder (90 degrees), her manoeuvrability;
//  - drift: how far she keeps turning after the wheel is let go mid-turn;
//  - point: from a standstill, under engine, how long the wheel takes to swing her 90 degrees round.
// Preview visits only (?ship=, &upgrades=): nothing is saved. Headless Chromium on SwiftShader.
//
//   node scripts/steer-probe.mjs <built dist folder> [ships=skiff,trimaran,brig,ironwake]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const dist = resolve(process.argv[2] ?? 'dist');
const SHIPS = (process.argv[3] ?? 'skiff,trimaran,brig,ironwake').split(',');
const ALL = 'sail_canvas,sail_cutter,engine_outboard,engine_twin,hull_copper,hull_armor,cargo_crate,cargo_net,tank_drums,compass_brass,radar_mast,salvage_crane,harpoon_turret,solar_array,deck_turbine,cabin_container,deck_lights,fishing_rig';
const FITS = { stock: ALL, rudder: `${ALL},rudder_ash` };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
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
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rows = [];
for (const ship of SHIPS) {
  for (const [fit, ups] of Object.entries(FITS)) {
    const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'], deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${url}/?ship=${ship}&upgrades=${ups}`);
    await page.waitForFunction(() => window.__game?.ship, null, { timeout: 120000 });
    await page.getByText('SET SAIL').click({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(2000);
    const r = await page.evaluate(() => {
      const g = window.__game;
      g.renderer.render = () => {};
      const wrap = (d) => ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      const DT = 1 / 60;
      const stick = (deg) => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
      // a fresh start: under engine (wind-independent speed), at cruising speed unless `still`
      const reset = (still) => {
        Object.assign(g.boat, { x: 0, z: 60, heading: 0, speed: still ? 0 : Math.max(g.store.stats.speed, g.store.stats.engine) * 0.8, docked: false, anchored: false, busy: false });
        g.started = true; g.mode = 'sail'; g.camYaw = 0; g.camPitch = 0.42; g.zoom = 1; g.lastDrag = -99;
        g.engineOn = true; g.store.data.fuel = 100; g.atmo.time = 0.5; g.atmo.storm = 0;
        if ('yawRate' in g.boat) g.boat.yawRate = 0; // (a build without the steering model has none)
      };
      const run = (secs, inp, on) => {
        let t = 0;
        while (t < secs - 1e-9) {
          [g.ui.joy.x, g.ui.joy.y] = inp(t);
          g.update(DT);
          t += DT;
          on?.(t);
        }
      };
      const out = {};
      // gain: hold the stick at an angle for 6 s; the steady yaw rate over the last 2 s
      for (const deg of [15, 30, 45]) {
        reset(false);
        let h0 = 0;
        run(6, () => stick(deg), (t) => { if (Math.abs(t - 4) < DT / 2) h0 = g.boat.heading; });
        out[`gain${deg}`] = Math.abs(wrap(g.boat.heading - h0)) / 2 / ((deg * Math.PI) / 180); // rad/s per rad of stick
      }
      // onset: a 30-degree touch, from straight ahead
      reset(false);
      run(0.5, () => [0, 1]);
      const s0 = g.boat.heading;
      let at25 = 0;
      run(0.5, () => stick(30), (t) => { if (Math.abs(t - 0.25) < DT / 2) at25 = Math.abs(wrap(g.boat.heading - s0)); });
      out.onset25 = (at25 * 180) / Math.PI;
      out.onset50 = (Math.abs(wrap(g.boat.heading - s0)) * 180) / Math.PI;
      // hard: the first second of hard rudder
      reset(false);
      run(0.5, () => [0, 1]);
      const h1 = g.boat.heading;
      run(1, () => stick(90));
      out.hard = (Math.abs(wrap(g.boat.heading - h1)) * 180) / Math.PI;
      // drift: hard over for 2 s, then the wheel let go (no input): how much more she turns
      run(1, () => stick(90));
      const h2 = g.boat.heading;
      run(1.5, () => [0, 0]);
      out.drift = (Math.abs(wrap(g.boat.heading - h2)) * 180) / Math.PI;
      // point: from a standstill, the wheel pushed 90 degrees round: seconds until she points within 5 degrees of it
      reset(true);
      const goal = wrap(-Math.PI / 2);
      let tp = null;
      run(8, () => stick(90), (t) => { if (tp === null && Math.abs(wrap(g.boat.heading - goal)) < (5 * Math.PI) / 180) tp = t; });
      out.point = tp;
      return out;
    });
    const f = (x, n = 2) => (x === null ? null : +x.toFixed(n));
    rows.push({ ship, fit, gain15: f(r.gain15), gain30: f(r.gain30), gain45: f(r.gain45), onset25deg: f(r.onset25, 1), onset50deg: f(r.onset50, 1), hard1sDeg: f(r.hard, 1), driftDeg: f(r.drift, 1), point90s: f(r.point) });
    await ctx.close();
  }
}
await browser.close();
server.close();
console.table(rows);
console.log(JSON.stringify(rows));
