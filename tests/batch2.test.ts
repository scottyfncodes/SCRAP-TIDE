// Phase 3, Batch 2 (docs/reforged/phase3/): the Jury-Rigged captain and raiders are the default cast, and the Rustfang
// Toll is in the normal world without touching progression or the economy.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { CHARACTER_FILES } from '../src/world/assets';
import { RAIDER_ZONES, SALVAGE_SITES, SETTLEMENTS } from '../src/data/world';
import { TOLL, Kit, jawboat, tollGate } from '../src/world/jury';

const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;

describe('the default cast', () => {
  it('fetches the Jury-Rigged captain and raider, and no longer the earlier two', () => {
    expect(CHARACTER_FILES).toContain('tb_jury_captain');
    expect(CHARACTER_FILES).toContain('tb_jury_raider');
    expect(CHARACTER_FILES as readonly string[]).not.toContain('tb_captain');
    expect(CHARACTER_FILES as readonly string[]).not.toContain('tb_raider');
  });
  it('the raider is built without spiked bolts, a shoulder saw blade or back exhausts (practical kit only)', () => {
    const src = readFileSync('creative/3d-characters/scripts/survivors.py', 'utf8');
    const spec = src.slice(src.lastIndexOf('"jury_raider": dict('), src.lastIndexOf('held="glaive"'));
    expect(spec).not.toMatch(/spikes\(|sawblade_pauldron\(|exhaust_pack\(/);
    expect(spec).toMatch(/tyre_pauldron\("Left"\)/);
    expect(spec).toMatch(/jerrycan_pack\(\)/);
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
