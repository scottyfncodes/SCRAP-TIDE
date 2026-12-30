// Face to face: when somebody in this game talks to you, you see them. The view cuts to whoever has the floor, the HUD and
// the radio go quiet, what they say stands under them (ui.ts, `.reveal.talk`), and it cuts back when you are done.
// The strangers at sea, your own crew on deck, and the people behind the counters all use this one shot.
import * as THREE from 'three';
import type { Person } from '../player/person';
import { heightAt } from '../world/terrain';
import { angleDiff } from '../core/noise';

export interface Talker {
  /** the middle of their face, or of whatever there is to look at */
  eyes: (out: THREE.Vector3) => THREE.Vector3;
  /** the way they are facing (world yaw) */
  facing: () => number;
  /** metres of them, and of what they came in, to fit into the open part of the screen */
  span: [w: number, h: number];
  /** how far below their eyes the middle of the picture is (m) */
  drop?: number;
  /** one of your own crew: the others look round at them (game/company.ts) */
  hand?: string;
  /** what the camera is carried on (your own deck), or null: it stands where it was put, and watches them go */
  on?: THREE.Object3D | null;
  /** what could stand in the way */
  walls?: () => THREE.Object3D[];
  /** other heads to keep out of the line (world) */
  heads?: () => THREE.Vector3[];
  /** the arc the camera may stand in (world yaw from them, and rad either side): clear of where they will be going */
  arc?: { yaw: number; half: number };
  /** a hull the camera must not be put inside */
  hull?: { x: number; z: number; heading: number; length: number; beam: number };
}

/** Three-quarter views first, then rounder and flatter ones (rad off the way they face; how far up the camera looks from). */
const ROUND = [0.5, 0.75, 0.28, 1.05, 1.4, 1.8, 2.3];
const UP = [0.06, 0.2, 0.4];
/** What a view costs if something hides their face. */
const BLOCKED = 24;

/** How far (x, z) is from a hull lying along `heading`. */
export function offHull(x: number, z: number, h: NonNullable<Talker['hull']>) {
  const dx = x - h.x, dz = z - h.z, s = Math.sin(h.heading), c = Math.cos(h.heading);
  const along = THREE.MathUtils.clamp(dx * s + dz * c, -h.length / 2, h.length / 2);
  return Math.hypot(dx - s * along, dz - c * along) - h.beam / 2;
}

/** How far back the camera stands for `span` metres to fill the open part of the view (`free`: its share of each side). */
export function standOff(span: readonly [number, number], free: { w: number; h: number }, fov: number, aspect: number) {
  const tan = 2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2);
  return Math.max(span[1] / (tan * Math.max(0.2, free.h)), span[0] / (tan * aspect * Math.max(0.2, free.w)));
}

/** The people somebody speaks as: their eyes and where their body points. */
export const talkerOf = (p: Person, rest: Omit<Talker, 'eyes' | 'facing'>): Talker => ({
  eyes: (out) => p.face(out),
  facing: () => {
    const e = new THREE.Vector3(0, 0, 1).applyQuaternion(p.c.root.getWorldQuaternion(new THREE.Quaternion()));
    return Math.atan2(e.x, e.z);
  },
  ...rest,
});

/** The open part of the screen while a card is up, in shares of it: its middle and its size. */
export interface Free { x: number; y: number; w: number; h: number }

export class TalkShot {
  who: Talker | null = null;
  /** where the camera stands (world): whoever is talking looks here */
  readonly at = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private dist = 5;
  private eye = new THREE.Vector3();
  private seat = new THREE.Vector3();
  private free: Free | null = null;
  private first = true;
  private ray = new THREE.Raycaster();

  /** `sun`: the light, so that it falls on them rather than behind them. */
  open(who: Talker, free: Free, fov: number, aspect: number, sun: THREE.Vector3) {
    this.who = who;
    this.free = { ...free };
    this.first = true;
    who.eyes(this.eye);
    const back = standOff(who.span, free, fov, aspect);
    // a crowded deck: step in closer until there is a clear view
    for (const near of [1, 0.78, 0.6]) {
      this.dist = back * near;
      if (this.pick(who, sun) < BLOCKED) break;
    }
    if (who.on) this.yaw -= who.on.rotation.y; // she swings as she lies there, and the view with her
  }

  close(camera: THREE.PerspectiveCamera) {
    this.who = null;
    camera.clearViewOffset();
  }

  private from(yaw: number, pitch: number, out: THREE.Vector3) {
    return out.set(this.eye.x + Math.sin(yaw) * Math.cos(pitch) * this.dist, this.eye.y + Math.sin(pitch) * this.dist, this.eye.z + Math.cos(yaw) * Math.cos(pitch) * this.dist);
  }

  /** The best view of them that nothing stands in. */
  private pick(who: Talker, sun: THREE.Vector3) {
    const face = who.facing(), lit = Math.atan2(sun.x, sun.z), at = new THREE.Vector3();
    const side = Math.sin(lit - face) >= 0 ? 1 : -1;
    const walls = who.walls?.() ?? [], heads = who.heads?.() ?? [];
    let best = Infinity;
    UP.forEach((pitch, j) => ROUND.forEach((round, i) => [side, -side].forEach((s, k) => {
      let cost = i * 1.1 + j * 1.6 + k * 0.5;
      if (cost >= best) return;
      const yaw = face + round * s;
      this.from(yaw, pitch, at);
      if (who.arc && Math.abs(angleDiff(who.arc.yaw, yaw)) > who.arc.half) cost += 40;
      if (who.hull && offHull(at.x, at.z, who.hull) < 1.5) cost += 40;
      if (heightAt(at.x, at.z) > at.y - 0.6) cost += 40;
      for (const h of heads) if (gapTo(h, this.eye, at) < 0.55) cost += 9;
      if (cost < best && walls.length) {
        // their face, and their chest
        cost += (this.blocked(at, 0, walls) ? BLOCKED : 0) + (this.blocked(at, 0.55, walls) ? 5 : 0);
      }
      if (cost >= best) return;
      best = cost;
      this.yaw = yaw;
      this.pitch = pitch;
    })));
    return best;
  }
  private blocked(at: THREE.Vector3, below: number, walls: THREE.Object3D[]) {
    const to = new THREE.Vector3(this.eye.x, this.eye.y - below, this.eye.z), dir = to.clone().sub(at), d = dir.length();
    this.ray.near = 0;
    this.ray.far = d - 0.4;
    // from the camera and back again: standing inside something, it would only ever see out
    this.ray.set(at, dir.divideScalar(d));
    if (this.ray.intersectObjects(walls, false).length) return true;
    this.ray.near = 0.4;
    this.ray.far = d + 0.3;
    this.ray.set(to, dir.negate());
    return this.ray.intersectObjects(walls, false).length > 0;
  }

  /** `free` changes as the card fills in; `sea`: the water's height under the camera. */
  camera(camera: THREE.PerspectiveCamera, dt: number, free: Free, fov: number, sea: (x: number, z: number) => number) {
    const who = this.who!, k = this.first ? 1 : 1 - Math.exp(-dt * 5), eye = who.eyes(new THREE.Vector3());
    this.eye.lerp(eye, this.first ? 1 : 1 - Math.exp(-dt * 7)); // (they bob; the picture doesn't quite)
    const f = this.free!;
    for (const q of ['x', 'y', 'w', 'h'] as const) f[q] += (free[q] - f[q]) * k;
    if (this.first || who.on) {
      this.from(this.yaw + (who.on?.rotation.y ?? 0), this.pitch, this.seat);
      this.at.copy(this.seat);
    }
    this.at.y = Math.max(this.at.y, sea(this.at.x, this.at.z) + 0.7);
    camera.position.copy(this.at);
    camera.fov = fov;
    camera.setViewOffset(camera.aspect, 1, (0.5 - f.x) * camera.aspect, 0.5 - f.y, camera.aspect, 1);
    camera.lookAt(this.eye.x, this.eye.y - (who.drop ?? 0), this.eye.z);
    this.first = false;
  }
}

/** How near `p` is to the line from a to b. */
function gapTo(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const ab = b.clone().sub(a), t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1);
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}

/** Everything solid in a group that a ray is worth sending at (skinned people are kept clear of by `heads`). */
export function solids(root: THREE.Object3D) {
  const out: THREE.Object3D[] = [];
  root.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !(m.material as THREE.Material).transparent) out.push(m);
  });
  return out;
}
