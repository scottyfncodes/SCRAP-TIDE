// Phase 2, Physical World Reforged (docs/reforged/phase2): the world patches keep every contract of the nodes they
// replaced (names, tint parts, budgets) and hold to the art direction (approved plastics, no living green, each
// container its own object).
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';

type Prim = { material: number; indices?: number; attributes: { POSITION: number } };
type Glb = { nodes: { name: string; mesh?: number; children?: number[] }[]; meshes: { primitives: Prim[] }[]; materials: { name: string }[]; accessors: { count: number }[] };
const load = (f: string): Glb => {
  const b = readFileSync(`public/models/${f}.glb`);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
};
/** triangles under a node (its own mesh and every descendant's) */
const tris = (j: Glb, name: string) => {
  const start = j.nodes.findIndex((n) => n.name === name);
  let t = 0;
  const walk = (i: number) => {
    const n = j.nodes[i];
    if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) t += (p.indices !== undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3;
    for (const c of n.children ?? []) walk(c);
  };
  walk(start);
  return t;
};
const materialsUnder = (j: Glb, name: string) => {
  const out = new Set<string>();
  const walk = (i: number) => {
    const n = j.nodes[i];
    if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) out.add(j.materials[p.material].name);
    for (const c of n.children ?? []) walk(c);
  };
  walk(j.nodes.findIndex((n) => n.name === name));
  return [...out];
};
const hexOf = (m: string) => /_([0-9a-f]{6})(_|$)/.exec(m)?.[1] ?? '';
const hsv = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  const h = !d ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
};
const ACCENTS = ['5a9fbf', 'd9733a', 'c2443a', 'd69a94', 'ede6d6'];

/** Batch 1: what each patched kit must now contain */
const BATCH1: Record<string, string[]> = {
  tb_finds_kit: ['chest_small_body', 'chest_small_lid', 'chest_sea_body', 'chest_sea_lid', 'chest_grand_body', 'chest_grand_lid', 'msg_bottle', 'msg_bottle_glass'],
  tb_fittings_kit: ['anchor', 'trophy_base', 'trophy_bell', 'trophy_bell__a', 'trophy_bell__b', 'trophy_mask', 'trophy_mask__a', 'trophy_mask__b',
    'trophy_spyglass', 'trophy_spyglass__a', 'trophy_spyglass__b', 'paddle', 'skiff_mast', 'skiff_rudder', 'shovel', 'trophy_idol__a', 'trophy_flag__a', 'trophy_whistle__a'],
  tb_flotsam_kit: ['barrel_raft', 'bell_buoy', 'hull_shard', 'net_tangle'],
  tb_debris_kit: ['oil_drum', 'debris_patch', 'castaway_raft', 'cache_crate', 'buoy'],
  tb_coast_kit: ['barrel', 'cargo_crate', 'bollard', 'pier_section', 'rock_a'],
};
/** the nodes this batch rebuilt (GC_ materials come only from the reforged scripts) */
const REBUILT: Record<string, string[]> = {
  tb_finds_kit: ['chest_small_body', 'chest_small_lid', 'chest_sea_body', 'chest_sea_lid', 'chest_grand_body', 'chest_grand_lid', 'msg_bottle'],
  tb_fittings_kit: ['anchor', 'trophy_base', 'trophy_bell', 'trophy_mask', 'trophy_spyglass'],
  tb_flotsam_kit: ['barrel_raft', 'bell_buoy', 'hull_shard', 'net_tangle'],
  tb_debris_kit: ['oil_drum', 'debris_patch', 'castaway_raft', 'cache_crate'],
  tb_coast_kit: ['barrel', 'cargo_crate'],
};

describe('Phase 2, Batch 1: finds and flotsam', () => {
  for (const [file, nodes] of Object.entries(BATCH1)) {
    it(`${file} keeps every node the game asks for, and stays inside its budgets`, () => {
      const j = load(file);
      const names = new Set(j.nodes.map((n) => n.name));
      for (const n of nodes) expect(names.has(n), `${file}: ${n}`).toBe(true);
      expect(statSync(`public/models/${file}.glb`).size).toBeLessThan(400_000);
      for (const n of REBUILT[file]) expect(tris(j, n), `${file}: ${n}`).toBeLessThan(3_000);
    });
    it(`${file}: the rebuilt nodes use approved plastics and no living green`, () => {
      const j = load(file);
      for (const n of REBUILT[file]) {
        const mats = materialsUnder(j, n);
        expect(mats.some((m) => m.startsWith('GC_')), `${file}: ${n} was rebuilt`).toBe(true);
        for (const m of mats) {
          const hex = hexOf(m);
          if (/^GC_Plastic_/.test(m)) expect(ACCENTS, `${n}: ${m}`).toContain(hex);
          const c = hsv(hex);
          expect(c.h > 85 && c.h < 165 && c.s > 0.45 && c.v > 0.5, `${n}: ${m} is living green`).toBe(false);
        }
      }
    });
  }
  it('the three dig-up containers are three different objects: no shared body material mix', () => {
    const j = load('tb_finds_kit');
    const sig = (n: string) => materialsUnder(j, n).sort().join(',');
    const s = sig('chest_small_body'), c = sig('chest_sea_body'), g = sig('chest_grand_body');
    expect(new Set([s, c, g]).size).toBe(3);
    // the toolbox is red, the cool box white, the safe dark green: their main colour is their own
    expect(materialsUnder(j, 'chest_small_body')).toContain('GC_Steel_b23a2e_m3');
    expect(materialsUnder(j, 'chest_sea_body')).toContain('GC_Plastic_ede6d6');
    expect(materialsUnder(j, 'chest_grand_body')).toContain('GC_Steel_33483f_m3');
  });
});
