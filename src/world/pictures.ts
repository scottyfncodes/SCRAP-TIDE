// The pictures. The reel from THE REGAL on Harbour Street (game/dive.ts) plays at Driftholm from then on: a mainsail
// between two telegraph poles, moored off the end of the pier, where the row of chairs already was (world/firstTower.ts).
//
// What is on is a road. A drive along it, in the colours somebody painted on the film by hand: fields, hedges, a tree.
// Nobody watching has ever seen one. It shows through the sail from the sea side, so you can see it on from your way home.
import * as THREE from 'three';
import { Kit } from './jury';
import { canvasTex, merge, vcMat } from './materials';
import { PIER_DECK_Y } from './decks';
import { WORLD } from '../data/world';

const END = WORLD.harborDock.endZ;
/** where the screen stands, which way it faces (the chairs), and its size */
const AT = { x: -4.6, z: END - 11.5, y: 4.2 }, W = 8, HT = 4.7;
const FACE = Math.atan2(-0.4 - AT.x, END + 1 - AT.z);
export const PROJECTOR = { x: -2.35, z: END + 3.6, r: 0.45 };
/** How it is looked at the first time: over the shoulders of the front row. */
export const PICTURES_SHOT = { x: -2.7, y: 2.1, z: END - 8, dist: 15.5, pitch: 0.19, yaw: Math.PI + 0.25, talk: true }, PICTURES_SHOT_S = 9.5;

export class Pictures {
  root = new THREE.Group();
  /** seconds since the lamp was struck; the film runs round */
  private run = 0;
  private lit = 0;
  private u = { uT: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 }, uCards: { value: null as THREE.Texture | null } };
  private reels: THREE.Mesh[] = [];

  constructor(scene: THREE.Object3D, colliders: { x: number; z: number; r: number }[]) {
    const k = new Kit();
    // the raft it stands on: drums, two poles, a boom, and guys to the corners
    const c = Math.cos(FACE), s = Math.sin(FACE), put = (x: number, y: number, z: number): [number, number, number] => [AT.x + x * c + z * s, y, AT.z - x * s + z * c];
    k.frame.makeRotationY(FACE).setPosition(AT.x, 0, AT.z);
    for (const x of [-3.6, -1.2, 1.2, 3.6]) for (const z of [-0.9, 0.9]) k.cyl(0.42, 0.42, 1.5, [x, 0.05, z], ['#5a9fbf', '#c95f4a', '#d8a94a', '#6e767c'][Math.round(x + 3.6 + z) % 4], [Math.PI / 2, 0, 0], 9);
    for (let i = 0; i < 12; i++) k.box(0.72, 0.1, 3.2, [-4.3 + i * 0.78, 0.5, (i % 3) * 0.06], i % 3 ? '#8a6a4c' : '#a08a68');
    for (const x of [-W / 2 - 0.35, W / 2 + 0.35]) {
      k.beam([x, 0.4, 0], [x * 1.015, 7.5, 0], 0.24, '#6b543a', 7);
      k.box(1, 0.1, 0.12, [x, 7.05, 0], '#6b543a');
      for (const z of [-1.5, 1.5]) k.beam([x, 6.4, 0], [x * 1.02, 0.55, z], 0.035, '#d9c79a', 4);
      for (const q of [-0.36, 0.36]) k.cyl(0.05, 0.07, 0.14, [x + q, 7.16, 0], '#7fc6b4', [0, 0, 0], 6);
    }
    k.beam([-W / 2 - 0.3, AT.y + HT / 2 + 0.2, 0], [W / 2 + 0.3, AT.y + HT / 2 + 0.24, 0], 0.14, '#8a6a4c', 6);
    // laced to the boom and the poles
    for (let i = 0; i < 13; i++) k.beam([-W / 2 + 0.25 + i * 0.625, AT.y + HT / 2 - 0.02, 0], [-W / 2 + 0.4 + i * 0.625, AT.y + HT / 2 + 0.3, 0], 0.03, '#d9c79a');
    for (const x of [-1, 1]) for (let i = 0; i < 6; i++) k.beam([x * (W / 2 - 0.02), AT.y - HT / 2 + 0.3 + i * 0.82, 0], [x * (W / 2 + 0.4), AT.y - HT / 2 + 0.5 + i * 0.82, 0], 0.03, '#d9c79a');
    // the projector, up on fish crates, with a bicycle lamp's worth of vents and two reels
    k.frame.identity();
    const p = PROJECTOR, y = PIER_DECK_Y + 0.1, look = Math.atan2(AT.x - p.x, AT.z - p.z);
    k.frame.makeRotationY(look).setPosition(p.x, y, p.z);
    k.box(0.8, 0.46, 0.7, [0, 0.23, 0], '#a87a4a');
    k.box(0.76, 0.46, 0.66, [0.03, 0.7, 0], '#5a9fbf', [0, 0.1, 0]);
    k.box(0.72, 0.4, 0.62, [0, 1.13, 0], '#8a6a4c', [0, -0.07, 0]);
    k.box(0.42, 0.5, 0.78, [0, 1.6, 0], '#3b4a48');
    k.box(0.34, 0.24, 0.3, [0, 1.95, -0.18], '#6e767c');
    k.cyl(0.1, 0.13, 0.34, [0, 1.62, 0.52], '#c9ced0', [Math.PI / 2, 0, 0], 10);
    for (const [ry, z] of [[2.3, 0.3], [2.02, -0.42]]) k.beam([0.1, 1.75, z * 0.6], [0.24, ry, z], 0.05, '#c9ced0');
    const still = new THREE.Mesh(merge(k.geos), vcMat());
    still.castShadow = true;
    this.root.add(still);
    for (const [ry, z] of [[2.3, 0.3], [2.02, -0.42]]) {
      const r = new Kit();
      r.torus(0.27, 0.035, [0, 0, 0], '#c9ced0', [0, Math.PI / 2, 0], Math.PI * 2, 16);
      r.cyl(0.2, 0.2, 0.05, [0, 0, 0], '#3a2a22', [0, 0, Math.PI / 2], 14);
      for (let i = 0; i < 3; i++) r.box(0.07, 0.5, 0.05, [0, 0, 0], '#c9ced0', [(i * Math.PI) / 3, 0, 0]);
      const m = new THREE.Mesh(merge(r.geos), vcMat());
      const at = new THREE.Vector3(0.26, ry, z).applyMatrix4(k.frame);
      m.position.copy(at);
      m.rotation.set(0, look, 0, 'YXZ');
      this.reels.push(m);
      this.root.add(m);
    }

    // the sail: it bellies, and the film is on it from both sides
    this.u.uCards.value = canvasTex(512, 256, (x) => {
      x.fillStyle = '#000';
      x.fillRect(0, 0, 512, 256);
      x.textAlign = 'center';
      x.fillStyle = '#fff';
      x.font = '700 78px Georgia, "Times New Roman", serif';
      x.fillText('DRY LAND', 256, 84, 440);
      x.fillRect(196, 108, 120, 4);
      x.font = 'italic 700 66px Georgia, "Times New Roman", serif';
      x.fillText('The End', 256, 214);
    });
    const geo = new THREE.PlaneGeometry(W, HT, 14, 9), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i) / (W / 2), b = pos.getY(i) / (HT / 2);
      pos.setZ(i, -(1 - a * a) * (1 - b * b) * 0.42);
      pos.setY(i, pos.getY(i) + (b < 0 ? (1 - a * a) * 0.12 : 0));
    }
    const sail = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: SAIL_VERT, fragmentShader: SAIL_FRAG, side: THREE.DoubleSide }));
    sail.position.set(AT.x, AT.y, AT.z);
    sail.rotation.y = FACE;
    sail.userData.glow = true;
    this.root.add(sail);

    // the beam
    const from = new THREE.Vector3(0, 1.62, 0.7).applyMatrix4(k.frame), tris: number[] = [], far: number[] = [];
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(...put(a * W * 0.49, AT.y + b * HT * 0.49, 0.02)));
    corner.forEach((v, i) => {
      const n = corner[(i + 1) % 4];
      tris.push(...from.toArray(), ...v.toArray(), ...n.toArray());
      far.push(0, 1, 1);
    });
    const cone = new THREE.BufferGeometry();
    cone.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
    cone.setAttribute('aFar', new THREE.Float32BufferAttribute(far, 1));
    const beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beam.userData.glow = true;
    beam.renderOrder = 3;
    this.root.add(beam);
    colliders.push(PROJECTOR);
    this.root.name = 'the_pictures';
    scene.add(this.root);
  }

  /** From the first frame: the lamp is struck, the card comes up. */
  premiere() {
    this.run = 0;
    this.lit = 0;
  }

  update(dt: number, night: number, eye: THREE.Vector3) {
    this.root.visible = Math.hypot(eye.x - AT.x, eye.z - AT.z) < 260;
    if (!this.root.visible) return;
    this.run += dt;
    this.lit += (0.72 + night * 0.4 - this.lit) * (1 - Math.exp(-dt * 0.9));
    this.u.uT.value = this.run;
    this.u.uTime.value = (this.u.uTime.value + dt) % 1000;
    this.u.uLit.value = this.lit;
    this.reels.forEach((r, i) => (r.rotation.x = this.run * (i ? 3.1 : 2.4)));
  }
}

const SAIL_VERT = /* glsl */ `
uniform float uTime; varying vec2 vUv; varying float vD;
void main(){
  vUv = uv;
  vec3 p = position;
  p.z += sin(uTime * 1.3 + p.x * 0.7 + p.y * 0.4) * 0.05 * (1.0 - pow(abs(uv.x * 2.0 - 1.0), 2.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const SAIL_FRAG = /* glsl */ `
uniform float uT; uniform float uLit; uniform sampler2D uCards; varying vec2 vUv; varying float vD;
float h1(float n){ return fract(sin(n * 91.7) * 43758.5); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float hill(float x, float a, float b){ return sin(x * a) * 0.5 + sin(x * a * 2.3 + b) * 0.3; }
// a drive along a road, about the year they stopped making them
vec3 road(vec2 q, float t){
  float bend = sin(t * 0.21) * 0.5, H = 0.52;
  vec3 c = mix(vec3(0.98, 0.86, 0.62), vec3(0.42, 0.66, 0.78), smoothstep(H, 1.05, q.y));
  float cl = sin(q.x * 3.0 + t * 0.03) + sin(q.x * 7.0 - 1.0) * 0.5 + sin(q.y * 14.0) * 0.8;
  c = mix(c, vec3(1.0, 0.95, 0.84), smoothstep(0.9, 1.3, cl) * smoothstep(H + 0.12, H + 0.3, q.y) * 0.8);
  c = mix(c, vec3(1.0, 0.95, 0.75), smoothstep(0.075, 0.06, length(q - vec2(-0.42 - bend * 0.3, 0.74))));
  float far = q.x * 1.0 + bend * 0.7;
  c = mix(c, vec3(0.47, 0.60, 0.50), step(q.y, H + 0.07 + 0.05 * hill(far + 3.0, 2.6, 1.0)));
  c = mix(c, vec3(0.35, 0.55, 0.30), step(q.y, H + 0.025 + 0.035 * hill(far, 4.1, 2.0)));
  float y = H - q.y;
  if (y > 0.0) {
    float z = 0.16 / (y + 0.004), x = (q.x - bend * y * y * 0.0 - bend * exp(-y * 9.0) * 0.55) * z * 3.0;
    float go = z * 1.0 + t * 1.5;
    // wheat one side, green the other, in rows
    vec3 f = x < 0.0 ? mix(vec3(0.86, 0.68, 0.26), vec3(0.95, 0.80, 0.40), step(0.5, fract(x * 1.6))) : mix(vec3(0.30, 0.52, 0.20), vec3(0.42, 0.63, 0.26), step(0.5, fract(x * 1.1)));
    f = mix(f, f * 0.82, step(0.5, fract(go * 0.32)) * 0.6);
    c = mix(f, vec3(0.62, 0.74, 0.46), clamp(z * 0.08 - 0.1, 0.0, 0.6));
    c = mix(c, vec3(0.36, 0.58, 0.22), smoothstep(1.35, 1.2, abs(x)));
    c = mix(c, vec3(0.50, 0.47, 0.45), smoothstep(1.02, 0.98, abs(x)));
    c = mix(c, vec3(0.98, 0.95, 0.85), smoothstep(0.05, 0.04, abs(x)) * step(0.5, fract(go * 0.9)));
    c = mix(c, vec3(0.95, 0.92, 0.82), smoothstep(0.035, 0.02, abs(abs(x) - 0.92)));
  }
  // what goes by: telegraph poles on the left, trees on the right
  for (int i = 0; i < 5; i++) {
    float z = 1.0 - fract(t * 0.16 + float(i) / 5.0); z = 0.32 + z * 7.0;
    float s = 1.0 / z, bx = bend * exp(-(0.16 / z) * 9.0) * 0.55, foot = H - 0.16 / z;
    vec2 a = q - vec2(bx - 0.56 * s, foot);
    float pole = step(abs(a.x), 0.012 * s) * step(0.0, a.y) * step(a.y, 0.5 * s) + step(abs(a.x), 0.07 * s) * step(abs(a.y - 0.44 * s), 0.008 * s);
    c = mix(c, vec3(0.34, 0.25, 0.18), min(pole, 1.0));
    if (i == 1 || i == 3) {
      vec2 b = (q - vec2(bx + 0.85 * s, foot)) / s;
      c = mix(c, vec3(0.38, 0.27, 0.17), step(abs(b.x), 0.03) * step(0.0, b.y) * step(b.y, 0.3));
      float leaf = min(length(b - vec2(0.0, 0.46)) - 0.19, min(length(b - vec2(-0.14, 0.36)) - 0.13, length(b - vec2(0.15, 0.37)) - 0.14));
      c = mix(c, mix(vec3(0.22, 0.45, 0.16), vec3(0.45, 0.66, 0.24), step(0.0, b.y - 0.40 - b.x * 0.4)), step(leaf, 0.0));
    }
  }
  return c;
}
void main(){
  vec2 uv = vUv; if (!gl_FrontFacing) uv.x = uv.x;
  float loop = mod(uT, 34.0), fr = floor(uT * 16.0);
  vec2 weave = vec2(h1(fr) - 0.5, h1(fr + 7.0) - 0.5) * 0.004;
  vec2 f = uv + weave;
  vec2 q = vec2((f.x - 0.5) * 1.7, f.y);
  vec3 c = road(q, loop);
  float title = smoothstep(4.2, 3.4, loop), end = smoothstep(30.0, 31.0, loop);
  float ink = title > 0.0 ? texture2D(uCards, vec2(f.x, 0.52 + f.y * 0.46 )).r * step(0.12, f.y) * step(f.y, 0.98) : texture2D(uCards, vec2(f.x, f.y * 0.46)).r;
  c = mix(c, vec3(0.10, 0.07, 0.05), max(title, end) * 0.86);
  c = mix(c, vec3(0.99, 0.90, 0.70), ink * max(title, end));
  c *= smoothstep(0.0, 0.7, loop) * smoothstep(34.0, 33.3, loop);
  // the print has been under the sea for fifty years
  float g = h2(floor(f * vec2(150.0, 88.0)) + fr) - 0.5;
  c += g * 0.09;
  c *= 0.92 + 0.08 * h1(fr + 3.0);
  c += vec3(0.7, 0.62, 0.5) * step(0.997, h1(floor(f.x * 190.0) + floor(uT * 3.0) * 13.0)) * 0.35;
  c = mix(c, c * vec3(1.06, 0.97, 0.80), 0.6);
  vec2 e = min(uv, 1.0 - uv) * vec2(1.7, 1.0);
  float edge = smoothstep(0.03, 0.075, min(e.x, e.y));
  // canvas: seams, patches, and the light going through it
  float seam = smoothstep(0.012, 0.004, abs(fract(uv.x * 4.0 + 0.5) - 0.5) / 4.0);
  vec3 cloth = vec3(0.66, 0.61, 0.50) * mix(0.62, 0.24, clamp((uLit - 0.72) * 2.5, 0.0, 1.0));
  float patchy = step(abs(uv.x - 0.19), 0.055) * step(abs(uv.y - 0.27), 0.08) + step(abs(uv.x - 0.83), 0.04) * step(abs(uv.y - 0.66), 0.1);
  c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 1.35));
  vec3 col = mix(cloth, c * c * (0.6 + c * 0.4) * uLit * 1.45 + cloth * 0.08, edge * (1.0 - seam * 0.16) * (1.0 - patchy * 0.13));
  if (!gl_FrontFacing) col = mix(cloth, col, 0.75) * vec3(1.0, 0.95, 0.86);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
const BEAM_VERT = /* glsl */ `attribute float aFar; varying float vF; void main(){ vF = aFar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BEAM_FRAG = /* glsl */ `
uniform float uT; uniform float uLit; varying float vF;
void main(){ float fl = 0.85 + 0.15 * fract(sin(floor(uT * 16.0) * 91.7) * 43758.5); gl_FragColor = vec4(vec3(1.0, 0.92, 0.72) * (0.11 * (1.0 - vF) * (1.0 - vF) + 0.018) * uLit * fl, 1.0); }`;
