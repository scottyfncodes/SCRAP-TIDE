// Phase 3, Batch 4 cost check: frame time, draw calls, triangles and JS heap at each settlement, the build before and
// after, on the iPhone 13 profile at DPR 1 (so software GL renders enough frames to time). The builds alternate
// (A, B, A, B …) so drift in the machine hits both equally.
//
//   node scripts/batch4-perf.mjs <before dist> <after dist> [rounds=3]
//
// SwiftShader is a CPU rasteriser: its milliseconds are a relative check between two builds on one machine, never a
// device frame rate. Draw calls and triangles are exact.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const [A, B] = [resolve(process.argv[2]), resolve(process.argv[3])];
const ROUNDS = +(process.argv[4] ?? 3);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const serve = async (dist) => {
  const s = createServer(async (req, res) => {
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
  await new Promise((r) => s.listen(0, r));
  return `http://127.0.0.1:${s.address().port}`;
};
const urls = { before: await serve(A), after: await serve(B) };
// the approach (160 m) and dock-range (70 m) frames of scripts/batch4-shots.mjs, at noon
const FRAMES = [];
for (const [place, c, dir] of [['driftholm', [6, 186], [0.1, -1]], ['hollow', [-232, -62], [0.87, 0.5]], ['helios', [-540, 166], [0.82, -0.57]]]) {
  const n = Math.hypot(...dir), ux = dir[0] / n, uz = dir[1] / n;
  for (const [range, d] of [['approach', 160], ['dock', 70]]) FRAMES.push({ id: `${place}_${range}`, x: c[0] + ux * d, z: c[1] + uz * d, h: Math.atan2(-ux, -uz) });
}
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const out = {};
for (let round = 0; round < ROUNDS; round++) {
  for (const build of round % 2 ? ['after', 'before'] : ['before', 'after']) {
    const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'], deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const t0 = Date.now();
    await page.goto(`${urls[build]}/?ship=skiff`);
    await page.waitForFunction(() => window.__game?.ship, null, { timeout: 240000 });
    const boot = (Date.now() - t0) / 1000;
    // every mesh the world built (a structural draw-call count, independent of what is on screen or spawned later)
    const meshes = await page.evaluate(() => {
      let n = 0;
      window.__game.drowned && window.__game.scene.traverse((o) => o.isMesh && n++);
      return n;
    });
    ((out.meshes ??= { before: [], after: [] })[build]).push(meshes);
    await page.getByText('SET SAIL').click({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      const g = window.__game;
      g.started = true;
      g.store.data.quest = 'free';
      g.ui.queueReveal = () => {};
      document.querySelectorAll('.reveal').forEach((e) => e.remove());
      setInterval(() => {
        const s = window.__at;
        if (!s) return;
        g.atmo.time = 0.5;
        g.atmo.storm = g.atmo.squall = 0;
        g.ui.joy.x = g.ui.joy.y = 0;
        g.mode = 'sail';
        Object.assign(g.boat, { docked: false, anchored: false, x: s.x, z: s.z, heading: s.h, speed: 0 });
        g.camYaw = s.h;
        g.camPitch = 0.15;
        g.zoom = 1;
        for (const q of g.raiders.list) if (q.state === 'chase') Object.assign(q, { state: 'patrol', timer: 99 });
        g.store.data.hull = g.store.stats.hullMax;
      }, 4);
    });
    for (const f of FRAMES) {
      await page.evaluate((f) => (window.__at = f), f);
      const a = await page.evaluate(() => window.__game.renderT);
      await page.waitForFunction((t) => window.__game.renderT >= t, a + 1.5, { timeout: 300000, polling: 100 });
      const r = await page.evaluate(() => new Promise((res) => {
        const ts = [];
        let last = performance.now();
        const step = (now) => {
          ts.push(now - last);
          last = now;
          if (ts.length < 40) requestAnimationFrame(step);
          else {
            const g = window.__game, s = ts.slice(4).sort((x, y) => x - y);
            res({ p50: s[Math.floor(s.length / 2)], p95: s[Math.floor(s.length * 0.95)], calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null });
          }
        };
        requestAnimationFrame(step);
      }));
      ((out[f.id] ??= { before: [], after: [] })[build]).push(r);
    }
    ((out.boot ??= { before: [], after: [] })[build]).push(boot);
    await ctx.close();
    console.log(`round ${round} ${build} done (boot ${boot.toFixed(1)} s)`);
  }
}
const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const table = {};
for (const [id, v] of Object.entries(out)) {
  if (id === 'meshes') {
    table.meshesAtBoot = `${med(v.before)} → ${med(v.after)}`;
    continue;
  }
  if (id === 'boot') {
    table.boot = { beforeS: +med(v.before).toFixed(1), afterS: +med(v.after).toFixed(1) };
    continue;
  }
  const s = (b, k) => +med(v[b].map((r) => r[k])).toFixed(1);
  table[id] = {
    calls: `${s('before', 'calls')} → ${s('after', 'calls')}`,
    tris: `${(s('before', 'tris') / 1000).toFixed(1)}k → ${(s('after', 'tris') / 1000).toFixed(1)}k`,
    msP50: `${s('before', 'p50')} → ${s('after', 'p50')}`,
    msP95: `${s('before', 'p95')} → ${s('after', 'p95')}`,
    heapMB: `${s('before', 'heapMB')} → ${s('after', 'heapMB')}`,
  };
}
console.log(JSON.stringify(table, null, 2));
await browser.close();
process.exit(0);
