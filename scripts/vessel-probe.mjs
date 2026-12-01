// Probe a vessel in the running game (Reforged, reopened: docs/reforged/reopened/): her own triangles and meshes (the
// ship group only, not the world), the captain's steering hand measured against the tiller or the wheel rim (in the
// rim's own plane, as tests/e2e/play.cjs does), and her sails' rest angles. Preview visits only (?ship=, &upgrades=):
// nothing is saved. Headless Chromium on SwiftShader, iPhone 13 viewport.
//
//   node scripts/vessel-probe.mjs <built dist folder> [ships=brig] [fits=bare,full]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const dist = resolve(process.argv[2] ?? 'dist');
const SHIPS = (process.argv[3] ?? 'brig').split(',');
const FITS = (process.argv[4] ?? 'bare,full').split(',');
const FIT = {
  bare: '',
  full: 'sail_canvas,sail_cutter,engine_outboard,engine_twin,hull_copper,hull_armor,cargo_crate,cargo_net,tank_drums,rudder_ash,compass_brass,radar_mast,salvage_crane,harpoon_turret,solar_array,deck_turbine,cabin_container,deck_lights,fishing_rig',
};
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
for (const ship of SHIPS) {
  for (const fit of FITS) {
    const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'] });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${url}/?ship=${ship}${FIT[fit] ? `&upgrades=${FIT[fit]}` : ''}`);
    await page.waitForFunction(() => window.__game?.ship, null, { timeout: 120000 });
    await page.getByText('SET SAIL').click({ timeout: 30000 }).catch(() => {});
    // let lazy model files arrive and the ship rebuild with them, and the captain settle at the helm
    const t0 = await page.evaluate(() => window.__game.renderT);
    await page.waitForFunction((t) => window.__game.renderT >= t, t0 + 4, { timeout: 240000, polling: 200 });
    const r = await page.evaluate(() => {
      const G = window.__game;
      let tris = 0, meshes = 0;
      G.shipRoot.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        meshes++;
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      });
      const st = G.ship.helm;
      G.shipRoot.updateMatrixWorld(true);
      const inv = G.shipRoot.matrixWorld.clone().invert();
      const at = (bone) => { let o = null; G.captain?.char?.root?.traverse((b) => { if (b.name.endsWith(bone)) o = b; }); return o ? o.getWorldPosition(G.captain.root.position.clone()).applyMatrix4(inv) : null; };
      const hand = st.tiller ? (st.tiller.hand === 'L' ? 'LeftHand' : 'RightHand') : st.wheel.left !== undefined ? 'LeftHand' : 'RightHand';
      const h = at(hand);
      let off = null;
      if (h && st.tiller) off = Math.abs(h.distanceTo(st.tiller.pivot) - st.tiller.grip.distanceTo(st.tiller.pivot));
      else if (h) {
        const t = st.wheel.tilt || 0, ay = Math.sin(t), az = -Math.cos(t);
        const dx = h.x - st.wheel.hub.x, dy = h.y - st.wheel.hub.y, dz = h.z - st.wheel.hub.z, along = dy * ay + dz * az;
        off = Math.abs(Math.hypot(dx, dy - along * ay, dz - along * az) - st.wheel.radius);
      }
      return {
        vessel: G.store.data.vessel, tris, meshes, stance: st.stance,
        handOff: off === null ? null : +off.toFixed(3), sails: G.ship.sails.length, rests: G.ship.sails.map((s) => s.userData.rest ?? 0),
      };
    });
    console.log(JSON.stringify({ ship, fit, ...r, errors }));
    await ctx.close();
  }
}
await browser.close();
server.close();
