// The reforged Ironwake (creative/3d-reforged/ironwake): the contract between her model file and the ship builder, what
// must not change (gameplay, collisions, vehicles, saves), the art direction's tripwires, and her blades' clearances.
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { REFORGED_IRONWAKE as RI, GEAR, gearFiles, bladeSection, IRONWAKE_FILE } from '../src/ship/shipModel';
import { UPGRADES, VESSELS, IRONWAKE_AS_FOUND, paintColors } from '../src/data/ship';
import { stowSpots } from '../src/game/vehicles';
import { PLASTIC_ACCENTS } from '../src/world/style';
import { VESSEL_MODEL_FILES } from '../src/world/assets';
import { wheelSVG } from '../src/ui/helmWheel';

const FILE = `public/models/${IRONWAKE_FILE}.glb`;
const buf = readFileSync(FILE);
const j = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString());
type Prim = { material: number; indices?: number; attributes: { POSITION: number; COLOR_0?: number } };
type N = { name: string; mesh?: number; children?: number[] };
const nodes: Record<string, N> = Object.fromEntries(j.nodes.map((n: N) => [n.name, n]));
/** a named node's primitives: its mesh hangs off it as a child (creative/3d-reforged/sculta_build.mjs) */
const prims = (node: string): Prim[] => (nodes[node].children ?? []).flatMap((c) => (j.nodes[c].mesh === undefined ? [] : j.meshes[j.nodes[c].mesh].primitives));
const count = (p: Prim) => (p.indices !== undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3;
const tris = (node: string) => prims(node).reduce((a, p) => a + count(p), 0);
const mats = (node: string): string[] => prims(node).map((p) => j.materials[p.material].name);
const named = Object.keys(nodes).filter((n) => nodes[n].children);
const src = readFileSync('creative/3d-reforged/ironwake/ironwake.sculta', 'utf8');
/** a number from the source's layout block */
const layout = (name: string) => Number(new RegExp(`^${name} = (-?[\\d.]+)$`, 'm').exec(src)?.[1] ?? NaN);
const [MAIN, FORE] = RI.blades;
const TIERS = [0, 1, 2];

describe('reforged Ironwake: the model file', () => {
  it('has the boat as found, her wheel, both rudders and refit stages, and a node for every upgrade the builder fits', () => {
    for (const n of [RI.body, RI.wheel.node, RI.rudder, RI.rudder2.node, 'stage_worked', 'stage_fitted', ...Object.values(RI.nodes)]) expect(tris(n), n).toBeGreaterThan(0);
    const inCode = ['sail_canvas', 'sail_cutter', 'rudder_ash'];
    for (const u of UPGRADES) if (u.slot !== 'runner' && u.slot !== 'balloon') expect(u.id in RI.nodes || inCode.includes(u.id), u.id).toBe(true);
    const ids = new Set(UPGRADES.map((u) => u.id));
    for (const id of Object.keys(RI.nodes)) expect(ids.has(id), `unknown upgrade ${id}`).toBe(true);
  });
  it('carries both paint roles on the boat as found, in the colours the Ironwake is found in', () => {
    expect(mats(RI.body)).toEqual(expect.arrayContaining([...RI.paint]));
    expect(RI.paint.map((m) => `#${m.split('_')[2]}`)).toEqual([...paintColors('paint_driftwood', 'ironwake')]);
    expect(IRONWAKE_AS_FOUND.rust).toBeTruthy(); // the band along her waterline (shipModel.ts)
  });
  it('has no timber in her, and only the approved plastics', () => {
    const accents = Object.values(PLASTIC_ACCENTS).map((h) => h.slice(1).toLowerCase());
    for (const n of named) for (const m of mats(n)) {
      expect(m, n).not.toMatch(/Wood|Plank/);
      if (/^GC_Plastic_/.test(m)) expect(accents, `${n}: ${m}`).toContain(m.split('_')[2]);
    }
    for (const n of named) for (const p of prims(n)) expect(p.attributes.COLOR_0, n).toBeDefined();
  });
  it('stays inside the fleet’s budgets', () => {
    expect(statSync(FILE).size).toBeLessThan(250_000);
    expect(tris(RI.body) + tris(RI.wheel.node) + tris(RI.rudder) + tris(RI.rudder2.node)).toBeLessThan(11_000);
    expect(named.reduce((a, n) => a + tris(n), 0)).toBeLessThan(23_000);
  });
  it('mirrors the source’s layout (change them together)', () => {
    expect(RI.floor).toBe(layout('DK'));
    expect([MAIN.z, MAIN.foot, FORE.z, FORE.foot]).toEqual([layout('MAST_Z'), layout('FOOT_Y'), layout('FORE_Z'), layout('FORE_FOOT_Y')]);
    expect(RI.seat.toArray()).toEqual([layout('SEAT_X'), layout('SEAT_Y'), layout('SEAT_Z')]);
    expect(RI.wheel.hub.toArray()).toEqual([layout('SEAT_X'), layout('WHEEL_Y'), layout('WHEEL_Z')]);
    expect(RI.wheel.radius).toBe(layout('WHEEL_R'));
    for (const [r, s] of [[RI.rudderPivot, -1], [RI.rudder2.pivot, 1]] as const) {
      expect(r.x).toBe(s * layout('CAT'));
      expect(r.y).toBe(layout('RUDDER_Y'));
      expect(r.z).toBeCloseTo(layout('RUDDER_Z'), 9);
    }
  });
});

describe('reforged Ironwake: what does not change', () => {
  it('her footprint, and where the runner and the balloon hang (from davits of her own)', () => {
    expect(RI.halfBeam).toBeCloseTo(1.15 * 0.82, 9);
    const s = stowSpots('ironwake', 2.7 + 1.15);
    expect(s.runner.x).toBeCloseTo(layout('RUNNER_X'), 2);
    expect(s.balloon.x).toBeCloseTo(layout('BALLOON_X'), 2);
  });
  it('a berth for every hand, a place for every trophy, a seat for every machine', () => {
    const cabin = UPGRADES.find((u) => u.id === 'cabin_container')!.effects.berths ?? 0;
    expect(RI.crew.length).toBeGreaterThanOrEqual(VESSELS.ironwake.berths + cabin);
    expect(new Set(RI.crew.map((c) => c.join())).size).toBe(RI.crew.length);
    expect(RI.trophies.length).toBe(VESSELS.ironwake.trophySlots);
    for (const id of Object.keys(GEAR)) expect((RI.nodes as Record<string, string>)[id], id).toMatch(/^mount_/);
    expect(gearFiles('ironwake', ['salvage_crane'])).toEqual(['tb_gear_kit']);
  });
  it('her file still loads lazily, only for a save that sails her', () => {
    expect(VESSEL_MODEL_FILES).toContain(IRONWAKE_FILE);
    expect(readFileSync('src/game/game.ts', 'utf8')).toMatch(/v === 'ironwake' \? \[IRONWAKE_FILE\]/);
  });
  it('the captain stands within reach of the lorry’s wheel, and the HUD’s wheel is the same one: four spokes, no handles', () => {
    const d = RI.wheel.hub.clone().sub(RI.seat);
    expect([d.x, d.y, d.z].map((v) => +v.toFixed(6))).toEqual([0, 1.45, 0.44]);
    const svg = wheelSVG('ironwake');
    expect(svg).toMatch(/data-wheel="ironwake"/);
    expect(svg).not.toMatch(/stroke-linecap="round"/); // a ship's wheel's grips
  });
});

describe('reforged Ironwake: the turbine blades', () => {
  const tip = (b: (typeof RI.blades)[number], t: number) => b.foot + (b.span[t] ?? 0);
  /** how far a blade and its flap reach from its bearing between two heights */
  const reach = (b: (typeof RI.blades)[number], tier: number, y0: number, y1: number) => {
    const span = b.span[tier], whole = ('snap' in b ? b.snap : undefined) ?? span ?? 0;
    if (!span) return 0;
    let r = 0;
    for (let y = Math.max(b.foot, y0); y <= Math.min(b.foot + span, y1); y += 0.05) {
      const s = bladeSection(b, (y - b.foot) / whole), f = b.flap[tier];
      r = Math.max(r, -s.lead, s.trail, f && y >= f[0] && y <= f[0] + f[1] ? s.trail + 0.09 + f[2] + 0.1 : 0);
    }
    return r;
  };
  it('progress tier by tier: a snapped blade, a whole one, then a second forward', () => {
    expect(MAIN.span[0]!).toBeLessThan(MAIN.snap);
    expect(MAIN.span[1]).toBe(MAIN.snap);
    expect(FORE.span.map(Boolean)).toEqual([false, false, true]);
    const area = TIERS.map((t) => MAIN.flap[t]![1] * MAIN.flap[t]![2]);
    expect(area[0]).toBeLessThan(area[1]);
    expect(area[1]).toBeLessThan(area[2]);
  });
  it('is round where it bolts to the bearing and a foil above, tapering to the tip', () => {
    const root = bladeSection(MAIN, 0), mid = bladeSection(MAIN, 0.25), end = bladeSection(MAIN, 1);
    expect(root.chord).toBeCloseTo(root.thick, 6);
    expect(mid.chord / mid.thick).toBeGreaterThan(3);
    expect(end.chord).toBeLessThan(mid.chord * 0.5);
  });
  it('can turn right round without touching the cab or its solar roof, and the flap swings clear over both', () => {
    for (const t of TIERS) {
      expect(reach(MAIN, t, 0, layout('CAB_TOP') + 0.75), `tier ${t}`).toBeLessThan(MAIN.z - layout('CAB_FRONT'));
      expect(MAIN.flap[t]![0]).toBeGreaterThan(layout('CAB_TOP') + 0.75);
    }
  });
  it('the two blades never meet at any trim, the flap included', () => {
    expect(reach(MAIN, 2, 0, 4.9) + reach(FORE, 2, 0, 4.9)).toBeLessThan(FORE.z - MAIN.z);
    // above that the flap sails aft of the main blade: at the hardest trim (0.9 + 0.32) neither edge comes forward of it
    const lead = -bladeSection(MAIN, 0.3).lead;
    expect(lead + reach(FORE, 2, 4.9, 99)).toBeLessThan(FORE.z - MAIN.z);
  });
  it('the flag flies from the whip on the tip', () => {
    for (const t of TIERS) {
      const flag = RI.mastBase + RI.mastH[t] - 0.2;
      expect(Math.abs(flag - tip(MAIN, t)), `tier ${t}`).toBeLessThan(0.8);
    }
  });
});

describe('the sea round a twin hull', () => {
  it('is cut out under each float, not between them', () => {
    const ocean = readFileSync('src/world/ocean.ts', 'utf8');
    expect(ocean.match(/abs\(abs\(dot\(\w+, vec2\(uHull\.w, -uHull\.z\)\)\) - uHullSize\.z\)/g)).toHaveLength(2);
  });
});
