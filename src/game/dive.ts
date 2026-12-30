// The dive: Harbour Street from inside a phone box on a chain (data/street.ts has the street and the rules, world/street.ts
// builds it). The box swings along under the boat, the lamps come on for it, and what is still in the windows can be hooked.
//
// Nothing down here hurts you. The air runs out, and then you are hauled up with whatever you have.
//
// It is drawn with the camera on a layer of its own: only what was put on it is there under the water. So nothing above has
// to be hidden, and nothing has to be put back.
import * as THREE from 'three';
import type { Game } from './game';
import { Kit } from '../world/jury';
import { merge, vcMat } from '../world/materials';
import { heroize } from '../world/hero';
import { DIVE, LEFT, PARKED, STREET, canDive, fromStreet, leftFlag, steerClear, stillThere, toStreet, type Left } from '../data/street';
import { clamp } from '../core/noise';
import { item } from '../data/items';
import { audio } from '../audio/audio';

const UNDER = 5;
const H = STREET.bed;
/** how high over the road the floor of the box rides */
const RIDE = 0.55;
type State = 'down' | 'swim' | 'up';

export class Dive {
  state: State | null = null;
  /** the box: along the street, across it, and its floor's height */
  u = 0;
  v = 0;
  y = 0;
  air = 0;
  private t = 0;
  private clock = 0;
  private vu = 0;
  private vv = 0;
  private lean = new THREE.Vector2();
  /** which way she looks down the street: 1 to the tower, -1 to the pier */
  private dir: 1 | -1 = 1;
  private yaw = 0;
  private busy = false;
  private got = 0;
  private beeped = 0;
  private bus = false;
  private rock = 0;
  private kit: { root: THREE.Group; box: THREE.Object3D; chain: THREE.Mesh; top: THREE.Mesh; dust: THREE.Points; left: Map<string, THREE.Object3D> } | null = null;
  private hooked: { l: Left; o: THREE.Object3D; t: number; from: THREE.Vector3 }[] = [];
  private water = new THREE.Color();

  constructor(private g: Game) {}

  get on() {
    return this.state !== null;
  }
  /** Over the street with something down there, and nothing else going on? */
  get offered() {
    const g = this.g, d = g.store.data;
    return !this.on && !this.busy && g.quietSea(true) && !g.hunt.on && canDive(g.boat.x, g.boat.z, d.flags, d.firstHauls);
  }

  async start() {
    const g = this.g;
    if (!this.offered) return;
    this.busy = true;
    g.boat.busy = true;
    g.boat.speed = 0;
    audio.splash(true);
    await g.ui.fade(() => {
      const at = steerClear(...uv(g.boat.x, g.boat.z));
      this.u = at.u;
      this.v = at.v;
      this.dir = this.u < STREET.len * 0.55 ? 1 : -1;
      this.yaw = STREET.ry + (this.dir < 0 ? Math.PI : 0);
      this.y = -2.6;
      this.t = this.vu = this.vv = this.got = this.beeped = this.rock = 0;
      this.bus = false;
      this.air = DIVE.air;
      this.state = 'down';
      this.build();
      g.street.under = 1;
      this.see(true);
      audio.setUnderwater(true);
      audio.winch(true);
      audio.musicTo(0.55, 2);
      g.ui.setDive({ air: 1, low: false });
      g.narr.cutShort(); // the radio stays on the boat
      g.narr.once('wren_down', 0.8);
    });
    this.busy = false;
  }

  /** Haul away: the box goes up with whatever is in it. */
  up() {
    if (this.state !== 'swim' && this.state !== 'down') return;
    this.state = 'up';
    this.t = 0;
    audio.winch(true);
    this.g.haptic(20);
  }

  private async surface() {
    if (this.busy) return;
    this.busy = true;
    await this.g.ui.fade(() => this.clear());
    this.busy = false;
    const n = this.got;
    if (n) this.g.ui.toast(n === 1 ? 'Up, with one thing off Harbour Street.' : `Up, with ${n} things off Harbour Street.`, { color: '#4f9a95', life: 3 });
    this.g.persistShip();
  }

  /** Back to the surface at once (also when the dive is cut short: a save restored, the title). */
  clear() {
    if (!this.on) return;
    const g = this.g;
    for (const h of this.hooked.splice(0)) {
      h.o.position.copy(h.from); // it slips off the hook and is there next time
      h.o.scale.setScalar(1);
    }
    this.state = null;
    g.street.under = 0;
    this.see(false);
    if (this.kit) this.kit.root.visible = false;
    g.boat.busy = false;
    g.camYaw = g.boat.heading;
    g.camCut = true;
    audio.setUnderwater(false);
    audio.winch(false);
    audio.musicTo(1, 2);
    g.ui.setDive(null);
    g.store.commit();
  }

  /** Everything there is under the water, on its layer; and the camera with it. */
  private see(on: boolean) {
    const g = this.g;
    if (on) for (const o of [g.street.root, g.shipRoot, g.captain.root, this.kit!.root, ...g.env.ground]) o.traverse((c) => c.layers.enable(UNDER));
    if (on) g.scene.traverse((c) => ((c as THREE.Light).isLight ? c.layers.enable(UNDER) : 0));
    g.camera.layers.set(on ? UNDER : 0);
  }

  // ───────── the box ─────────
  private build() {
    const flags = this.g.store.data.flags;
    if (this.kit) {
      this.kit.root.visible = true;
      for (const [id, o] of this.kit.left) o.visible = !flags.includes(leftFlag(id));
      return;
    }
    const root = new THREE.Group(), box = phoneBox();
    heroize(box, 0.02);
    const chain = new THREE.Mesh(links(), vcMat());
    const top = new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uWater: { value: this.water }, uDay: { value: new THREE.Color() } }, vertexShader: TOP_VERT, fragmentShader: TOP_FRAG, side: THREE.DoubleSide }));
    top.position.y = -0.35;
    top.frustumCulled = false;
    const dust = motes();
    root.add(box, chain, top, dust);
    const left = new Map<string, THREE.Object3D>();
    for (const l of LEFT) {
      const o = parcel(l), p = fromStreet(l.u, l.v);
      o.position.set(p.x, H + (l.y ?? 0.12), p.z);
      o.rotation.y = STREET.ry + (l.v > 0 ? -Math.PI / 2 : Math.PI / 2);
      o.visible = !flags.includes(leftFlag(l.id));
      left.set(l.id, o);
      root.add(o);
    }
    root.name = 'dive';
    this.g.scene.add(root);
    this.kit = { root, box, chain, top, dust, left };
  }

  // ───────── each frame ─────────
  update(dt: number) {
    if (!this.on) return;
    const g = this.g, k = this.kit!;
    this.t += dt;
    const deep = H + RIDE, light = g.ocean.uniforms.uAmbient.value as THREE.Color;
    if (this.state === 'down') {
      const s = clamp(this.t / DIVE.down, 0, 1);
      this.y = -2.6 + (deep + 2.6) * (s * s * (3 - 2 * s));
      if (s >= 1) {
        this.state = 'swim';
        this.t = 0;
        audio.winch(false);
        audio.clunk();
      }
    } else if (this.state === 'up') {
      const s = clamp(this.t / DIVE.up, 0, 1);
      this.y = deep + (-1.6 - deep) * s * s;
      if (s >= 0.82) void this.surface();
    }
    // the stick swings her along: forward is down the street, the way she is looking
    const j = g.ui.joy, m = Math.min(1, Math.hypot(j.x, j.y)), swim = this.state === 'swim' && !g.ui.panelOpen;
    const wantU = swim && m > 0.12 ? this.dir * j.y * DIVE.speed : 0, wantV = swim && m > 0.12 ? -this.dir * j.x * DIVE.speed * 0.8 : 0;
    const e = 1 - Math.exp(-dt * 1.9);
    const au = (wantU - this.vu) * e, av = (wantV - this.vv) * e;
    this.vu += au;
    this.vv += av;
    const nu = this.u + this.vu * dt, nv = this.v + this.vv * dt, at = steerClear(nu, nv);
    if (Math.abs(at.u - nu) > 0.001) this.vu *= 0.6;
    if (Math.abs(at.v - nv) > 0.001) this.vv *= 0.6;
    this.u = at.u;
    this.v = at.v;
    const p = fromStreet(this.u, this.v), bob = Math.sin(this.t * 1.1) * 0.07;
    k.box.position.set(p.x, this.y + bob, p.z);
    // she hangs: the bottom trails, and a big thing going over sets her swinging
    this.rock *= Math.exp(-dt * 0.7);
    const wash = Math.sin(this.t * 2.6) * this.rock;
    this.lean.x += ((-this.vu * 0.05 + wash * 0.22) - this.lean.x) * (1 - Math.exp(-dt * 3));
    this.lean.y += ((this.vv * 0.05 + wash * 0.12) - this.lean.y) * (1 - Math.exp(-dt * 3));
    k.box.rotation.set(-this.lean.x * this.dir, this.yaw + Math.sin(this.t * 0.45) * 0.16 + wash * 0.2, this.lean.y * this.dir, 'YXZ');
    // the boat keeps over her
    const b = g.boat, pull = 1 - Math.exp(-dt * 0.9);
    b.x += (p.x - b.x) * pull;
    b.z += (p.z - b.z) * pull;
    const hook = HOOK.set(0, 2.75, 0).applyEuler(k.box.rotation).add(k.box.position), keel = KEEL.set(b.x, -0.5, b.z);
    k.chain.position.copy(hook);
    k.chain.quaternion.setFromUnitVectors(UP, keel.sub(hook).normalize());
    k.chain.scale.y = Math.max(0.5, Math.hypot(b.x - hook.x, -0.5 - hook.y, b.z - hook.z));
    // you, on the phone
    const cap = g.captain;
    cap.helm = null;
    cap.pose = 'idle';
    cap.root.position.copy(CAP.set(0, 0.16, -0.06).applyEuler(k.box.rotation).add(k.box.position));
    cap.root.rotation.set(k.box.rotation.x, k.box.rotation.y, k.box.rotation.z, 'YXZ');
    cap.look = this.awe > 0.3 ? g.street.head(HEAD) : null;
    cap.update(dt, 0);

    // the water down here
    this.water.set(0x1c6a6c).multiply(light);
    (g.scene.background as THREE.Color).copy(this.water);
    const fog = g.scene.fog as THREE.Fog;
    fog.color.copy(this.water);
    fog.near = 3;
    fog.far = 46;
    const tu = (k.top.material as THREE.ShaderMaterial).uniforms;
    tu.uTime.value = this.clock += dt;
    tu.uDay.value.copy(light);
    k.top.position.x = p.x;
    k.top.position.z = p.z;
    const du = (k.dust.material as THREE.ShaderMaterial).uniforms;
    du.uTime.value = this.clock;
    du.uAt.value.copy(k.box.position);
    du.uDay.value.copy(light);

    if (this.state === 'swim') this.breathe(dt);
    // the Fourteen, once a dive
    if (!this.bus && this.state === 'swim' && this.t > DIVE.fourteen) {
      this.bus = true;
      g.street.bus14(this.u + this.dir * 3, -this.dir as 1 | -1, () => {
        this.rock = 1;
        audio.groan(1.6);
        g.haptic([60, 40, 90]);
      });
      audio.groan(1.2);
      g.narr.once('wren_fourteen', 1.2);
    }
    this.reach(dt, p);
  }

  private breathe(dt: number) {
    const g = this.g;
    if (!g.ui.panelOpen) this.air -= dt;
    const low = this.air < DIVE.low;
    g.ui.setDive({ air: Math.max(0, this.air / DIVE.air), low });
    if (low && this.air < DIVE.low - this.beeped * 3) {
      this.beeped++;
      audio.bell(1.6);
      if (this.beeped === 1) g.ui.toast('Air’s going. Up soon.', { color: '#ffb9a8', life: 2.4 });
    }
    if (this.air <= 0) this.up();
  }

  /** What is in reach comes off its shelf and into the box. */
  private reach(dt: number, p: { x: number; z: number }) {
    const g = this.g, k = this.kit!, flags = g.store.data.flags;
    if (this.state === 'swim') for (const l of stillThere(flags)) {
      if (Math.hypot(l.u - this.u, l.v - this.v) > DIVE.reach || this.hooked.some((h) => h.l === l)) continue;
      if (l.item && g.store.room(l.item) < l.n) {
        g.say('divefull', 'The hold is full. It will still be here next time.', 6);
        continue;
      }
      const o = k.left.get(l.id)!;
      this.hooked.push({ l, o, t: 0, from: o.position.clone() });
      audio.reel(true, 0.4);
      g.haptic(20);
    }
    this.hooked = this.hooked.filter((h) => {
      h.t += dt / 0.75;
      const s = Math.min(1, h.t), arc = Math.sin(s * Math.PI) * 0.7;
      h.o.position.set(h.from.x + (p.x - h.from.x) * s * s, h.from.y + (this.y + 1.1 - h.from.y) * s * s + arc, h.from.z + (p.z - h.from.z) * s * s);
      h.o.scale.setScalar(1 - s * s * 0.65);
      if (s < 1) return true;
      h.o.visible = false;
      h.o.scale.setScalar(1);
      h.o.position.copy(h.from);
      this.take(h.l);
      return false;
    });
  }
  private take(l: Left) {
    const g = this.g, flags = g.store.data.flags;
    if (l.item && !g.gain(l.item, l.n, 'Harbour Street', { reveal: 'none' })) return;
    flags.push(leftFlag(l.id));
    this.got++;
    g.haptic([20, 30, 50]);
    if (l.item) {
      g.ui.toast(`<b>${item(l.item).name}${l.n > 1 ? ` × ${l.n}` : ''}</b><br>${l.note}`, { icon: l.item, color: '#e5c65e', life: 4.2 });
      audio.pickup();
    } else {
      g.ui.stamp('A REEL OF FILM', '“DRY LAND”');
      audio.discover(4);
      g.narr.say('wren_reel', 1.6);
      if (!g.narr.on) g.ui.toast('A film. Bring it home to Driftholm.', { life: 5 });
    }
    g.store.commit();
  }

  /** Behind the box and over its shoulder, down the length of the street. */
  camera(cam: THREE.PerspectiveCamera, dt: number, cut: boolean) {
    const k = this.kit!.box.position, up = this.state === 'swim' ? 0 : 1;
    this.tilt += (up - this.tilt) * (1 - Math.exp(-dt * 1.4));
    const portrait = cam.aspect < 1, dist = portrait ? 7.9 : 5.8, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const c = toStreet(k.x - fx * dist, k.z - fz * dist); // over the road, never through a shopfront or in under the canopy
    const under = this.v > 2.4 && Math.abs(this.u - 30.8) < 8; // under the picture-house canopy: look in beneath it
    const at = fromStreet(c.u, clamp(c.v, Math.abs(c.u - PARKED.bus.u) < 8 ? -0.7 : -2.4, under ? 1.2 : 2.4)); // (nor inside a bus)
    this.awe += (this.g.street.overhead(this.u) - this.awe) * (1 - Math.exp(-dt * 1.7));
    WANT.set(at.x, Math.min(-0.9, Math.max(H + 1, k.y + (under ? 1 : 2.7))), at.z);
    cam.position.lerp(WANT, cut ? 1 : 1 - Math.exp(-dt * 3.2));
    const ahead = under ? 1.5 : 5;
    LOOK.set(k.x + fx * ahead, k.y + (portrait ? 1.1 : 1.5) - this.tilt * 0.9 + this.awe * 2.6, k.z + fz * ahead);
    cam.lookAt(LOOK);
  }
  private tilt = 1;
  /** something enormous is going over: look up */
  private awe = 0;
}

const HEAD = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), HOOK = new THREE.Vector3(), KEEL = new THREE.Vector3(), CAP = new THREE.Vector3(), WANT = new THREE.Vector3(), LOOK = new THREE.Vector3();
const uv = (x: number, z: number): [number, number] => {
  const s = toStreet(x, z);
  return [s.u, s.v];
};

/** One telephone box, red, less its back pane, with a gas bottle strapped on for air, a lamp, and a lifting eye. */
function phoneBox(): THREE.Object3D {
  const k = new Kit(), red = '#c23a2c', dk = '#8c2b2b', W = 0.62;
  k.box(1.4, 0.16, 1.4, [0, 0.08, 0], dk);
  for (const x of [-W, W]) for (const z of [-W, W]) k.box(0.13, 2.3, 0.13, [x, 1.3, z], red);
  // glazing bars: three sides and the door, open enough to see who is in
  for (const [x, z, ry] of [[-W, 0, Math.PI / 2], [W, 0, Math.PI / 2], [0, W, 0], [0, -W, 0]] as const) {
    for (const y of [0.32, 2.02]) k.box(1.2, y < 1 ? 0.3 : 0.1, 0.07, [x, y, z], red, [0, ry, 0]);
    for (const y of [0.95, 1.5]) k.box(1.2, 0.035, 0.04, [x, y, z], red, [0, ry, 0]);
    const side = ry ? [0, 0.3] : [0.3, 0];
    for (const s of [-1, 1]) k.box(0.035, 1.6, 0.035, [x + side[0] * s, 1.25, z + side[1] * s], red);
  }
  k.box(1.42, 0.34, 1.42, [0, 2.32, 0], red);
  for (const [x, z, ry] of [[-0.72, 0, Math.PI / 2], [0.72, 0, Math.PI / 2], [0, 0.72, 0], [0, -0.72, 0]] as const) k.box(1.1, 0.2, 0.03, [x, 2.33, z], '#f3ead0', [0, ry, 0]);
  k.add(new THREE.SphereGeometry(0.98, 10, 4, 0, Math.PI * 2, 0, 0.8), dk, [0, 1.8, 0]);
  k.torus(0.13, 0.04, [0, 2.86, 0], '#9aa3ad');
  // the telephone on the wall, its cord, and the air
  k.box(0.34, 0.5, 0.16, [0, 1.35, W - 0.08], '#20272a');
  for (const s of [-1, 1]) {
    k.cyl(0.17, 0.17, 1.1, [s * 0.86, 0.95, -0.2], s < 0 ? '#5a9fbf' : '#d8a94a', [0, 0, 0], 9);
    k.cyl(0.06, 0.1, 0.2, [s * 0.86, 1.58, -0.2], '#9aa3ad', [0, 0, 0], 7);
    k.box(0.36, 0.06, 0.4, [s * 0.82, 0.7, -0.2], '#3b2a1e');
    k.box(0.36, 0.06, 0.4, [s * 0.82, 1.25, -0.2], '#3b2a1e');
  }
  // ballast: a length of kerb, chained on under the floor
  k.box(1.1, 0.22, 0.4, [0, -0.12, 0], '#a8a08c', [0, 0.2, 0.02]);
  k.glow(new THREE.CylinderGeometry(0.1, 0.14, 0.1, 8), '#ffe2a6', [0, 2.08, 0]);
  const g = new THREE.Group();
  const body = new THREE.Mesh(merge(k.geos), vcMat());
  const glow = new THREE.Mesh(merge(k.glows), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  glow.userData.glow = true;
  // the lamp in it, on everything near
  const lamp = new THREE.PointLight(0xffc98a, 7, 9, 1.6);
  lamp.position.set(0, 1.9, 0.2);
  g.add(body, glow, lamp);
  return g;
}

/** A metre of chain, stretched to length. */
function links() {
  const k = new Kit();
  k.cyl(0.035, 0.035, 1, [0, 0.5, 0], '#b5a78c', [0, 0, 0], 5);
  k.cyl(0.018, 0.018, 1, [0.09, 0.5, 0], '#20272a', [0, 0, 0], 4); // the telephone line, up to Wren
  return merge(k.geos);
}

/** Something to bring up, under a gold glint. */
function parcel(l: Left): THREE.Object3D {
  const k = new Kit();
  if (l.kind === 'reel') {
    k.cyl(0.42, 0.42, 0.14, [0, 0.42, 0], '#c9ced0', [Math.PI / 2 - 0.2, 0, 0], 18);
    k.cyl(0.36, 0.36, 0.17, [0, 0.42, 0], '#8f979b', [Math.PI / 2 - 0.2, 0, 0], 18);
    k.box(0.34, 0.16, 0.2, [0, 0.42, 0], '#f3ead0', [-0.2, 0, 0]);
  } else if (l.kind === 'crate') {
    k.box(0.62, 0.42, 0.46, [0, 0.22, 0], '#a87a4a');
    for (const y of [0.1, 0.34]) k.box(0.66, 0.07, 0.5, [0, y, 0], '#7a5230');
  } else {
    k.box(0.6, 0.4, 0.24, [0, 0.22, 0], '#8a4a32');
    for (const x of [-0.17, 0.17]) k.box(0.06, 0.42, 0.26, [x, 0.22, 0], '#d8b98a');
    k.torus(0.08, 0.02, [0, 0.45, 0], '#d8b98a', [0, 0, 0], Math.PI, 8);
  }
  const o = new THREE.Group(), m = new THREE.Mesh(merge(k.geos), vcMat({ emissive: 0.35 }));
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uS: { value: l.kind === 'reel' ? 3.4 : 2.1 }, uP: { value: l.u } , uTime: CLOCK }, vertexShader: GLINT_VERT, fragmentShader: GLINT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glint.position.y = 0.45;
  glint.userData.glow = true;
  glint.onBeforeRender = () => void (CLOCK.value = performance.now() / 1000);
  o.add(m, glint);
  return o;
}
const CLOCK = { value: 0 };
const GLINT_VERT = /* glsl */ `
uniform float uS; varying vec2 vQ;
void main(){ vQ = position.xy * 2.0; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uS; mv.z += 0.4; gl_Position = projectionMatrix * mv; }`;
const GLINT_FRAG = /* glsl */ `
uniform float uP; uniform float uTime; varying vec2 vQ;
void main(){
  float r = length(vQ), beat = 0.55 + 0.45 * sin(uTime * 2.6 + uP);
  if (r > 1.0) discard;
  float star = max(0.0, 1.0 - abs(vQ.x) * 14.0) * (1.0 - abs(vQ.y)) + max(0.0, 1.0 - abs(vQ.y) * 14.0) * (1.0 - abs(vQ.x));
  gl_FragColor = vec4(vec3(1.0, 0.76, 0.3) * (pow(1.0 - r, 2.5) * 0.6 + star * star * beat), 1.0);
}`;

/** The surface from underneath: a bright window overhead, breaking up, and the dark of the sea round it. */
const TOP_VERT = /* glsl */ `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
const TOP_FRAG = /* glsl */ `
uniform float uTime; uniform vec3 uWater; uniform vec3 uDay; varying vec3 vP;
void main(){
  vec3 v = vP - cameraPosition; float d = length(v), up = abs(v.y) / d;
  vec2 q = vP.xz * 0.55;
  q += vec2(sin(q.y * 1.3 + uTime * 0.8), cos(q.x * 1.1 - uTime * 0.7)) * 0.7;
  float w = sin(q.x * 1.6 + uTime) + sin(q.y * 1.9 - uTime * 0.9) + sin((q.x + q.y) * 1.2 + uTime * 0.6);
  float win = smoothstep(0.24, 0.72, up + w * 0.05);
  vec3 c = mix(uWater * 1.05, vec3(0.62, 0.92, 0.86) * uDay, win * 0.85);
  c += vec3(0.8, 1.0, 0.85) * uDay * smoothstep(1.7, 2.6, abs(w)) * (0.12 + win * 0.5);
  c = mix(uWater, c, exp(-d * 0.035));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** What drifts in it, and the air going up from the box. */
function motes() {
  const n = 240, up = 46, p = new Float32Array(n * 3), k = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    p.set([Math.random(), Math.random(), Math.random()], i * 3);
    k[i] = i < up ? 1 : 0;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aUp', new THREE.BufferAttribute(k, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAt: { value: new THREE.Vector3() }, uDay: { value: new THREE.Color() } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aUp; uniform float uTime; uniform vec3 uAt; varying float vK; varying float vU;
      void main(){
        vec3 w; float s;
        if (aUp > 0.5) {
          float a = fract(position.y + uTime * (0.22 + position.x * 0.12));
          w = uAt + vec3((position.x - 0.5) * 0.8 + sin(a * 20.0 + position.z * 9.0) * 0.12, 2.3 + a * 7.0, (position.z - 0.5) * 0.8);
          s = 0.05 + position.z * 0.09; vK = w.y > -0.4 ? 0.0 : 0.55;
        } else {
          vec3 cell = vec3(26.0, 9.0, 26.0);
          w = mod(position * cell + vec3(uTime * 0.12, -uTime * 0.06, uTime * 0.09) - uAt, cell) - cell * 0.5 + uAt;
          w.y = ${H.toFixed(1)} + mod(position.y * 9.0 - uTime * 0.06, 9.0);
          s = 0.03 + position.x * 0.035; vK = 0.4;
        }
        vU = aUp;
        vec4 mv = viewMatrix * vec4(w, 1.0);
        vK *= smoothstep(0.6, 2.0, -mv.z) * exp(mv.z * 0.05);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = s * 900.0 / max(0.5, -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uDay; varying float vK; varying float vU;
      void main(){
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float a = vU > 0.5 ? smoothstep(0.55, 0.95, r) + smoothstep(0.35, 0.0, length(gl_PointCoord - vec2(0.36, 0.32)) * 2.0) : 1.0 - r;
        gl_FragColor = vec4(vec3(0.85, 1.0, 0.95) * uDay, a * vK);
      }`,
  }));
  m.frustumCulled = false;
  return m;
}
