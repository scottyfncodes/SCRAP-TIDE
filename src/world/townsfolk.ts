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
 * `reach` m in front of them (the mender's net).
 */
export const DOCKSIDERS: readonly { id: string; x: number; yaw: number; r: number; reach: number }[] = [
  { id: 'docker', x: 1.5, yaw: -1.9, r: 0.4, reach: 0 },
  { id: 'mender', x: -1.75, yaw: 1.35, r: 0.7, reach: 0.3 },
  { id: 'hawker', x: 1.4, yaw: -2.2, r: 0.4, reach: 0 },
  { id: 'sprat', x: -1.4, yaw: 2.6, r: 0.35, reach: 0 },
];
/** Sitting down: they look and wave, but stay put. */
const SEATED = new Set(['mender']);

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
  /** `far`: how many times further off than on foot they notice and greet (a trader's visitors come by boat). `home`: which way they face. */
  constructor(readonly id: string, c: Character, i: number, private far = 1, home = c.root.rotation.y) {
    this.p = new Person(c, i * 1.3 + 0.4); // (reads the rest pose: before they are turned)
    this.home = c.root.rotation.y = home;
    this.next = 6 + i * 2.7;
    // Old Wren's lantern is lit: the light the captains of Driftholm have always steered home by
    const lamp = c.root.getObjectByName('dangle_lantern');
    if (lamp) {
      const flame = new THREE.Mesh(paint(new THREE.SphereGeometry(0.055, 8, 6), '#ffb650'), glowMat());
      flame.position.y = 0.165; // (down the bone: it points the way the lantern hangs)
      lamp.add(flame);
    }
  }

  update(dt: number, visitor: { at: THREE.Vector3; ashore: boolean } | null) {
    const root = this.p.c.root;
    if (!root.visible) return;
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
    const seated = SEATED.has(this.id);
    if (!seated) {
      // turn to whoever is there (the feet follow in their own time: life.ts), and back to the counter afterwards
      const want = near ? this.home + THREE.MathUtils.clamp(wrap(Math.atan2(dx, dz) - this.home), -1.9, 1.9) : this.home;
      const off = wrap(want - root.rotation.y);
      if (Math.abs(off) > (near ? 0.35 : 0.05)) root.rotation.y += THREE.MathUtils.clamp(off * 2.2, -2.4, 2.4) * dt;
    }
    const look = visitor && (near || this.eye > 0) ? visitor.at : null;
    this.p.update(dt, d < CLOSE ? { look, stand: !seated, wind: WIND } : null);
  }
}
