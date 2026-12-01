// Matched before/after captures for the Reforged pass (docs/reforged): every vessel, bare and fully fitted, from the
// same parked position, heading, camera and time of day, so two builds compare frame for frame.
//
//   node scripts/reforged-shots.mjs <built dist folder> <output folder>
//   SHIPS=skiff,trimaran  FITS=bare,mid,full  SHOTS=side,quarter  VP=phone  to narrow a run;  AT=-40,120,1.2  to move
//
// Preview visits only (?ship=, &upgrades=): nothing is saved. Headless Chromium on SwiftShader: frame times are relative.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const [dist, out] = [resolve(process.argv[2] ?? 'dist'), resolve(process.argv[3] ?? 'reforged-shots')];
mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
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

const list = (k, d) => (process.env[k] ? process.env[k].split(',') : d);
const SHIPS = list('SHIPS', ['skiff', 'trimaran', 'brig', 'ironwake']);
const FITS = list('FITS', ['bare', 'mid', 'full']);
// fit presets: bare (as found), mid (six early upgrades, the crane among them), full (every boat upgrade; `all` would add the vehicles too)
const FIT = {
  bare: '',
  mid: 'sail_canvas,engine_outboard,cargo_crate,compass_brass,deck_lights,salvage_crane',
  full: 'sail_canvas,sail_cutter,engine_outboard,engine_twin,hull_copper,hull_armor,cargo_crate,cargo_net,tank_drums,rudder_ash,compass_brass,radar_mast,salvage_crane,harpoon_turret,solar_array,deck_turbine,cabin_container,deck_lights,fishing_rig',
  all: 'all',
};
// open water east of Driftholm; yaw is the camera's offset from the heading (0 = from astern)
const SHOTS = [
  { id: 'chase', x: 60, z: 96, h: 0.6, yaw: 0, pitch: 0.3, zoom: 1, tod: 0.42 },
  { id: 'side', x: 60, z: 96, h: 0.6, yaw: 1.45, pitch: 0.2, zoom: 1, tod: 0.42 },
  { id: 'quarter', x: 60, z: 96, h: 0.6, yaw: 2.45, pitch: 0.26, zoom: 1, tod: 0.42 },
  { id: 'dusk', x: 60, z: 96, h: 0.6, yaw: 1.1, pitch: 0.24, zoom: 1, tod: 0.74 },
  { id: 'close', x: 60, z: 96, h: 0.6, yaw: 2.2, pitch: 0.2, zoom: 0.55, tod: 0.42 },
  { id: 'helm', x: 60, z: 96, h: 0.6, yaw: 0.5, pitch: 0.42, zoom: 0.55, tod: 0.42 },
  { id: 'night', x: 60, z: 96, h: 0.6, yaw: 2.2, pitch: 0.2, zoom: 0.7, tod: 0.95 },
  { id: 'storm', x: 60, z: 96, h: 0.6, yaw: 2.2, pitch: 0.2, zoom: 0.7, tod: 0.5, storm: 1 },
  { id: 'far', x: 60, z: 96, h: 0.6, yaw: 0.9, pitch: 0.34, zoom: 1.8, tod: 0.42 },
]
  // AT=x,z,heading moves every shot to that spot (the default water east of Driftholm is beside the Rustfang Toll now)
  .map((s) => (process.env.AT ? { ...s, ...Object.fromEntries(['x', 'z', 'h'].map((k, i) => [k, Number(process.env.AT.split(',')[i] ?? s[k])])) } : s))
  .filter((s) => !process.env.SHOTS || process.env.SHOTS.split(',').includes(s.id));
const VIEWPORTS = [
  { id: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, scale: 2 },
  { id: 'desktop', viewport: { width: 1280, height: 720 }, isMobile: false, hasTouch: false, scale: 1 },
].filter((v) => !process.env.VP || process.env.VP === v.id);

const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const perf = {};
for (const vp of VIEWPORTS) {
  for (const ship of SHIPS) {
    for (const fit of FITS) {
      const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: vp.scale });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => {
        console.error(`${vp.id}/${ship}: page error ${e.message}`);
        process.exitCode = 1;
      });
      await page.goto(`${url}/?ship=${ship}${FIT[fit] ? `&upgrades=${FIT[fit]}` : ''}${process.env.QUERY ? `&${process.env.QUERY}` : ''}`);
      await page.waitForFunction(() => window.__game?.ship, null, { timeout: 120000 });
      await page.getByText('SET SAIL').click({ timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(1200);
      const clear = async () => {
        for (let i = 0; i < 5; i++) {
          const b = await page.$('button:visible:has-text("EARNED"), button:visible:has-text("Let"), button:visible:has-text("OK"), button:visible:has-text("Got it"), button:visible:has-text("Nice"), button:visible:has-text("Onward")');
          if (!b) break;
          await b.click({ force: true }).catch(() => {});
          await page.waitForTimeout(350);
        }
      };
      await clear();
      await page.evaluate(() => {
        const g = window.__game;
        g.started = true;
        window.__shot = null;
        setInterval(() => {
          const s = window.__shot;
          if (!s) return;
          g.boat.docked = false;
          g.boat.anchored = false;
          g.boat.x = s.x;
          g.boat.z = s.z;
          g.boat.heading = s.h;
          g.boat.speed = 0;
          g.ui.joy.x = 0;
          g.ui.joy.y = 0;
          g.camYaw = s.h + s.yaw;
          g.camPitch = s.pitch;
          g.zoom = s.zoom;
          g.atmo.time = s.tod;
          g.atmo.squall = s.storm ?? 0;
          g.atmo.storm = s.storm ?? 0; // pinned, not ramped in or out
        }, 4);
      });
      if (process.env.NOHUD) await page.addStyleTag({ content: '#ui, .hud, [class*="hud"] { visibility: hidden !important; }' });
      for (const s of SHOTS) {
        await page.evaluate((s) => (window.__shot = s), s);
        await page.waitForTimeout(1200);
        await clear();
        const t0 = await page.evaluate(() => window.__game.renderT);
        await page.waitForFunction((t) => window.__game.renderT >= t, t0 + 2.0, { timeout: 180000, polling: 100 });
        const ms = await page.evaluate(
          () =>
            new Promise((r) => {
              let n = 0;
              const a = performance.now();
              const f = () => (++n < 16 ? requestAnimationFrame(f) : r((performance.now() - a) / n));
              requestAnimationFrame(f);
            })
        );
        await clear();
        const info = await page.evaluate(() => ({ calls: window.__game.renderer.info.render.calls, tris: window.__game.renderer.info.render.triangles }));
        const key = `${vp.id}-${ship}-${fit}-${s.id}`;
        perf[key] = { msPerFrame: +ms.toFixed(1), ...info };
        await page.screenshot({ path: `${out}/${key}.png` });
        console.log(key, perf[key]);
      }
      await ctx.close();
    }
  }
}
writeFileSync(`${out}/perf.json`, JSON.stringify(perf, null, 2));
await browser.close();
server.close();
