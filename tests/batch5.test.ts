// Phase 3, Batch 5 (docs/reforged/phase3/): the Ironwake as found (D1), the default paint renamed As Found with its id
// kept, the swatch and the loading stand-in in step, and the Navigator's Sextant on deck as a sextant (D2).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { COSMETICS, COSMETIC_MAP, IRONWAKE_AS_FOUND, paintColors, paintSwatch, type VesselId } from '../src/data/ship';
import { freshSave } from '../src/state/store';
import { tintModel } from '../src/world/assets';

const VESSELS: VesselId[] = ['dinghy', 'sloop', 'brig', 'ironwake'];
const lum = (hex: string) => {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
};

describe('As Found: the default paint', () => {
  it('is renamed, keeps its id, and is still what a new game owns and wears', () => {
    expect(COSMETIC_MAP.paint_driftwood.name).toBe('As Found');
    const s = freshSave();
    expect(s.cosmetics).toContain('paint_driftwood');
    expect(s.equipped.paint).toBe('paint_driftwood');
  });
  it('no player-facing string says Bare Driftwood any more', () => {
    for (const f of ['src/data/ship.ts', 'src/ui/ui.ts', 'src/game/game.ts', 'src/data/progress.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/bare driftwood/i);
  });
  it('unpainted, the Ironwake is bare steel; the Trimaran and the Brig keep the colours they had', () => {
    expect(paintColors('paint_driftwood', 'ironwake')).toEqual([IRONWAKE_AS_FOUND.hull, IRONWAKE_AS_FOUND.trim]);
    for (const v of ['dinghy', 'sloop', 'brig'] as VesselId[]) expect(paintColors('paint_driftwood', v)).toEqual(['#a77b4f', '#7a5534']);
  });
  it('every bought paint is the same on every vessel, the Ironwake included', () => {
    for (const c of COSMETICS.filter((c) => c.slot === 'paint' && c.id !== 'paint_driftwood')) {
      for (const v of VESSELS) expect(paintColors(c.id, v), `${c.id} on ${v}`).toEqual(c.colors);
    }
  });
  it('the swatch shows what the vessel will wear: the skiff her found colours, the Ironwake her steel', () => {
    expect(paintSwatch('paint_driftwood', 'dinghy')).toEqual(['#eae0c6', '#8e9a97']);
    // the skiff's found colours are the two paint roles of her model
    expect(readFileSync('src/ship/shipModel.ts', 'utf8')).toMatch(/paint: \['GC_Steel_eae0c6_m3', 'GC_Steel_8e9a97_m3'\]/);
    expect(paintSwatch('paint_driftwood', 'ironwake')).toEqual(paintColors('paint_driftwood', 'ironwake'));
    expect(paintSwatch('paint_crimson', 'dinghy')).toEqual(COSMETIC_MAP.paint_crimson.colors);
    expect(readFileSync('src/ui/ui.ts', 'utf8')).toMatch(/slot === 'paint' \? paintSwatch\(c\.id, s\.data\.vessel\)/);
  });
  it('the boat and its loading stand-in take their colours from the same vessel-aware lookup', () => {
    const src = readFileSync('src/ship/shipModel.ts', 'utf8');
    expect(src).toMatch(/const \[hullColor, trimColor\] = paintColors\(paintCos\.id, vessel\);/);
    expect(src).toMatch(/const hullOut = hullGeometry\(h, hullColor, trimColor\);/);
  });
});

describe('the Ironwake as found keeps hull, machinery and lower hull apart', () => {
  // her model's own machinery and lower-hull colours (tb_ironwake: TBI_Gun, TBI_Boot, TBI_Steel)
  const GUN = '#3a4148', STEEL = '#66707a';
  it('the galvanised hull is clearly lighter than her machinery and boot-top', () => {
    expect(lum(IRONWAKE_AS_FOUND.hull) / lum(STEEL)).toBeGreaterThan(1.8);
    expect(lum(IRONWAKE_AS_FOUND.hull) / lum(GUN)).toBeGreaterThan(5);
  });
  it('weathered, not polished or freshly painted: muted, with the primer a dull red and the rust darker than both', () => {
    // chroma (max - min of sRGB): HSL saturation overstates dark colours
    const chroma = (hex: string) => {
      const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      return Math.max(...v) - Math.min(...v);
    };
    expect(chroma(IRONWAKE_AS_FOUND.hull)).toBeLessThan(0.05);
    expect(chroma(IRONWAKE_AS_FOUND.trim)).toBeLessThan(0.4);
    expect(lum(IRONWAKE_AS_FOUND.rust)).toBeLessThan(lum(IRONWAKE_AS_FOUND.trim));
  });
});

describe('tintModel: a waterline band in model metres, ragged', () => {
  // a quantized-style mesh: normalised vertices under a node scaled to metres (as tb_ironwake ships)
  const model = () => {
    const root = new THREE.Group();
    const node = new THREE.Group();
    node.scale.setScalar(10);
    root.add(node);
    const g = new THREE.PlaneGeometry(1, 0.2, 40, 8).toNonIndexed(); // 10 m long, 2 m high (y -1..1 m)
    g.translate(0, 0.1, 0); // 0..2 m
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.5), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    m.userData.srcMaterial = 'TBI_Paint';
    node.add(m);
    return { root, m };
  };
  const red = (m: THREE.Mesh) => {
    const c = m.geometry.attributes.color, p = m.geometry.attributes.position;
    const ys: number[] = [];
    for (let i = 0; i < c.count; i += 3) if (c.getX(i) > c.getZ(i) * 2) ys.push(((p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3) * 10);
    return ys;
  };
  it('reads the band in metres, not in the normalised vertex space', () => {
    const { root, m } = model();
    tintModel(root, { TBI_Paint: { base: '#808080', band: '#ff0000', from: -1, to: 0.3, metres: true } });
    const ys = red(m);
    expect(ys.length).toBeGreaterThan(0);
    expect(Math.max(...ys)).toBeLessThan(0.45);
  });
  it('a ragged edge wavers along the mesh but stays restrained', () => {
    const { root, m } = model();
    tintModel(root, { TBI_Paint: { base: '#808080', band: '#ff0000', from: -1, to: 0.3, metres: true, ragged: 0.1 } });
    const ys = red(m);
    expect(Math.max(...ys)).toBeLessThan(0.55);
    // not a ruled line: the top of the band differs along the length
    const c = m.geometry.attributes.color, p = m.geometry.attributes.position;
    const tops = new Map<number, number>();
    for (let i = 0; i < c.count; i += 3) {
      if (c.getX(i) <= c.getZ(i) * 2) continue;
      const x = Math.round(((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3) * 40);
      tops.set(x, Math.max(tops.get(x) ?? -9, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3));
    }
    expect(new Set([...tops.values()].map((v) => v.toFixed(3))).size).toBeGreaterThan(1);
  });
  it('a proportional band (a sail stripe) behaves as before', () => {
    const { root, m } = model();
    tintModel(root, { TBI_Paint: { base: '#808080', band: '#ff0000', from: 0.3, to: 0.5 } });
    const ys = red(m).map((y) => y / 2); // 0..1 of the 2 m mesh
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0.29);
    expect(Math.max(...ys)).toBeLessThanOrEqual(0.51);
  });
});

describe('the Navigator’s Sextant on deck', () => {
  const glb = () => {
    const buf = readFileSync('public/models/tb_fittings_kit.glb');
    return JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString()) as { nodes: { name: string; mesh?: number; children?: number[] }[]; meshes: { primitives: { indices?: number; attributes: Record<string, number> }[] }[]; accessors: { count: number; min?: number[]; max?: number[] }[] };
  };
  it('has its own trophy, with both tint parts, and the deck maps the item to it', () => {
    const names = new Set(glb().nodes.map((n) => n.name));
    for (const n of ['trophy_sextant', 'trophy_sextant__a', 'trophy_sextant__b']) expect(names.has(n), n).toBe(true);
    expect(readFileSync('src/ship/shipModel.ts', 'utf8')).toMatch(/sextant: 'trophy_sextant'/);
  });
  it('the shipped trophies are all still there (the sextant was added, nothing replaced)', () => {
    const names = new Set(glb().nodes.map((n) => n.name));
    for (const n of ['trophy_base', 'trophy_bell', 'trophy_mask', 'trophy_spyglass', 'trophy_spyglass__a', 'trophy_spyglass__b', 'trophy_idol__a', 'trophy_flag__a', 'trophy_whistle__a', 'trophy_relic__a']) expect(names.has(n), n).toBe(true);
  });
  it('stays inside the trophy budget: under 1,000 triangles, the kit under 400 KB', () => {
    const j = glb();
    let tris = 0;
    const walk = (i: number) => {
      const n = j.nodes[i];
      if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) tris += (p.indices !== undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3;
      for (const c of n.children ?? []) walk(c);
    };
    for (const name of ['trophy_sextant', 'trophy_sextant__a', 'trophy_sextant__b']) walk(j.nodes.findIndex((n) => n.name === name));
    expect(tris).toBeLessThan(1000);
    expect(readFileSync('public/models/tb_fittings_kit.glb').byteLength).toBeLessThan(400_000);
  });
  it('the build script keeps it on the plinth: the same origin and footprint as every trophy', () => {
    const src = readFileSync('creative/3d-reforged/sextant/build_sextant.py', 'utf8');
    expect(src).toMatch(/TOP = 0\.14/);
    expect(src).toMatch(/node\("trophy_sextant", q\)/);
  });
});
