// Reforged, reopened (docs/reforged/reopened/): the title screen and every panel (all tabs) at iPhone 13, in a ?ship= preview whose in-memory save is
// stocked (every item discovered, every cosmetic owned, crew aboard). Nothing is saved.
//   node scripts/ui-shots.mjs <built dist folder> <output folder>      SHIP=ironwake PANELS=shipwright,ship (subsets)
// Headless Chromium on SwiftShader; panels taller than the phone are captured whole by growing the viewport.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(ROOT, 'package.json'));
const playwright = require('playwright');
const [dist, out] = [resolve(process.argv[2]), resolve(process.argv[3])];
mkdirSync(out, { recursive: true });
const src = (f) => readFileSync(join(ROOT, 'src/data', f), 'utf8');
const itemIds = [...src('items.ts').matchAll(/\{\s*id: '([a-z0-9_]+)'/g)].map((m) => m[1]);
const cosIds = [...src('ship.ts').matchAll(/\{ id: '((?:paint|sail|flag)_[a-z0-9_]+)'/g)].map((m) => m[1]);
const crewIds = [...src('crew.ts').matchAll(/\{\s*id: '([a-z0-9_]+)'/g)].map((m) => m[1]);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try {
    const b = await readFile(join(dist, p));
    res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' });
    res.end(b);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ship = process.env.SHIP ?? 'ironwake';
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto(`${url}/?ship=${ship}&upgrades=all`);
await page.waitForFunction(() => window.__game?.ship, null, { timeout: 120000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: `${out}/00_title.png` });
await page.getByText('SET SAIL').click({ timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1500);
const clear = async () => {
  for (let i = 0; i < 8; i++) {
    const r = await page.$('.reveal button');
    if (r) {
      await r.click({ force: true }).catch(() => {});
      await page.waitForTimeout(300);
      continue;
    }
    const b = await page.$('button:visible:has-text("EARNED"), button:visible:has-text("Let"), button:visible:has-text("OK"), button:visible:has-text("Got it"), button:visible:has-text("Nice"), button:visible:has-text("Onward")');
    if (!b) break;
    await b.click({ force: true }).catch(() => {});
    await page.waitForTimeout(300);
  }
};
await clear();
await page.screenshot({ path: `${out}/01_hud.png` });
await page.evaluate(({ itemIds, cosIds, crewIds }) => {
  const st = window.__game.store;
  const d = st.data;
  d.gold = 9999;
  for (const id of itemIds) d.discoveries[id] = { first: Date.now(), where: 'audit', count: 1 };
  d.cosmetics = [...new Set([...d.cosmetics, ...cosIds])];
  d.crew = crewIds.slice(0, 4);
  d.cargo = itemIds.slice(0, 12).map((id) => ({ id, n: 1 }));
  d.vault = itemIds.slice(12, 40).map((id) => ({ id, n: 2 }));
}, { itemIds, cosIds, crewIds });

const panels = (process.env.PANELS ?? 'shipwright,ship,catalog,maps,cargo,harbor,appraiser,cartographer,curios,workbench,crewboard').split(',');
const visibleTabs = async () => {
  const out = [];
  for (const t of await page.$$('.tabs button.tab')) if (await t.isVisible()) out.push(t);
  return out;
};
const shoot = async (name) => {
  const h = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.sheet-body')].filter((x) => x.offsetParent).pop();
    return b ? b.scrollHeight : 0;
  });
  await page.setViewportSize({ width: 390, height: Math.min(7000, Math.max(844, h + 300)) });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
};
for (const p of panels) {
  await page.evaluate((p) => window.__game.ui.openPanel(p), p).catch((e) => console.error(p, e.message));
  await page.waitForTimeout(800);
  const tabs = await visibleTabs();
  const labels = [];
  for (const t of tabs) labels.push((await t.innerText()).trim());
  if (!labels.length) await shoot(`p_${p}`);
  for (let i = 0; i < labels.length; i++) {
    const t = (await visibleTabs())[i];
    await t?.click({ force: true }).catch(() => {});
    await page.waitForTimeout(600);
    await shoot(`p_${p}_${i}_${labels[i].replace(/[^a-z0-9]+/gi, '').toLowerCase()}`);
  }
  console.log(p, labels.join(' | '));
  await page.evaluate(() => document.querySelectorAll('.close-btn').forEach((b) => b.click())).catch(() => {});
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(400);
}
await browser.close();
server.close();
