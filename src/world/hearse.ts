// The Sunday Best: Captain Sunday's ship (game/hunt.ts). A hearse, welded to a hull.
//
// It is Rustfang's construction (world/jury.ts: "take it, weld teeth on it"), but somebody polishes this one. What you see
// of it, in the order you see it: one headlamp in the haze (the other one is strapped to its captain's face), a chrome grille
// with too many teeth, a bell on a gallows that tolls whenever the sea rolls her, and, once she is alongside, the
// name-boards off every boat he ever took, screwed along both flanks.
// Built when a hunt starts and disposed of when it is over: hull, lights and boards are one draw call each.
import * as THREE from 'three';
import { merge, vcMat } from './materials';
import { glowMat, characterModel, RAIDER_FILE } from './assets';
import { hullGeo, Kit, RUSTFANG } from './jury';
import { PLASTIC_ACCENTS as ACC } from './style';
import { Person } from '../player/person';

export const SUNDAY_FILE = 'tb_cast_sunday';
/** her size on the water (m), and where things are aboard (bow = +z) */
export const HEARSE = { length: 14, beam: 3.7, lamp: [-0.86, 1.72, 4.98], gun: [0, 1.95, 3.55], muzzle: [0, 0.72, 1.4], roof: [0, 3.12, -0.7], bell: [0, 4.5, -5.35], pipe: [1.05, 3.1, 1.6] } as const;

/** Boats he has already been to see. */
export const NAMES = ['SECOND WIND', 'DUNWORKIN', 'PATIENCE', 'TUESDAY', 'THE MRS', 'NO REFUNDS', 'AUNT PEG', 'LITTLE TERN', 'COD HELP US', 'MARGARET II'] as const;

const BEAM = 46;
const BLACK = '#33363d', GLOSS = '#454a53', GLASS = '#5b6f76', CHROME = '#bfc6c9';

function hull() {
  const k = new Kit();
  k.add(hullGeo(13, 3.5, 1.7), BLACK, [0, 0.1, 0]);
  k.add(hullGeo(12.7, 3.62, 0.2), ACC.buoyRed, [0, 0.62, 0.05]); // a coachline, ruled
  k.box(3.0, 0.1, 9.6, [0, 0.98, -1.0], '#4d4438');
  // the ram: rails off a motorway, welded to a point
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) k.beam([s * 1.45, 0.25 + i * 0.4, 4.3], [s * 0.05, 0.5 + i * 0.42, 7.2], 0.17, i === 1 ? CHROME : RUSTFANG.steel);
  k.beam([0, 0.1, 6.9], [0, 1.75, 7.35], 0.22, RUSTFANG.plate[2]);

  // the car. Long bonnet, longer roof, room for one lying down
  k.box(2.45, 0.62, 9.6, [0, 1.32, -0.25], BLACK);
  k.box(2.16, 0.5, 3.2, [0, 1.76, 3.05], GLOSS, [0.05, 0, 0]);
  k.box(0.1, 0.07, 3.1, [0, 2.04, 3.02], CHROME, [0.05, 0, 0]);
  k.box(2.3, 0.5, 6.1, [0, 1.8, -1.75], BLACK);
  k.box(1.98, 0.8, 5.5, [0, 2.42, -1.85], GLASS);
  k.box(2.0, 0.95, 0.08, [0, 2.36, 1.12], '#7d949b', [-0.5, 0, 0]); // windscreen
  k.box(2.24, 0.17, 5.9, [0, 2.92, -1.95], GLOSS);
  for (const s of [1, -1]) {
    for (const z of [0.82, -0.75, -2.4, -4.55]) k.box(0.1, 0.86, z === -4.55 ? 0.5 : 0.17, [s * 0.99, 2.42, z], BLACK, [z > 0.5 ? -0.42 : 0, 0, 0]);
    // the curtains are drawn, and somebody has tied them back
    for (const z of [0.05, -1.55, -3.45]) {
      k.box(0.05, 0.2, 1.3, [s * 1.0, 2.75, z], ACC.buoyRed);
      for (const e of [-0.56, 0.56]) k.box(0.05, 0.62, 0.2, [s * 1.0, 2.44, z + e], '#8e2f2b', [e * 0.35, 0, 0]);
    }
    k.torus(0.32, 0.04, [s * 1.06, 2.5, -4.42], CHROME, [0, Math.PI / 2, 0.7], Math.PI * 1.15, 12); // the landau bar
    // fins
    const fin = new THREE.Shape([[0, 0], [2.7, 0], [2.95, 1.25], [2.5, 1.05], [1.5, 0.42], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y)));
    k.add(new THREE.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: false }).rotateY(Math.PI / 2), GLOSS, [s * 1.14 - 0.07, 1.98, -2.3]);
    k.glow(new THREE.ConeGeometry(0.11, 0.42, 8), '#ff5a3c', [s * 1.14, 2.72, -5.12], [-Math.PI / 2, 0, 0]);
    // three pipes a side, straight up out of the bonnet
    for (let i = 0; i < 3; i++) {
      const z = 2.2 + i * 0.62, x = s * (0.92 + 0.1 * i);
      k.beam([s * 0.7, 1.75, z], [x, 2.0, z - 0.05], 0.17, CHROME, 7);
      k.beam([x, 1.96, z - 0.05], [x + s * 0.14, 2.98 - i * 0.24, z - 0.62], 0.19, i === 1 ? RUSTFANG.plate[1] : CHROME, 8);
      k.cyl(0.13, 0.11, 0.16, [x + s * 0.145, 3.02 - i * 0.24, z - 0.65], RUSTFANG.soot, [-0.5, 0, 0], 8);
    }
    for (const [i, z] of [2.6, -0.6, -3.6].entries()) k.torus(0.36, 0.13, [s * 1.82, 0.42, z - (s > 0 ? 0.5 : 0) * (i % 2)], RUSTFANG.rubber, [0, Math.PI / 2, 0], Math.PI * 2, 12);
    for (const y of [1.45, 2.28]) k.beam([s * 1.26, y, 0.95], [s * 1.26, y, -4.75], 0.06, CHROME); // the rack
    // the gallery on the roof, with a brass rail to hold on to
    k.beam([s * 1.02, 3.42, 0.5], [s * 1.02, 3.42, -2.6], 0.05, '#b8924a', 6);
    for (const z of [0.5, -1.05, -2.6]) k.beam([s * 1.02, 2.98, z], [s * 1.02, 3.42, z], 0.05, '#b8924a', 6);
  }
  // the grille. Nobody needs that many teeth
  k.box(2.06, 1.0, 0.16, [0, 1.62, 4.66], '#25272c');
  k.box(2.2, 0.13, 0.26, [0, 2.12, 4.7], CHROME);
  k.box(2.2, 0.16, 0.3, [0, 1.1, 4.74], CHROME);
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.125, L = 0.98 + 0.14 * Math.cos((i - 4) * 0.5);
    k.add(new THREE.CylinderGeometry(0.052, 0.014, L, 5), CHROME, [x, 2.08 - L / 2, 4.84]);
  }
  // one lamp lit, and one socket with the wires hanging out of it
  const [lx, ly, lz] = HEARSE.lamp;
  k.cyl(0.4, 0.3, 0.42, [lx, ly, lz - 0.2], CHROME, [Math.PI / 2, 0, 0], 16);
  k.glow(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 16), '#fff0b8', [lx, ly, lz + 0.03], [Math.PI / 2, 0, 0]);
  k.torus(0.35, 0.06, [-lx, ly, lz - 0.05], CHROME, [0, 0, 0], Math.PI * 2, 14);
  k.cyl(0.32, 0.32, 0.1, [-lx, ly, lz - 0.18], RUSTFANG.soot, [Math.PI / 2, 0, 0], 14);
  k.beam([-lx - 0.05, ly - 0.05, lz - 0.05], [-lx - 0.16, ly - 0.62, lz + 0.12], 0.035, ACC.buoyRed);
  k.beam([-lx + 0.08, ly - 0.08, lz - 0.05], [-lx + 0.04, ly - 0.5, lz + 0.14], 0.035, '#b8924a');
  // the gallows and its crown
  for (const s of [1, -1]) k.beam([s * 1.15, 0.9, -5.1], [s * 0.62, 5.0, -5.35], 0.18, RUSTFANG.plate[2]);
  k.beam([-0.95, 4.98, -5.35], [0.95, 4.98, -5.35], 0.2, RUSTFANG.plate[2]);
  k.beam([-0.9, 3.6, -5.27], [-0.1, 4.9, -5.35], 0.1, RUSTFANG.plate[3]);
  // the wreath: a tyre, and plastic flowers that have outlasted everybody
  k.torus(0.5, 0.17, [0, 3.62, -3.9], RUSTFANG.rubber, [-0.3, 0, 0], Math.PI * 2, 16);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, y = Math.sin(a) * 0.5;
    k.add(new THREE.IcosahedronGeometry(0.17, 0), [ACC.bleachWhite, ACC.buoyRed, ACC.laundryPink][i % 3], [Math.cos(a) * 0.5, 3.62 + y * 0.955 + 0.04, -3.9 - y * 0.295 + 0.15]);
  }
  // two tug engines on the transom
  for (const s of [1, -1]) {
    k.box(0.95, 1.15, 1.0, [s * 0.78, 1.3, -6.75], BLACK, [0.12, 0, 0]);
    k.box(1.0, 0.18, 1.05, [s * 0.78, 1.86, -6.82], ACC.buoyRed, [0.12, 0, 0]);
    k.box(0.24, 1.7, 0.32, [s * 0.78, 0.1, -7.0], RUSTFANG.plate[2]);
  }
  return k;
}

/** The gun on the bonnet, about its own pivot: a drum of chain, and a stop sign to stand behind. */
function mount() {
  const k = new Kit();
  k.cyl(0.13, 0.22, 0.62, [0, 0.31, 0], RUSTFANG.plate[2]);
  k.cyl(0.1, 0.13, 1.8, [0, 0.72, 0.42], RUSTFANG.steel, [Math.PI / 2, 0, 0], 9);
  k.cyl(0.15, 0.15, 0.2, [0, 0.72, 1.24], RUSTFANG.plate[1], [Math.PI / 2, 0, 0], 9);
  k.cyl(0.27, 0.27, 0.4, [0.34, 0.45, -0.1], RUSTFANG.plate[1], [0, 0, Math.PI / 2], 12);
  k.cyl(0.52, 0.52, 0.05, [0, 0.78, 0.1], ACC.buoyRed, [Math.PI / 2, Math.PI / 8, 0], 8);
  k.cyl(0.44, 0.44, 0.03, [0, 0.78, 0.14], ACC.bleachWhite, [Math.PI / 2, Math.PI / 8, 0], 8);
  k.cyl(0.4, 0.4, 0.03, [0, 0.78, 0.155], ACC.buoyRed, [Math.PI / 2, Math.PI / 8, 0], 8);
  return new THREE.Mesh(merge(k.geos), vcMat({ accent: true, weather: 0.5 }));
}

const BOARD_PAINT: [string, string][] = [['#d9d2bf', '#1f2a30'], ['#7fa3ad', '#f1ead8'], ['#a5473a', '#efe4cb'], ['#c9ab64', '#2b231c'], ['#5b6a55', '#e9dfc6'], ['#e3d3b0', '#7e2f28'], ['#3f5561', '#e6dcc2']];

/** His collection. `yours`: the name he took off your own transom, in the best place. */
function boards(yours: string | null) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 200;
  const x = c.getContext('2d')!;
  const list = [...NAMES.slice(0, yours ? 9 : 10)];
  const all: { n: string; mine?: boolean }[] = list.map((n) => ({ n }));
  if (yours) all.splice(2, 0, { n: yours.toUpperCase(), mine: true });
  let i = 0;
  for (let row = 0; row < 2; row++) for (let col = 0; col < 5; col++, i++) {
    const b = all[i], [bg, ink] = b.mine ? ['#f2ecda', '#1a1a17'] : BOARD_PAINT[(i * 3) % BOARD_PAINT.length];
    x.save();
    x.translate(102 + col * 204 + (row ? 8 : -6), 50 + row * 98);
    x.rotate(((i * 37) % 7 - 3) * 0.012);
    x.fillStyle = bg;
    x.fillRect(-98, -39, 196, 78);
    x.fillStyle = 'rgba(40,24,14,.24)';
    x.fillRect(-98, 24 - (i % 3) * 5, 196, 15 + (i % 3) * 5);
    x.fillStyle = ink;
    x.font = '900 38px "Saira Stencil One", Impact, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(b.n, 0, 2, 178);
    for (const s of [-1, 1]) {
      x.beginPath();
      x.arc(s * 88, -29, 4, 0, 7);
      x.fill();
    }
    x.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const L = new THREE.PlaneGeometry(5.7, 1.12).rotateY(Math.PI / 2).translate(1.32, 1.87, -1.9), R = new THREE.PlaneGeometry(5.7, 1.12).rotateY(-Math.PI / 2).translate(-1.32, 1.87, -1.9);
  const geo = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'uv'] as const) {
    const a = L.attributes[n], b = R.attributes[n];
    geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array([...a.array, ...b.array]), a.itemSize));
  }
  geo.setIndex([...L.index!.array, ...Array.from(R.index!.array, (v) => v + 4)]);
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12 }));
}

/** The iron: a rebar shaft, a head cut from a road sign, and his red rag. (One like it stays in your transom: shipModel.ts) */
export function ironGeo() {
  const k = new Kit();
  k.cyl(0.055, 0.055, 1.9, [0, 0, -0.2], RUSTFANG.steel, [Math.PI / 2, 0, 0], 6);
  k.add(new THREE.ConeGeometry(0.2, 0.55, 4), '#c9c2ae', [0, 0, 0.98], [Math.PI / 2, 0, 0]);
  for (const s of [1, -1]) k.beam([0, 0, 0.8], [s * 0.26, 0, 0.42], 0.05, RUSTFANG.steel);
  k.torus(0.13, 0.03, [0, 0, -1.2], RUSTFANG.steel, [0, 0, 0], Math.PI * 2, 10);
  k.box(0.04, 0.3, 0.5, [0, -0.2, -0.9], '#b3352b', [0.3, 0.2, 0.15]);
  return merge(k.geos);
}

/** Light falling away from the lamp: bright at the glass, soft at the edges, nothing at the far end. */
function beam() {
  const g = new THREE.CylinderGeometry(5.6, 0.28, BEAM, 28, 1, true).translate(0, BEAM / 2, 0).rotateX(Math.PI / 2 + 0.05);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 }, uL: { value: BEAM } },
    vertexShader: 'varying vec3 vN, vV; varying float vZ; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -p.xyz; vZ = position.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float uK, uL; varying vec3 vN, vV; varying float vZ; void main(){ float e = abs(dot(normalize(vN), normalize(vV))); float f = 1. - clamp(vZ / uL, 0., 1.); gl_FragColor = vec4(vec3(1., .9, .66) * uK * e * e * f * f * .42, 1.); }',
  }));
}
function halo() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,250,224,1)');
  g.addColorStop(0.09, 'rgba(255,240,190,.95)');
  g.addColorStop(0.24, 'rgba(255,214,130,.34)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true }));
}

export class SundayBest {
  readonly obj = new THREE.Group();
  sunday: Person | null = null;
  gunner: Person | null = null;
  /** 0 out, 1 lit */
  lit = 1;
  /** the gun and the raider behind it turn together */
  readonly mount = new THREE.Group();
  private bell: THREE.Mesh;
  private swing = 0;
  private swingV = 0;
  private side = 1;
  private beam = beam();
  private halo = halo();
  private flames: THREE.InstancedMesh;
  private t = 0;
  private v = new THREE.Vector3();
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();

  /** `tolls` when the clapper strikes, however she is rolling. */
  constructor(yours: string | null, private tolls: () => void) {
    const k = hull(), body = new THREE.Mesh(merge(k.geos), vcMat({ accent: true, side: THREE.DoubleSide, weather: 0.5 }));
    body.castShadow = true;
    const brass = new Kit();
    brass.add(new THREE.LatheGeometry([[0.02, 0], [0.2, -0.04], [0.29, -0.2], [0.34, -0.55], [0.48, -0.86], [0.52, -0.95], [0.45, -0.95], [0.02, -0.8]].map(([r, y]) => new THREE.Vector2(r, y)), 16), '#a9853c', [0, 0, 0]);
    brass.cyl(0.05, 0.05, 0.4, [0, -0.9, 0], RUSTFANG.soot);
    brass.add(new THREE.IcosahedronGeometry(0.11, 0), RUSTFANG.soot, [0, -1.12, 0]);
    this.bell = new THREE.Mesh(merge(brass.geos), vcMat({ side: THREE.DoubleSide }));
    this.bell.position.set(...HEARSE.bell);
    this.beam.position.set(...HEARSE.lamp);
    this.halo.position.set(HEARSE.lamp[0], HEARSE.lamp[1], HEARSE.lamp[2] + 0.2);
    this.beam.renderOrder = this.halo.renderOrder = 4;
    this.flames = new THREE.InstancedMesh(new THREE.ConeGeometry(0.13, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#ffb35a', toneMapped: false, transparent: true, opacity: 0.9 }), 6);
    this.flames.frustumCulled = false;
    this.mount.position.set(...HEARSE.gun);
    this.mount.add(mount());
    this.obj.add(this.mount, body, new THREE.Mesh(merge(k.glows), glowMat()), boards(yours), this.bell, this.beam, this.halo, this.flames);
    this.obj.name = 'sundayBest';
    this.board();
  }

  /** Him, and the raider on his gun, once they have streamed in. */
  board() {
    if (!this.sunday) {
      const c = characterModel(SUNDAY_FILE);
      if (c) {
        this.sunday = new Person(c, 0.2);
        c.root.scale.setScalar(1.35); // (as with the Queen: as big as he is in the stories)
        c.root.position.set(...HEARSE.roof);
        this.obj.add(c.root);
      }
    }
    if (!this.gunner) {
      const c = characterModel(RAIDER_FILE);
      if (c) {
        this.gunner = new Person(c, 0.7);
        c.root.position.set(0.05, 0.02, -0.92);
        this.mount.add(c.root);
      }
    }
  }

  /** A point aboard, in the world. */
  at(p: readonly [number, number, number], out: THREE.Vector3) {
    return this.obj.localToWorld(out.set(...p));
  }

  /** Where the iron leaves the gun (world). */
  muzzle(out: THREE.Vector3) {
    return this.mount.localToWorld(out.set(...HEARSE.muzzle));
  }

  /** `roll`: how hard the sea is throwing her about; `revs` 0..1; `prey`: who they are looking at; `eye`: the camera. */
  update(dt: number, roll: number, revs: number, prey: THREE.Vector3 | null, eye: THREE.Vector3) {
    this.t += dt;
    // the bell swings with her, and strikes at the end of each swing
    this.swingV += (-this.swing * 5.2 - this.swingV * 0.35 + roll * 6 + Math.sin(this.t * 2.2) * 1.5) * dt;
    this.swing = THREE.MathUtils.clamp(this.swing + this.swingV * dt, -0.7, 0.7);
    this.bell.rotation.z = this.swing;
    if (this.swing * this.side > 0.2 && this.swingV * this.side < 0) {
      this.side = -this.side;
      if (this.side > 0) this.tolls();
    }
    const d = this.halo.getWorldPosition(this.v).distanceTo(eye);
    // head-on it glares; from behind there is only the glow on the haze
    const look = this.v.copy(eye).sub(this.halo.getWorldPosition(new THREE.Vector3())).normalize().dot(new THREE.Vector3(0, 0, 1).transformDirection(this.obj.matrixWorld));
    const glare = THREE.MathUtils.smoothstep(look, -0.15, 0.75);
    this.halo.scale.setScalar(Math.max(0.01, (2.2 + d * 0.075) * (0.25 + glare) * this.lit));
    this.halo.visible = this.lit > 0.02;
    (this.beam.material as THREE.ShaderMaterial).uniforms.uK.value = this.lit;
    this.beam.visible = this.lit > 0.02;
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1, n = i >> 1, z = 2.2 + n * 0.62, x = s * (0.92 + 0.1 * n);
      const f = Math.max(0, revs - 0.45) * 1.6 * (0.5 + 0.5 * Math.abs(Math.sin(this.t * 31 + i * 2.4)));
      this.m.compose(this.v.set(x + s * 0.15, 3.08 - n * 0.24, z - 0.68), this.q.setFromAxisAngle(this.s.set(1, 0, 0), -0.85), this.s.set(0.6 + f * 0.5, Math.max(0.001, f), 0.6 + f * 0.5));
      this.flames.setMatrixAt(i, this.m);
    }
    this.flames.instanceMatrix.needsUpdate = true;
    this.flames.visible = revs > 0.45;
    const turn = (o: THREE.Object3D, rate: number) => {
      const to = this.obj.worldToLocal(this.v.copy(prey!)).sub(o.position), dy = Math.atan2(to.x, to.z) - o.rotation.y;
      o.rotation.y += Math.atan2(Math.sin(dy), Math.cos(dy)) * Math.min(1, dt * rate);
    };
    if (prey) turn(this.mount, 5);
    if (prey && this.sunday) turn(this.sunday.c.root, 2.6);
    for (const p of [this.sunday, this.gunner]) p?.update(dt, prey && d < 130 ? { look: prey, stand: false } : null);
  }

  dispose() {
    this.obj.removeFromParent();
    this.obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if ((m as THREE.SkinnedMesh).isSkinnedMesh) return (m as THREE.SkinnedMesh).skeleton.dispose();
      if (!m.isMesh && !(o as THREE.Sprite).isSprite) return;
      if (m.isMesh) m.geometry.dispose();
      const mat = m.material as THREE.MeshBasicMaterial;
      if (mat !== glowMat() && (mat.map || m === this.beam || m === this.flames)) {
        mat.map?.dispose();
        mat.dispose();
      }
    });
    this.flames.dispose();
  }
}
