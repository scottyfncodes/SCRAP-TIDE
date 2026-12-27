// The Butcher (creative/3d-reforged/scavenger): the rival scavenger's van, and the one moored at Driftholm.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MODEL_FILES, VESSEL_MODEL_FILES } from '../src/world/assets';
import { buildRival, updateRivalMate, VAN, VAN_HELM } from '../src/world/rivalBoat';

const FILE = `public/models/${VAN}.glb`;
const load = async () => {
  const b = readFileSync(FILE);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
};

describe('the Butcher', () => {
  it('loads with the world (she is moored in the first view) and stays light', () => {
    expect(MODEL_FILES).toContain(VAN);
    expect(VESSEL_MODEL_FILES).not.toContain(VAN);
    expect(readFileSync(FILE).length).toBeLessThan(40_000);
  });

  it('is life-size in the frame the game measures from, afloat on her drums', async () => {
    const { scene } = await load();
    const van = scene.getObjectByName('butcher_van')!;
    // part() drops the named node's own transform: a scale left on it (mesh quantization writes one) shrinks the boat
    expect(van.scale.toArray()).toEqual([1, 1, 1]);
    const box = new THREE.Box3().setFromObject(van), size = box.getSize(new THREE.Vector3());
    expect(size.z).toBeGreaterThan(6);
    expect(size.z).toBeLessThan(7.2);
    expect(size.x).toBeLessThan(3.2);
    expect(box.min.y).toBeLessThan(-0.1); // the drums sit in the water...
    expect(box.min.y).toBeGreaterThan(-0.6);
    expect(VAN_HELM.seat.y).toBeGreaterThan(0.5); // ...and the floor above it
  });

  it('is one lit mesh and one glowing headlight, under 7,000 triangles', async () => {
    const { scene } = await load();
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
    expect(meshes).toHaveLength(2);
    const lit = meshes.filter((m) => (m.material as THREE.MeshStandardMaterial).emissive.r > 0);
    expect(lit).toHaveLength(1);
    for (const m of meshes) expect(m.geometry.attributes.color).toBeTruthy();
    expect(meshes.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0)).toBeLessThan(7000);
    lit[0].geometry.computeBoundingBox();
    expect(new THREE.Box3().setFromObject(lit[0]).min.z).toBeGreaterThan(2); // the headlight is at the bow, +z
  });

  it('gives the race a boat even when no model has loaded', () => {
    const r = buildRival();
    expect(r.obj.children.length).toBeGreaterThan(0);
    expect(r.mate).toBeNull();
    expect(() => updateRivalMate(r, 0.016, 1)).not.toThrow();
  });
});
