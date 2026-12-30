// Somebody with a life of their own: one of the cast (creative/3d-cast), which of their clips they are in, and the layer
// that keeps their eyes, feet and coat-tails in the world (player/life.ts). The crew aboard (game/company.ts) and the
// people of Driftholm (world/environment.ts) are both made of these.
import * as THREE from 'three';
import type { Character } from '../world/assets';
import { Life, type LifeInput } from './life';

export class Person {
  readonly life: Life | null;
  /** what they are doing until told otherwise, and the one-off they are in the middle of */
  private base = 'Idle';
  private one: { name: string; left: number; out: number } | null = null;
  private weight = new Map<THREE.AnimationAction, number>();
  private rate = 5;
  private skull: THREE.Object3D | undefined;
  /** eye level at rest, unscaled (m) */
  readonly eyeY: number;

  /** `seed` sets them off the beat of everyone else. Build before any clip has played: the rest pose is read here. */
  constructor(readonly c: Character, seed = 0) {
    const life = new Life(c.root);
    this.life = life.ok ? life : null;
    const head = (this.skull = c.root.getObjectByName('mixamorigHead'));
    this.eyeY = head ? (head.getWorldPosition(new THREE.Vector3()).y - c.root.getWorldPosition(new THREE.Vector3()).y) / c.root.getWorldScale(new THREE.Vector3()).y + 0.1 : 1.6;
    for (const [name, a] of Object.entries(c.actions)) {
      a.play();
      a.setLoop(THREE.LoopRepeat, Infinity);
      a.setEffectiveTimeScale(0.94 + ((seed * 0.37) % 1) * 0.12);
      a.time = (seed * 3.1) % a.getClip().duration;
      const w = name === 'Idle' ? 1 : 0;
      a.setEffectiveWeight(w);
      this.weight.set(a, w);
    }
  }

  has(name: string) {
    return !!this.c.actions[name];
  }
  get doing() {
    return this.one?.name ?? this.base;
  }
  /** in the middle of a one-off */
  get busy() {
    return !!this.one;
  }

  /** Settle into something they keep doing. `rate`: how briskly they change over (1/s). */
  settle(name: string, rate = 3.2) {
    if (this.base === name || !this.has(name)) return;
    this.base = name;
    this.rate = rate;
  }

  /** Do something once (or `times`), then go back to what they were at. */
  act(name: string, times = 1, rate = 7) {
    const a = this.c.actions[name];
    if (!a) return false;
    if ((this.weight.get(a) ?? 0) < 0.3) a.time = 0;
    this.rate = rate;
    this.one = { name, left: (a.getClip().duration * times - (a.time % a.getClip().duration)) / a.getEffectiveTimeScale(), out: 0.35 };
    return true;
  }

  /** `inp` null: too far off for anyone to see more than the clip. */
  update(dt: number, inp: LifeInput | null) {
    if (dt <= 0) return;
    if (this.one) {
      this.one.left -= dt;
      if (this.one.left <= this.one.out) {
        this.one = null;
        this.rate = 4.5;
      }
    }
    const on = this.c.actions[this.one?.name ?? this.base] ?? this.c.actions.Idle;
    const k = 1 - Math.exp(-dt * this.rate);
    let sum = 0;
    for (const [a, w] of this.weight) {
      const n = w + ((a === on ? 1 : 0) - w) * k;
      const v = n < 0.002 ? 0 : n;
      this.weight.set(a, v);
      sum += v;
    }
    for (const [a, w] of this.weight) a.setEffectiveWeight(sum > 1e-4 ? w / sum : 0);
    this.life?.undo();
    this.c.mixer.update(dt);
    if (inp) this.life?.apply(dt, inp);
    else this.life?.settle();
  }

  /** Where their face is this moment, sitting or standing, in the world (`eyes` is where it is when they stand). */
  face(out: THREE.Vector3) {
    if (!this.skull) return this.eyes(out);
    this.skull.getWorldPosition(out);
    out.y += 0.1 * this.c.root.scale.y;
    return out;
  }

  /** A point between their eyes, in the world. */
  eyes(out: THREE.Vector3) {
    this.c.root.getWorldPosition(out);
    out.y += this.eyeY * this.c.root.scale.y;
    return out;
  }
}
