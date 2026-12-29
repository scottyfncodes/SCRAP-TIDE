// The people of the Drift, made on the machine that builds the game: `npm run dev`, `test` and `build` all start here.
//
// They begin as characters from the OpenGame database. Its licence lets a game ship them, dressed as it likes, and lets
// nobody pass the files on, which a public repository would. So the repository holds what we made (cast.mjs: who they are,
// what they wear, how they move) and the characters are fetched from their own home, checked and cut to fit, here.
// public/models/tb_cast_drift_*.glb is ignored by git and must stay so. No network? The game still builds, and those parts
// are played by the faces of Driftholm, as they were before (src/world/drift.ts).
import { createHash } from 'node:crypto';
import { fork } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAST } from './cast.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../..');
const OUT = join(ROOT, 'public/models'), CACHE = process.env.DRIFT_CACHE ?? join(ROOT, 'node_modules/.cache/drift'), RAW = join(CACHE, 'raw');
const HOME = 'https://characters.opengame.io', ANIMATIONS = 'all.532483b7f8a8a54c';
const BUDGET = 6800; // triangles, all told (STYLE-GUIDE §14: at most 7,000)
/** Everything a person is made from: change any of it and they are made again. */
const RECIPE = createHash('sha256').update(readdirSync(HERE).filter((f) => f.endsWith('.mjs')).sort().map((f) => readFileSync(join(HERE, f), 'utf8')).join()).digest('hex').slice(0, 12);
const made = (id) => join(CACHE, `${id}.${RECIPE}.glb`), shipped = (id) => join(OUT, `tb_cast_drift_${id}.glb`);

/** A file by its content address: the 16 digits in its name are the start of its SHA-256, so what arrives is what was reviewed. */
async function fetched(dir, name) {
  const file = join(RAW, `${name}.glb`), sum = name.split('.')[1], good = (b) => createHash('sha256').update(b).digest('hex').startsWith(sum);
  if (existsSync(file)) { const b = readFileSync(file); if (good(b)) return b; }
  for (let go = 1; ; go++) {
    try {
      const r = await fetch(`${HOME}/${dir}/${name}.glb`, { signal: AbortSignal.timeout(60_000) });
      if (!r.ok) throw new Error(`${r.status}`);
      const b = Buffer.from(await r.arrayBuffer());
      if (!good(b)) throw new Error('not the file that was reviewed');
      mkdirSync(RAW, { recursive: true });
      writeFileSync(`${file}.${process.pid}`, b);
      renameSync(`${file}.${process.pid}`, file);
      return b;
    } catch (e) {
      if (go === 3) throw new Error(`${name}: ${e.message}`);
    }
  }
}

/** The finest cut whose plates come in under `max` triangles: colour edges cost extra, and how many depends on the person. */
function within(max, tris, make) {
  let m = make(tris);
  for (let i = 0; i < 6 && m.index.length / 3 > max; i++) m = make((tris = Math.floor(tris * Math.min(0.96, ((max * 3) / m.index.length) * 0.99))));
  return m;
}

/** A child is not a small adult, but the character was drawn as a child at an adult's height: `k` puts that right. */
function sized(p, k) {
  p.mesh.position = p.mesh.position.map((v) => v * k);
  p.nodes = p.nodes.map((n) => ({ ...n, t: n.t.map((v) => v * k) }));
  p.inverseBind = p.inverseBind.map((v, i) => (i % 16 > 11 && i % 16 < 15 ? v * k : v));
  for (const c of p.clips) for (const t of c.tracks) if (t.path === 'translation') t.values = t.values.map((v) => v * k);
  return p;
}

async function make(ids) {
  const [{ readGlb, writeGlb }, { clip, cut, plates, PLANES, readCharacter, restingFingers }, { kitOf }] = await Promise.all(['glb', 'convert', 'kit'].map((f) => import(`./${f}.mjs`)));
  const anim = readGlb(await fetched('a', ANIMATIONS)), fingers = restingFingers(anim);
  for (const id of ids) {
    const r = CAST[id], ch = readCharacter(await fetched('p', r.from), fingers), body = await cut(ch, r);
    const mesh = within(BUDGET, r.tris ?? PLANES, (n) => { const b = body.less(n); return plates(ch, b, kitOf(ch, b, r), r); });
    const clips = Object.entries(r.moves).map(([name, [src, o]]) => clip(anim, src, name, { scale: ch.scale, nodes: ch.nodes, ...o }));
    writeFileSync(made(id), await writeGlb(sized({ name: id, mesh, nodes: ch.nodes, inverseBind: ch.inverseBind, clips }, r.scale ?? 1)));
  }
}

if (process.send) {
  make(process.argv.slice(2)).then(() => process.exit(0), (e) => { console.warn(`[drift] ${e.message}`); process.exit(1); });
} else {
  mkdirSync(CACHE, { recursive: true });
  const all = Object.keys(CAST), due = all.filter((id) => !existsSync(made(id))), t = Date.now(), hands = Math.min(4, availableParallelism(), due.length);
  // (the moves are shared by everyone: fetched once, before the hands are set to work)
  const here = !due.length || (await fetched('a', ANIMATIONS).then(() => true, (e) => console.warn(`[drift] ${e.message}`)));
  if (here) await Promise.all(Array.from({ length: hands }, (_, k) => new Promise((ok) => fork(fileURLToPath(import.meta.url), due.filter((_, i) => i % hands === k)).on('exit', ok))));
  for (const id of all) existsSync(made(id)) ? copyFileSync(made(id), shipped(id)) : rmSync(shipped(id), { force: true });
  for (const f of readdirSync(CACHE)) if (f.endsWith('.glb') && !f.includes(RECIPE)) rmSync(join(CACHE, f));
  const missing = all.filter((id) => !existsSync(shipped(id)));
  console.log(`[drift] ${all.length - missing.length} of ${all.length} people${due.length ? `, ${due.length - missing.length} made in ${((Date.now() - t) / 1000).toFixed(0)} s` : ', none to make'}`);
  if (missing.length) console.warn(`[drift] played by the faces of Driftholm until OpenGame can be reached: ${missing.join(', ')}`);
}
