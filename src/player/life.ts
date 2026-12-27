// What a person does that a clip can't know about: where they look, how they keep their feet, and what hangs off them.
//
// The cast's clips (creative/3d-cast) are pose-to-pose acting on level ground. This is laid over whatever the mixer
// wrote this frame, and taken off again before the next one, so clips never accumulate it:
//   gaze      the head, neck and a little of the chest turn to something in the world, within what a neck can do
//   sea legs  the body stays nearer upright than the deck: the pelvis shifts, the knees give, the feet stay on the planks
//   footing   turning on the spot or coming to a halt, a foot stays where it was put down until the body has moved off
//             it, then steps. One at a time, so nobody ever swivels on ice
//   follow-through  a stop, a shove or a swell arrives in the chest a beat late and settles
//   dangles   coat tails, scarves, plaits, cables, lanterns: every `dangle_*` bone is a pendulum with its own inertia
// It reads everything it needs (tilt, acceleration, the frame's motion) from the character's own world matrix, so the same
// layer works on a pier, on a rolling deck and on the back of a wave runner.
import * as THREE from 'three';
import { Spring } from './ride';
import { solveJoint } from './helm';

const BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'] as const;
type B = (typeof BONES)[number];

export interface LifeInput {
  /** a point in the world to look at (null: the clip looks where it likes) */
  look?: THREE.Vector3 | null;
  /** standing on their own feet: keep them planted, balance over them. Off while walking, seated or posed by HelmPoser */
  stand?: boolean;
  /** what those feet are standing on, if not what the rig hangs under (the captain's root turns with the captain) */
  ground?: THREE.Object3D | null;
  /** m/s of air over the body, in the world */
  wind?: THREE.Vector3 | null;
  /** 0..1, the Calm effects setting */
  amount?: number;
}

/** How far a neck and a chest go between them (rad): beyond it they give up and look ahead again. */
export const GAZE_YAW = 1.15;
export const GAZE_PITCH = 0.5;
/** How much of the deck's tilt a standing body takes out (1 = bolt upright in the world). */
export const SEA_LEGS = 0.62;
/** A planted foot is left behind this far (m, rad) before it has to step, and further than BREAK it is simply let go. */
export const STEP_AT = 0.075;
export const TWIST_AT = 0.42;
export const STEP_BREAK = 0.6;
const STEP_TIME = 0.26;
const STEP_LIFT = 0.055;

// where a bone is and which way it is turned, from matrices known to be current (Object3D's own getters walk up to the
// scene and rebuild every matrix on the way, for every question)
const wp = (o: THREE.Object3D, out: THREE.Vector3) => out.setFromMatrixPosition(o.matrixWorld);
const wq = (o: THREE.Object3D, out: THREE.Quaternion) => out.setFromRotationMatrix(M.extractRotation(o.matrixWorld));

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = THREE.MathUtils.clamp;

/** One foot, in the frame it stands on (the deck or the ground): where it is down, and the step it is taking. */
export class Footing {
  x = 0;
  z = 0;
  yaw = 0;
  lift = 0;
  down = false;
  /** 0..1 through a step, -1 when planted */
  t = -1;
  private fx = 0;
  private fz = 0;
  private fyaw = 0;
  plant(x: number, z: number, yaw: number) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.lift = 0;
    this.t = -1;
    this.down = true;
  }
  /** how badly it wants to step: over 1 it does */
  strain(x: number, z: number, yaw: number) {
    return Math.max(Math.hypot(x - this.x, z - this.z) / STEP_AT, Math.abs(wrap(yaw - this.yaw)) / TWIST_AT);
  }
  step() {
    this.t = 0;
    this.fx = this.x;
    this.fz = this.z;
    this.fyaw = this.yaw;
  }
  /** carry a step on toward where the foot should be by now */
  advance(dt: number, x: number, z: number, yaw: number) {
    if (this.t < 0) return;
    this.t = Math.min(1, this.t + dt / STEP_TIME);
    const k = this.t * this.t * (3 - 2 * this.t);
    this.x = this.fx + (x - this.fx) * k;
    this.z = this.fz + (z - this.fz) * k;
    this.yaw = this.fyaw + wrap(yaw - this.fyaw) * k;
    this.lift = Math.sin(this.t * Math.PI) * STEP_LIFT;
    if (this.t >= 1) this.plant(x, z, yaw);
  }
}

interface Dangle {
  bone: THREE.Object3D;
  /** the way it hangs (each of these bones points along what hangs from it) in the bind pose, in its parent's frame */
  rest: THREE.Vector3;
  q0: THREE.Quaternion;
  /** away from the body, in the rig's frame (0,0,0 for something carried in a hand) */
  out: THREE.Vector3;
  /** 1 = hangs free (a lantern, a pair of scales), else how much gravity turns it against the way it was cut */
  free: number;
  /** the tip relative to the pivot, in units of its length, and its speed */
  o: THREE.Vector3;
  v: THREE.Vector3;
  w: number;
  max: number;
  p: THREE.Vector3;
  pv: THREE.Vector3;
  live: boolean;
}

export class Life {
  private bone: Partial<Record<B, THREE.Object3D>> = {};
  private saved = new Map<THREE.Object3D, THREE.Quaternion>();
  private touched: THREE.Object3D[] = [];
  /** each bone, then those of BONES under it, parents first */
  private below = new Map<THREE.Object3D, THREE.Object3D[]>();
  private hipsAt = new THREE.Vector3();
  private moved = false;
  private dangles: Dangle[] = [];
  private face = new THREE.Vector3(0, 0, 1); // the way the face points, in the head bone's frame
  private feet = { L: new Footing(), R: new Footing() };
  private standW = 0;
  private gazeW = new Spring(5, 1);
  private gazeY = new Spring(8.5, 0.85);
  private gazeP = new Spring(8.5, 0.9);
  private leanX = new Spring(4.6, 0.55);
  private leanZ = new Spring(4.6, 0.55);
  private chestX = new Spring(7, 0.34);
  private chestZ = new Spring(7, 0.34);
  private at = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private acc = new THREE.Vector3();
  private seen = false;
  readonly ok: boolean;

  /** Build on a rig still in its bind pose (before any clip has played). */
  constructor(private rig: THREE.Object3D) {
    rig.updateWorldMatrix(true, true);
    const inv = rig.getWorldQuaternion(new THREE.Quaternion()).invert();
    const rigInv = rig.matrixWorld.clone().invert();
    rig.traverse((o) => {
      for (const id of BONES) if (o.name === id || o.name === 'mixamorig' + id) this.bone[id] ??= o;
      if (!o.name.startsWith('dangle_') || !o.parent) return;
      const hand = /Hand$/.test(o.parent.name);
      const pivot = o.getWorldPosition(new THREE.Vector3()).applyMatrix4(rigInv);
      const out = new THREE.Vector3(pivot.x, 0, pivot.z);
      if (hand || out.length() < 0.04) out.set(0, 0, 0);
      else out.normalize();
      this.dangles.push({
        bone: o, q0: o.quaternion.clone(), rest: new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion), out,
        free: hand ? 1 : 0.45, o: new THREE.Vector3(), v: new THREE.Vector3(), w: hand ? 6.2 : 7.5, max: hand ? 0.9 : 0.75,
        p: new THREE.Vector3(), pv: new THREE.Vector3(), live: false,
      });
    });
    this.ok = BONES.every((id) => !!this.bone[id]);
    if (!this.ok) return;
    this.face.applyQuaternion(this.bone.Head!.getWorldQuaternion(Q1).premultiply(inv).invert());
    const ours = new Set(BONES.map((id) => this.bone[id]!));
    for (const b of ours) {
      this.saved.set(b, new THREE.Quaternion());
      const list: THREE.Object3D[] = [];
      b.traverse((o) => ours.has(o) && list.push(o));
      this.below.set(b, list);
    }
  }

  /** Forget the motion so far (a teleport, a new parent): nothing swings from a jump cut. */
  settle() {
    this.seen = false;
    this.feet.L.down = this.feet.R.down = false;
    for (const d of this.dangles) d.live = false;
  }

  /** Put back what the last apply() changed (before the mixer writes the next frame's clip pose). */
  undo() {
    for (const b of this.touched) b.quaternion.copy(this.saved.get(b)!);
    this.touched.length = 0;
    if (this.moved) this.bone.Hips!.position.copy(this.hipsAt);
    this.moved = false;
  }

  private keep(b: THREE.Object3D) {
    if (this.touched.includes(b)) return;
    this.saved.get(b)!.copy(b.quaternion);
    this.touched.push(b);
  }

  /** Bring the world matrices of `b` and of the bones this layer reads below it up to date (not the arms and hands: apply() does those once). */
  private refresh(b: THREE.Object3D) {
    for (const o of this.below.get(b)!) o.updateWorldMatrix(false, false);
  }

  /** Turn a bone by `q`, a rotation in the world. */
  private turn(b: THREE.Object3D, q: THREE.Quaternion) {
    this.keep(b);
    wq(b, Q2);
    wq(b.parent!, Q3).invert();
    b.quaternion.copy(Q3.multiply(q).multiply(Q2));
    this.refresh(b);
  }

  private aim(b: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
    if (from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10) return;
    this.turn(b, Q4.setFromUnitVectors(from.normalize(), to.normalize()));
  }

  apply(dt: number, inp: LifeInput) {
    if (!this.ok || dt <= 0) return;
    const b = this.bone as Record<B, THREE.Object3D>, rig = this.rig, amount = inp.amount ?? 1;
    rig.updateWorldMatrix(true, true);
    wq(rig, RQ);
    RI.copy(RQ).invert();
    const scale = rig.getWorldScale(V1).y;

    // how the ground under them is moving: velocity and acceleration, smoothed (a frame's difference of a difference is noise)
    wp(rig, V1);
    if (!this.seen || V1.distanceTo(this.at) > 4) {
      this.settle();
      this.seen = true;
      this.at.copy(V1);
      this.vel.set(0, 0, 0);
      this.acc.set(0, 0, 0);
    }
    V2.copy(V1).sub(this.at).divideScalar(dt);
    this.at.copy(V1);
    const ks = 1 - Math.exp(-dt * 14);
    V3.copy(this.vel);
    this.vel.lerp(V2, ks);
    V3.subVectors(this.vel, V3).divideScalar(dt).clampLength(0, 14);
    this.acc.lerp(V3, 1 - Math.exp(-dt * 10));

    this.standW = clamp(this.standW + (inp.stand ? dt * 5 : -dt * 9), 0, 1);
    if (this.standW > 0) this.stand(dt, b, scale, amount, inp);
    else this.feet.L.down = this.feet.R.down = false;
    this.gaze(dt, b, inp.look ?? null);
    if (!this.dangles.length) return;
    if (this.touched.length) b.Hips.updateWorldMatrix(false, true); // (the arms and what they carry, once, now the body is where it will be)
    this.swing(dt, inp.wind ?? null, amount);
  }

  /** Feet on the planks, body over the feet, everything above a beat behind. */
  private stand(dt: number, b: Record<B, THREE.Object3D>, scale: number, amount: number, inp: LifeInput) {
    const rig = this.rig;
    const w = this.standW * this.standW * (3 - 2 * this.standW);
    // a foot is where it is the moment it is asked to stay there; the balance above eases in, and all of it eases out
    const fw = inp.stand ? 1 : w;
    const frame = inp.ground ?? rig.parent ?? rig;
    wq(frame, FQ);
    // where the clip puts each ankle, in that frame; the foot it has down stays where it was put
    for (const s of ['L', 'R'] as const) {
      const ft = b[s === 'L' ? 'LeftFoot' : 'RightFoot'];
      const want = s === 'L' ? WL : WR;
      frame.worldToLocal(wp(ft, want));
      wq(ft, s === 'L' ? QL : QR);
    }
    V1.set(0, 0, 1).applyQuaternion(RQ).applyQuaternion(Q1.copy(FQ).invert());
    const yaw = Math.atan2(V1.x, V1.z);
    const L = this.feet.L, R = this.feet.R;
    for (const [f, p] of [[L, WL], [R, WR]] as const) {
      if (!f.down || Math.hypot(p.x - f.x, p.z - f.z) > STEP_BREAK) f.plant(p.x, p.z, yaw);
      f.advance(dt, p.x, p.z, yaw);
    }
    if (L.t < 0 && R.t < 0) {
      const l = L.strain(WL.x, WL.z, yaw), r = R.strain(WR.x, WR.z, yaw);
      if (Math.max(l, r) > 1) (l > r ? L : R).step();
    } else if (L.t > 0.7 && R.t < 0 && R.strain(WR.x, WR.z, yaw) > 0.5) R.step();
    else if (R.t > 0.7 && L.t < 0 && L.strain(WL.x, WL.z, yaw) > 0.5) L.step();

    // the lean: against the deck's tilt, and into whatever is pushing them (both in the rig's own frame)
    V1.set(0, 1, 0).applyQuaternion(RI);
    V2.copy(this.acc).applyQuaternion(RI);
    const push = 0.022;
    const lx = this.leanX.step(dt, clamp(Math.atan2(V1.z, V1.y) * SEA_LEGS + V2.z * push, -0.34, 0.34)) * amount * w;
    const lz = this.leanZ.step(dt, clamp(-Math.atan2(V1.x, V1.y) * SEA_LEGS - V2.x * push, -0.34, 0.34)) * amount * w;
    // the chest is thrown the other way first, then follows
    const cx = clamp(this.chestX.step(dt, 0, -V2.z * 0.5), -0.22, 0.22) * amount * w;
    const cz = clamp(this.chestZ.step(dt, 0, V2.x * 0.5), -0.22, 0.22) * amount * w;

    // tip the whole body about the middle of its stance, and let the knees take the reach
    const dx = L.x - WL.x + R.x - WR.x, dz = L.z - WL.z + R.z - WR.z; // the feet left behind drag the hips a little
    frame.worldToLocal(wp(rig, V3));
    V3.x = (WL.x + WR.x) / 2;
    V3.z = (WL.z + WR.z) / 2;
    frame.localToWorld(V3);
    Q1.setFromEuler(E.set(lx, 0, lz)); // in the rig's frame...
    Q1.premultiply(RQ).multiply(RI); // ...as a turn in the world
    wp(b.Hips, V4).sub(V3).applyQuaternion(Q1).add(V3);
    V5.set(dx * 0.22 * w, 0, dz * 0.22 * w).applyQuaternion(FQ);
    V4.add(V5);
    const stepping = Math.max(L.lift, R.lift);
    const dip = (Math.abs(lx) + Math.abs(lz)) * 0.09 + stepping * 0.35 + clamp(this.acc.y * 0.0045, -0.03, 0.05);
    V4.y -= dip * scale * w;
    this.hipsAt.copy(b.Hips.position);
    this.moved = true;
    this.turn(b.Hips, Q1);
    b.Hips.position.copy(b.Hips.parent!.worldToLocal(V4));
    this.refresh(b.Hips);

    // the back gives a little of the lean up again and carries the follow-through; the head steadies itself
    const bend = (o: THREE.Object3D, x: number, z: number) => this.turn(o, Q1.setFromEuler(E.set(x, 0, z)).premultiply(RQ).multiply(RI));
    bend(b.Spine, cx * 0.45 + lx * 0.1, cz * 0.45 + lz * 0.1);
    bend(b.Spine2, cx * 0.55 + lx * 0.1, cz * 0.55 + lz * 0.1);
    bend(b.Neck, -cx * 0.55 - lx * 0.3, -cz * 0.55 - lz * 0.3);

    // legs to the feet
    for (const s of ['L', 'R'] as const) {
      const f = this.feet[s], want = s === 'L' ? WL : WR, q = s === 'L' ? QL : QR;
      const up = b[s === 'L' ? 'LeftUpLeg' : 'RightUpLeg'], lo = b[s === 'L' ? 'LeftLeg' : 'RightLeg'], ft = b[s === 'L' ? 'LeftFoot' : 'RightFoot'];
      T.set(want.x + (f.x - want.x) * fw, want.y + f.lift * scale * fw, want.z + (f.z - want.z) * fw);
      frame.localToWorld(T);
      wp(up, A);
      wp(lo, K);
      wp(ft, C);
      // the knee keeps the way the clip bent it (or straight ahead when the leg is straight)
      P.copy(K).sub(A);
      V1.copy(C).sub(A).normalize();
      P.addScaledVector(V1, -P.dot(V1));
      P.addScaledVector(V2.set(0, 0, 1).applyQuaternion(RQ), 0.03 * scale);
      solveJoint(A, T, A.distanceTo(K), K.distanceTo(C), P, J, C);
      this.aim(up, V1.copy(K).sub(A), V2.copy(J).sub(A));
      wp(lo, K);
      wp(ft, V3);
      this.aim(lo, V1.copy(V3).sub(K), V2.copy(C).sub(K));
      // the sole as the clip had it, turned to the way the foot was put down, heel first off the ground
      this.keep(ft);
      Q1.setFromAxisAngle(V1.set(0, 1, 0).applyQuaternion(FQ), wrap(f.yaw - yaw) * fw).multiply(q);
      if (f.lift > 0) Q1.premultiply(Q4.setFromAxisAngle(V1.set(1, 0, 0).applyQuaternion(RQ), (f.lift / STEP_LIFT) * 0.3 * fw));
      ft.quaternion.copy(wq(ft.parent!, Q3).invert().multiply(Q1));
    }
  }

  /** Turn the face to a point: a third in the neck, a little in the chest, and never further than a neck goes. */
  private gaze(dt: number, b: Record<B, THREE.Object3D>, look: THREE.Vector3 | null) {
    let want = 0;
    if (look) {
      wp(b.Head, V1);
      V1.subVectors(look, V1).applyQuaternion(RI);
      const flat = Math.hypot(V1.x, V1.z);
      const y = Math.atan2(V1.x, V1.z), p = -Math.atan2(V1.y, Math.max(0.05, flat));
      if (flat > 0.25 && Math.abs(y) < GAZE_YAW + 0.75) {
        want = 1;
        const ty = clamp(y, -GAZE_YAW, GAZE_YAW), tp = clamp(p, -GAZE_PITCH, GAZE_PITCH);
        if (this.gazeW.x < 0.05) {
          // start from where the clip has the head, not from last time's target
          V2.copy(this.face).applyQuaternion(wq(b.Head, Q1)).applyQuaternion(RI);
          this.gazeY.x = Math.atan2(V2.x, V2.z);
          this.gazeP.x = -Math.asin(clamp(V2.y, -1, 1));
          this.gazeY.v = this.gazeP.v = 0;
        }
        this.gazeY.step(dt, ty);
        this.gazeP.step(dt, tp);
      }
    }
    const w = clamp(this.gazeW.step(dt, want), 0, 1);
    if (w < 0.004) return;
    V2.copy(this.face).applyQuaternion(wq(b.Head, Q1)).applyQuaternion(RI);
    const cy = Math.atan2(V2.x, V2.z), cp = -Math.asin(clamp(V2.y, -1, 1));
    const dy = clamp(wrap(this.gazeY.x - cy), -1.5, 1.5) * w, dp = clamp(this.gazeP.x - cp, -0.8, 0.8) * w;
    for (const [o, k] of [[b.Spine2, 0.16], [b.Neck, 0.34], [b.Head, 0.5]] as const) {
      Q1.setFromEuler(E.set(dp * k, dy * k, 0, 'YXZ')).premultiply(RQ).multiply(RI);
      this.turn(o, Q1);
    }
  }

  /** Everything that hangs, swings: a damped spherical pendulum per bone, driven by how its pivot moves and the wind. */
  private swing(dt: number, wind: THREE.Vector3 | null, amount: number) {
    const h = Math.min(dt, 0.05);
    for (const d of this.dangles) {
      const par = d.bone.parent!;
      wq(par, Q1);
      V1.copy(d.rest).applyQuaternion(Q1); // the way it is cut to hang from its parent as posed
      V2.set(0, -1, 0).lerp(V1, 1 - d.free).normalize(); // against the pull of gravity
      wp(d.bone, V3);
      if (!d.live) {
        d.live = true;
        d.p.copy(V3);
        d.pv.set(0, 0, 0);
        d.o.copy(V2);
        d.v.set(0, 0, 0);
      }
      V4.subVectors(V3, d.p).divideScalar(dt);
      d.p.copy(V3);
      V5.copy(d.pv);
      d.pv.lerp(V4, 1 - Math.exp(-dt * 18));
      V5.subVectors(d.pv, V5).divideScalar(dt).clampLength(0, 22); // the pivot's acceleration
      const n = Math.max(1, Math.ceil(h * 90)), s = h / n, damp = 2 * 0.24 * d.w;
      // air: what the wind does less what the pivot's own speed makes of it
      if (wind) V4.copy(wind).sub(d.pv).clampLength(0, 9).multiplyScalar(d.free < 1 ? 1.5 : 0.5);
      else V4.copy(d.pv).multiplyScalar(-1).clampLength(0, 9).multiplyScalar(d.free < 1 ? 1.5 : 0.5);
      for (let i = 0; i < n; i++) {
        d.v.x += (d.w * d.w * (V2.x - d.o.x) - damp * d.v.x - V5.x * 0.9 * amount + V4.x * amount) * s;
        d.v.y += (d.w * d.w * (V2.y - d.o.y) - damp * d.v.y - V5.y * 0.5 * amount + V4.y * amount) * s;
        d.v.z += (d.w * d.w * (V2.z - d.o.z) - damp * d.v.z - V5.z * 0.9 * amount + V4.z * amount) * s;
        d.o.addScaledVector(d.v, s);
      }
      T.copy(d.o).normalize();
      // cloth lies on a body: it may lift away from it, hardly push into it
      if (d.out.lengthSq() > 0) {
        A.copy(d.out).applyQuaternion(RQ);
        const into = T.dot(A) - V2.dot(A);
        if (into < -0.06) T.addScaledVector(A, -0.06 - into).normalize();
      }
      const ang = V2.angleTo(T);
      if (ang > d.max) T.lerpVectors(V2, T, d.max / ang).normalize();
      if (!Number.isFinite(T.x)) {
        d.live = false;
        continue;
      }
      // from the way it hangs in its parent to the way it hangs now
      Q4.setFromUnitVectors(V1, T).multiply(Q2.copy(Q1).multiply(d.q0));
      d.bone.quaternion.copy(Q3.copy(Q1).invert().multiply(Q4));
    }
  }
}

// scratch, shared: apply() runs to the end before anyone else's does
const M = new THREE.Matrix4();
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), V5 = new THREE.Vector3();
const WL = new THREE.Vector3(), WR = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(), K = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), J = new THREE.Vector3();
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(), QL = new THREE.Quaternion(), QR = new THREE.Quaternion();
const RQ = new THREE.Quaternion(), RI = new THREE.Quaternion(), FQ = new THREE.Quaternion();
const E = new THREE.Euler();
