// Phase 3, Batch 5: is a vessel exactly unchanged between two builds? Screenshots cannot say (the water is animated),
// so this hashes every mesh of the built boat (positions and vertex colours, the captain and crew left out) on each
// build, rebuilds it once more to find the meshes that are randomised on every rebuild (some fittings jitter their
// parts), leaves those out, and compares the rest.
//
//   node scripts/batch5-boatdiff.mjs <vessel>[:<paint id>] <build before> <build after>
//   e.g. node scripts/batch5-boatdiff.mjs ironwake:paint_crimson before-dist dist
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
const require = createRequire(import.meta.url);
const playwright = require('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const serve = async (dist) => { const s = createServer(async (q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; try { const b = await readFile(join(dist, p)); r.writeHead(200, { 'content-type': T[extname(p)] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise((r) => s.listen(0, r)); return `http://127.0.0.1:${s.address().port}`; };
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const [ship, paint = 'paint_driftwood'] = process.argv[2].split(':');
const res = [];
for (const dist of process.argv.slice(3)) {
  const url = await serve(resolve(dist));
  const page = await (await browser.newContext({ viewport: { width: 390, height: 664 } })).newPage();
  await page.goto(`${url}/?ship=${ship}${process.env.QUERY ? `&${process.env.QUERY}` : ""}`); // QUERY=upgrades=all to fit every upgrade
  await page.waitForFunction(() => window.__game?.ship, null, { timeout: 240000 });
  await page.getByText('SET SAIL').click({ timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(4000);
  const snap = () => page.evaluate(() => { const G = window.__game; G.store.data.crew = []; G.store.data.trophies = []; G.store.data.equipped.paint = window.__paint; const out = {}; let i = 0;
    G.ship.group.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh) return; let h = 2166136261; const eat = (a) => { for (let k = 0; k < a.length; k++) h = Math.imul(h ^ Math.round(a[k] * 4096), 16777619) >>> 0; };
      eat(o.geometry.attributes.position.array); if (o.geometry.attributes.color) eat(o.geometry.attributes.color.array); out[`${i++}:${o.name || o.parent?.name}:${o.geometry.attributes.position.count}`] = h.toString(16); }); return out; });
  await page.evaluate((p) => { window.__paint = p; const d = window.__game.store.data; d.equipped.paint = p; if (!d.cosmetics.includes(p)) d.cosmetics.push(p); window.__game.rebuildShip(); }, paint);
  const a = await snap(); await page.evaluate(() => window.__game.rebuildShip()); await page.waitForTimeout(500); const b = await snap();
  
  const unstable = Object.keys(a).filter((k) => a[k] !== b[k]);
  console.log(dist, 'meshes', Object.keys(a).length, 'differs between two rebuilds:', unstable.join(' | ') || 'none');
  res.push({ a, unstable });
}
if (res.length === 2) { const [X, Y] = res; const skip = new Set([...X.unstable, ...Y.unstable]); const x = X.a, y = Y.a; const keys = new Set([...Object.keys(x), ...Object.keys(y)]); const d = [...keys].filter((k) => !skip.has(k) && x[k] !== y[k]); console.log(ship, paint, 'meshes compared', keys.size - skip.size, '| random per rebuild (excluded):', skip.size, '| differ across builds:', d.length, d.join(' | ')); }
await browser.close(); process.exit(0);
