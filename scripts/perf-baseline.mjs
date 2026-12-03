// The performance baseline, headless (D10, docs/visual-audit/): opens `?dev=perf` at iPhone 13 portrait, lets the game's
// own tour (src/game/perfRun.ts) run, and writes what it measured. Draw calls and triangles are exact; frame times here
// come from software rendering, so they compare builds on one machine and are never a device frame rate. On a phone the
// same link gives the real frame times.
//
//   node scripts/perf-baseline.mjs <built dist folder | https://… URL> <output folder> [extra query, e.g. "cast=c1" or "diag=1&cast=c1"]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const [target, outDir, extra] = [process.argv[2] ?? 'dist', resolve(process.argv[3] ?? 'perf-out'), process.argv[4] ?? ''];
mkdirSync(outDir, { recursive: true });

let base = target, server = null;
if (!/^https?:/.test(target)) {
  const dist = resolve(target);
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
  server = createServer(async (req, res) => {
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
  base = `http://127.0.0.1:${server.address().port}`;
}
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'] });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error(`page error: ${e.message}`));
await page.goto(`${base.replace(/\/$/, '')}/?dev=perf${extra ? `&${extra}` : ''}`);
await page.waitForFunction(() => window.__game?.ship, null, { timeout: 240000 });
await page.getByText('SET SAIL').click({ timeout: 120000 }).catch(() => {});
let r = await page.waitForFunction(() => window.__perf, null, { timeout: 1800000, polling: 1000 }).then((h) => h.jsonValue());
// the focused diagnostic (diag=2): press STEP 2 as the phone user would (a fresh page, same tab) and collect both runs
if (r.kind === 'd10-focus' && typeof r.hot !== 'object') {
  await page.getByText(/STEP 2/).click({ timeout: 60000 });
  await page.waitForURL(/phase=hot/, { timeout: 60000 });
  await page.waitForFunction(() => typeof window.__perf?.hot === 'object', null, { timeout: 1800000, polling: 1000 });
  r = await page.evaluate(() => window.__perf); // the combined result: both runs
}
await page.screenshot({ path: `${outDir}/perf-panel.png` });
writeFileSync(`${outDir}/perf.json`, JSON.stringify(r, null, 2));
const rows = r.rows ?? (r.kind === 'd10-focus' ? [...(r.main?.rows ?? []), ...(r.hot?.rows ?? [])] : null);
if (rows) for (const x of rows) console.log(`${(x.step ?? x.label).padEnd(30)} ${String(x.draws ?? x.drawsAllPasses).padStart(4)} draws ${x.tris ? `${String(Math.round(x.tris / 1000)).padStart(4)}k` : '     '}  cpu p95 ${x.cpu.p95} ms  (software: frame p50 ${x.frame.p50} ms)  long frames ${x.longFrames.length}${x.framebuffer ? `  fb ${x.framebuffer.width}x${x.framebuffer.height} gpu ${typeof x.gpu === 'string' ? x.gpu : x.gpu.p50}` : ''}`);
else for (const s of r.stops) console.log(`${s.label.padEnd(44)} ${String(s.calls).padStart(4)} draws  ${String(Math.round(s.tris / 1000)).padStart(4)}k tris  (software: median ${s.medianMs} ms)`);
await browser.close();
server?.close();
