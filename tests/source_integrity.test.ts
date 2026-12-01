// Shipped source assets (every git-tracked .blend under creative/, every model in public/models) must match their
// SHA-256 record in creative/SOURCE-INTEGRITY.json: a tool that wrote to one by accident (MeshCraft saves the scene
// after run_script) fails here, in CI. An intentional rebuild is recorded with
// `node scripts/source-integrity.mjs update <path>`.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

describe('source integrity', () => {
  it('every shipped source matches its record, and none is unrecorded', () => {
    const r = spawnSync('node', ['scripts/source-integrity.mjs', 'verify'], { encoding: 'utf8' });
    expect(r.stderr, r.stderr).toBe('');
    expect(r.status).toBe(0);
  });
  it('the review renderer refuses to open a shipped source (it would be saved over)', () => {
    const src = readFileSync('creative/3d-reforged/render_views.py', 'utf8');
    expect(src).toMatch(/\.render_/);
    expect(src).toMatch(/raise SystemExit/);
  });
  it('the MeshCraft runners go through the guard', () => {
    for (const f of ['creative/3d-reforged/run.sh', 'creative/3d-reforged/concepts/run_concept.sh']) expect(readFileSync(f, 'utf8'), f).toMatch(/source-integrity\.mjs"? guard/);
  });
});
