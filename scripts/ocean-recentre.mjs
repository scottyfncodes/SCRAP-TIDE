// Does the sea change when its mesh recentres (docs/ocean/README.md)? Freezes the game (waves, boat and camera stay
// exactly where they are), renders, moves only the ocean mesh's origin by one recentring step, renders again and
// compares the two pictures. A world-stable sea renders the same; the old stretched mesh resampled its distant waves
// and a band below the horizon jumped. Each axis is tested with the camera exactly between the two origins (where
// the game recentres), so both are origins the game could use.
// Headless Chromium on SwiftShader. Preview visit only (?ship=): nothing is saved.
//
//   node scripts/ocean-recentre.mjs <dist> [out folder for the pictures]
//   SEA_ONLY=1 hides everything but the sea (the sky dome too, so the mesh's far edge shows against the background)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const dist = resolve(process.argv[2] ?? 'dist');
const out = process.argv[3] ? resolve(process.argv[3]) : null;
if (out) await mkdir(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const srv = createServer(async (req, res) => {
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
await new Promise((r) => srv.listen(0, r));
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(`http://127.0.0.1:${srv.address().port}/?ship=skiff`);
await page.waitForFunction(() => window.__game?.ship, null, { timeout: 120000 });
await page.getByText('SET SAIL').click({ timeout: 30000 }).catch(() => {});
await page.waitForTimeout(3000);
await page.addStyleTag({ content: '#ui, .hud, [class*="hud"], .stick, .toast, .stamp, body > div:not(:has(canvas)) { visibility: hidden !important; }' });
const seaOnly = process.env.SEA_ONLY === '1';
const step = await page.evaluate((seaOnly) => {
  const g = window.__game;
  g.update = () => {}; // freeze: the game keeps rendering, nothing moves
  if (seaOnly) {
    g.scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) o.visible = false; });
    g.ocean.mesh.visible = true;
  }
  g.__p0 = g.ocean.mesh.position.clone();
  return g.ocean.step ?? (2200 / 240) * 0.62 * 4; // the old mesh's own step (5.68 m), or the rings' (22.7 m)
}, seaOnly);

/** origin moved `move` steps along `axis`, with the camera (the rings' geomorph focus) halfway along it */
async function shot(axis, move) {
  await page.evaluate(([axis, move, step]) => {
    const g = window.__game, p0 = g.__p0;
    g.ocean.mesh.position.copy(p0);
    g.ocean.mesh.position[axis] += move * step;
    g.ocean.uniforms.uFocus?.value.set(p0.x + (axis === 'x' ? step / 2 : 0), p0.z + (axis === 'z' ? step / 2 : 0));
  }, [axis, move, step]);
  await page.waitForTimeout(600);
  return page.screenshot({ clip: { x: 0, y: 150, width: 390, height: 520 } });
}

const results = {};
for (const axis of ['x', 'z']) {
  const a = await shot(axis, 0), again = await shot(axis, 0), b = await shot(axis, 1);
  if (out) for (const [n, buf] of [['before', a], ['after', b]]) await writeFile(join(out, `${axis}-${n}.png`), buf);
  results[axis] = await page.evaluate(async (pngs) => {
    const px = async (b64) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
      c.drawImage(bmp, 0, 0);
      return c.getImageData(0, 0, bmp.width, bmp.height).data;
    };
    const [p, q, r] = await Promise.all(pngs.map(px));
    const cmp = (x, y) => {
      let over3 = 0, over20 = 0, max = 0;
      for (let i = 0; i < x.length; i += 4) {
        const d = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2]));
        max = Math.max(max, d);
        if (d > 3) over3++;
        if (d > 20) over20++;
      }
      const n = x.length / 4;
      return { over3: +((100 * over3) / n).toFixed(4), over20: +((100 * over20) / n).toFixed(4), max };
    };
    return { noise: cmp(p, q), recentre: cmp(p, r) };
  }, [a, again, b].map((buf) => buf.toString('base64')));
}
console.log(JSON.stringify({ step: +step.toFixed(3), seaOnly, ...results }));
console.log('(% of pixels changed by more than 3 and 20 levels of 255; noise is the same picture rendered twice)');
await browser.close();
srv.close();
