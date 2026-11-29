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

/** Batch 2: the vehicles keep the nodes the game drives, and the skiff carries them on cradles */
describe('Phase 2, Batch 2: the Wave Runner and the balloon', () => {
  it('the Wave Runner keeps its driven nodes and raider tints, and shows its upgrades as parts', () => {
    const j = load('tb_waverunner');
    const names = new Set(j.nodes.map((n) => n.name));
    for (const n of ['waverunner_bars', 'waverunner_sled', 'waverunner_tank', 'waverunner_boost']) expect(names.has(n), n).toBe(true);
    // the raider crews repaint the shell and trim by material: those materials stay
    const mats = j.materials.map((m) => m.name);
    for (const m of ['GC_Steel_4fb39a_m3', 'GC_Steel_f2ead8_m3']) expect(mats).toContain(m);
    expect(statSync('public/models/tb_waverunner.glb').size).toBeLessThan(400_000);
  });
  it('the balloon keeps every node the game switches, under budget', () => {
    const j = load('tb_balloon');
    const names = new Set(j.nodes.map((n) => n.name));
    for (const n of ['balloon_basket', 'balloon_burner', 'balloon_flame', 'balloon_envelope', 'balloon_winch', 'balloon_stowed']) expect(names.has(n), n).toBe(true);
    expect(statSync('public/models/tb_balloon.glb').size).toBeLessThan(400_000);
    expect(tris(j, 'balloon_envelope')).toBeLessThan(3_000);
  });
  it('the skiff has a cradle for each vehicle (the loose-mount fix)', () => {
    const j = load('tb_patchwork_skiff');
    const names = new Set(j.nodes.map((n) => n.name));
    expect(names.has('mount_runner')).toBe(true);
    expect(names.has('mount_balloon')).toBe(true);
    expect(statSync('public/models/tb_patchwork_skiff.glb').size).toBeLessThan(400_000);
  });
});

/** Batch 3: the landmarks keep their names and budgets; their colours (joined into vertex colours) hold the rules */
describe('Phase 2, Batch 3: landmarks', () => {
  const LANDMARKS = ['skull_rock', 'lighthouse', 'pillar_ring', 'sun_arch', 'wreck', 'slipway'];
  const file = 'public/models/tb_landmark_kit.glb';
  type Acc = { count: number; bufferView: number; byteOffset?: number; componentType: number; type: string; normalized?: boolean };
  const read = () => {
    const b = readFileSync(file);
    const jl = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + jl).toString()) as Glb & { accessors: Acc[]; bufferViews: { byteOffset?: number; byteStride?: number }[] };
    const bin = b.subarray(20 + jl + 8);
    return { j, bin };
  };
  /** every vertex colour under a node, as 0..1 RGB */
  const colours = (name: string) => {
    const { j, bin } = read();
    const out: number[][] = [];
    const walk = (i: number) => {
      const n = j.nodes[i];
      if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) {
        const ci = (p.attributes as Record<string, number>).COLOR_0;
        if (ci === undefined) continue;
        const a = j.accessors[ci], bv = j.bufferViews[a.bufferView];
        const k = a.type === 'VEC4' ? 4 : 3, size = a.componentType === 5121 ? 1 : a.componentType === 5123 ? 2 : 4;
        const stride = bv.byteStride ?? k * size, base = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
        for (let v = 0; v < a.count; v++) {
          const rgb = [0, 1, 2].map((c) => {
            const o = base + v * stride + c * size;
            return size === 1 ? bin[o] / 255 : size === 2 ? bin.readUInt16LE(o) / 65535 : bin.readFloatLE(o);
          });
          out.push(rgb);
        }
      }
      for (const c of n.children ?? []) walk(c);
    };
    walk(j.nodes.findIndex((n) => n.name === name));
    return out;
  };
  it('the landmark kit keeps every node the game asks for, under its budgets', () => {
    const { j } = read();
    const names = new Set(j.nodes.map((n) => n.name));
    for (const n of [...LANDMARKS, 'hut', 'spring']) expect(names.has(n), n).toBe(true);
    expect(statSync(file).size).toBeLessThan(400_000);
    let total = 0;
    for (const n of LANDMARKS) {
      const t = tris(j, n);
      total += t;
      expect(t, n).toBeLessThan(2_500);
    }
    // the six together cost about what the six they replaced did (7,220 triangles)
    expect(total).toBeLessThan(8_500);
  });
  it('no landmark carries living green (only the sea\'s dark weed)', () => {
    for (const n of LANDMARKS) {
      const cols = colours(n);
      expect(cols.length, n).toBeGreaterThan(100);
      const green = cols.filter(([r, g, b]) => {
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
        if (!d) return false;
        const h = (mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
        const hh = (h + 360) % 360;
        return hh > 85 && hh < 165 && d / mx > 0.45 && mx > 0.5;
      });
      expect(green.length, n).toBe(0);
    }
  });
});
