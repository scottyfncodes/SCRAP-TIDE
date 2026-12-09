// Store screenshot set: the same nine scenes at phone and desktop sizes, from the built game.
//
//   npm run build && npx vite preview --port 4173 &
//   node scripts/store-shots.mjs [url] [outDir] [only-scene]
//
// Phone: 430×932 CSS px at 3× = 1290×2796 (the 6.9" App Store size; Google Play takes it as is).
// Desktop: 1920×1080 at 1×. Every scene is a real save seeded into localStorage and the real game UI; the
// renderer's pixel-ratio cap is lifted to the device's so a phone shot is drawn at full resolution, not
// upscaled. Where a moment is hard to reach by script (a haul card, the winch, the Daily Tide result) the
// game's own UI call puts it on screen with the same numbers a real run produces. Nothing is painted over.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { SCENES, ARGS, NOISE, boot, setSail, clearCards } from './store-scenes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const url = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'store-kit/screenshots';
const only = process.argv[4];

const SIZES = [
  { id: 'phone', viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { id: 'desktop', viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];

async function shoot(browser, size, sc) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: size.viewport, deviceScaleFactor: size.deviceScaleFactor, isMobile: size.isMobile, hasTouch: size.hasTouch });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !NOISE.test(m.text()) && errs.push(m.text()));
  await boot(page, url, sc.save);
  // draw at the device's full pixel ratio for the shot (the game caps it at 2 for frame rate)
  await page.evaluate((r) => { const g = window.__game; g.renderer.setPixelRatio(r); g.resize(); }, size.deviceScaleFactor);
  if (sc.title) {
    await page.waitForTimeout(2500);
  } else {
    await setSail(page);
    await page.evaluate(([joy, sim]) => {
      const g = window.__game;
      if (joy) Object.assign(g.ui.joy, { ...joy, active: true });
      for (let t = 0; t < sim; t += 0.05) g.update(0.05);
    }, [sc.joy ?? null, sc.sim ?? 1]);
    await clearCards(page);
    // stills only: a scene may hold its moment with the game's hit-stop (a video plays through it)
    await page.evaluate(() => { window.__still = true; });
    if (sc.setup) await page.evaluate(`(${sc.setup.toString()})(window.__game)`);
    await page.waitForTimeout(sc.wait ?? 1200);
  }
  const file = `${out}/${size.id}/${sc.id}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
  const state = await page.evaluate(() => { const g = window.__game; return { goal: g.store.data.goal, queen: g.summit?.queen?.state ?? null, hull: Math.round(g.store.data.hull) }; });
  await ctx.close();
  return { file, state, errs };
}

const browser = await chromium.launch({ args: ARGS });
let failed = 0;
for (const size of SIZES) {
  fs.mkdirSync(`${out}/${size.id}`, { recursive: true });
  for (const sc of SCENES) {
    if (only && !sc.id.includes(only)) continue;
    const r = await shoot(browser, size, sc);
    if (r.errs.length) failed++;
    console.log(`${r.file}  ${JSON.stringify(r.state)}${r.errs.length ? `  ERRORS ${JSON.stringify(r.errs)}` : ''}`);
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
