// Who you are trading with at Rooftop Hollow and Rig Helios: out by their stalls, where a boat coming in can see them.
import * as THREE from 'three';
import { Townsfolk } from './townsfolk';
import { driftFile, driftPerson, loadDrift, type DriftId } from './drift';
import { modelFailed } from './assets';
import { heroize } from './hero';
import type { Person } from '../player/person';

/**
 * `stall`: where the market stall they work at stands (drowned.ts), and its turn; `x`, `z`: their place on its planks, or up on
 * one of its crates (`up`, m), out of the swell that washes the rig's pontoons.
 */
export const TRADERS: readonly { id: DriftId; stall: [number, number, number]; x: number; z: number; ry: number; up?: number }[] = [
  { id: 'sal', stall: [-238, -34, 0.5 + Math.PI], x: -2.35, z: -2.45, ry: Math.PI + 0.35 },
  { id: 'nori', stall: [-238, -34, 0.5 + Math.PI], x: 2.2, z: -2.35, ry: Math.PI - 0.5 },
  { id: 'dace', stall: [-512, 150, 0.6 + Math.PI], x: 1.4, z: -1.6, ry: Math.PI + 0.3, up: 0.95 },
  { id: 'vik', stall: [-560, 128, 0.6], x: -0.2, z: -1.6, ry: Math.PI - 0.2, up: 0.95 },
];
/** The stall's planks (tb_outpost_kit market_stall, above the water). */
const PLANKS = 0.86;
/** Fetched from this far off (m), and seen from this far. */
const FETCH = 420, SEEN = 170;
/** A boat keeps further off than somebody on foot: they notice and greet it from this many times further away. */
const HAILING = 4;

export class Traders {
  private there = new Map<DriftId, Townsfolk>();
  private asked = new Set<DriftId>();
  private boat = { at: new THREE.Vector3(), ashore: true };
  constructor(private scene: THREE.Scene) {}

  /** One of them, by name (null until they have arrived). */
  resident(id: string): Person | null {
    return this.there.get(id as DriftId)?.p ?? null;
  }

  /** `talk`: where you are standing while you talk to one of them (game/talk.ts). */
  update(dt: number, x: number, z: number, talk: THREE.Vector3 | null = null) {
    if (talk) this.boat.at.copy(talk);
    else this.boat.at.set(x, 1.8, z);
    TRADERS.forEach((t, i) => {
      const off = Math.hypot(t.stall[0] - x, t.stall[1] - z), f = this.there.get(t.id);
      if (f) {
        f.p.c.root.visible = off < SEEN;
        return f.update(dt, this.boat);
      }
      if (off > FETCH || modelFailed(driftFile(t.id))) return;
      if (!this.asked.has(t.id)) {
        this.asked.add(t.id);
        loadDrift([t.id]);
      }
      const who = driftPerson(t.id);
      if (who) this.there.set(t.id, this.place(t, who.c.root, new Townsfolk(t.id, who.c, i + 3, HAILING, t.ry + t.stall[2])));
    });
  }

  private place(t: (typeof TRADERS)[number], root: THREE.Object3D, f: Townsfolk) {
    const [sx, sz, turn] = t.stall, c = Math.cos(turn), s = Math.sin(turn);
    root.position.set(sx + t.x * c + t.z * s, PLANKS + (t.up ?? 0), sz - t.x * s + t.z * c);
    heroize(root);
    this.scene.add(root);
    return f;
  }
}
