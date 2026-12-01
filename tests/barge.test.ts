// The reforged Salt Barge (docs/reforged/reopened, Batch 2; creative/3d-reforged/barge): the contract between her model
// file and the ship builder, the promises the batch made (gameplay, collisions, vehicles and saves unchanged) and the
// art direction's tripwires (found colours, no timber hull, approved plastics only, budgets), plus her sign gantries'
// clearances: each turns about its column with the trim, and nothing may stand in the sweep.
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { REFORGED_BARGE as RB, GEAR, gearFiles } from '../src/ship/shipModel';
import { UPGRADES, VESSELS, COSMETIC_MAP, paintColors, paintSwatch } from '../src/data/ship';
import { GOALS } from '../src/data/progress';
import { stowSpots } from '../src/game/vehicles';
import { PLASTIC_ACCENTS } from '../src/world/style';
import { VESSEL_MODEL_FILES } from '../src/world/assets';

const FILE = 'public/models/tb_salt_barge.glb';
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
const build = readFileSync('creative/3d-reforged/barge/build_barge.py', 'utf8');
/** a number from the build script's layout block: `NAME = 1.2` or one name of `A, B, C = 1, 2, 3` */
const layout = (name: string): number => {
  for (const line of build.split('\n')) {
    const m = /^([A-Z_0-9, ]+?)\s*=\s*([^#]+)/.exec(line);
    if (!m) continue;
    const names = m[1].split(',').map((s) => s.trim()), vals = m[2].split(',').map((s) => s.trim());
    const i = names.indexOf(name);
    if (i >= 0 && names.length === vals.length) return Number(vals[i]);
  }
  return NaN;
};
const tuple = (name: string): number[] => {
  const m = new RegExp(`^${name}\\s*=\\s*\\(([^)]*)\\)`, 'm').exec(build);
  return m ? m[1].split(',').map(Number) : [];
};
const [MAIN, FORE] = RB.gantries;
const TIERS = [0, 1, 2];
/** how far a gantry's panels reach from its column (the arm, the sign and every tier's skin hang 0.4 m aft of it) */
const reach = (g: (typeof RB.gantries)[number], tier: number) => Math.max(Math.hypot(g.arm, 0.2), Math.hypot(g.sign[0], 0.4), Math.hypot(g.skins[tier]?.[0] ?? 0, 0.4 + 0.2));
const skinBottom = (g: (typeof RB.gantries)[number], tier: number) => g.top - g.depth - 0.08 - g.sign[1] - 0.23 - (g.skins[tier]?.[1] ?? Infinity);

describe('reforged Salt Barge: the model file', () => {
  it('has the boat as found, her wheel and rudder, both refit stages, and a node for every upgrade the builder fits', () => {
    for (const n of [RB.body, RB.wheel.node, RB.rudder, 'stage_worked', 'stage_fitted', ...Object.values(RB.nodes)]) expect(nodes[n]?.mesh, n).toBeDefined();
    const ids = new Set(UPGRADES.map((u) => u.id));
    for (const id of Object.keys(RB.nodes)) expect(ids.has(id), `unknown upgrade ${id}`).toBe(true);
  });
  it('every boat upgrade shows on her: a node of her own, or (sails, rudder) the rig the builder makes', () => {
    const builtInCode = ['sail_canvas', 'sail_cutter', 'rudder_ash'];
    for (const u of UPGRADES) {
      if (u.slot === 'runner' || u.slot === 'balloon') continue; // the vehicles are their own models; their davits are nodes
      expect(u.id in RB.nodes || builtInCode.includes(u.id), u.id).toBe(true);
    }
  });
  it('keeps the two paint roles on the boat as found: barge black and the tug’s orange band', () => {
    expect(mats(RB.body)).toEqual(expect.arrayContaining([...RB.paint]));
    expect(hexOf(RB.paint[0])).toBe('30353a');
    expect(hexOf(RB.paint[1])).toBe('d9733a');
  });
  it('is not a timber boat: wood is a fishing rod at most, never the hull', () => {
    const wood = meshNodes.reduce((a, n) => a + prims(n).filter((p) => /^GC_(Wood|Plank)_/.test(j.materials[p.material].name)).reduce((b, p) => b + count(p), 0), 0);
    expect(prims(RB.body).filter((p) => /^GC_(Wood|Plank)_/.test(j.materials[p.material].name)).length).toBe(0);
    expect(wood / meshNodes.reduce((a, n) => a + tris(n), 0)).toBeLessThan(0.02);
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
  it('stays inside its budgets: the Trimaran’s benchmark as found, and the per-model file budget', () => {
    expect(statSync(FILE).size).toBeLessThan(400_000);
    expect(tris(RB.body) + tris(RB.wheel.node) + tris(RB.rudder)).toBeLessThan(11_000);
    expect(meshNodes.reduce((a, n) => a + tris(n), 0)).toBeLessThan(17_000);
  });
  it('mirrors the build script’s layout (change them together)', () => {
    expect(RB.floor).toBeCloseTo(layout('DK') + 0.03, 9);
    expect([MAIN.z, FORE.z]).toEqual([layout('MAIN_Z'), layout('FORE_Z')]);
    expect([MAIN.top, FORE.top]).toEqual([layout('MAIN_TOP'), layout('FORE_TOP')]);
    expect(RB.mastBase + RB.mastH[0]).toBeCloseTo(layout('FINIAL'), 9);
    expect(RB.mastZ).toBe(MAIN.z);
    const seat = tuple('SEAT');
    expect(seat[2]).toBe(RB.seat.z);
    expect(RB.seat.y).toBeCloseTo(RB.floor - 0.05, 9);
    expect(RB.wheel.radius).toBe(layout('WHEEL_R'));
    expect(RB.rudderPivot.toArray()).toEqual(tuple('RUDDER_PIVOT'));
    expect(build).toMatch(/GUNS = \(\(1\.62, 0\.6\), \(-1\.62, 0\.6\)\)/);
    for (const [x, , z] of RB.broadside) expect([Math.abs(x), z]).toEqual([1.62, 0.6]);
    expect(RB.buntingTop[1]).toBeLessThanOrEqual(layout('MAST_TOP'));
    expect(RB.buntingTop[2]).toBe(layout('MAST_Z'));
  });
});

describe('reforged Salt Barge: what does not change', () => {
  it('handling and stats are the vessel data, untouched; only the name and words changed (the id stays brig)', () => {
    const v = VESSELS.brig;
    expect([v.speed, v.turn, v.cargo, v.trophySlots, v.berths, v.hull, v.crossSwell, v.crossStorm]).toEqual([11.5, 0.9, 18, 3, 3, 130, true, false]);
    expect(v.cost).toEqual({ gold: 700, mats: [{ id: 'canvas', n: 6 }, { id: 'rope', n: 6 }, { id: 'alloy_plate', n: 3 }, { id: 'engine_parts', n: 2 }] });
    expect(v.name).toBe('Salt Barge');
    expect(v.desc).not.toMatch(/square sail/i);
    const goal = GOALS.find((g) => g.id === 'g_brig')!;
    expect(goal.text).toBe('Commission the Salt Barge');
    expect(goal.hint).not.toMatch(/square sail/i);
  });
  it('her collision footprint is the one she always had, and her slab sides stay within a hand of it', () => {
    expect(RB.halfBeam).toBeCloseTo(2.15 * 0.82, 9);
    expect(layout('HB') - RB.halfBeam).toBeLessThan(0.1);
  });
  it('the runner and the balloon hang where they always did, now from davits of her own', () => {
    const s = stowSpots('brig', 2.15);
    expect([s.runner.x, s.runner.z]).toEqual([-(2.15 * 0.98 + 1.0), -0.4]);
    expect([s.balloon.x, s.balloon.z]).toEqual([2.15 * 0.98 + 1.0, -0.6]);
    expect(tuple('DAVIT_RN')).toEqual([-3.107, -0.4]);
    expect(tuple('DAVIT_BL')).toEqual([3.107, -0.6]);
  });
  it('a crew station for every berth (the cabin refit’s two more included), and a trophy spot for every slot', () => {
    const cabin = UPGRADES.find((u) => u.id === 'cabin_container')!.effects.berths ?? 0;
    expect(RB.crew.length).toBeGreaterThanOrEqual(VESSELS.brig.berths + cabin);
    const keys = RB.crew.map((c) => c.join(','));
    expect(new Set(keys).size).toBe(keys.length);
    expect(RB.trophies.length).toBe(VESSELS.brig.trophySlots);
  });
  it('the four machines stand on her own seats; the kit (and its broadside guns) is fetched for her', () => {
    for (const id of Object.keys(GEAR)) expect(RB.nodes[id], id).toMatch(/^mount_/);
    expect(gearFiles('brig', [])).toEqual(['tb_gear_kit']);
    expect(RB.broadside.length).toBe(2);
  });
  it('her file loads lazily, only for a save that sails her; the code-built Brig stands in meanwhile', () => {
    expect(VESSEL_MODEL_FILES).toContain('tb_salt_barge');
    expect(readFileSync('src/game/game.ts', 'utf8')).toMatch(/v === 'brig' \? \[BARGE_FILE\]/);
    expect(readFileSync('src/ship/shipModel.ts', 'utf8')).toMatch(/if \(brig && !rf\)/);
  });
  it('As Found is her own colours: barge black and the tug’s orange', () => {
    expect(paintSwatch('paint_driftwood', 'brig')).toEqual(['#30353a', '#d9733a']);
    expect(paintColors('paint_driftwood', 'brig')).toEqual(COSMETIC_MAP.paint_driftwood.colors);
    expect(paintSwatch('paint_crimson', 'brig')).toEqual(COSMETIC_MAP.paint_crimson.colors);
  });
});

describe('reforged Salt Barge: the sign gantries', () => {
  it('stand at the Brig’s two mast stations, the main one taller, and set athwartships at rest', () => {
    expect([MAIN.z, FORE.z]).toEqual([0.8, 3.36]);
    expect(MAIN.top).toBeGreaterThan(FORE.top);
    expect(readFileSync('src/game/game.ts', 'utf8')).toMatch(/Math\.PI \/ 2 \+ \(sail\.userData\.rest \?\? 0\) \+ swing/);
  });
  it('progress tier by tier: a small skin on the main gantry at first, both from the Canvas Mainsail, bigger with the Cutter Rig', () => {
    expect(MAIN.skins[0]).not.toBeNull();
    expect(FORE.skins[0]).toBeNull();
    for (const g of [MAIN, FORE]) {
      expect(g.skins[1]).not.toBeNull();
      expect(g.skins[2]![0] * g.skins[2]![1]).toBeGreaterThan(g.skins[1]![0] * g.skins[1]![1]);
    }
    expect(MAIN.skins[1]![0] * MAIN.skins[1]![1]).toBeGreaterThan(MAIN.skins[0]![0] * MAIN.skins[0]![1]);
  });
  it('every skin clears the crew’s heads on deck, and the skins hang under their signs', () => {
    for (const g of RB.gantries) for (const t of TIERS) if (g.skins[t]) expect(skinBottom(g, t), `${g.z} tier ${t}`).toBeGreaterThan(RB.floor + 2.0);
  });
  it('the main gantry’s sweep stays clear of the tug’s house; the fore one clear of the bow', () => {
    for (const t of TIERS) {
      expect(MAIN.z - reach(MAIN, t)).toBeGreaterThan(layout('HZ1'));
      expect(FORE.z + reach(FORE, t)).toBeLessThan(6.0);
    }
  });
  it('the two gantries never meet: their panels stay parallel, apart even at the hardest trim', () => {
    // both turn by the same angle, so their panels are parallel planes: apart by the stations' spacing projected on
    // their normal, at least cos(swing 0.9 + flog 0.32) of it, less the skins' fill
    const hardest = 0.9 + 0.32;
    expect((FORE.z - MAIN.z) * Math.cos(hardest) - 2 * 0.22).toBeGreaterThan(0.3);
  });
  it('the flag flies clear above the main arm, and the bunting comes down from the tug’s mast, outside every sweep', () => {
    expect(RB.mastBase + RB.mastH[0] - 0.2 - 0.46).toBeGreaterThan(MAIN.top);
    const top = new THREE.Vector3(...RB.buntingTop);
    for (const t of TIERS) expect(MAIN.z - top.z).toBeGreaterThan(reach(MAIN, t));
  });
  it('the Cutter Rig’s jib runs from the fore column to the stem, its foot clear of the bow gun', () => {
    expect(RB.jib.from).toBe(1);
    const gun = [0, 1.92 + 0.35, 5.5];
    const ahead = RB.jib.tack[0] - FORE.z;
    const yAt = (z: number) => RB.jib.foot + ((RB.jib.tack[1] - RB.jib.foot) * (z - FORE.z - 0.2)) / (ahead - 0.2);
    expect(yAt(gun[2])).toBeGreaterThan(gun[1] + 0.2);
  });
});

describe('reforged Salt Barge: her wake (scripts/visual-check.mjs: no spray drawn over the hull)', () => {
  it('the stern foam starts behind her rudder, even the Wide-Blade one; the bow spray leaves ahead of her blunt bow', () => {
    // the blade reaches 0.95 m aft of its stock, scaled by the Wide-Blade Rudder about its pivot
    const bladeAft = RB.rudderPivot.z - 0.95 * RB.rudderGrow;
    expect(RB.stern).toBeLessThan(bladeAft);
    expect(RB.bowSpray[1]).toBeGreaterThan(6.0 + 0.55); // ahead of the headlog's tyres and the Fitted Out ram
    expect(RB.bowSpray[0]).toBeLessThan(layout('HB'));
  });
  it('no other vessel changes its wake points', () => {
    const src = readFileSync('src/ship/shipModel.ts', 'utf8');
    expect(src.match(/^\s+stern: -/gm)?.length).toBe(1);
    expect(src.match(/^\s+bowSpray: \[/gm)?.length).toBe(1);
    expect(src).toMatch(/wake: new THREE\.Vector3\(0, 0, rf\?\.stern \?\? -h\.L \/ 2\)/);
  });
});

describe('reforged Salt Barge: the helm', () => {
  it('the captain stands to the tug’s wheel at its aft control station, at the Ironwake’s reach (so the hand is on the rim)', () => {
    expect(RB.wheel.stand).toBe(true);
    const d = RB.wheel.hub.clone().sub(RB.seat);
    expect(d.x).toBeCloseTo(0, 9);
    expect(d.y).toBeCloseTo(1.45, 9);
    expect(d.z).toBeCloseTo(0.44, 9);
    expect(RB.wheel.radius).toBeCloseTo(0.4, 9);
    expect(build).toMatch(/HUB = \(0\.0, SEAT\[1\] \+ 1\.45, SEAT\[2\] \+ 0\.44\)/);
  });
  it('the HUD wheel is the tug’s: six safety-yellow spokes and a spinner knob', () => {
    const src = readFileSync('src/ui/helmWheel.ts', 'utf8');
    expect(src).toMatch(/tug's own wheel/);
    expect(src).toMatch(/spokes\(6, \(_i, a\) => spoke\(a, 16, 58, '#e5b23a'/);
  });
});
