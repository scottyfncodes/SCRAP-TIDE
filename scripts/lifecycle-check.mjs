// D10 B1 (docs/perf/D10.md §13): does the GPU resource count reach a plateau over repeated vessel changes? Opens the
// built game at iPhone 13 portrait, cycles the four vessels as found and fully fitted (each change is a rebuildShip(),
// the path a purchase, an upgrade or a crew change takes) for several rounds, and records three.js's own resource counts
// after each change. The first round loads every model; from the second on, a leak-free build holds the same count at
// each stop round after round. Software rendering: counts are exact, times are not a device's.
//
//   node scripts/lifecycle-check.mjs <built dist folder> <output.json> [rounds, default 4]
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { createServer as viteServer } from 'vite';

const require = createRequire(import.meta.url);
const playwright = require('playwright');
const [dist, out, rounds] = [resolve(process.argv[2] ?? 'dist'), resolve(process.argv[3] ?? 'lifecycle.json'), Number(process.argv[4] ?? 4)];

// the upgrade ids, from the game's own data (not a copy that could drift)
const vite = await viteServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
const { UPGRADES } = await vite.ssrLoadModule('/src/data/ship.ts');
await vite.close();
const allUpgrades = UPGRADES.map((u) => u.id);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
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
const browser = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ ...playwright.devices['iPhone 13'] });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.__game?.ship, null, { timeout: 240000 });
await page.getByText('SET SAIL').click({ timeout: 120000 }).catch(() => {});

const STOPS = [
  { vessel: 'dinghy', fitted: false, crew: ['tomas'] },
  { vessel: 'sloop', fitted: true, crew: ['juno', 'tomas'] },
  { vessel: 'brig', fitted: true, crew: ['kai', 'bram', 'ines'] },
  { vessel: 'ironwake', fitted: true, crew: ['juno', 'tomas', 'mara', 'ines'] },
  { vessel: 'brig', fitted: false, crew: ['kai'] },
];
const result = await page.evaluate(
  async ({ STOPS, rounds, allUpgrades }) => {
    const g = window.__game;
    const frames = (n) => new Promise((res) => { const f = () => (--n <= 0 ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const count = () => {
      let meshes = 0;
      g.scene.traverse((o) => o.isMesh && meshes++);
      return { geometries: g.renderer.info.memory.geometries, textures: g.renderer.info.memory.textures, programs: g.renderer.info.programs?.length ?? null, meshes };
    };
    const rows = [];
    for (let round = 1; round <= rounds; round++)
      for (const s of STOPS) {
        const d = g.store.data;
        d.vessel = s.vessel;
        if (!d.vesselsOwned.includes(s.vessel)) d.vesselsOwned.push(s.vessel);
        d.upgrades = s.fitted ? [...allUpgrades] : [];
        d.crew = [...s.crew];
        const t = performance.now();
        g.rebuildShip();
        const rebuildMs = performance.now() - t;
        await wait(round === 1 ? 4000 : 600); // round 1: lazy models arrive and rebuild the ship again
        await frames(6); // render it, so its resources are uploaded and counted
        rows.push({ round, stop: `${s.vessel}${s.fitted ? ' fitted' : ''}`, rebuildMs: Math.round(rebuildMs), ...count() });
      }
    return rows;
  },
  { STOPS, rounds, allUpgrades }
);
await browser.close();
server.close();

const byStop = {};
for (const r of result) (byStop[r.stop] ??= []).push(r);
let plateau = true;
for (const [stop, rs] of Object.entries(byStop)) {
  const later = rs.filter((r) => r.round >= 2);
  const flat = later.every((r) => r.geometries === later[0].geometries && r.textures === later[0].textures && r.programs === later[0].programs);
  plateau &&= flat;
  console.log(`${stop.padEnd(16)} geometries ${rs.map((r) => r.geometries).join(' → ')}   textures ${rs.map((r) => r.textures).join(' → ')}   programs ${rs.map((r) => r.programs).join(' → ')}   rebuild ms ${rs.map((r) => r.rebuildMs).join('/')}${flat ? '' : '   (still growing)'}`);
}
console.log(plateau ? 'PLATEAU: rounds 2+ hold the same counts at every stop' : 'NO PLATEAU: counts still grow after round 1');
if (errors.length) console.log(`page errors:\n${errors.join('\n')}`);
writeFileSync(out, JSON.stringify({ plateau, errors, rows: result }, null, 2));
