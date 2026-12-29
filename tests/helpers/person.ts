// One of the shipped cast, loaded the way the game loads them, with the page's own copy of the rig in its bind pose.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface Loaded {
  root: THREE.Group;
  mesh: THREE.SkinnedMesh;
  skinned: number;
  clips: THREE.AnimationClip[];
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
}

export async function loadPerson(file: string): Promise<Loaded> {
  const b = readFileSync(`public/models/${file}.glb`);
  const g = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res as never, rej));
  g.scene.updateMatrixWorld(true);
  const skinned: THREE.SkinnedMesh[] = [];
  g.scene.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && skinned.push(o as THREE.SkinnedMesh));
  const mixer = new THREE.AnimationMixer(g.scene);
  return { root: g.scene, mesh: skinned[0], skinned: skinned.length, clips: g.animations, mixer, actions: Object.fromEntries(g.animations.map((a) => [a.name, mixer.clipAction(a)])) };
}

/** Front outline of a person as they stand in Idle, on a 5 cm grid 2.4 m wide and high. */
export const N = 48, CELL = 0.05;
export function outline(p: Loaded) {
  p.mixer.clipAction(p.clips.find((c) => c.name === 'Idle')!).play();
  p.mixer.setTime(0.2);
  p.root.updateMatrixWorld(true);
  p.mesh.skeleton.update();
  const g = p.mesh.geometry, at = Array.from({ length: g.attributes.position.count }, (_, i) => p.mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(p.mesh.matrixWorld));
  const mask = new Uint8Array(N * N);
  const ix = g.index!;
  for (let t = 0; t < ix.count; t += 3) {
    const [a, b, c] = [at[ix.getX(t)], at[ix.getX(t + 1)], at[ix.getX(t + 2)]];
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(area) < 1e-9) continue;
    const cell = (v: number, o: number) => Math.floor(v / CELL + o);
    for (let i = Math.max(0, cell(Math.min(a.x, b.x, c.x), N / 2)); i <= Math.min(N - 1, cell(Math.max(a.x, b.x, c.x), N / 2)); i++)
      for (let j = Math.max(0, cell(Math.min(a.y, b.y, c.y), 0)); j <= Math.min(N - 1, cell(Math.max(a.y, b.y, c.y), 0)); j++) {
        const x = (i + 0.5 - N / 2) * CELL, y = (j + 0.5) * CELL;
        const u = ((b.x - x) * (c.y - y) - (c.x - x) * (b.y - y)) / area, v = ((c.x - x) * (a.y - y) - (a.x - x) * (c.y - y)) / area;
        if (u >= 0 && v >= 0 && u + v <= 1) mask[j * N + i] = 1;
      }
  }
  return mask;
}
export const iou = (a: Uint8Array, b: Uint8Array) => {
  let i = 0, u = 0;
  for (let k = 0; k < a.length; k++) (i += a[k] & b[k]), (u += a[k] | b[k]);
  return i / u;
};
