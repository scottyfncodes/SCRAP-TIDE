// A ~30 s gameplay capture for store pages, recorded frame by frame so it is smooth on any machine.
//
//   npm run build && npx vite preview --port 4173 &
//   node scripts/store-capture.mjs [url] [outDir] [phone|desktop]
//
// The page runs on Playwright's fake clock: nothing moves until the script advances it, one 1/30 s step per
// frame, so a slow software renderer still yields an even 30 fps video. Each shot is a seeded voyage from
// store-scenes.mjs; the segments are joined with short fades by ffmpeg (needs ffmpeg on PATH).
// Phone: 443×960 at 2× = 886×1920, the App Store app-preview size for 6.5"/6.9" phones (portrait).
// Desktop: 1920×1080. No audio: a headless browser has no sound out; add music in an editor if needed.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { SCENES, ARGS, NOISE, boot, setSail, clearCards } from './store-scenes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const url = process.argv[2] || 'http://localhost:4173/';
const out = process.argv[3] || 'store-kit/video';
const which = process.argv[4] || 'phone';
const SIZE = {
  phone: { viewport: { width: 443, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
}[which];
const FPS = 30;
const FADE = 0.3;

// the cut: [scene id, seconds]; a scene's own setup runs on its first frame
const CUT = [
  ['01_title', 3],
  ['02_the_drift', 6],
  ['03_the_winch', 3],
  ['04_legendary_haul', 3.5],
  ['05_raiders', 6],
  ['06_the_iron_queen', 6],
  ['07_the_last_summit', 4],
];

async function segment(browser, sc, secs, dir) {
  const ctx = await browser.newContext({ ...SIZE, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !NOISE.test(m.text()) && errs.push(m.text()));
  await page.clock.install();
  await boot(page, url, sc.save);
  await page.evaluate((r) => { const g = window.__game; g.renderer.setPixelRatio(r); g.resize(); }, SIZE.deviceScaleFactor);
  if (!sc.title) {
    await setSail(page);
    // settle the scene in game time (no frames drawn), as the stills do
    await page.evaluate(([joy, sim]) => {
      const g = window.__game;
      if (joy) Object.assign(g.ui.joy, { ...joy, active: true });
      for (let t = 0; t < sim - 1; t += 0.05) g.update(0.05);
    }, [sc.joy ?? null, sc.sim ?? 1]);
    await clearCards(page);
  }
  // pause just ahead of the page's own clock (a moment in its past is refused), then step it by hand
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  if (sc.setup) await page.evaluate(`(${sc.setup.toString()})(window.__game)`);
  fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(secs * FPS);
  for (let i = 0; i < n; i++) {
    await page.clock.runFor(1000 / FPS);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await ctx.close();
  return errs;
}

const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: 'inherit' });

fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ARGS });
const parts = [];
let errors = 0;
for (const [id, secs] of CUT) {
  const sc = SCENES.find((s) => s.id === id);
  const dir = `${out}/frames-${which}/${id}`;
  const part = `${out}/frames-${which}/${id}.mp4`;
  if (fs.existsSync(part)) { parts.push(part); console.log(`${id}: kept`); continue; } // resume a stopped run
  const errs = await segment(browser, sc, secs, dir);
  if (errs.length) errors++;
  ff('-framerate', String(FPS), '-i', `${dir}/%04d.jpg`,
    '-vf', `fade=t=in:st=0:d=${FADE},fade=t=out:st=${secs - FADE}:d=${FADE},format=yuv420p`,
    '-c:v', 'libx264', '-crf', '24', '-preset', 'slow', part); // crf 24: ≈13 MB for 30 s at 886×1920
  parts.push(part);
  console.log(`${id}: ${Math.round(secs * FPS)} frames${errs.length ? `  ERRORS ${JSON.stringify(errs)}` : ''}`);
}
await browser.close();
const list = `${out}/frames-${which}/parts.txt`;
fs.writeFileSync(list, parts.map((p) => `file '${fs.realpathSync(p)}'`).join('\n'));
const final = `${out}/scrap-tide-${which}.mp4`;
ff('-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', final);
console.log(final);
process.exit(errors ? 1 : 0);
