// The Sunken Tower (sv_stump), the first place anyone sails to. "The top four floors of an office block. Somebody
// already took the chairs." The kit's tower is a stack of sealed boxes, so this opens it up and lets it say so itself:
//   - the two floors clear of the water are gutted to the slabs: desks in rows, every one without its chair;
//   - whoever stripped them left the hoist on the roof, a filing cabinet for a counterweight, the last chair on the hook;
//   - the chairs are at Driftholm, in a row on the end of the pier; Sprat, the child who got there last, has a crate.
// The first haul here moves the story on for good: the last chair comes down the rope and across to her, a lamp goes up in
// its place that shows from the harbour, the chair rides home lashed to her tailgate, and when she ties up it goes up to
// Sprat. Read from the save's `firstHauls`, so nothing new is saved: a reload on the way home finds it delivered.
// Only this tower: the same model stands elsewhere as a plain ruin.
import * as THREE from 'three';
import { Kit } from './jury';
import { SALVAGE } from './shanty';
import { PLASTIC_ACCENTS as ACC } from './style';
import { merge, vcMat, canvasTex } from './materials';
import { glowMat } from './assets';
import { heroize } from './hero';
import { PIER_DECK_Y } from './decks';
import { WORLD } from '../data/world';
import type { Seat } from './townsfolk';

type V3 = [number, number, number];

/**
 * The model leans, and the lean is baked into its vertices. These are the building's own axes, measured from its faces;
 * in them it is upright, x -4.4..7.6, z -6..6, with slab tops at the heights below.
 */
export const LEAN = new THREE.Matrix4().makeBasis(new THREE.Vector3(0.92812, -0.15643, -0.33781), new THREE.Vector3(0.147, 0.98769, -0.0535), new THREE.Vector3(0.34202, 0, 0.93969));
const UPRIGHT = LEAN.clone().invert();
const FLOORS = [5.0, 8.4] as const;
const CEILING = 2.1; // slab to slab
const ROOF = 13.1;
/**
 * The boom's end, in the building's axes: out past the north corner, so that all the way over from the pier the chair
 * hangs on open sky beside the building and never against its dark side.
 */
const TIP: V3 = [5.2, 17.9, -12];
const DROP = 6.4, DOWN = 10.2; // rope out with the chair hanging, and with it just over the water

const ORANGE = ACC.coneOrange, CONCRETE = '#a59e92', STEEL = '#5e6a6e', DESK = '#c3ad86', CREAM = '#d9cfb4';

/** Where the chairs ended up: a row on the end of Driftholm's pier, looking out to sea. The last one comes later. */
export const PIER_CHAIRS = [-1.75, -0.55, 0.65].map((x) => ({ x, z: WORLD.harborDock.endZ + 1.1, r: 0.42 }));
export const LAST_CHAIR = { x: 1.85, z: WORLD.harborDock.endZ + 0.75, r: 0.42 };

/** What Sprat sits on: a crate, then the last chair. */
const CRATE_SEAT: Seat = { x: LAST_CHAIR.x, y: PIER_DECK_Y + 0.64, z: LAST_CHAIR.z, yaw: Math.PI + 0.1 };
const CHAIR_SEAT: Seat = { x: LAST_CHAIR.x, y: PIER_DECK_Y + 0.11 + 0.63 * 1.12, z: LAST_CHAIR.z, yaw: Math.PI - 0.35 };

/** The windows of the gutted floors, cut out of the kit's solid blocks (whole blocks inside the frame, slabs untouched). */
export function gut(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const p = g.attributes.position, v = new THREE.Vector3(), keep: number[] = [];
  const inside = () => v.x > -4.25 && v.x < 7.55 && Math.abs(v.z) < 5.92 && FLOORS.some((y) => v.y > y - 0.15 && v.y < y + CEILING + 0.1);
  for (let i = 0; i < p.count; i += 3) {
    let gone = true;
    for (let k = i; k < i + 3 && gone; k++) gone = (v.fromBufferAttribute(p, k).applyMatrix4(UPRIGHT), inside());
    if (!gone) keep.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const arr = new Float32Array(keep.length * a.itemSize);
    keep.forEach((s, d) => { for (let c = 0; c < a.itemSize; c++) arr[d * a.itemSize + c] = a.getComponent(s, c); });
    out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  return out;
}

/** One swivel chair, sun-faded orange, on its five-star foot. Origin: the floor under it, facing +z. */
export function officeChair(k: Kit): number {
  const from = k.mark();
  k.box(0.62, 0.14, 0.6, [0, 0.56, 0.02], ORANGE);
  k.box(0.6, 0.72, 0.13, [0, 1.06, -0.3], ORANGE, [-0.14, 0, 0]);
  k.box(0.12, 0.4, 0.08, [0, 0.72, -0.34], STEEL);
  for (const s of [-1, 1]) {
    k.box(0.07, 0.24, 0.07, [s * 0.35, 0.7, 0.02], STEEL);
    k.box(0.1, 0.07, 0.42, [s * 0.35, 0.84, 0.04], SALVAGE.dark);
  }
  k.cyl(0.055, 0.055, 0.4, [0, 0.32, 0], STEEL, [0, 0, 0], 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, x = Math.sin(a) * 0.36, z = Math.cos(a) * 0.36;
    k.beam([0, 0.17, 0], [x, 0.11, z], 0.07, STEEL);
    k.box(0.1, 0.12, 0.1, [x, 0.06, z], SALVAGE.dark);
  }
  return from;
}

/** The row on the pier, a rod propped by each and a bucket between: into the harbour's own batch (environment.ts). */
export function pierChairs(k: Kit) {
  const y = PIER_DECK_Y + 0.11;
  PIER_CHAIRS.forEach((c, i) => {
    k.place(officeChair(k), c.x, y, c.z, Math.PI + [0.16, -0.1, 0.22][i], 1.12);
    k.beam([c.x + 0.5, y + 0.1, c.z - 0.25], [c.x + 0.62 + i * 0.1, y + 1.5, c.z - 2.5], 0.055, SALVAGE.woodDeep, 5);
  });
  k.beam([2.2, y + 0.1, LAST_CHAIR.z - 0.2], [2.45, y + 1.4, LAST_CHAIR.z - 2.4], 0.055, SALVAGE.woodDeep, 5);
  k.cyl(0.21, 0.16, 0.36, [0.05, y + 0.18, WORLD.harborDock.endZ + 0.75], ACC.bleachWhite, [0, 0, 0], 9);
}

/** What the strippers left, in the building's axes. */
function office(k: Kit) {
  const desk = (x: number, y: number, z: number, ry = 0, screen = false, rz = 0) => {
    const from = k.mark();
    k.box(1.7, 0.1, 0.8, [0, 0.76, 0], DESK);
    k.box(0.5, 0.7, 0.7, [0.55, 0.36, 0], STEEL);
    k.box(0.08, 0.72, 0.7, [-0.76, 0.36, 0], STEEL);
    if (screen) {
      k.box(0.52, 0.46, 0.46, [-0.2, 1.06, 0], CREAM);
      k.box(0.4, 0.32, 0.03, [-0.2, 1.08, 0.24], SALVAGE.dark);
    }
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz)).setPosition(x, y, z);
    for (const g of k.geos.slice(from)) g.applyMatrix4(m);
  };
  const cabinet = (x: number, y: number, z: number, ry = 0, open = -1) => {
    const from = k.mark();
    k.box(0.62, 1.4, 0.68, [0, 0.7, 0], '#6d7a66');
    for (let i = 0; i < 3; i++) k.box(0.54, 0.38, open === i ? 0.66 : 0.06, [0, 0.27 + i * 0.44, open === i ? 0.6 : 0.36], '#8b9480');
    k.place(from, x, y, z, ry);
  };
  FLOORS.forEach((y, f) => {
    const mid = y + CEILING / 2;
    for (const [x, z] of [[1.6, -5.6], [1.6, 5.6], [-4, 0], [7.2, 0]] as const) k.box(0.55, CEILING, 0.55, [x, mid, z], CONCRETE);
    // the lift, still shut, and the stairs behind it
    k.box(2.6, CEILING, 3, [4.2, mid, 2.2], CONCRETE);
    k.box(1.2, 1.75, 0.08, [4.2, y + 0.87, 0.67], SALVAGE.rust[0]);
    k.box(0.05, 1.75, 0.1, [4.2, y + 0.87, 0.63], SALVAGE.dark);
    // what is left of the glass, on the weather side
    for (const [z, h] of (f ? [[4.4, 2.1], [-4.6, 1.3]] : [[2.4, 2.1], [4.6, 1.5]]) as [number, number][]) k.box(0.1, h, 2, [7.3, y + h / 2, z], '#3b4a54');
    // a row of desks to each open side
    for (let i = 0; i < 3; i++) desk(-2.6 + i * 2.55, y, -4.5, Math.PI, (i + f) % 2 === 0);
    desk(-3.3, y, 2.6, -Math.PI / 2, f === 0);
    desk(-3.3, y, 4.6, -Math.PI / 2 + 0.1, f === 1);
    // lights hanging by one end
    for (const [x, z, a] of [[-1.6, -2.4, 0.5], [2.2, -2.2, -0.35]] as const) {
      const top = y + CEILING;
      k.beam([x - 0.7, top, z], [x - 0.7, top - 0.3, z], 0.04, SALVAGE.dark);
      k.box(1.5, 0.1, 0.24, [x, top - 0.3 - Math.abs(Math.sin(a)) * 0.7, z], CREAM, [0, 0.2, -Math.abs(a)]);
    }
  });
  cabinet(-1.2, FLOORS[0], 1.2, Math.PI, 1);
  cabinet(-0.5, FLOORS[0], 1.25, Math.PI + 0.1);
  cabinet(0.9, FLOORS[1], 1.9, -Math.PI / 2, 2);
  // blinds nobody wanted, half off their rail
  k.box(2.5, 0.1, 0.12, [4.6, FLOORS[1] + 2, -5.7], CREAM);
  for (let i = 0; i < 6; i++) k.box(0.32, [1.5, 1.1, 1.55, 0.7, 1.3, 0.9][i], 0.05, [3.55 + i * 0.42, FLOORS[1] + 1.95 - [0.75, 0.55, 0.78, 0.35, 0.65, 0.45][i], -5.7 - (i % 2) * 0.07], SALVAGE.canvas[i % 3], [0, 0, [0.02, -0.05, 0.03, 0.12, -0.03, 0.06][i]]);
  // the rope ladder they came and went by
  for (const s of [0, 0.62]) k.beam([-3.4 + s, FLOORS[0] + 0.1, -5.7], [-3.4 + s, 1.6, -6.35], 0.07, SALVAGE.rope);
  for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.135; k.box(0.72, 0.08, 0.1, [-3.09, FLOORS[0] + 0.1 - t * 3.5, -5.72 - t * 0.65], SALVAGE.wood[i % 3]); }
}

/** The hoist on the roof: a scaffold mast, a lamp-post for a boom, a filing cabinet to balance it. */
function hoist(k: Kit) {
  const [mx, , mz] = [TIP[0], 0, -4.4], head: V3 = [mx, 19, mz], heel: V3 = [mx, 16, 0.3], at: V3 = [mx, 16.7, mz];
  for (const [dx, dz] of [[-0.9, -1.1], [1.6, -1.1], [-0.9, 1.5], [1.6, 1.5]] as const) k.beam([mx + dx, ROOF - 0.1, mz + dz], at, 0.2, STEEL, 6);
  k.beam([mx, ROOF, mz], head, 0.3, SALVAGE.rust[1], 7);
  k.beam(heel, TIP, 0.36, SALVAGE.rust[0], 7);
  for (const p of [TIP, heel, [mx, 17.25, -8.2] as V3]) k.beam(head, p, 0.09, SALVAGE.dark, 4);
  k.cyl(0.34, 0.34, 0.18, [TIP[0], TIP[1] - 0.25, TIP[2]], SALVAGE.dark, [0, 0, Math.PI / 2], 10); // the sheave
  k.cyl(0.32, 0.32, 1, [mx + 0.35, ROOF + 0.75, mz + 1.2], SALVAGE.rope, [0, 0, Math.PI / 2], 9); // the drum, and its crank
  k.beam([mx + 0.95, ROOF + 0.75, mz + 1.2], [mx + 0.95, ROOF + 1.35, mz + 1.5], 0.09, SALVAGE.dark);
  // the counterweight: four drawers of somebody's accounts
  k.beam(heel, [mx, 15.4, 0.3], 0.1, SALVAGE.rope);
  k.box(0.9, 1.7, 0.85, [mx, 14.55, 0.3], '#6d7a66', [0, 0.35, 0.04]);
  for (let i = 0; i < 4; i++) k.box(0.74, 0.32, 0.06, [mx - 0.16, 14 + i * 0.38, -0.12], '#98a08a', [0, 0.35, 0.04]);
}

const mesh = (k: Kit) => {
  const m = new THREE.Mesh(merge(k.geos), vcMat({ accent: true }));
  m.castShadow = m.receiveShadow = true;
  return m;
};

const glowDisc = () => canvasTex(64, 64, (ctx) => {
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
});

/** seconds: the chair down to the water, across to the boat, a breath, the lamp up */
const LOWER = 2.4, CROSS = 1.2, ABOARD = LOWER + CROSS, PAUSE = 0.5, RAISE = 2.6, WHOLE = ABOARD + PAUSE + RAISE;
/** where it rides: on the corner of the pickup's tailgate, facing astern, so whoever steers her can see it */
const LASHED = { x: 0.63, y: 0.86, z: -1.7, ry: Math.PI - 0.3, scale: 0.92 };
/** seconds alongside before up it goes, and in the air */
const MOORED = 1.1, THROW = 1.25;
/** seconds to wait for the card that lists the haul: the chair moves once that has been read, not under it */
const CARD = 3;
const REACH = 45; // a boat further off than this is not the one taking it
const ease = (t: number) => t * t * (3 - 2 * t);

export class FirstTower {
  private line = new THREE.Group();
  private rope: THREE.Mesh;
  private chair: THREE.Mesh;
  private lamp = new THREE.Group();
  private halo: THREE.Sprite;
  private moored: THREE.Mesh;
  private stool: THREE.Mesh;
  private dressing: THREE.Mesh;
  /** seconds into the swap, or null until the save is first read (a chair already gone stays gone, with no show) */
  private swap: number | null = null;
  /** the last chair, once it is off the hook: aboard her, in the air, or on the pier */
  private leg: 'aboard' | 'up' | 'home' = 'home';
  private air = 0;
  private alongside = 0;
  private hauled = 0;
  private card = false;
  private from = new THREE.Vector3();
  private cargo: THREE.Mesh;
  private to = new THREE.Vector3();

  /** `tower`: the placed model (its waterline footprint already taken: opening the upper floors moves no hazard). */
  constructor(private tower: THREE.Object3D, scene: THREE.Object3D) {
    tower.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !o.userData.glow) m.geometry = gut(m.geometry);
    });
    const k = new Kit();
    office(k);
    hoist(k);
    for (const g of k.geos) g.applyMatrix4(LEAN);
    this.dressing = mesh(k);
    // the line hangs true while the building leans
    this.line.position.set(...TIP).applyMatrix4(LEAN);
    const r = new Kit();
    r.cyl(0.05, 0.05, 1, [0, -0.5, 0], SALVAGE.rope, [0, 0, 0], 5);
    this.rope = mesh(r);
    const c = new Kit();
    for (const s of [-1, 1]) c.beam([0, 0, 0], [s * 0.6, -1.5, 0.05], 0.06, SALVAGE.rope);
    c.beam([0, 0, 0], [0, -1.05, -0.62], 0.06, SALVAGE.rope);
    c.torus(0.14, 0.05, [0, 0.06, 0], SALVAGE.dark, [0, 0, 0], Math.PI * 2, 8);
    c.place(officeChair(c), 0, -2.95, 0, 0, 1.75); // half as big again: it has to read from the pier
    this.chair = mesh(c);
    const l = new Kit();
    l.cyl(0.12, 0.42, 0.34, [0, -0.35, 0], SALVAGE.rust[1], [0, 0, 0], 8);
    l.cyl(0.4, 0.34, 0.16, [0, -1.36, 0], SALVAGE.rust[1], [0, 0, 0], 8);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; l.beam([Math.cos(a) * 0.37, -0.5, Math.sin(a) * 0.37], [Math.cos(a) * 0.35, -1.3, Math.sin(a) * 0.35], 0.06, SALVAGE.dark); }
    l.glow(new THREE.CylinderGeometry(0.29, 0.29, 0.78, 8), '#ffc46b', [0, -0.9, 0]);
    const glass = new THREE.Mesh(merge(l.glows), glowMat());
    glass.userData.glow = true;
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDisc(), color: 0xffb45a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.halo.position.y = -0.9;
    this.lamp.add(mesh(l), glass, this.halo);
    this.line.add(this.rope, this.chair, this.lamp);
    tower.add(this.dressing, this.line);
    const p = new Kit();
    officeChair(p);
    this.moored = mesh(p);
    this.moored.position.set(LAST_CHAIR.x, PIER_DECK_Y + 0.11, LAST_CHAIR.z);
    this.moored.rotation.y = Math.PI - 0.35;
    this.moored.scale.setScalar(1.12);
    const q = new Kit();
    officeChair(q);
    for (const s of [-1, 1]) q.beam([s * 0.36, 0.62, 0.3], [s * 0.5, -0.1, -0.1], 0.045, SALVAGE.rope);
    q.beam([-0.36, 0.66, 0.3], [0.36, 0.66, 0.3], 0.045, SALVAGE.rope);
    this.cargo = mesh(q);
    this.cargo.position.set(LASHED.x, LASHED.y, LASHED.z);
    this.cargo.rotation.y = LASHED.ry;
    this.cargo.scale.setScalar(LASHED.scale);
    heroize(this.cargo); // it is hers for now, and keeps its colour as she does
    // until it comes, whoever fishes there makes do with a crate
    const b = new Kit(), y = PIER_DECK_Y + 0.11;
    b.box(0.72, 0.52, 0.52, [0, 0.25, 0], ACC.poolBlue);
    for (const s of [-1, 1]) for (const h of [0.12, 0.38]) b.box(0.78, 0.14, 0.05, [0, h, s * 0.28], ACC.bleachWhite);
    b.place(0, LAST_CHAIR.x, y, LAST_CHAIR.z, 0.3);
    this.stool = mesh(b);
    scene.add(this.moored, this.stool);
  }

  /** the last chair is lashed to her tailgate, on its way to the pier */
  get carrying() {
    return this.leg === 'aboard';
  }

  /** where Sprat is: on the crate, on their feet while the chair is in the air, then in it */
  get seat(): Seat | null {
    return (this.swap ?? 0) < ABOARD || this.leg === 'aboard' ? CRATE_SEAT : this.leg === 'home' ? CHAIR_SEAT : null;
  }

  /**
   * `taken`: her first haul here is aboard. `watching`: no card or sheet is over the world, so it can be seen happening.
   * `ship`: her root, and whether she is the pickup (only that tailgate has a place for it). Returns the beat that has just begun.
   */
  update(t: number, dt: number, night: number, taken: boolean, watching: boolean, eye: THREE.Vector3, boat: { x: number; z: number; docked?: boolean; dockedAt?: string | null }, ship: THREE.Object3D | null = null): 'chair' | 'row' | null {
    let beat: 'chair' | 'row' | null = null;
    if (this.swap === null) this.swap = taken ? WHOLE : 0;
    if (!taken) this.swap = this.hauled = 0;
    else {
      this.hauled += dt;
      if (!watching) this.card = true;
    }
    if (taken && watching && (this.card || this.swap || this.hauled > CARD) && this.swap < WHOLE) {
      const was = this.swap;
      this.swap = Math.min(WHOLE, was + dt);
      if (!was) beat = 'chair';
      if (was < ABOARD && this.swap >= ABOARD) this.leg = ship && Math.hypot(boat.x - this.tower.position.x, boat.z - this.tower.position.z) < REACH ? 'aboard' : 'home';
    }
    if (this.leg === 'aboard') {
      this.alongside = boat.docked && boat.dockedAt === 'driftholm' ? this.alongside + dt : 0;
      if (!ship) this.leg = 'home'; // she has changed boats on the way
      else {
        if (this.cargo.parent !== ship) ship.add(this.cargo);
        if (this.alongside > MOORED) {
          this.leg = 'up';
          this.air = 0;
          this.cargo.getWorldPosition(this.from);
        }
      }
    } else if (this.leg === 'up' && (this.air += dt / THROW) >= 1) {
      this.leg = 'home';
      beat = 'row';
    }
    if (this.leg !== 'aboard') this.cargo.removeFromParent();
    const s = this.swap, up = THREE.MathUtils.clamp((s - ABOARD - PAUSE) / RAISE, 0, 1);
    const out = s < ABOARD + PAUSE ? DROP + (DOWN - DROP) * ease(Math.min(1, s / LOWER)) : DOWN + (DROP * 0.55 - DOWN) * ease(up);
    this.chair.visible = s < ABOARD;
    this.lamp.visible = s >= ABOARD + PAUSE;
    this.moored.visible = s >= ABOARD && this.leg !== 'aboard';
    this.stool.visible = s < ABOARD || this.leg === 'aboard' || (this.leg === 'up' && this.air < 0.9);
    const k = this.leg === 'up' ? ease(this.air) : 1;
    this.moored.position.set(LAST_CHAIR.x, PIER_DECK_Y + 0.11, LAST_CHAIR.z);
    if (k < 1) this.moored.position.lerpVectors(this.from, this.to.copy(this.moored.position), k).y += Math.sin(k * Math.PI) * 3;
    this.moored.rotation.y = Math.PI - 0.35 - (1 - k) * 5;
    this.rope.scale.y = out;
    // a long slow swing, and the chair turns as it hangs: it is a swivel chair
    this.line.rotation.set(Math.sin(t * 0.83) * 0.05, 0, Math.sin(t * 0.83 + 1.1) * 0.075);
    this.chair.rotation.y = 0.5 + Math.sin(t * 0.31) * 1.5;
    this.lamp.position.y = -out;
    this.chair.position.set(0, -out, 0);
    this.chair.scale.setScalar(1);
    if (s > LOWER && s < ABOARD) {
      // handed across to her, in the same easy arc as everything else she hauls
      const k = ease((s - LOWER) / CROSS), at = this.tower.position;
      this.chair.visible = Math.hypot(boat.x - at.x, boat.z - at.z) < REACH;
      this.line.updateWorldMatrix(true, false);
      this.chair.position.lerp(this.line.worldToLocal(ship ? ship.localToWorld(this.to.set(LASHED.x, LASHED.y, LASHED.z)) : this.to.set(boat.x, 3.4, boat.z)), k).y += Math.sin(k * Math.PI) * 2.5;
      this.chair.scale.setScalar(1 - 0.47 * k);
    }
    this.halo.material.opacity = (0.35 + night * 0.6) * (0.94 + Math.sin(t * 9) * 0.03 + Math.sin(t * 5.3) * 0.03);
    // a lamp far off is a point, not nothing: hold a little size with distance
    const far = Math.hypot(this.tower.position.x - eye.x, this.tower.position.z - eye.z);
    this.halo.scale.setScalar(3.4 + Math.min(4.5, far * 0.022) * (0.4 + night * 0.6));
    this.dressing.castShadow = far < 260;
    return beat;
  }
}
