// Phase 3, Batch 4 (docs/reforged/phase3/): matched captures of the three settlements from the sea, at iPhone 13
// portrait, from the first sighting on the usual approach in to the dock, at noon, dusk and night, with the draw calls,
// triangles and compiled shader programs of every frame. Each settlement is also rendered as a solid silhouette
// (no textures, colour, lights, fog or signage; the sea, the sky and the boat hidden) from the same camera, so the
// "can it be named from its silhouette alone" test runs on the same frames the player sees.
// (Derived from scripts/batch3-shots.mjs; needs no measurement hook, so it runs on the build before and after.)
//
//   node scripts/batch4-shots.mjs <built dist folder> <output folder>
//   SHOTS=hollow_sighting CONDS=noon node scripts/batch4-shots.mjs dist out      (subsets)
//
// Serves the folder itself and opens a ?ship=skiff preview (sandboxed: nothing is saved). The clock, weather, boat,
// camera and raiders are pinned, so a run against the build before and after a change gives the same frames.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const [dist, out] = [resolve(process.argv[2] ?? 'dist'), resolve(process.argv[3] ?? 'batch4-shots')];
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

// Each settlement: its centre (c), how far its buildings reach (r, for the silhouette), and the bearing it is
// approached from on the usual route (dir, a unit vector from the centre out to the boat): Driftholm from the harbour
// mouth, Rooftop Hollow from Driftholm's side (60°: the direct line crosses an island), Rig Helios from Rooftop Hollow. The boat sits d metres out on that bearing,
// heading in, with the camera behind it as the player sails (yaw 0, the default pitch and zoom).
const PLACES = {
  driftholm: { c: [6, 186], r: 85, dir: [0.1, -1] },
  hollow: { c: [-232, -62], r: 55, dir: [0.87, 0.5] },
  helios: { c: [-540, 166], r: 70, dir: [0.82, -0.57] },
};
const DIST = { sighting: 320, approach: 160, dock: 70 };
const SHOTS = [];
for (const [place, p] of Object.entries(PLACES)) {
  const n = Math.hypot(...p.dir), ux = p.dir[0] / n, uz = p.dir[1] / n;
  for (const [range, d] of Object.entries(DIST)) {
    SHOTS.push({ id: `${place}_${range}`, place, range, x: p.c[0] + ux * d, z: p.c[1] + uz * d, h: Math.atan2(-ux, -uz), yaw: 0, pitch: 0.15, zoom: 1, c: p.c, r: p.r, silhouette: range !== 'dock' });
  }
}
// close-ups of the two new signatures in the game's own light: the camera pinned (pos, look) instead of following the
// boat, which stays parked at the dock-range spot
SHOTS.push(
  { ...SHOTS.find((q) => q.id === 'hollow_dock'), id: 'hollow_detail', silhouette: false, cam: { pos: [-204, 40, -36], look: [-236, 27, -70] } },
  { ...SHOTS.find((q) => q.id === 'helios_dock'), id: 'helios_detail', silhouette: false, cam: { pos: [-582, 27, 214], look: [-561, 20, 166] } },
);
const CONDS = [
  { id: 'noon', tod: 0.5, storm: 0 },
  { id: 'dusk', tod: 0.78, storm: 0 },
  { id: 'night', tod: 0.95, storm: 0 },
];
const pick = (env, all) => (process.env[env] ? all.filter((x) => process.env[env].split(',').includes(x.id)) : all);

const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'] });
// a subset run (SHOTS=…) adds to the folder's report rather than replacing it
const report = existsSync(`${out}/report.json`) ? JSON.parse(readFileSync(`${out}/report.json`, 'utf8')) : {};
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error(`page error ${e.message}`));
const t0 = Date.now();
// MEASURE=1: a `?dev=measure` visit (src/state/dev.ts) that only measures each signature's own size on screen, from
// the hooks (the Hollow's and Helios's sampled points, the Signal Stack's base and top); no captures, and its draw
// calls are not comparable (the measurement visit compiles extra shader code)
const MEASURE = !!process.env.MEASURE;
await page.goto(`${url}/?ship=skiff${MEASURE ? '&dev=measure' : ''}`);
await page.waitForFunction(() => window.__game?.ship, null, { timeout: 240000 });
report.bootSeconds = +((Date.now() - t0) / 1000).toFixed(1);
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
await page.evaluate(() => {
  const g = window.__game;
  g.started = true;
  g.store.data.quest = 'free';
  g.ui.queueReveal = () => {};
  g.store.data.flags.includes('met_raiders') || g.store.data.flags.push('met_raiders');
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.narr{display:none!important}' }));
  window.__shot = null;
  const follow = g.updateCamera;
  g.updateCamera = function (dt) {
    follow.call(this, dt);
    const c = window.__shot?.cam;
    if (!c) return;
    this.camera.position.set(...c.pos);
    this.camera.lookAt(...c.look);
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
    Object.assign(g.boat, { docked: false, anchored: false, x: s.x, z: s.z, heading: s.h, speed: 0 });
    g.camYaw = s.h + s.yaw;
    for (const q of g.raiders.list) if (q.state === 'chase') Object.assign(q, { state: 'patrol', timer: 99 });
    g.store.data.hull = g.store.stats.hullMax;
  }, 4);
});
const settle = async (sec) => {
  const a = await page.evaluate(() => window.__game.renderT);
  await page.waitForFunction((t) => window.__game.renderT >= t, a + sec, { timeout: 300000, polling: 100 });
};
const silhouettes = {};
for (const s of pick('SHOTS', SHOTS)) {
  for (const c of pick('CONDS', CONDS)) {
    const key = `${s.id}-${c.id}`;
    await page.evaluate((s) => (window.__shot = s), { ...s, tod: c.tod, storm: c.storm });
    await page.waitForTimeout(600);
    await clear();
    await settle(1.4);
    await clear();
    if (MEASURE) {
      const sig = await page.evaluate((place) => {
        const g = window.__game, W = innerWidth, H = innerHeight;
        // the structure's mass only: the Hollow's roof plant above the roof (not the hose down the face), the market
        // above 10 m (not the bucket's rope to the water)
        const floor = { hollow: g.drowned.hollowTop, helios: 10 }[place] ?? -Infinity;
        const pts = place === 'driftholm' ? (g.env.probe ? [g.env.probe.stackBase, g.env.probe.stackTop] : []) : (g.drowned.probe?.[place] ?? []).filter((v) => v.y >= floor);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, seen = 0;
        g.camera.updateMatrixWorld();
        for (const v of pts) {
          const q = v.clone().project(g.camera);
          if (q.z > 1) continue;
          const x = ((q.x + 1) / 2) * W, y = ((1 - q.y) / 2) * H;
          seen++;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        return seen ? { heightPx: +(y1 - y0).toFixed(1), widthPx: place === 'driftholm' ? null : +(x1 - x0).toFixed(1), topY: +y0.toFixed(1), points: pts.length } : null;
      }, s.place);
      report[`${s.id}-signature`] = sig;
      console.log(`${s.id}-signature`, JSON.stringify(sig));
      break;
    }
    const row = await page.evaluate(() => {
      const G = window.__game, r = G.renderer;
      return { calls: r.info.render.calls, tris: r.info.render.triangles, programs: r.info.programs?.length ?? null, geometries: r.info.memory.geometries };
    });
    await page.screenshot({ path: `${out}/${key}.png`, timeout: 180000 });
    report[key] = row;
    writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
    console.log(key, JSON.stringify(row));
    if (s.silhouette && c.id === 'noon') {
      // The settlement alone, solid black on white, from this camera: everything within r of its centre (its
      // buildings, kit and the drowned structure it is built on), and nothing else. No THREE import is needed: the
      // render target class comes from the sun's shadow map, the material from the game's own unlit glow material.
      const sil = await page.evaluate(({ c, r }) => {
        const g = window.__game, R = g.renderer, scene = g.scene, cam = g.camera;
        let rtClass = null;
        scene.traverse((o) => { if (!rtClass && o.shadow?.map) rtClass = o.shadow.map.constructor; });
        let basic = null;
        scene.traverse((o) => { if (!basic && o.isMesh && o.material?.isMeshBasicMaterial && !Array.isArray(o.material)) basic = o.material; });
        const black = basic.clone();
        black.vertexColors = false;
        black.color.setRGB(0, 0, 0);
        black.fog = false;
        black.side = 2;
        const hidden = [];
        const keep = (o) => {
          // a world-space box of o's geometry (bounding spheres of children, transformed)
          let cx = 0, cz = 0, n = 0, big = 0;
          o.updateMatrixWorld(true);
          o.traverse((m) => {
            if (!m.isMesh || !m.geometry) return;
            if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
            const bs = m.geometry.boundingSphere, p = bs.center.clone().applyMatrix4(m.matrixWorld);
            const sc = m.matrixWorld.getMaxScaleOnAxis();
            big = Math.max(big, bs.radius * sc);
            cx += p.x; cz += p.z; n++;
          });
          if (!n) return false;
          return Math.hypot(cx / n - c[0], cz / n - c[1]) < r && big < 220;
        };
        for (const o of scene.children) if (o.visible && !keep(o)) { o.visible = false; hidden.push(o); }
        const fog = scene.fog, bg = scene.background, om = scene.overrideMaterial;
        scene.fog = null;
        scene.background = null;
        scene.overrideMaterial = black;
        const W = innerWidth, H = innerHeight;
        const rt = new rtClass(W, H);
        R.setRenderTarget(rt);
        R.setClearColor(0xffffff, 1);
        R.clear();
        R.render(scene, cam);
        const px = new Uint8Array(W * H * 4);
        R.readRenderTargetPixels(rt, 0, 0, W, H, px);
        R.setRenderTarget(null);
        rt.dispose();
        scene.fog = fog;
        scene.background = bg;
        scene.overrideMaterial = om;
        for (const o of hidden) o.visible = true;
        // mask (row 0 = top of the screen), its bounding box, and a picture of it
        const mask = new Uint8Array(W * H);
        let x0 = W, x1 = -1, y0 = H, y1 = -1, area = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = ((H - 1 - y) * W + x) * 4;
          if (px[i] < 128) {
            mask[y * W + x] = 1;
            area++;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
        const cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const cx = cv.getContext('2d'), img = cx.createImageData(W, H);
        for (let i = 0; i < W * H; i++) {
          const v = mask[i] ? 18 : 246;
          img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
          img.data[i * 4 + 3] = 255;
        }
        cx.putImageData(img, 0, 0);
        // the silhouette's outline normalised to 48 × 48 (feet on the bottom row, centred), for comparing shapes
        const N = 48, norm = new Array(N * N).fill(0);
        if (x1 >= x0) {
          const h = y1 - y0 + 1, w = x1 - x0 + 1, s = Math.max(h, w) / N, ox = (N - w / s) / 2, oy = N - h / s;
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (mask[y * W + x]) {
            const nx = Math.floor(ox + (x - x0) / s), ny = Math.floor(oy + (y - y0) / s);
            if (nx >= 0 && nx < N && ny >= 0 && ny < N) norm[ny * N + nx] = 1;
          }
        }
        return { png: cv.toDataURL('image/png'), box: x1 >= x0 ? { x0, y0, x1, y1 } : null, heightPx: x1 >= x0 ? y1 - y0 + 1 : 0, widthPx: x1 >= x0 ? x1 - x0 + 1 : 0, area, norm, viewport: [W, H] };
      }, { c: s.c, r: s.r });
      writeFileSync(`${out}/${s.id}-silhouette.png`, Buffer.from(sil.png.split(',')[1], 'base64'));
      silhouettes[s.id] = sil.norm;
      report[`${s.id}-silhouette`] = { box: sil.box, heightPx: sil.heightPx, widthPx: sil.widthPx, areaPx: sil.area, viewport: sil.viewport };
      console.log(`${s.id}-silhouette`, JSON.stringify(report[`${s.id}-silhouette`]));
    }
  }
}
// How alike the three settlements' silhouettes are, range by range (IoU of the normalised outlines: 1 = the same shape)
for (const range of Object.keys(DIST)) {
  const ids = Object.keys(PLACES).map((p) => `${p}_${range}`).filter((id) => silhouettes[id]);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = silhouettes[ids[i]], b = silhouettes[ids[j]];
    let inter = 0, uni = 0;
    for (let k = 0; k < a.length; k++) {
      inter += a[k] & b[k];
      uni += a[k] | b[k];
    }
    (report.silhouetteIoU ??= {})[`${ids[i]} vs ${ids[j]}`] = +(inter / Math.max(1, uni)).toFixed(3);
  }
}
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.silhouetteIoU));
await browser.close();
server.close();
