// One of the shipped cast, loaded the way the game loads them, with the page's own copy of the rig in its bind pose.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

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
  const g = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res as never, rej));
  g.scene.updateMatrixWorld(true);
  const skinned: THREE.SkinnedMesh[] = [];
  g.scene.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && skinned.push(o as THREE.SkinnedMesh));
  const mixer = new THREE.AnimationMixer(g.scene);
  return { root: g.scene, mesh: skinned[0], skinned: skinned.length, clips: g.animations, mixer, actions: Object.fromEntries(g.animations.map((a) => [a.name, mixer.clipAction(a)])) };
}
