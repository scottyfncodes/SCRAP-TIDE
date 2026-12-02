// C1 (docs/visual-audit/, STYLE-GUIDE §14, creative/3d-cast): the redesigned Captain, Tomas and Juno. What the game
// depends on is fixed (the 22 Mixamo-named bones, the clips each role plays, one skinned draw, the budgets); their
// proportions are their own. The ?cast=c1 preview is the only way they appear until C1 is approved.
import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { C1_FILES, CHARACTER_FILES } from '../src/world/assets';
import { previewCast } from '../src/state/preview';

async function load(file: string) {
  const L = new GLTFLoader();
  L.setMeshoptDecoder(MeshoptDecoder);
  const b = readFileSync(`public/models/${file}.glb`);
  const g = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) => L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res as never, rej));
  g.scene.updateMatrixWorld(true);
  const skinned: THREE.SkinnedMesh[] = [];
  g.scene.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && skinned.push(o as THREE.SkinnedMesh));
  const m = skinned[0];
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (let i = 0; i < m.geometry.attributes.position.count; i++) box.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld));
  return { skinned: skinned.length, bones: m.skeleton.bones.map((b) => b.name), clips: g.animations.map((a) => a.name), height: box.max.y - box.min.y, tris: (m.geometry.index?.count ?? 0) / 3 };
}

const NEEDS: Record<string, string[]> = {
  [C1_FILES.captain]: ['Idle', 'Walk', 'Sit', 'Dig', 'Cheer', 'Interact'], // the helm, the shovel, the gait
  [C1_FILES.fisher]: ['Idle', 'Walk', 'Interact', 'Attack', 'Cheer'],
  [C1_FILES.mechanic]: ['Idle', 'Walk', 'Interact', 'Attack', 'Cheer'],
};

describe('C1: the redesigned cast keeps the game\'s contract', () => {
  for (const [file, clips] of Object.entries(NEEDS)) {
    it(`${file}: one skinned draw, the 22 Mixamo bones, its clips, within budget`, async () => {
      const r = await load(file);
      expect(r.skinned).toBe(1);
      expect(r.bones.length).toBe(22);
      for (const b of ['mixamorigHips', 'mixamorigHead', 'mixamorigRightHand', 'mixamorigLeftFoot']) expect(r.bones, b).toContain(b);
      for (const c of clips) expect(r.clips, c).toContain(c);
      expect(r.height).toBeGreaterThan(1.5);
      expect(r.height).toBeLessThan(2.0); // to the top of the hat or the flipped mask
      expect(r.tris).toBeLessThanOrEqual(7000);
      expect(statSync(`public/models/${file}.glb`).size).toBeLessThanOrEqual(400 * 1024);
    });
  }
  it('appear only on a ?cast=c1 visit: the default cast is unchanged', () => {
    expect(previewCast('')).toBeNull();
    expect(previewCast('?ship=skiff')).toBeNull();
    expect(previewCast('?cast=C1&ship=brig')).toBe('c1');
    expect(CHARACTER_FILES).toContain('tb_jury_captain');
    for (const f of Object.values(C1_FILES)) expect(CHARACTER_FILES as readonly string[]).not.toContain(f);
  });
});
