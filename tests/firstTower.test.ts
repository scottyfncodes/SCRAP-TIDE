// The Sunken Tower, opened up (src/world/firstTower.ts): the upper floors are gutted and nothing else is, the hanging
// chair stays on open sky from the pier's side, and the first haul moves the story on once, for good.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { FirstTower, gut, LAST_CHAIR, PIER_CHAIRS } from '../src/world/firstTower';
import { SALVAGE_MAP, STRUCTURES } from '../src/data/world';
import { harborDecks, PIER_DECK_Y } from '../src/world/decks';

let body: THREE.BufferGeometry;
beforeAll(async () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) });
  const b = readFileSync('public/models/tb_tower_stump.glb');
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
  const parts: THREE.BufferGeometry[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld).toNonIndexed()); });
  const pos = parts.flatMap((g) => [...(g.attributes.position.array as Float32Array)]);
  body = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
});

const build = () => {
  const scene = new THREE.Scene(), at = SALVAGE_MAP.sv_stump, s = STRUCTURES.find((x) => x.x === at.x && x.z === at.z)!;
  const tower = new THREE.Group();
  tower.add(new THREE.Mesh(body.clone()));
  tower.position.set(s.x, -2.5, s.z);
  tower.rotation.y = s.rot!;
  scene.add(tower);
  const ft = new FirstTower(tower, scene), eye = new THREE.Vector3(60, 6, 135), boat = { x: 71, z: 137 };
  const run = (sec: number, taken: boolean, watching = true) => { for (let t = 0; t < sec; t += 0.1) ft.update(t, 0.1, 0, taken, watching, eye, boat); scene.updateMatrixWorld(true); };
  const f = ft as unknown as Record<'chair' | 'lamp' | 'moored' | 'stool', THREE.Object3D>;
  return { ft, scene, run, shown: () => [f.chair, f.lamp, f.moored, f.stool].map((o) => o.visible), chair: f.chair };
};

describe('the gutted floors', () => {
  it('takes out the two storeys of windows above the water, and leaves the frame and the waterline alone', () => {
    const before = body.attributes.position.count, out = gut(body), a = new THREE.Box3().setFromBufferAttribute(body.attributes.position as THREE.BufferAttribute), b = new THREE.Box3().setFromBufferAttribute(out.attributes.position as THREE.BufferAttribute);
    expect(before - out.attributes.position.count).toBeGreaterThanOrEqual(2 * 36);
    expect(out.attributes.position.count).toBeGreaterThan(before * 0.85);
    expect(b.equals(a)).toBe(true);
    const low = (g: THREE.BufferGeometry) => { let n = 0; const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 3.5) n++; return n; };
    expect(low(out)).toBe(low(body)); // sea level is 2.5 up the model: what a hull hits has not moved
  });
});

describe('the last chair', () => {
  it('hangs on the hook, clear of the building, until the first haul', () => {
    const w = build();
    w.run(3, false);
    expect(w.shown()).toEqual([true, false, false, true]);
    const box = new THREE.Box3().setFromObject(w.chair);
    expect(box.min.y).toBeGreaterThan(3); // over a sail's reach of the sea
    // seen from anywhere on the way over from the pier, it stands left of the wall, on the sky
    const m = new THREE.Matrix4().makeRotationY(0.4).setPosition(92, -2.5, 150);
    for (const [x, z] of [[20, 150], [45, 131], [66, 136]]) {
      const bearing = (p: THREE.Vector3) => Math.atan2(p.z - z, p.x - x), p = new THREE.Vector3();
      let wall = Infinity;
      const at = body.attributes.position;
      for (let i = 0; i < at.count; i++) if (p.fromBufferAttribute(at as THREE.BufferAttribute, i).applyMatrix4(m).y > 0) wall = Math.min(wall, bearing(p));
      expect(bearing(box.getCenter(new THREE.Vector3())), `from ${x},${z}`).toBeLessThan(wall);
    }
  });
  it('waits for the card to close, then comes down once and a lamp goes up', () => {
    const w = build();
    w.run(1, false);
    w.run(5, true, false);
    expect(w.shown()).toEqual([true, false, false, true]);
    w.run(8, true);
    expect(w.shown()).toEqual([false, true, true, false]);
  });
  it('is already on the pier in a save that has hauled here, with nothing replayed', () => {
    const w = build();
    w.run(0.1, true);
    expect(w.shown()).toEqual([false, true, true, false]);
  });
  it('rides home on her tailgate, and goes up to Sprat once she ties up at Driftholm and nowhere else', () => {
    const w = build(), ship = new THREE.Group(), boat = { x: 71, z: 137, docked: false, dockedAt: null as string | null };
    ship.position.set(71, 0, 137);
    const beats: string[] = [];
    const sail = (sec: number, taken = true) => { for (let t = 0; t < sec; t += 0.1) { const b = w.ft.update(t, 0.1, 0, taken, true, new THREE.Vector3(), boat, ship); if (b) beats.push(b); } };
    sail(1, false);
    expect(w.ft.seat!.y).toBeLessThan(PIER_DECK_Y + 0.7); // the crate
    sail(12);
    expect(beats).toEqual(['chair']);
    expect(w.ft.carrying && ship.children.length === 1).toBe(true);
    expect(w.shown()).toEqual([false, true, false, true]); // the lamp is up; the pier still has a crate
    Object.assign(boat, { docked: true, dockedAt: 'helios' });
    sail(5);
    expect(w.ft.carrying).toBe(true);
    Object.assign(boat, { x: 6, z: 168, dockedAt: 'driftholm' });
    sail(1.5);
    expect(w.ft.seat).toBe(null); // on their feet, out of its way
    sail(3);
    expect(beats).toEqual(['chair', 'row']);
    expect(w.shown()).toEqual([false, true, true, false]);
    expect(ship.children.length).toBe(0);
    expect(w.ft.seat!.y).toBeGreaterThan(PIER_DECK_Y + 0.7); // the chair
    sail(20);
    expect(beats.length).toBe(2);
  });
  it('still reaches the pier if she changes boats on the way', () => {
    const w = build(), ship = new THREE.Group(), boat = { x: 71, z: 137 }, eye = new THREE.Vector3();
    w.run(1, false);
    for (let t = 0; t < 12; t += 0.1) w.ft.update(t, 0.1, 0, true, true, eye, boat, ship);
    expect(w.ft.carrying).toBe(true);
    w.run(0.2, true);
    expect(w.shown()).toEqual([false, true, true, false]);
  });
  it('the row stands on the planks, with room for one another', () => {
    const all = [...PIER_CHAIRS, LAST_CHAIR], [pier] = harborDecks();
    for (const c of all) expect(c.x > pier.x0 && c.x < pier.x1 && c.z > pier.z0 && c.z < pier.z1).toBe(true);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r)));
  });
});
