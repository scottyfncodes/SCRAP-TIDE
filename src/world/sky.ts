// Sky for the Drowned World: day/night dome with a sun smeared by haze, moon and stars; a low, heavy cloud
// ceiling tinted by the hour; dark storm decks riding the storm cells; the Stormwall ring on the horizon;
// rain, lightning bolts, scavenger birds, and a ruined horizon: drowned skylines, gantry cranes, rig legs,
// listing hulls and smokestacks, with gas flares still burning out there.
import * as THREE from 'three';
import { RNG } from '../core/noise';
import { WORLD } from '../data/world';
import { SUMMIT } from '../data/summit';
import type { Atmosphere } from './atmosphere';
import { model } from './assets';
import { BANK_REPEAT, BANK_TOP, cloudBank, noiseTexture } from './skyTex';
import { RUINS_VERT, RUINS_FRAG, ruinedHorizon } from './ruins';
import { stormCell, stormWall, type Weather } from './stormClouds';

export const SUN_DIR = new THREE.Vector3(0.55, 0.62, -0.42).normalize();

const domeVert = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const domeFrag = `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun; uniform vec3 uSunColor; uniform float uNight; uniform float uStorm; uniform float uTime; uniform float uFlash;
uniform sampler2D uNoise; uniform sampler2D uBank;
varying vec3 vDir;
float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  float day = 1.0 - uNight, clear = 1.0 - uStorm;
  vec3 c = mix(uHorizon, uTop, pow(smoothstep(-0.02, 0.62, h), 0.62));
  float s = max(dot(d, uSun), 0.0);
  vec2 flat2 = normalize(d.xz + 1e-5);
  float toSun = dot(flat2, normalize(uSun.xz + 1e-5)) * 0.5 + 0.5;
  // the air itself is lit: warm and bright on the sun's side of the horizon, cooler and deeper opposite
  float low = 1.0 - smoothstep(0.0, 0.42, h);
  c = mix(c, c * mix(vec3(0.80, 0.90, 1.04), vec3(1.10, 1.03, 0.94), toSun), low * day * clear);
  c += uSunColor * (pow(s, 7.0) * 0.20 + pow(s, 48.0) * 0.34) * mix(1.0, 0.22, uNight) * clear;
  // stars
  if (h > 0.02) {
    vec3 q = d * 150.0, g = floor(q);
    float st = hash(g), tw = 0.65 + 0.35 * sin(uTime * (1.5 + st * 3.0) + st * 90.0);
    float dot2 = smoothstep(0.34, 0.05, length(fract(q) - 0.5 - (vec3(hash(g + 3.1), hash(g + 5.7), hash(g + 9.2)) - 0.5) * 0.4));
    vec3 band = d - vec3(0.42, 0.30, 0.86) * dot(d, vec3(0.42, 0.30, 0.86));
    float river = pow(max(0.0, length(band)), 14.0) * (0.35 + 0.65 * textureLod(uNoise, d.xz * 0.9 + d.y * 0.4, 0.0).g);
    float seen = smoothstep(0.03, 0.4, h) * uNight * clear;
    c += (step(0.972 - river * 0.03, st) * dot2 * tw * mix(vec3(1.0, 0.86, 0.7), vec3(0.75, 0.88, 1.0), fract(st * 57.0)) * 0.95 + vec3(0.05, 0.085, 0.11) * river) * seen;
  }
  // the sun's disc by day, the moon's by night (a cool face with its seas)
  float disc = smoothstep(0.99885, 0.99915, s);
  vec3 face = mix(vec3(1.5, 1.38, 1.1), vec3(0.86, 0.93, 0.98) * (0.72 + 0.4 * textureLod(uNoise, (d.xz - uSun.xz) * 7.0 + 0.37, 0.0).g), uNight);
  c = mix(c, face, disc * (1.0 - uStorm * 0.95));

  // ── cloud ──
  vec3 lit = mix(uSunColor, vec3(1.0, 0.98, 0.94), 0.35) * mix(0.98, 0.20, uNight) * (1.0 - uStorm * 0.62) + uFlash * 0.4;
  vec3 shade = mix(uHorizon, uTop, 0.42) * mix(vec3(0.86, 0.88, 0.94), vec3(0.75), uNight);
  float glow = pow(s, 5.0) * day * clear;
  // high, thin cloud combed out by the wind
  if (h > 0.05) {
    vec2 uv = d.xz / (h + 0.16);
    vec2 w = vec2(uTime * 0.0022, uTime * 0.0008);
    vec2 comb = mat2(0.94, 0.34, -0.34, 0.94) * uv;
    float n1 = texture2D(uNoise, comb * vec2(0.055, 0.17) + w).g;
    float n2 = texture2D(uNoise, comb * vec2(0.21, 0.40) + w * 1.7 + n1 * 0.10).g;
    float veil = smoothstep(0.50, 1.02, n1 * 0.72 + n2 * 0.46) * smoothstep(0.06, 0.34, h);
    c = mix(c, mix(shade, lit, 0.72 + glow * 0.28), veil * 0.62 * clear);
    // the storm's ceiling: heavy rolls with light leaking between them
    if (uStorm > 0.0) {
      float r1 = texture2D(uNoise, uv * 0.10 + w * 5.0).g;
      float r2 = texture2D(uNoise, uv * 0.27 - w * 6.0 + r1 * 0.16).g;
      float roll = smoothstep(0.22, 0.86, r1 * 0.62 + r2 * 0.42);
      c = mix(c, mix(uTop * 0.62, uHorizon * 1.12, roll) + uFlash * roll * 0.35, uStorm * smoothstep(0.02, 0.3, h) * 0.92);
    }
  }
  // cumulus standing on the horizon (skyTex.ts cloudBank): shape is baked, light is live
  float el = atan(d.y, length(d.xz)) / ${BANK_TOP.toFixed(3)};
  if (el > 0.0 && el < 1.0) {
    vec2 uv = vec2(atan(d.z, d.x) * ${(BANK_REPEAT / (Math.PI * 2)).toFixed(6)} + uTime * 0.00035, el);
    // explicit gradients: the azimuth jumps from one end of the strip to the other behind the seam
    vec2 px = vec2(dFdx(d.x) * d.z - dFdx(d.z) * d.x, dFdy(d.x) * d.z - dFdy(d.z) * d.x) * ${(BANK_REPEAT / (Math.PI * 2)).toFixed(6)};
    vec4 b = textureGrad(uBank, uv, vec2(px.x, dFdx(el)), vec2(px.y, dFdy(el)));
    if (b.a > 0.004) {
      vec2 nn = b.rg * 2.0 - 1.0;
      vec3 n = vec3(nn, sqrt(max(0.05, 1.0 - dot(nn, nn))));
      vec3 L = vec3(dot(uSun, vec3(-flat2.y, 0.0, flat2.x)), uSun.y, -dot(uSun, vec3(flat2.x, 0.0, flat2.y)));
      float ndl = dot(n, normalize(L + vec3(0.0, 0.25, 0.12))) + (texture2D(uNoise, uv * vec2(9.0, 2.6)).g - 0.5) * 0.34;
      // two soft steps of light, the way the rest of the world is lit
      float k = smoothstep(-0.35, 0.25, ndl) * 0.55 + smoothstep(0.2, 0.75, ndl) * 0.45;
      k *= 0.42 + 0.58 * smoothstep(0.0, 0.55, b.b);
      vec3 cc = mix(shade, lit, k);
      // backlit: the edges burn and the thin parts glow
      cc += uSunColor * pow(1.0 - n.z, 2.0) * glow * 0.75 * (1.0 - uNight);
      cc += uFlash * 0.25;
      // far cloud sinks into the haze it stands in
      float haze = 1.0 - smoothstep(0.02, 0.36, el);
      cc = mix(cc, uHorizon * (1.0 + glow * 0.2), haze * 0.72);
      c = mix(c, cc, b.a * mix(1.0, 0.55, uNight) * (1.0 - uStorm * 0.85) * smoothstep(0.0, 0.05, el));
    }
  }
  // the sea's breath: a thin bright band where sky meets water
  c = mix(c, uHorizon * mix(1.0, 1.07, toSun * day), (1.0 - smoothstep(0.0, 0.075, h)) * 0.72);
  // a hair of dither, so the long gradients never band
  c += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) * 0.004;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/**
 * D10 B2 item 3 (src/world/renderOpt.ts, docs/perf/D10.md §17): the dome without the star field's work while the
 * shipped shader multiplies it by zero: seen = ... * uNight * (1 - uStorm) is exactly 0 by day (night is clamped to 0)
 * and at uStorm = 1, so the stars add vec3(0). The test reads two uniforms: every pixel of the draw takes the same
 * branch. Derived from the shipped `domeFrag` (the A/B control, untouched); the edit must apply exactly once.
 */
export function leanDomeFrag(src: string): string {
  const open = '  if (h > 0.02) {\n';
  if (src.split(open).length !== 2) throw new Error('leanDomeFrag: the shipped sky shader changed');
  return src.replace(open, '  if (h > 0.02 && uNight != 0.0 && uStorm != 1.0) {\n');
}
export const DOME_FRAG = domeFrag;

/** the ruined horizon draws after the dome (-10) and before every cloud in front of it (the Stormwall is -1) */
export const SKYLINE_ORDER = -2;

export class Sky {
  group = new THREE.Group();
  private dome: THREE.Mesh;
  private domeU: Record<string, THREE.IUniform>;
  /** one per roaming storm cell (the perf diagnostic hides them by this name) */
  private stormDecks: THREE.Mesh[] = [];
  private wallMat: THREE.ShaderMaterial;
  private weather: Weather;
  private skylineU: Record<string, THREE.IUniform>;
  private rain: THREE.LineSegments;
  private rainMat: THREE.LineBasicMaterial;
  private bolt: THREE.Mesh;
  private boltLife = 0;
  private flares: THREE.Sprite[] = [];
  private flarePos: THREE.Vector3[] = [];
  private gulls: { m: THREE.Group; r: number; c: THREE.Vector3; sp: number; ph: number; wingL: THREE.Object3D; wingR: THREE.Object3D }[] = [];

  constructor(scene: THREE.Scene, private atmo: Atmosphere) {
    this.domeU = {
      uTop: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector3() },
      uSunColor: { value: new THREE.Color() },
      uNight: { value: 0 },
      uStorm: { value: 0 },
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uNoise: { value: noiseTexture() },
      uBank: { value: cloudBank() },
    };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(3200, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.domeU, vertexShader: domeVert, fragmentShader: domeFrag }));
    this.domeShipped = this.dome.material as THREE.ShaderMaterial;
    this.dome.renderOrder = -10;
    this.group.add(this.dome);

    const rng = new RNG(99);
    // the storm cells and the Stormwall (stormClouds.ts) share one set of weather uniforms
    this.weather = {
      uTime: { value: 0 }, uNoise: { value: noiseTexture() }, uDark: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uFlash: { value: 0 },
      uFogColor: { value: new THREE.Color() }, uFogNear: { value: 200 }, uFogFar: { value: 900 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    };
    for (let i = 0; i < atmo.storms.length; i++) {
      const m = stormCell(this.weather, i);
      this.stormDecks.push(m);
      this.group.add(m);
    }
    const wall = stormWall(this.weather, WORLD.shallowsCenter, WORLD.stormRadius, SUMMIT);
    this.wallMat = wall.material as THREE.ShaderMaterial;
    scene.add(wall);

    // the ruined horizon (ruins.ts): drowned skylines, a fallen bridge, rigs, cranes and stacks standing in the haze
    const ruins = ruinedHorizon(rng);
    this.flarePos = ruins.flares;
    this.skylineU = { uHorizon: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uSunColor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uNight: { value: 0 }, uStorm: { value: 0 } };
    const skyline = new THREE.Mesh(ruins.geo, new THREE.ShaderMaterial({ uniforms: this.skylineU, vertexShader: RUINS_VERT, fragmentShader: RUINS_FRAG, fog: false, transparent: true, side: THREE.DoubleSide }));
    // farther off than any weather, so drawn before it: the storm cells and the Stormwall veil the old cities. (Drawn after,
    // haze-coloured towers stood in front of dark cloud as near-white cutouts.)
    skyline.renderOrder = SKYLINE_ORDER;
    this.group.add(skyline);
    // gas flares: unlit sprites that flicker on the horizon, brightest at night
    const flareTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d')!;
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,230,170,1)');
      gr.addColorStop(0.25, 'rgba(255,140,50,0.85)');
      gr.addColorStop(1, 'rgba(200,60,10,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    for (const p of this.flarePos) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareTex, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff }));
      sp.position.copy(p);
      sp.scale.set(38, 60, 1);
      sp.renderOrder = SKYLINE_ORDER + 0.5;
      this.flares.push(sp);
      this.group.add(sp);
    }

    // rain: streaks in a box that follows the camera
    const rp = new Float32Array(1400 * 6);
    for (let i = 0; i < 1400; i++) {
      const x = rng.range(-45, 45), y = rng.range(0, 40), z = rng.range(-45, 45);
      rp.set([x, y, z, x + 0.15, y - 1.6, z + 0.1], i * 6);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rainMat = new THREE.LineBasicMaterial({ color: 0xbfd2e2, transparent: true, opacity: 0, depthWrite: false });
    this.rain = new THREE.LineSegments(rg, this.rainMat);
    this.rain.frustumCulled = false;
    scene.add(this.rain);

    // lightning bolt (re-shaped on every strike)
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0, fog: false, side: THREE.DoubleSide }));
    this.bolt.frustumCulled = false;
    scene.add(this.bolt);

    // gulls circling landmarks and settlements
    // scavenger birds: soot-dark, circling whatever the sea gives up
    const gullBody = new THREE.MeshToonMaterial({ color: 0x2c2a27 });
    const gullWing = new THREE.MeshToonMaterial({ color: 0x3a3732, side: THREE.DoubleSide });
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.3, 0, 0, 0.35, 1.6, 0.1, 0.1], 3));
    wingGeo.computeVertexNormals();
    const spots = [[0, 260], [-150, 70], [175, 10], [40, -175], [92, 150], [-235, -70], [-540, 170], [500, -440], [270, 650], [-330, -320]];
    // the GITCRAFT gull (creative/3d-finds): a body, and a wing hinged at the shoulder that flaps (mirrored for the right)
    const kitBody = model('tb_finds_kit', 'gull_body');
    const kitWing = model('tb_finds_kit', 'gull_wing', { side: THREE.DoubleSide });
    for (let i = 0; i < 18; i++) {
      const g = new THREE.Group();
      const body = kitBody && kitWing ? kitBody.clone() : new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.6, 3, 6).rotateX(Math.PI / 2), gullBody);
      const wl = kitBody && kitWing ? kitWing.clone() : new THREE.Mesh(wingGeo, gullWing);
      const wr = kitBody && kitWing ? kitWing.clone() : new THREE.Mesh(wingGeo, gullWing);
      wr.scale.x = -1;
      g.add(body, wl, wr);
      g.scale.setScalar(1.6);
      const s = spots[i % spots.length];
      this.gulls.push({ m: g, r: rng.range(12, 40), c: new THREE.Vector3(s[0], rng.range(16, 40), s[1]), sp: rng.range(0.2, 0.45) * (rng.next() > 0.5 ? 1 : -1), ph: rng.range(0, 6), wingL: wl, wingR: wr });
      this.group.add(g);
    }
    scene.add(this.group);
  }

  /** Called on every lightning strike with the point it hits (the flipbook flash in game/flipfx.ts). */
  onStrike: ((p: THREE.Vector3) => void) | null = null;

  strike(origin: THREE.Vector3) {
    this.onStrike?.(origin);
    const pts: number[] = [];
    let x = origin.x, y = 260, z = origin.z;
    const segs = 9;
    for (let i = 0; i < segs; i++) {
      const nx = x + (Math.random() - 0.5) * 40, ny = y - 260 / segs, nz = z + (Math.random() - 0.5) * 40;
      const w = 2.2 * (1 - i / segs) + 0.6;
      pts.push(x - w, y, z, x + w, y, z, nx + w, ny, nz, x - w, y, z, nx + w, ny, nz, nx - w, ny, nz);
      x = nx; y = ny; z = nz;
    }
    this.bolt.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.bolt.geometry = g;
    this.boltLife = 0.35;
  }

  private domeShipped: THREE.ShaderMaterial;
  private domeLean: THREE.ShaderMaterial | null = null;
  /** Draw the dome without the star field's zero work (identical pixels) or the shipped way (src/world/renderOpt.ts). */
  optimize(on: boolean) {
    const m = this.domeShipped;
    if (on && !this.domeLean) this.domeLean = new THREE.ShaderMaterial({ side: m.side, depthWrite: m.depthWrite, fog: m.fog, uniforms: this.domeU, vertexShader: m.vertexShader, fragmentShader: leanDomeFrag(m.fragmentShader) });
    this.dome.material = on ? this.domeLean! : m;
  }

  update(t: number, dt: number, focus: THREE.Vector3) {
    const a = this.atmo;
    this.dome.position.copy(focus);
    this.domeU.uTop.value.copy(a.skyTop);
    this.domeU.uHorizon.value.copy(a.skyHorizon);
    this.domeU.uSun.value.copy(a.sunDir);
    this.domeU.uSunColor.value.copy(a.sunColor);
    this.domeU.uNight.value = a.night;
    this.domeU.uStorm.value = Math.max(a.storm, a.haze * 0.9);
    this.domeU.uTime.value = t;

    this.domeU.uFlash.value = a.flash;

    const w = this.weather;
    w.uTime.value = t;
    w.uFlash.value = a.flash;
    w.uSunDir.value.copy(a.sunDir);
    w.uFogColor.value.copy(a.fogColor);
    w.uFogNear.value = a.fogNear;
    w.uFogFar.value = a.fogFar;
    // storm cloud takes the hour's colour in its lit shoulders and stays slate underneath
    const dark = 1 - a.night * 0.62;
    w.uDark.value.setRGB(0.052 * dark, 0.075 * dark, 0.098 * dark).lerp(a.skyTop, 0.18);
    w.uLight.value.copy(a.skyHorizon).multiplyScalar(0.62).lerp(a.sunColor, 0.22 * (1 - a.night)).multiplyScalar(0.86);
    for (let i = 0; i < this.stormDecks.length; i++) {
      const s = a.storms[i], m = this.stormDecks[i];
      m.position.set(s.x, 0, s.z);
      m.scale.set(s.r / 150, 1, s.r / 150);
    }
    const sk = this.skylineU;
    sk.uHorizon.value.copy(a.skyHorizon);
    sk.uTop.value.copy(a.skyTop);
    sk.uSunColor.value.copy(a.sunColor);
    sk.uSun.value.copy(a.sunDir);
    sk.uNight.value = a.night;
    sk.uStorm.value = Math.max(a.storm, a.haze * 0.9);
    for (let i = 0; i < this.flares.length; i++) {
      const f = this.flares[i];
      const flick = 0.75 + 0.25 * Math.sin(t * 9 + i * 3.1) * Math.sin(t * 5.3 + i);
      (f.material as THREE.SpriteMaterial).opacity = (0.35 + a.night * 0.65) * flick * (1 - a.storm * 0.5);
      f.scale.set(34 + flick * 10, 50 + flick * 22, 1);
    }

    // rain follows the camera, intensity follows the storm
    this.rain.position.set(focus.x, focus.y - 18, focus.z);
    const rp = (this.rain.geometry.attributes.position as THREE.BufferAttribute);
    const fall = dt * 38;
    const arr = rp.array as Float32Array;
    for (let i = 0; i < arr.length; i += 6) {
      arr[i + 1] -= fall;
      arr[i + 4] -= fall;
      if (arr[i + 4] < 0) {
        arr[i + 1] += 40;
        arr[i + 4] += 40;
      }
    }
    rp.needsUpdate = a.storm > 0.05;
    this.rainMat.opacity = Math.min(0.55, a.storm * 0.75);
    this.rain.visible = a.storm > 0.05;

    // lightning
    if (a.lightning > 0.98 && this.boltLife <= 0) {
      const ang = Math.random() * Math.PI * 2;
      this.strike(new THREE.Vector3(focus.x + Math.cos(ang) * 260, 0, focus.z + Math.sin(ang) * 260));
    }
    this.boltLife -= dt;
    (this.bolt.material as THREE.MeshBasicMaterial).opacity = Math.max(0, this.boltLife / 0.35);

    for (const g of this.gulls) {
      const an = t * g.sp + g.ph;
      g.m.visible = a.storm < 0.6 && a.night < 0.7;
      g.m.position.set(g.c.x + Math.cos(an) * g.r, g.c.y + Math.sin(t * 0.7 + g.ph) * 2, g.c.z + Math.sin(an) * g.r);
      g.m.rotation.y = -an + (g.sp > 0 ? 0 : Math.PI);
      const flap = Math.sin(t * 7 + g.ph) * 0.5;
      g.wingL.rotation.z = flap;
      g.wingR.rotation.z = -flap;
    }
  }
}
