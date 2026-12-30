// Face to face (game/talk.ts): the camera finds a clear view of whoever is talking, and keeps them in the open part of the screen.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TalkShot, offHull, standOff, type Free, type Talker } from '../src/game/talk';

const FREE: Free = { x: 0.5, y: 0.25, w: 1, h: 0.46 };
const SUN = new THREE.Vector3(1, 1, 0);
const face = new THREE.Vector3(0, 1.7, 0);
// out on open water, away from every island
const HERE = new THREE.Vector3(700, 0, 300);
const at = (o: Partial<Talker> = {}): Talker => ({ eyes: (v) => v.copy(HERE).add(face), facing: () => 0, span: [2.9, 2.5], ...o });
const shoot = (who: Talker, aspect = 390 / 664, free = FREE) => {
  const cam = new THREE.PerspectiveCamera(68, aspect), shot = new TalkShot();
  shot.open(who, free, 68, aspect, SUN);
  shot.camera(cam, 1 / 30, free, 68, () => 0);
  cam.updateMatrixWorld();
  return { cam, shot };
};
const onScreen = (cam: THREE.PerspectiveCamera, p = HERE.clone().add(face)) => {
  const v = p.clone().project(cam);
  return { x: v.x / 2 + 0.5, y: 0.5 - v.y / 2 };
};

describe('face to face', () => {
  it('puts their face in the middle of what the card leaves open: above it, or beside it', () => {
    for (const [free, aspect] of [[FREE, 390 / 664], [{ x: 0.27, y: 0.5, w: 0.54, h: 0.94 }, 844 / 390]] as const) {
      const p = onScreen(shoot(at(), aspect, free).cam);
      expect(p.x).toBeCloseTo(free.x, 2);
      expect(p.y).toBeCloseTo(free.y, 2);
    }
  });
  it('stands in front of them, on the side the light falls', () => {
    const { shot } = shoot(at());
    const v = shot.at.clone().sub(HERE);
    expect(v.z).toBeGreaterThan(0); // they face +z
    expect(v.x).toBeGreaterThan(0); // and the sun is over +x
  });
  it('goes round whatever is in the way', () => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 8, 0.2));
    wall.position.copy(HERE).add(new THREE.Vector3(3.2, 1, 1.5)); // the sunny side is boarded up
    wall.updateMatrixWorld();
    const { shot } = shoot(at({ walls: () => [wall] }));
    const from = shot.at.clone(), to = HERE.clone().add(face);
    const ray = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, from.distanceTo(to) - 0.3);
    expect(ray.intersectObject(wall)).toHaveLength(0);
  });
  it('never stands inside your own boat, nor where they are about to go', () => {
    const hull = { x: HERE.x + 2.5, z: HERE.z + 5, heading: 0.4, length: 12, beam: 5 };
    expect(offHull(shoot(at({ hull })).shot.at.x, shoot(at({ hull })).shot.at.z, hull)).toBeGreaterThan(1.4);
    const { shot } = shoot(at({ arc: { yaw: -0.9, half: 0.5 } }));
    const yaw = Math.atan2(shot.at.x - HERE.x, shot.at.z - HERE.z);
    expect(Math.abs(yaw + 0.9)).toBeLessThan(0.51);
  });
  it('keeps watching from where it stands when they go, but is carried along on your own deck', () => {
    const pos = HERE.clone().add(face), who = at({ eyes: (v) => v.copy(pos) });
    const { cam, shot } = shoot(who), was = shot.at.clone();
    pos.x += 20;
    for (let i = 0; i < 60; i++) shot.camera(cam, 1 / 30, FREE, 68, () => 0);
    expect(shot.at.distanceTo(was)).toBeLessThan(0.01);
    cam.updateMatrixWorld();
    expect(onScreen(cam, pos).x).toBeCloseTo(0.5, 1);
    const deck = new THREE.Object3D(), aboard = at({ eyes: (v) => v.copy(pos), on: deck }), b = shoot(aboard), d = b.shot.at.distanceTo(pos);
    pos.x += 20;
    for (let i = 0; i < 90; i++) b.shot.camera(b.cam, 1 / 30, FREE, 68, () => 0);
    expect(b.shot.at.distanceTo(pos)).toBeCloseTo(d, 1);
  });
  it('is never under the water, and gives the whole view back afterwards', () => {
    const cam = new THREE.PerspectiveCamera(68, 0.6), shot = new TalkShot();
    shot.open(at(), FREE, 68, 0.6, SUN);
    shot.camera(cam, 1 / 30, FREE, 68, () => 4);
    expect(cam.position.y).toBeGreaterThan(4.5);
    shot.close(cam);
    expect(cam.view?.enabled ?? false).toBe(false);
    expect(cam.aspect).toBeCloseTo(0.6);
  });
  it('stands further back for a crowd, and on a narrow screen', () => {
    const one = standOff([1.7, 1.9], { w: 1, h: 0.46 }, 68, 0.6);
    expect(standOff([3.6, 2.8], { w: 1, h: 0.46 }, 68, 0.6)).toBeGreaterThan(one);
    expect(standOff([1.7, 1.9], { w: 1, h: 0.46 }, 68, 0.3)).toBeGreaterThan(one);
  });
});
