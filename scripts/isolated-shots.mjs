// Isolated, in-engine renders of a vessel (Reforged, reopened: docs/reforged/reopened/): the game's own ship builder,
// sails, paint and lighting, with only the boat, her crew and the lights on the camera's layer (the sea, sky, world and HUD left out) over a plain backdrop, so two vessels (or two
// builds of one) compare on shape alone. Matched cameras, noon light.
//
//   node scripts/isolated-shots.mjs <built dist folder> <output folder>
//   SHIPS=trimaran,skiff  FITS=bare,full  VIEWS=quarter,side,stern  to narrow a run
//
// Preview visits only (?ship=, &upgrades=): nothing is saved. Headless Chromium on SwiftShader.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const [dist, out] = [resolve(process.argv[2] ?? 'dist'), resolve(process.argv[3] ?? 'isolated-shots')];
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
const SHIPS = list('SHIPS', ['skiff', 'trimaran']);
const FITS = list('FITS', ['bare', 'full']);
const FIT = {
  bare: '',
  full: 'sail_canvas,sail_cutter,engine_outboard,engine_twin,hull_copper,hull_armor,cargo_crate,cargo_net,tank_drums,rudder_ash,compass_brass,radar_mast,salvage_crane,harpoon_turret,solar_array,deck_turbine,cabin_container,deck_lights,fishing_rig',
};
// yaw is the camera's offset from the heading (0 = from astern); one zoom per vessel so each fills the frame
const VIEWS = [
  { id: 'quarter', yaw: 2.35, pitch: 0.26 },
  { id: 'side', yaw: 1.57, pitch: 0.12 },
  { id: 'stern', yaw: 0.45, pitch: 0.3 },
].filter((v) => !process.env.VIEWS || process.env.VIEWS.split(',').includes(v.id));
const ZOOM = { skiff: 0.5, trimaran: 0.85 };

const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const ship of SHIPS) {
  for (const fit of FITS) {
    const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => {
      console.error(`${ship}: page error ${e.message}`);
      process.exitCode = 1;
    });
    await page.goto(`${url}/?ship=${ship}${FIT[fit] ? `&upgrades=${FIT[fit]}` : ''}`);
    await page.waitForFunction(() => window.__game?.ship, null, { timeout: 120000 });
    await page.getByText('SET SAIL').click({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) {
      const b = await page.$('.reveal button:visible, button:visible:has-text("EARNED"), button:visible:has-text("Let"), button:visible:has-text("OK"), button:visible:has-text("Got it")');
      if (!b) break;
      await b.click({ force: true, timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
    }
    await page.addStyleTag({ content: '#ui, .hud, [class*="hud"], .stick, .toast, .stamp, body > div:not(:has(canvas)) { visibility: hidden !important; }' });
    await page.evaluate(() => {
      const g = window.__game;
      g.started = true;
      window.__view = null;
      setInterval(() => {
        const v = window.__view;
        if (!v) return;
        Object.assign(g.boat, { docked: false, anchored: false, x: -40, z: 120, heading: 1.2, speed: 0 });
        g.ui.joy.x = 0;
        g.ui.joy.y = 0;
        g.camYaw = 1.2 + v.yaw;
        g.camPitch = v.pitch;
        g.zoom = v.zoom;
        g.atmo.time = 0.45;
        g.atmo.squall = 0;
        g.atmo.storm = 0;
      }, 4);
      // only the boat (and her captain and crew), over the plain sky colour. (Fog stays: clearing it recompiles every shader.) Re-applied twice a
      // second (a scene-wide traverse every frame would starve the game loop on software GL)
      // (by camera layer, not by hiding things: the game's own logic reads and sets visibility)
      const ISO = 5;
      const isolate = () => {
        g.shipRoot.traverse((o) => o.layers.enable(ISO));
        g.captain?.root?.traverse?.((o) => o.layers.enable(ISO));
        g.scene.traverse((o) => o.isLight && o.layers.enable(ISO));
        g.camera.layers.set(ISO);
        // (the backdrop is the scene's background, which the game paints the sky's own colour: setting it to null
        // throws in the atmosphere update every frame)
      };
      isolate();
      setInterval(isolate, 500);
    });
    for (const v of VIEWS) {
      await page.evaluate((v) => (window.__view = v), { ...v, zoom: ZOOM[ship] ?? 0.7 });
      const t0 = await page.evaluate(() => window.__game.renderT);
      await page.waitForFunction((t) => window.__game.renderT >= t, t0 + 2.0, { timeout: 180000, polling: 100 });
      await page.screenshot({ path: `${out}/iso-${ship}-${fit}-${v.id}.png` });
      console.log(`iso-${ship}-${fit}-${v.id}`);
    }
    await ctx.close();
  }
}
await browser.close();
server.close();
