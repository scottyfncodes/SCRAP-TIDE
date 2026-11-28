// The reforged Patchwork Skiff (docs/reforged, creative/3d-reforged/skiff): the contract between the model file and
// the ship builder, and cheap tripwires for what the pass promised (cost, colour discipline, no timber hull).
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { REFORGED_SKIFF as RF } from '../src/ship/shipModel';
import { UPGRADES } from '../src/data/ship';
import { PLASTIC_ACCENTS } from '../src/world/style';

const FILE = 'public/models/tb_patchwork_skiff.glb';
const buf = readFileSync(FILE);
const j = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString());
type Prim = { material: number; indices?: number; attributes: { POSITION: number } };
const nodes: Record<string, { mesh?: number }> = Object.fromEntries(j.nodes.map((n: { name: string }) => [n.name, n]));
const prims = (node: string): Prim[] => j.meshes[nodes[node].mesh!].primitives;
const tris = (node: string) => prims(node).reduce((a, p) => a + (p.indices !== undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3, 0);
const mats = (node: string): string[] => prims(node).map((p) => j.materials[p.material].name);
const hexOf = (m: string) => /_([0-9a-f]{6})(_|$)/.exec(m)?.[1] ?? '';
const hue = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  const h = !d ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
};

describe('reforged Patchwork Skiff', () => {
  it('has a node for every upgrade the ship builder fits from the file, the rudder and both refit stages', () => {
    for (const n of [RF.body, 'skiff_rudder', 'stage_worked', 'stage_fitted', ...Object.values(RF.nodes)]) expect(nodes[n]?.mesh, n).toBeDefined();
    const ids = new Set(UPGRADES.map((u) => u.id));
    for (const id of Object.keys(RF.nodes)) expect(ids.has(id), `unknown upgrade ${id}`).toBe(true);
  });
  it('every boat upgrade shows on her: a node of her own, or (sails, rudder) the rig the builder makes', () => {
    const builtInCode = ['sail_canvas', 'sail_cutter', 'rudder_ash'];
    for (const u of UPGRADES) {
      if (u.slot === 'runner' || u.slot === 'balloon') continue; // the vehicles are their own models
      expect(u.id in RF.nodes || builtInCode.includes(u.id), u.id).toBe(true);
    }
  });
  it('keeps the two paint roles the paint cosmetic recolours', () => {
    const all = new Set(j.materials.map((m: { name: string }) => m.name));
    for (const m of RF.paint) expect(all.has(m), m).toBe(true);
    expect(mats(RF.body)).toEqual(expect.arrayContaining([...RF.paint]));
  });
  it('stays inside its budgets: download, the boat as found, and everything fitted at once', () => {
    expect(statSync(FILE).size).toBeLessThan(400_000);
    expect(tris(RF.body) + tris('skiff_rudder')).toBeLessThan(8_400); // the plank skiff it replaces was 8,394
    const all = Object.keys(nodes).filter((n) => nodes[n].mesh !== undefined).reduce((a, n) => a + tris(n), 0);
    expect(all).toBeLessThan(16_500);
  });
  it('is not a timber boat: wood is a scavenged detail (the pallet door, a rod, a pad), never the hull', () => {
    const wood = prims(RF.body).filter((p) => /^GC_(Wood|Plank)_/.test(j.materials[p.material].name)).reduce((a, p) => a + j.accessors[p.indices!].count / 3, 0);
    expect(wood / tris(RF.body)).toBeLessThan(0.06);
  });
  it('uses only approved plastic accents, and living green only on the plant', () => {
    const accents = Object.values(PLASTIC_ACCENTS).map((h) => h.slice(1).toLowerCase());
    for (const n of Object.keys(nodes).filter((k) => nodes[k].mesh !== undefined)) {
      for (const m of mats(n)) {
        const hex = hexOf(m);
        if (/^GC_Plastic_/.test(m)) expect(accents, `${n}: ${m}`).toContain(hex);
        const c = hue(hex);
        const green = c.h > 85 && c.h < 165 && c.s > 0.45 && c.v > 0.5;
        if (green) expect(n === 'up_cabin' && hex === '57e05f', `${n}: ${m} is green`).toBe(true);
      }
    }
  });
});
