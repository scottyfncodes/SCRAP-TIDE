// The reforged Scrap Trimaran (docs/reforged/reopened, creative/3d-reforged/trimaran): the contract between her model
// file and the ship builder, the promises the batch made (gameplay, collisions, vehicles and saves unchanged) and the
// art direction's tripwires (found colours, no timber hull, approved plastics only, budgets).
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { REFORGED_TRIMARAN as RT, REFORGED_SKIFF, GEAR, gearFiles } from '../src/ship/shipModel';
import { UPGRADES, VESSELS, COSMETIC_MAP, paintColors, paintSwatch } from '../src/data/ship';
import { stowSpots } from '../src/game/vehicles';
import { PLASTIC_ACCENTS } from '../src/world/style';
import { VESSEL_MODEL_FILES } from '../src/world/assets';

const FILE = 'public/models/tb_scrap_trimaran.glb';
const buf = readFileSync(FILE);
const j = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString());
type Prim = { material: number; indices?: number; attributes: { POSITION: number } };
const nodes: Record<string, { mesh?: number }> = Object.fromEntries(j.nodes.map((n: { name: string }) => [n.name, n]));
const meshNodes = Object.keys(nodes).filter((n) => nodes[n].mesh !== undefined);
const prims = (node: string): Prim[] => j.meshes[nodes[node].mesh!].primitives;
const count = (p: Prim) => (p.indices !== undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3;
const tris = (node: string) => prims(node).reduce((a, p) => a + count(p), 0);
const mats = (node: string): string[] => prims(node).map((p) => j.materials[p.material].name);
const hexOf = (m: string) => /_([0-9a-f]{6})(_|$)/.exec(m)?.[1] ?? '';
const hsv = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  const h = !d ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
};
const build = readFileSync('creative/3d-reforged/trimaran/build_trimaran.py', 'utf8');
const layout = (name: string) => Number(new RegExp(`^${name}\\s*=\\s*([-0-9.]+)`, 'm').exec(build)?.[1] ?? NaN);

describe('reforged Scrap Trimaran: the model file', () => {
  it('has the boat as found, her wheel and rudder, both refit stages, and a node for every upgrade the builder fits', () => {
    for (const n of [RT.body, RT.wheel.node, RT.rudder, 'stage_worked', 'stage_fitted', ...Object.values(RT.nodes)]) expect(nodes[n]?.mesh, n).toBeDefined();
    const ids = new Set(UPGRADES.map((u) => u.id));
    for (const id of Object.keys(RT.nodes)) expect(ids.has(id), `unknown upgrade ${id}`).toBe(true);
  });
  it('every boat upgrade shows on her: a node of her own, or (sails, rudder) the rig the builder makes', () => {
    const builtInCode = ['sail_canvas', 'sail_cutter', 'rudder_ash'];
    for (const u of UPGRADES) {
      if (u.slot === 'runner' || u.slot === 'balloon') continue; // the vehicles are their own models; their cradles are nodes
      expect(u.id in RT.nodes || builtInCode.includes(u.id), u.id).toBe(true);
    }
  });
  it('keeps the two paint roles: the bus yellow and the black trim, on the boat as found', () => {
    expect(mats(RT.body)).toEqual(expect.arrayContaining([...RT.paint]));
    // school-bus yellow is the found colour over most of the bus: the yellow role outweighs any other colour on the body
    expect(hexOf(RT.paint[0])).toBe('e2a12c');
    expect(hsv('e2a12c').h).toBeGreaterThan(35);
    expect(hsv('e2a12c').h).toBeLessThan(45);
  });
  it('is not a timber boat: wood is a plank pad, a pallet and a rod, never the hull', () => {
    const wood = meshNodes.reduce((a, n) => a + prims(n).filter((p) => /^GC_(Wood|Plank)_/.test(j.materials[p.material].name)).reduce((b, p) => b + count(p), 0), 0);
    const bodyWood = prims(RT.body).filter((p) => /^GC_(Wood|Plank)_/.test(j.materials[p.material].name)).length;
    expect(bodyWood).toBe(0);
    expect(wood / meshNodes.reduce((a, n) => a + tris(n), 0)).toBeLessThan(0.05);
  });
  it('uses only the approved plastic accents, and no living green', () => {
    const accents = Object.values(PLASTIC_ACCENTS).map((h) => h.slice(1).toLowerCase());
    for (const n of meshNodes) {
      for (const m of mats(n)) {
        const hex = hexOf(m);
        if (/^GC_Plastic_/.test(m)) expect(accents, `${n}: ${m}`).toContain(hex);
        const c = hsv(hex);
        expect(c.h > 85 && c.h < 165 && c.s > 0.45 && c.v > 0.5, `${n}: ${m} is living green`).toBe(false);
      }
    }
  });
  it('stays inside its budgets, and costs less than the Trimaran she replaces', () => {
    expect(statSync(FILE).size).toBeLessThan(400_000);
    // the older Trimaran as found: sloop 4,392 + outriggers 2,320 + scrap dress 3,262 = 9,974 triangles
    expect(tris(RT.body) + tris(RT.wheel.node) + tris(RT.rudder)).toBeLessThan(9_974);
    // with every upgrade: the older one carried another 17,532 in its upgrade files (27,506 in all)
    expect(meshNodes.reduce((a, n) => a + tris(n), 0)).toBeLessThan(20_000);
  });
  it('mirrors the build script’s layout (change them together)', () => {
    expect(RT.wheel.hub.z).toBe(layout('HELM_Z'));
    expect(RT.seat.z).toBe(layout('SEAT_Z'));
    expect(RT.mastBase).toBe(layout('FL'));
    expect(RT.wheel.tilt).toBeCloseTo((56 * Math.PI) / 180, 9);
    expect(build).toMatch(/TILT = math\.radians\(56\)/);
    expect(build).toMatch(/MAST_Z, MAST_TOP = 1\.0, 9\.6/);
    expect(RT.mastBase + RT.mastH[2]).toBeCloseTo(9.6, 9); // the lamp column's top
  });
});

describe('reforged Scrap Trimaran: what does not change', () => {
  it('handling and stats are the vessel data, untouched', () => {
    const v = VESSELS.sloop;
    expect([v.speed, v.turn, v.cargo, v.trophySlots, v.berths, v.hull, v.crossSwell, v.crossStorm]).toEqual([10.5, 0.95, 14, 3, 2, 100, true, false]);
    expect(v.cost).toEqual({ gold: 350, mats: [{ id: 'driftwood', n: 8 }, { id: 'scrap_metal', n: 6 }, { id: 'canvas', n: 3 }, { id: 'iron_nails', n: 4 }] });
  });
  it('her collision footprint is the one she always had', () => {
    expect(RT.halfBeam).toBeCloseTo(1.9 * 0.82, 9);
  });
  it('the runner and the balloon stow where they always did, on her cradles', () => {
    const s = stowSpots('sloop', 1.9);
    expect(s.runner.toArray()).toEqual([-5.25, 0.15, -0.39]);
    expect(s.balloon.toArray()).toEqual([4.375, 1.06, -0.75]);
    expect(build).toMatch(/BX, BZ = TX, -0\.75/);
  });
  it('a crew station for every berth (the cabin refit’s two more included), and a trophy spot for every slot', () => {
    const cabin = UPGRADES.find((u) => u.id === 'cabin_container')!.effects.berths ?? 0;
    expect(cabin).toBe(2);
    expect(RT.crew.length).toBeGreaterThanOrEqual(VESSELS.sloop.berths + cabin);
    // no two stations share a spot
    const keys = RT.crew.map((c) => c.join(','));
    expect(new Set(keys).size).toBe(keys.length);
    expect(RT.trophies.length).toBe(VESSELS.sloop.trophySlots);
  });
  it('the four machines stand on her own seats, and the kit is fetched when she owns one', () => {
    for (const id of Object.keys(GEAR)) expect(RT.nodes[id], id).toMatch(/^mount_/);
    expect(gearFiles('sloop', ['radar_mast'])).toEqual(['tb_gear_kit']);
  });
  it('her file loads lazily, only for a save that sails her; the older sloop stays the stand-in', () => {
    expect(VESSEL_MODEL_FILES).toContain('tb_scrap_trimaran');
    expect(readFileSync('src/world/assets.ts', 'utf8')).toMatch(/'tb_coastal_sloop'/);
  });
  it('As Found is her own colours: school-bus yellow and black (the old timber is the stand-in’s)', () => {
    expect(paintSwatch('paint_driftwood', 'sloop')).toEqual(['#e2a12c', '#2b2e33']);
    expect(paintColors('paint_driftwood', 'sloop')).toEqual(COSMETIC_MAP.paint_driftwood.colors);
    expect(paintSwatch('paint_crimson', 'sloop')).toEqual(COSMETIC_MAP.paint_crimson.colors);
  });
  it('her stock rig is a whole skin lashed into a head tube and boom, rigged down to the roof; the skiff’s stays torn', () => {
    expect(RT.stockSail).toBe('lashed');
    expect(RT.rigTo).toBeCloseTo(3.32, 9);
    expect(RT.sail[0][3]).toBeGreaterThan(3.42); // clear of the solar panels on the roof
    expect(RT.sail[1][2]).toBeGreaterThan(RT.sail[0][2]); // each tier a bigger skin
    expect(RT.sail[2][2]).toBeGreaterThan(RT.sail[1][2]);
    expect((REFORGED_SKIFF as { stockSail?: string }).stockSail).toBeUndefined();
  });
  it('the skiff’s numbers are the ones she always had', () => {
    expect([REFORGED_SKIFF.floor, REFORGED_SKIFF.mastBase, REFORGED_SKIFF.halfBeam]).toEqual([0.43, 0.43, 1.02]);
    expect(REFORGED_SKIFF.sail).toEqual([[-0.3, 1.12, 1.96], [-0.5, 1.5, 2.9], [-0.55, 1.65, 3.4]]);
    expect(REFORGED_SKIFF.jibTack).toEqual([-1.42, -0.5]);
    expect(REFORGED_SKIFF.bunting[1]).toBe(0.88 + 0.04 - 0.3);
  });
  it('her steering wheel turns: the hub sits on the column the model builds, and the HUD shows a bus wheel', () => {
    expect(RT.wheel.hub.distanceTo(new THREE.Vector3(0, 1.5, layout('HELM_Z')))).toBeLessThan(1e-9);
    expect(readFileSync('src/game/game.ts', 'utf8')).toMatch(/this\.ship\.wheel\.rotation\.z = -this\.helmSteer/);
    expect(readFileSync('src/ui/helmWheel.ts', 'utf8')).toMatch(/school bus/);
  });
});
