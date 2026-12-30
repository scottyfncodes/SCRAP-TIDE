// The people of Driftholm (creative/3d-cast/scripts/harbour.py): who stands where, and what they make of the captain.
import * as THREE from 'three';
import type { Character } from './assets';
import { glowMat } from './assets';
import { paint } from './materials';
import { Person } from '../player/person';
import { WORLD } from '../data/world';

/** Behind the four counters, in the order environment.ts builds the shops: the same faces as their portraits (ui/portraits.ts). */
export const SHOPKEEPERS = ['marlo', 'pip', 'wren', 'odessa'] as const; // SHIPWRIGHT, TRADER, CHARTS, CURIOS
/**
 * On the pier, landward end first. `x`: where on the planks they'd like to be; `r`: the room they and their gear take up,
 * `reach` m in front of them (the mender's net); `z`: exactly there, instead of spaced along the pier.
 */
export const DOCKSIDERS: readonly { id: string; x: number; yaw: number; r: number; reach: number; z?: number }[] = [
  { id: 'docker', x: 1.5, yaw: -1.9, r: 0.4, reach: 0 },
  { id: 'mender', x: -1.75, yaw: 1.35, r: 0.7, reach: 0.3 },
  { id: 'hawker', x: 1.4, yaw: -2.2, r: 0.4, reach: 0 },
  // at the very end, by the crate that isn't a chair (firstTower.ts), looking out for whoever is coming in
  { id: 'sprat', x: 1.95, yaw: Math.PI, r: 0.35, reach: 0, z: WORLD.harborDock.endZ + 1.75 },
];
/** Sitting down: they look and wave, but stay put. */
const SEATED = new Set(['mender']);

/** Somewhere to sit: the top of the seat, and which way it faces. */
export interface Seat { x: number; y: number; z: number; yaw: number }
/** seconds to hop on, off, or from one to the other */
const HOP = 0.55;
const X = new THREE.Vector3(1, 0, 0);

/** The captain is company this close (m), and gets a greeting this close. */
export const NOTICE = 9;
export const GREET = 6;
/** Further off than this the clip is all anyone can see. */
const CLOSE = 60;

/** A place on the pier near (x, z) with `r` clear of everything already on it, trying along the planks first. */
export function clearSpot(x: number, z: number, r: number, taken: readonly { x: number; z: number; r: number }[]) {
  let best = { x, z }, room = -Infinity;
  for (const dz of [0, -0.8, 0.8, -1.6, 1.6, -2.4, 2.4, -3.2, 3.2]) {
    for (const px of [x, x * 0.6, -x]) {
      const pz = z + dz;
      const gap = Math.min(...taken.map((c) => Math.hypot(c.x - px, c.z - pz) - c.r - r), 9);
      if (gap >= 0.15) return { x: px, z: pz };
      if (gap > room) {
        room = gap;
        best = { x: px, z: pz };
      }
    }
  }
  return best;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const WIND = new THREE.Vector3(Math.sin(WORLD.wind.dir), 0, Math.cos(WORLD.wind.dir)).multiplyScalar(2.2);

export class Townsfolk {
  readonly p: Person;
  private home: number;
  private at = new THREE.Vector3();
  /** seconds until they feel like greeting anyone again, and until they next hail the harbour at large */
  private hush = 0;
  private next: number;
  private eye = 0;
  /** what they are sitting on (null: on their feet, where they were put), and the hop there */
  private seat: Seat | null = null;
  private hop: number | null = null;
  private feet = new THREE.Vector3();
  private from = new THREE.Vector3();
  private to = new THREE.Vector3();
  private sat = 0;
  private legs: [THREE.Object3D, THREE.Object3D][];
  private hipY: number;
  private sway = 0;
  /** `far`: how many times further off than on foot they notice and greet (a trader's visitors come by boat). `home`: which way they face. */
  constructor(readonly id: string, c: Character, i: number, private far = 1, home = c.root.rotation.y) {
    this.p = new Person(c, i * 1.3 + 0.4); // (reads the rest pose: before they are turned)
    this.home = c.root.rotation.y = home;
    this.next = 6 + i * 2.7;
    const bone = (n: string) => c.root.getObjectByName(`mixamorig${n}`);
    this.feet.copy(c.root.position);
    this.legs = ['Left', 'Right'].flatMap((s) => { const a = bone(`${s}UpLeg`), b = bone(`${s}Leg`); return a && b ? [[a, b] as [THREE.Object3D, THREE.Object3D]] : []; });
    this.hipY = bone('Hips')?.position.y ?? 0.8;
    // Old Wren's lantern is lit: the light the captains of Driftholm have always steered home by
    const lamp = c.root.getObjectByName('dangle_lantern');
    if (lamp) {
      const flame = new THREE.Mesh(paint(new THREE.SphereGeometry(0.055, 8, 6), '#ffb650'), glowMat());
      flame.position.y = 0.165; // (down the bone: it points the way the lantern hangs)
      lamp.add(flame);
    }
  }

  /** Sit there (or, null, get down): with a hop, unless nobody has seen them yet. No clip for it: the legs are bent here. */
  sitOn(seat: Seat | null) {
    if (seat === this.seat) return;
    this.seat = seat;
    this.from.copy(this.p.c.root.position);
    this.hop = this.hop === null ? 1 : 0;
  }
  private ride(dt: number) {
    const root = this.p.c.root, s = this.seat;
    if (this.hop === null) this.hop = 1;
    this.hop = Math.min(1, this.hop + dt / HOP);
    const k = this.hop;
    this.to.copy(this.feet);
    if (s) this.to.set(s.x - Math.sin(s.yaw) * 0.06, s.y + 0.07 - this.hipY * root.scale.y, s.z - Math.cos(s.yaw) * 0.06);
    root.position.lerpVectors(this.from, this.to, k).y += Math.sin(k * Math.PI) * 0.45;
    if (s) root.rotation.y += wrap(s.yaw - root.rotation.y) * (k < 1 ? 1 - Math.exp(-dt * 9) : 1);
    this.sat = s ? k : 1 - k;
  }
  /** Thighs along the seat, shins over the edge, and feet that don't reach the floor. */
  private bend(dt: number) {
    if (this.sat <= 0) return;
    this.sway += dt * 2.6;
    this.legs.forEach(([thigh, shin], i) => {
      thigh.quaternion.setFromAxisAngle(X, Math.PI - this.sat * 1.48);
      shin.quaternion.setFromAxisAngle(X, this.sat * (1.3 + Math.sin(this.sway + i * 2.4) * 0.3));
    });
  }

  update(dt: number, visitor: { at: THREE.Vector3; ashore: boolean } | null) {
    const root = this.p.c.root;
    if (!root.visible) return;
    if (this.seat || this.sat > 0) this.ride(dt);
    else this.hop ??= 1;
    this.at.copy(root.position);
    const dx = visitor ? visitor.at.x - this.at.x : 0, dz = visitor ? visitor.at.z - this.at.z : 0;
    const d = visitor ? Math.hypot(dx, dz) : 0;
    if (d > 170) return; // too far off to see
    this.hush -= dt;
    this.next -= dt;
    const near = !!visitor && visitor.ashore && d < NOTICE * this.far;
    if (near && d < GREET * this.far && this.hush <= 0 && !this.p.busy) {
      this.hush = 26;
      this.next = 14;
      this.p.act('Interact');
    } else if (this.next <= 0) {
      // now and then a word for a passing boat, or for nobody in particular
      this.next = 11 + Math.random() * 14;
      this.eye = visitor && d < 70 ? 4 : 0;
      this.p.act('Interact');
    }
    this.eye -= dt;
    const seated = SEATED.has(this.id) || this.sat > 0;
    if (!seated) {
      // turn to whoever is there (the feet follow in their own time: life.ts), and back to the counter afterwards
      const want = near ? this.home + THREE.MathUtils.clamp(wrap(Math.atan2(dx, dz) - this.home), -1.9, 1.9) : this.home;
      const off = wrap(want - root.rotation.y);
      if (Math.abs(off) > (near ? 0.35 : 0.05)) root.rotation.y += THREE.MathUtils.clamp(off * 2.2, -2.4, 2.4) * dt;
    }
    const look = visitor && (near || this.eye > 0) ? visitor.at : null;
    this.p.update(dt, d < CLOSE ? { look, stand: !seated, wind: WIND } : null);
    this.bend(dt);
  }
}
