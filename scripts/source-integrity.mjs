// Source integrity: the shipped source assets (every git-tracked .blend under creative/, every model in public/models)
// are recorded by SHA-256 in creative/SOURCE-INTEGRITY.json, so a tool that writes where it shouldn't is caught.
// MeshCraft saves the scene after every run_script: pointed at a shipped .blend for a render, it rewrites that
// source silently (it happened to the Patchwork Skiff's in the Reforged audit). See creative/3d-reforged/README.md.
//
//   node scripts/source-integrity.mjs verify                     every recorded file matches; nothing shipped is unrecorded
//   node scripts/source-integrity.mjs update <path>...           record an intentional rebuild (or a new file)
//   node scripts/source-integrity.mjs update --all               re-record everything (only to create the manifest)
//   node scripts/source-integrity.mjs guard --allow <path>... -- <command> [args...]
//        run a command (a MeshCraft call, a build) with every recorded file backed up first. Afterwards, any recorded
//        file the command changed that is not --allow'ed is restored from the backup and the guard exits 3.
//
// `npm test` runs `verify` (tests/source_integrity.test.ts), so CI fails on a shipped source that changed without its
// record being updated on purpose.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'creative', 'SOURCE-INTEGRITY.json');
const inScope = (p) => (/^creative\/.+\.blend$/.test(p) || /^public\/models\/[^/]+\.glb$/.test(p)) && !/(^|\/)\.render_/.test(p);
const sha = (p) => createHash('sha256').update(readFileSync(join(ROOT, p))).digest('hex');
const rel = (p) => relative(ROOT, resolve(process.cwd(), p)).split('\\').join('/');

function tracked() {
  const out = execFileSync('git', ['ls-files', '-z', '--', 'creative', 'public/models'], { cwd: ROOT, encoding: 'utf8' });
  return out.split('\0').filter(Boolean).filter(inScope).sort();
}
function load() {
  return existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')).files : {};
}
function save(files) {
  const sorted = Object.fromEntries(Object.keys(files).sort().map((k) => [k, files[k]]));
  const doc = {
    about: 'SHA-256 of every shipped source asset (git-tracked .blend under creative/, models in public/models). Checked by `node scripts/source-integrity.mjs verify` in npm test. After an intentional rebuild: `node scripts/source-integrity.mjs update <path>`.',
    files: sorted,
  };
  writeFileSync(MANIFEST, JSON.stringify(doc, null, 2) + '\n');
}

/** Problems with the working tree against the record: changed, missing or unrecorded shipped sources. */
export function verify() {
  const rec = load();
  const problems = [];
  for (const [p, h] of Object.entries(rec)) {
    if (!existsSync(join(ROOT, p))) problems.push(`missing: ${p}`);
    else if (sha(p) !== h) problems.push(`changed: ${p}`);
  }
  for (const p of tracked()) if (!(p in rec)) problems.push(`unrecorded: ${p}`);
  return problems;
}

function update(paths, all) {
  const rec = load();
  const list = all ? tracked() : paths.map(rel);
  for (const p of list) {
    if (!inScope(p)) throw new Error(`not a shipped source (creative/**/*.blend or public/models/*.glb): ${p}`);
    if (existsSync(join(ROOT, p))) rec[p] = sha(p);
    else delete rec[p];
  }
  save(rec);
  return list;
}

function guard(allow, cmd) {
  const rec = load();
  const files = Object.keys(rec).filter((p) => existsSync(join(ROOT, p)));
  const allowed = new Set(allow.map(rel));
  const dir = mkdtempSync(join(tmpdir(), 'source-guard-'));
  const before = new Map();
  for (const p of files) {
    before.set(p, sha(p));
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    copyFileSync(join(ROOT, p), join(dir, p));
  }
  const r = spawnSync(cmd[0], cmd.slice(1), { stdio: 'inherit' });
  const restored = [];
  for (const p of files) {
    if (allowed.has(p)) continue;
    if (!existsSync(join(ROOT, p)) || sha(p) !== before.get(p)) {
      copyFileSync(join(dir, p), join(ROOT, p));
      restored.push(p);
    }
  }
  rmSync(dir, { recursive: true, force: true });
  if (restored.length) {
    console.error(`source-integrity guard: the command wrote to ${restored.length} shipped source(s) it was not allowed to touch; restored:\n  ${restored.join('\n  ')}`);
    return 3;
  }
  return r.status ?? 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === 'verify') {
    const problems = verify();
    if (problems.length) {
      console.error(`source integrity: ${problems.length} problem(s)\n  ${problems.join('\n  ')}\nIf a rebuild was intentional: node scripts/source-integrity.mjs update <path>`);
      process.exit(1);
    }
    console.log(`source integrity: ${Object.keys(load()).length} shipped sources match their record`);
  } else if (mode === 'update') {
    const all = rest.includes('--all');
    const done = update(rest.filter((a) => a !== '--all'), all);
    console.log(`source integrity: recorded ${done.length} file(s)`);
  } else if (mode === 'guard') {
    const dash = rest.indexOf('--');
    if (dash < 0 || dash === rest.length - 1) throw new Error('usage: guard [--allow <path>]... -- <command> [args...]');
    const allow = [];
    for (let i = 0; i < dash; i++) if (rest[i] === '--allow') allow.push(rest[++i]);
    process.exit(guard(allow, rest.slice(dash + 1)));
  } else {
    console.error('usage: source-integrity.mjs verify | update <path>... | update --all | guard [--allow <path>]... -- <command>');
    process.exit(2);
  }
}
