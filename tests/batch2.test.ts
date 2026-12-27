// Phase 3, Batch 2 (docs/reforged/phase3/): one cast for everybody (creative/3d-cast since the character pass), and the
// Rustfang Toll is in the normal world without touching progression or the economy.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CAST_FILES } from '../src/world/assets';
import { RAIDER_ZONES, SALVAGE_SITES, SETTLEMENTS } from '../src/data/world';
import { TOLL, Kit, jawboat, tollGate } from '../src/world/jury';

const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;

describe('the default cast', () => {
  it('fetches the captain and raider of the current cast, and none of the earlier ones', () => {
    expect(CAST_FILES).toContain('tb_cast_captain');
    expect(CAST_FILES).toContain('tb_cast_rustfang');
    for (const f of CAST_FILES) expect(f).toMatch(/^tb_cast_/);
    expect(new Set(CAST_FILES).size).toBe(16);
  });
  it('the raider is built without spiked bolts, a shoulder saw blade or back exhausts (practical kit only)', () => {
    const src = readFileSync('creative/3d-cast/scripts/rustfang.py', 'utf8');
    expect(src).not.toMatch(/spikes\(|sawblade_pauldron|exhaust_pack/);
    expect(src).toMatch(/tyre/i);
    expect(src).toMatch(/fuel on the back/);
  });
});

describe('the Rustfang Toll', () => {
  it('is crewed by Jawboats and sleeps until the captain has crossed Rustfang', () => {
    expect(TOLL.boat).toBe('jawboat');
    expect(TOLL.wake).toBe('met_raiders');
  });
  it('is not a data raider zone, so it adds no wreck risk or loot near home', () => {
    expect(RAIDER_ZONES.map((z) => z.id)).not.toContain(TOLL.id);
  });
  it('its chase ring stays off the first salvage site and out of Driftholm harbour', () => {
    const tower = SALVAGE_SITES.find((s) => s.id === 'sv_stump')!;
    expect(Math.hypot(tower.x - TOLL.x, tower.z - TOLL.z) - tower.r).toBeGreaterThan(TOLL.r + 4);
    const home = SETTLEMENTS.find((s) => s.id === 'driftholm')!;
    expect(Math.hypot(home.x - TOLL.x, home.z - TOLL.z) - home.dockR).toBeGreaterThan(TOLL.r + 30);
  });
});

describe('guardrail trims stay inside the Jury-Rigged budgets', () => {
  it('a Jawboat is still one draw of at most 2,700 triangles', () => {
    const b = jawboat(1);
    const meshes: THREE.Mesh[] = [];
    b.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
    expect(meshes.length).toBe(1);
    expect(tris(meshes[0].geometry)).toBeLessThanOrEqual(2700);
  });
  it('the toll gate carries receipts and fuel, not a row of teeth, and stays small', () => {
    const k = new Kit();
    tollGate(k);
    const n = k.geos.reduce((a, g) => a + tris(g), 0);
    expect(n).toBeLessThan(3000);
    const src = readFileSync('src/world/jury.ts', 'utf8');
    const gate = src.slice(src.indexOf('export function tollGate'), src.indexOf('export const TOLL'));
    expect(gate).not.toMatch(/saw teeth welded along it|i < 14; i\+\+\) k\.cyl\(0\.0/);
  });
});
