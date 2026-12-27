// The Butcher (creative/3d-reforged/scavenger): the rival scavenger's van, and the one moored at Driftholm.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MODEL_FILES, VESSEL_MODEL_FILES, SMALL_CRAFT } from '../src/world/assets';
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

describe('the small craft', () => {
  const CRAFT = ['craft_car', 'craft_swan', 'craft_barriers'];
  const file = `public/models/${SMALL_CRAFT}.glb`;
  it('are three found objects in one light file, each inside the berth the plank boats lay in', async () => {
    expect(MODEL_FILES).toContain(SMALL_CRAFT);
    const b = readFileSync(file);
    expect(b.length).toBeLessThan(40_000);
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
    for (const n of CRAFT) {
      const o = scene.getObjectByName(n)!;
      expect(o.scale.toArray(), n).toEqual([1, 1, 1]);
      const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3());
      expect(size.x, n).toBeLessThan(2.75);
      expect(size.z, n).toBeLessThan(6.6);
      expect(box.min.y, n).toBeLessThan(-0.1); // afloat
      let tris = 0;
      o.traverse((m) => (m as THREE.Mesh).isMesh && (tris += ((m as THREE.Mesh).geometry.index?.count ?? 0) / 3));
      expect(tris, n).toBeLessThan(2600);
    }
  });
  it('have taken over from the plank boat everywhere, and every one the world asks for exists', () => {
    const src = ['world/drowned', 'world/environment', 'world/rivalBoat', 'game/wrecks'].map((f) => readFileSync(`src/${f}.ts`, 'utf8')).join('\n');
    expect(src).not.toMatch(/scrap_boat/);
    const used = new Set([...src.matchAll(/'(craft_[a-z]+)'/g)].map((m) => m[1]));
    expect([...used].sort()).toEqual([...CRAFT].sort());
  });
});
