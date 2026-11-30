// Phase 3, Batch 5 (docs/reforged/phase3/): matched captures of the four vessels at the normal gameplay camera, at
// noon, dusk and night: unpainted (the fleet line-up: As Found), the Ironwake in a bought paint (it must not change),
// and the Navigator's Sextant on each deck's first trophy spot, close. Draw calls and triangles for every frame.
// (Derived from scripts/batch3-shots.mjs.)
//
//   node scripts/batch5-shots.mjs <built dist folder> <output folder>
//   SHOTS=fleet_ironwake CONDS=noon node scripts/batch5-shots.mjs dist out      (subsets)
//
// Serves the folder itself and opens ?ship=<vessel> previews (sandboxed: nothing is saved). The clock, weather, boat,
// camera and raiders are pinned, so a run against the build before and after a change gives the same frames.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const [dist, out] = [resolve(process.argv[2] ?? 'dist'), resolve(process.argv[3] ?? 'batch5-shots')];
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

// the boat parked in open water off Driftholm, seen three-quarters from the side at the normal gameplay camera (zoom 1,
// the player's default pitch); `trophy`: the camera pinned close on the first trophy spot instead
const VESSELS = ['dinghy', 'sloop', 'brig', 'ironwake'];
const AT = { x: -40, z: 120, h: 1.2 };
const SHOTS = [
  ...VESSELS.map((ship) => ({ id: `fleet_${ship}`, ship, yaw: 0.9, pitch: 0.3, zoom: 1, paint: 'paint_driftwood' })),
  { id: 'paint_ironwake_crimson', ship: 'ironwake', yaw: 0.9, pitch: 0.3, zoom: 1, paint: 'paint_crimson' },
  { id: 'paint_ironwake_rust', ship: 'ironwake', yaw: 0.9, pitch: 0.3, zoom: 1, paint: 'paint_rust' },
  ...VESSELS.map((ship) => ({ id: `sextant_${ship}`, ship, yaw: 0.9, pitch: 0.3, zoom: 1, paint: 'paint_driftwood', trophy: true })),
];
const CONDS = [
  { id: 'noon', tod: 0.5, storm: 0 },
  { id: 'dusk', tod: 0.78, storm: 0 },
  { id: 'night', tod: 0.95, storm: 0 },
];
const pick = (env, all) => (process.env[env] ? all.filter((x) => process.env[env].split(',').includes(x.id)) : all);

const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'] });
const report = {};
const shots = pick('SHOTS', SHOTS);
for (const ship of [...new Set(shots.map((s) => s.ship))]) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`${ship}: page error ${e.message}`));
  await page.goto(`${url}/?ship=${ship}`);
  await page.waitForFunction(() => window.__game?.ship, null, { timeout: 240000 });
  await page.getByText('SET SAIL').click({ timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const clear = async () => {
    for (let i = 0; i < 8; i++) {
      const b = await page.$('.reveal .r-ok');
      if (!b) break;
      await b.click({ force: true }).catch(() => {});
      await page.waitForTimeout(300);
    }
  };
  await clear();
  // the Ironwake and the upgrade models load lazily: wait until the vessel's own file is in
  await page.waitForFunction(() => !!window.__game.captain.char, null, { timeout: 180000 }).catch(() => console.warn('captain rig did not load'));
  await page.evaluate((AT) => {
    const g = window.__game;
    g.started = true;
    g.store.data.quest = 'free';
    g.ui.queueReveal = () => {};
    g.store.data.crew = [];
    document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
    window.__shot = null;
    // a trophy close-up: the camera pinned on the first trophy spot, 1.8 m off it, a little above
    const follow = g.updateCamera;
    g.updateCamera = function (dt) {
      follow.call(this, dt);
      const s = window.__shot;
      if (!s?.trophy || !window.__trophyAt) return;
      const p = window.__trophyAt.clone().applyMatrix4(this.shipRoot.matrixWorld);
      const a = s.h + 0.9;
      this.camera.position.set(p.x + Math.sin(a) * 1.8, p.y + 0.7, p.z + Math.cos(a) * 1.8);
      this.camera.lookAt(p.x, p.y + 0.35, p.z);
    };
    setInterval(() => {
      const s = window.__shot;
      if (!s) return;
      g.atmo.time = s.tod;
      g.atmo.squall = s.storm;
      g.atmo.storm = s.storm;
      g.ui.joy.x = 0;
      g.ui.joy.y = 0;
      g.zoom = s.zoom;
      g.camPitch = s.pitch;
      g.mode = 'sail';
      Object.assign(g.boat, { docked: false, anchored: false, x: AT.x, z: AT.z, heading: AT.h, speed: 0 });
      g.camYaw = AT.h + s.yaw;
      for (const q of g.raiders.list) if (q.state === 'chase') Object.assign(q, { state: 'patrol', timer: 99 });
      g.store.data.hull = g.store.stats.hullMax;
    }, 4);
  }, AT);
  for (const s of shots.filter((q) => q.ship === ship)) {
    for (const c of pick('CONDS', CONDS)) {
      const key = `${s.id}-${c.id}`;
      await page.evaluate((s) => {
        const G = window.__game, d = G.store.data;
        const trophies = s.trophy ? ['sextant'] : [];
        if (d.equipped.paint !== s.paint || d.trophies.join() !== trophies.join()) {
          if (!d.cosmetics.includes(s.paint)) d.cosmetics.push(s.paint);
          d.equipped.paint = s.paint;
          d.trophies = trophies;
          G.rebuildShip();
        }
        // where the first trophy stands, in the ship's frame (read off the built deck: the trophy is merged into it)
        window.__trophyAt = null;
        if (s.trophy) {
          const spot = { dinghy: [0, 0.93, 1.9], sloop: [0, G.ship.deckY ?? 1.2, 3.2], brig: [0, 1.6, 3.2], ironwake: [0, 2.2, 4.2] }[G.store.data.vessel];
          window.__trophyAt = new G.camera.position.constructor(...spot);
        }
        window.__shot = { ...s, h: 1.2 };
      }, { ...s, tod: c.tod, storm: c.storm });
      await page.waitForTimeout(800);
      await clear();
      const t0 = await page.evaluate(() => window.__game.renderT);
      await page.waitForFunction((t) => window.__game.renderT >= t, t0 + 1.4, { timeout: 300000, polling: 100 });
      await clear();
      const row = await page.evaluate(() => {
        const G = window.__game;
        return { calls: G.renderer.info.render.calls, tris: G.renderer.info.render.triangles, programs: G.renderer.info.programs?.length ?? null, paint: G.store.data.equipped.paint };
      });
      await page.screenshot({ path: `${out}/${key}.png`, timeout: 180000 });
      report[key] = row;
      writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
      console.log(key, JSON.stringify(row));
    }
  }
  await page.close();
}
await browser.close();
server.close();
