// Phase 3, Batch 4 (docs/reforged/phase3/): one signature structure per settlement. Driftholm's Signal Stack and pier
// props graduate from `?look=jury` unchanged and in their approved place; Rooftop Hollow gets its dish farm and Rig
// Helios its flare-boom market. `?look=jury` is retired; the measurement hooks sit behind `?dev=measure`.
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { SETTLEMENTS, STRUCTURES } from '../src/data/world';
import { Kit, signalStack, bathtubLifeboat, trolleyPots } from '../src/world/jury';
import { dishFarm, flareMarket, FLARE_BOOM } from '../src/world/settlements';
import { parseDev } from '../src/state/dev';
import { PLASTIC_ACCENTS } from '../src/world/style';

const tris = (gs: THREE.BufferGeometry[]) => gs.reduce((a, g) => a + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);
const box = (gs: THREE.BufferGeometry[]) => {
  const b = new THREE.Box3();
  for (const g of gs) {
    g.computeBoundingBox();
    b.union(g.boundingBox!);
  }
  return b;
};

describe('?look=jury is retired; ?dev=measure carries the measurement hooks', () => {
  it('the look module is gone and nothing reads the look parameter', () => {
    expect(existsSync('src/state/look.ts')).toBe(false);
    for (const f of ['src/game/game.ts', 'src/main.ts', 'src/world/environment.ts', 'src/world/materials.ts', 'src/state/store.ts']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/state\/look|jury\(\)|look=jury/);
    }
  });
  it('only dev=measure turns the developer flag on', () => {
    expect(parseDev('?dev=measure')).toBe('measure');
    expect(parseDev('?ship=skiff&dev=MEASURE')).toBe('measure');
    expect(parseDev('')).toBeNull();
    expect(parseDev('?look=jury')).toBeNull();
    expect(parseDev('?dev=1')).toBeNull();
  });
  it('the hooks are only exposed on a measurement visit', () => {
    const game = readFileSync('src/game/game.ts', 'utf8');
    expect(game).toMatch(/if \(measuring\(\)\) \(window as unknown as \{ __probe: unknown \}\)\.__probe = /);
    expect(game).not.toMatch(/__jury/);
    const env = readFileSync('src/world/environment.ts', 'utf8');
    expect(env).toMatch(/if \(measuring\(\)\) this\.probe = /);
  });
  it('a measurement visit is a sandbox (never saved); a stale ?look=jury link is the normal game', async () => {
    const store = readFileSync('src/state/store.ts', 'utf8');
    expect(store).toMatch(/this\.sandbox = .*!!this\.dev;/);
  });
});

describe('Driftholm: the Signal Stack and pier props graduate unchanged, in their approved place', () => {
  const env = readFileSync('src/world/environment.ts', 'utf8');
  it('are built in the normal world, with no flag', () => {
    expect(env).toMatch(/\n {4}this\.buildSignalStack\(geos, glows, shoreZ, pierEnd, deckY\);/);
  });
  it('sit where the look visit put them', () => {
    expect(env).toMatch(/const sx = 12, sz = shoreZ - 1;/);
    expect(env).toMatch(/k\.place\(st\.start, sx, sy, sz, 0\.12\);/);
    expect(env).toMatch(/k\.place\(bt, 1\.9, deckY \+ 0\.1, pierEnd \+ 14, 0\);/);
    expect(env).toMatch(/k\.place\(tp, -1\.55, deckY \+ 0\.11, pierEnd \+ 23, 0\);/);
  });
  it('are the same geometry the look visit measured (triangle counts pinned)', () => {
    const k = new Kit();
    signalStack(k);
    const k2 = new Kit();
    bathtubLifeboat(k2, 1);
    trolleyPots(k2);
    expect([tris(k.geos), tris(k.glows), tris(k2.geos)]).toEqual([2552, 960, 2384]);
  });
});

describe('the signatures stay inside the kit budget', () => {
  // the same budget the Signal Stack was held to: ≤ 3,000 lit triangles and ≤ 1,100 glowing, merged into the
  // settlement's existing batch (one toon mesh and one glow mesh per settlement), so no new draw calls
  for (const [name, build] of [['the dish farm', dishFarm], ['the flare-boom market', flareMarket]] as const) {
    it(`${name}: ≤ 3,000 triangles, ≤ 1,100 glowing, every part vertex-coloured`, () => {
      const k = new Kit();
      build(k);
      expect(tris(k.geos)).toBeLessThanOrEqual(3000);
      expect(tris(k.glows)).toBeLessThanOrEqual(1100);
      expect(k.glows.length).toBeGreaterThan(0); // it is lit at night
      for (const g of [...k.geos, ...k.glows]) expect(g.attributes.color).toBeTruthy();
    });
  }
  it('they merge into the settlement batches, not new meshes', () => {
    const src = readFileSync('src/world/drowned.ts', 'utf8');
    expect(src).toMatch(/this\.batch = 'hollow';\n {4}this\.buildRooftopHollow\(\);/);
    expect(src).toMatch(/this\.batch = 'helios';\n {4}this\.buildHeliosDock\(\);/);
    expect(src).toMatch(/dishFarm\(k\);\n {4}this\.takeKit\(k, bx, top, bz, rot\);/);
    expect(src).toMatch(/flareMarket\(k\);\n {4}this\.takeKit\(k, -540, 0, 170, 0\.6\);/);
    const take = src.slice(src.indexOf('private takeKit('), src.indexOf('/** Floating wreckage'));
    expect(take).not.toMatch(/scene\.add|new THREE\.Mesh|colliders|hazards/);
  });
  it('plastic is only the five approved accents', () => {
    const src = readFileSync('src/world/settlements.ts', 'utf8');
    expect(src).not.toMatch(/ACC\.(?!poolBlue|coneOrange|buoyRed|laundryPink|bleachWhite)\w+/);
    expect(Object.keys(PLASTIC_ACCENTS)).toHaveLength(5);
  });
});

describe('the signatures stay off the water: docks, radii and colliders are unchanged', () => {
  it('the dish farm is on the roof, inside the roof plan plus a dish overhang', () => {
    const k = new Kit();
    dishFarm(k);
    const b = box(k.geos);
    // the hose down the face to the pontoon is the one part that leaves the roof
    expect(b.min.y).toBeGreaterThanOrEqual(-14.5);
    expect(b.max.y).toBeLessThan(18); // the big catcher, ~16 m over the roof
    expect(Math.max(-b.min.x, b.max.x)).toBeLessThan(15);
    expect(Math.max(-b.min.z, b.max.z)).toBeLessThan(12);
  });
  it('the market hangs from the boom clear of the sea and of the rig deck', () => {
    const k = new Kit();
    flareMarket(k);
    const b = box(k.geos);
    expect(b.min.y).toBeGreaterThan(1); // the bucket on its rope stops above the water
    // nothing reaches back over the platform beyond the boom's foot
    expect(b.max.x).toBeLessThan(FLARE_BOOM.base[0] + 6);
  });
  it('the settlements, their docks and the rig are where they were', () => {
    const at = Object.fromEntries(SETTLEMENTS.map((s) => [s.id, [s.x, s.z, s.dockR]]));
    expect(at).toEqual({ driftholm: [6, 168, 18], hollow: [-228, -48, 16], helios: [-540, 170, 30] });
    expect(STRUCTURES.find((s) => s.kind === 'oil_rig')).toMatchObject({ x: -540, z: 170, rot: 0.6, r: 22 });
    expect(STRUCTURES.find((s) => s.kind === 'tower_brick' && s.x === -235)).toMatchObject({ z: -70, rot: 0.5, r: 13 });
  });
});
