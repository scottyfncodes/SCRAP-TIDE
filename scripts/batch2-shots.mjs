// Phase 3, Batch 2 (docs/reforged/phase3/): matched captures of the captain at the helm of all four vessels, the
// captain on foot, a Rustfang rider alongside and the Rustfang Toll, at iPhone 13 portrait, with the helm fit and
// the draw calls and triangles of every frame.
//
//   node scripts/batch2-shots.mjs <built dist folder> <output folder>
//   SHOTS=helm_sloop,toll CONDS=noon node scripts/batch2-shots.mjs dist out      (subsets)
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
const [dist, out] = [resolve(process.argv[2] ?? 'dist'), resolve(process.argv[3] ?? 'batch2-shots')];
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

// x, z: where the boat is parked; h: heading (0 = +z); yaw: camera offset from the heading; pitch; zoom (0.55 is the
// closest the player can pinch to). raiders: pin up to two raiders (x, z, heading). foot: the captain on the pier root.
const HELM = (ship) => ({ id: `helm_${ship}`, ship, x: -40, z: 120, h: 1.2, yaw: 2.35, pitch: 0.24, zoom: 0.55, helm: true });
const SHOTS = [
  HELM('skiff'), HELM('sloop'), HELM('brig'), HELM('ironwake'),
  { id: 'rider', ship: 'sloop', x: 236, z: 560, h: 0.75, yaw: -0.5, pitch: 0.2, zoom: 0.75, raiders: [[241, 566, 0.9]] },
  { id: 'raiders', ship: 'sloop', x: 236, z: 560, h: 0.75, yaw: 0.0, pitch: 0.26, zoom: 1, raiders: [[248, 580, -2.3], [258, 572, -2.0]] },
  { id: 'toll', ship: 'skiff', x: 47, z: 133, h: 2.5, yaw: 0.0, pitch: 0.22, zoom: 1, raiders: [[57, 118, -0.6], [73, 113, -2.0]] },
  { id: 'toll_close', ship: 'skiff', x: 56, z: 126, h: 2.6, yaw: 0.15, pitch: 0.2, zoom: 0.7, raiders: [[60, 114, -0.4], [70, 112, -2.2]] },
  { id: 'toll_view', ship: 'skiff', x: 36, z: 74, h: 0.6, yaw: 0, pitch: 0.34, zoom: 0.9, raiders: [[58, 104, 2.1], [70, 99, 2.1]] },
  { id: 'rider_side', ship: 'sloop', x: 236, z: 560, h: 0.75, yaw: 0, pitch: 0.34, zoom: 0.7, raiders: [[238.3, 573.2, 2.3]] },
  { id: 'foot', ship: 'skiff', foot: { x: 3, dz: 9, heading: 2.55 }, yaw: 0, pitch: 0.3, zoom: 0.7 },
];
const CONDS = [
  { id: 'noon', tod: 0.5, storm: 0 },
  { id: 'dusk', tod: 0.78, storm: 0 },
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
  await page.waitForFunction(() => !!window.__game.captain.char, null, { timeout: 180000 }).catch(() => console.warn('captain rig did not load'));
  await page.evaluate(() => {
    const g = window.__game;
    g.started = true;
    g.store.data.quest = 'free';
    g.store.data.flags.includes('met_raiders') || g.store.data.flags.push('met_raiders');
    document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
    window.__shot = null;
    setInterval(() => {
      const s = window.__shot;
      if (!s) return;
      g.atmo.time = s.tod;
      g.atmo.squall = s.storm;
      g.atmo.storm = s.storm;
      g.ui.joy.x = 0;
      g.ui.joy.y = 0;
      g.zoom = s.zoom ?? 1;
      g.camPitch = s.pitch;
      if (s.foot) {
        g.mode = 'foot';
        g.boat.docked = true;
        Object.assign(g.foot, { x: s.foot.x, z: g.env.boatRects.find((r) => r.x0 === -3).z1 - 6 + s.foot.dz, heading: s.foot.heading, speed: 0, vel: 0 });
        g.camYaw = s.foot.heading + s.yaw;
      } else {
        g.mode = 'sail';
        Object.assign(g.boat, { docked: false, anchored: false, x: s.x, z: s.z, heading: s.h, speed: 0 });
        g.camYaw = s.h + s.yaw;
      }
      // raiders: pinned in place, never chasing, so nothing rams or steals mid-capture
      const rs = g.raiders.list;
      for (const q of rs) if (q.state === 'chase') Object.assign(q, { state: 'patrol', timer: 99 });
      g.store.data.hull = g.store.stats.hullMax;
      (s.raiders ?? []).forEach(([x, z, h], i) => {
        const near = rs.filter((q) => Math.hypot(q.zone.x - x, q.zone.z - z) < q.zone.r + 120);
        const r = near[i];
        if (r) Object.assign(r, { x, z, heading: h, speed: 0, state: 'patrol', timer: 99 });
      });
    }, 4);
  });
  for (const s of shots.filter((q) => q.ship === ship)) {
    for (const c of pick('CONDS', CONDS)) {
      const key = `${s.id}-${c.id}`;
      await page.evaluate((s) => (window.__shot = s), { ...s, tod: c.tod, storm: c.storm });
      await page.waitForTimeout(800);
      await clear();
      const t0 = await page.evaluate(() => window.__game.renderT);
      await page.waitForFunction((t) => window.__game.renderT >= t, t0 + 1.4, { timeout: 300000, polling: 100 });
      await clear();
      const row = await page.evaluate(() => {
        const G = window.__game;
        const info = { calls: G.renderer.info.render.calls, tris: G.renderer.info.render.triangles };
        const cap = G.captain.char;
        info.captain = cap ? cap.root.children.map((o) => o.name).find((n) => /captain/.test(n)) ?? 'rigged' : 'stand-in';
        info.raiders = G.raiders.list.map((r) => `${r.zone.id}:${r.run ? 'runner' : 'jawboat'}:${r.run ? (r.run.rider ? 'rider' : 'none') : r.crew.length}`);
        return info;
      });
      if (s.helm) {
        row.helm = await page.evaluate(() => {
          const G = window.__game;
          const st = G.ship.helm;
          G.shipRoot.updateMatrixWorld(true);
          const inv = G.shipRoot.matrixWorld.clone().invert();
          const at = (bone) => {
            let o = null;
            G.captain.char.root.traverse((b) => b.name.endsWith(bone) && (o = b));
            return o.getWorldPosition(G.captain.root.position.clone()).applyMatrix4(inv);
          };
          const hand = st.tiller ? (st.tiller.hand === 'L' ? 'LeftHand' : 'RightHand') : st.wheel.left !== undefined ? 'LeftHand' : 'RightHand';
          const h = at(hand);
          const off = st.tiller ? Math.abs(h.distanceTo(st.tiller.pivot) - st.tiller.grip.distanceTo(st.tiller.pivot)) : Math.abs(Math.hypot(h.x - st.wheel.hub.x, h.y - st.wheel.hub.y) - st.wheel.radius);
          return { stance: st.stance, handOff: +off.toFixed(3), feetApart: +at('LeftFoot').distanceTo(at('RightFoot')).toFixed(2), headY: +at('Head').y.toFixed(2) };
        });
      }
      await page.screenshot({ path: `${out}/${key}.png`, timeout: 180000 });
      report[key] = row;
      console.log(key, JSON.stringify(row));
    }
  }
  await page.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
await browser.close();
server.close();
