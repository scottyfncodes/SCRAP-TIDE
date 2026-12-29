// Canopy Rise and the Last Summit (src/world/highGround.ts): striking from the water, and never in the way.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ISLANDS, TREASURE_MAPS } from '../src/data/world';
import { hangingGarden, summitCrag, LAST_TREE, LOW_BEDS } from '../src/world/highGround';
import { heightAt, islandHeight, onWay } from '../src/world/terrain';

const isle = (id: string) => ISLANDS.find((i) => i.id === id)!;
const HILLS = [{ isl: isle('mossjaw'), g: hangingGarden(isle('mossjaw')) }, { isl: isle('summit'), g: summitCrag(isle('summit')) }];
const top = (geos: THREE.BufferGeometry[]) => Math.max(...geos.map((g) => (g.computeBoundingBox(), g.boundingBox!.max.y)));
const tris = (geos: THREE.BufferGeometry[]) => geos.reduce((n, g) => n + (g.index?.count ?? g.attributes.position.count) / 3, 0);
const BODY = 0.45;

describe.each(HILLS)('$isl.name', ({ isl, g }) => {
  it('builds nothing on a find, a cache, a landmark or a dig', () => {
    const keep = [...isl.finds, ...isl.caches, ...isl.landmarks, ...TREASURE_MAPS.filter((m) => m.island === isl.id)];
    for (const p of keep) for (const c of g.colliders) expect(Math.hypot(isl.x + p.x - c.x, isl.z + p.z - c.z) - c.r, `${c.x - isl.x},${c.z - isl.z}`).toBeGreaterThan(1.2);
  });

  it('leaves every way up open from the beach to the top', () => {
    for (const w of isl.terraces!.ways) {
      for (let d = isl.r; d > isl.r * 0.42; d -= 0.5) {
        const x = isl.x + Math.cos(w) * d, z = isl.z + Math.sin(w) * d;
        // somebody can stand here, or a stride to one side
        const open = [-1.2, 0, 1.2].some((s) => g.colliders.every((c) => Math.hypot(x - Math.sin(w) * s - c.x, z + Math.cos(w) * s - c.z) > c.r + BODY));
        expect(open, `way ${w} at ${d} m`).toBe(true);
      }
    }
  });

  it('stands in steps between its ways, and is a plain slope up them', () => {
    const T = isl.terraces!, steep = (ang: number) => {
      let m = 0;
      for (let d = 4; d < isl.r * 1.2; d += 0.5) m = Math.max(m, Math.abs(islandHeight(isl, isl.x + Math.cos(ang) * d, isl.z + Math.sin(ang) * d) - islandHeight(isl, isl.x + Math.cos(ang) * (d + 0.5), isl.z + Math.sin(ang) * (d + 0.5))) / 0.5);
      return m;
    };
    let risers = 0, walls = 0;
    for (let a = 0; a < Math.PI * 2; a += 0.1) if (onWay(isl, a) === 0) { walls++; if (steep(a) > 1.5) risers++; }
    expect(risers / walls).toBeGreaterThan(0.8);
    const off = Math.max(...Array.from({ length: 40 }, (_, i) => steep(i * 0.157)));
    for (const w of T.ways) expect(steep(w)).toBeLessThan(off * 0.75);
  });

  it('is seen over the horizon, and stays inside its budget', () => {
    expect(top([...g.geos, ...g.sway])).toBeGreaterThan(isl.id === 'mossjaw' ? 38 : 30);
    expect(tris([...g.geos, ...g.sway, ...g.glows])).toBeLessThan(32_000);
  });
});

it('keeps the low beds level, and the last tree on the crown of its hill', () => {
  const isl = isle('mossjaw');
  for (const b of LOW_BEDS) {
    const h = [-2, 0, 2].flatMap((u) => [-1.5, 1.5].map((v) => heightAt(isl.x + b.x + Math.cos(b.ry) * u + Math.sin(b.ry) * v, isl.z + b.z - Math.sin(b.ry) * u + Math.cos(b.ry) * v)));
    expect(Math.max(...h) - Math.min(...h)).toBeLessThan(0.7);
  }
  expect(heightAt(isl.x + LAST_TREE.x, isl.z + LAST_TREE.z)).toBeGreaterThan(20);
});
