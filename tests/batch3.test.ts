// Phase 3, Batch 3 (docs/reforged/phase3/): the crew and Driftholm's townsfolk join the 5.5-head cast on the same rig,
// dressed by where they are from, without spikes; drawn at a scale that keeps the captain the tallest on deck.
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CAST_SCALE, CREW_FILES } from '../src/world/assets';

const CAST = [...CREW_FILES.map((r) => `crew_${r}`), 'npc_trader', 'npc_elder', 'npc_dockhand'];
const SRC = readFileSync('creative/3d-characters/scripts/survivors.py', 'utf8');
/** The CAST entry for one asset in survivors.py (its last definition: the JURY table comes first). */
const spec = (a: string) => {
  const i = SRC.lastIndexOf(`"${a}": dict(p=`);
  return SRC.slice(i, SRC.indexOf('clips=[', i));
};

async function load(file: string) {
  const L = new GLTFLoader();
  L.setMeshoptDecoder(MeshoptDecoder);
  const b = readFileSync(`public/models/${file}.glb`);
  const g = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) => L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res as never, rej));
  g.scene.updateMatrixWorld(true);
  let mesh: THREE.SkinnedMesh | null = null;
  g.scene.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && (mesh = o as THREE.SkinnedMesh));
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const m = mesh!;
  for (let i = 0; i < m.geometry.attributes.position.count; i++) box.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld));
  return { height: box.max.y - box.min.y, joints: m.skeleton.bones.length, clips: g.animations.map((a) => a.name) };
}

describe('the crew and townsfolk proportion pass', () => {
  it('every one of them has a 5.5-head profile in the JURY table', () => {
    for (const a of CAST) expect(SRC, a).toMatch(new RegExp(`JURY\\["${a}"\\] = _jury_like\\(`));
  });
  it('no spiked bolts on anyone; faction kit where the proposal put it', () => {
    for (const a of CAST) expect(spec(a), a).not.toMatch(/spikes\(/);
    expect(spec('crew_fisher')).toMatch(/net_floats\(p\)/); // Rooftop Hollow
    expect(spec('crew_navigator')).toMatch(/hat_hard\(\)/); // Rig Helios
    expect(spec('crew_defender')).toMatch(/life_vest\(p, "#D9733A"/); // Rig Helios, in the Helios accent
  });
  for (const a of CAST) {
    it(`${a}: same rig and clips, 5.5-head height, inside the file budget`, async () => {
      const r = await load(`tb_${a}`);
      expect(r.joints).toBe(22);
      expect(r.clips).toContain('Idle');
      expect(r.height).toBeGreaterThan(1.4);
      expect(r.height).toBeLessThan(1.6);
      expect(statSync(`public/models/tb_${a}.glb`).size).toBeLessThanOrEqual(420 * 1024);
    });
  }
  it('drawn at CAST_SCALE, the captain (at 1.16) still stands tallest on deck', async () => {
    const cap = (await load('tb_jury_captain')).height * 1.16;
    for (const a of CAST) expect((await load(`tb_${a}`)).height * CAST_SCALE, a).toBeLessThan(cap);
  });
});
