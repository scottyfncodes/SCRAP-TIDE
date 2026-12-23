// The ruined horizon: what is left of the old world, standing in the haze where the sky meets the sea. Real silhouettes
// (gutted floors, bare columns, a fallen suspension bridge, cranes, a big wheel), one merged mesh, lit only by the
// air: each one sinks into the horizon at its foot and stands clearest at its head.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RNG } from '../core/noise';

export const RUINS_VERT = /* glsl */ `
attribute float aFar; varying float vY, vFar, vLit; varying vec3 vDir; uniform vec3 uSun;
void main() {
  vY = position.y; vFar = aFar;
  vLit = max(0.0, dot(normal, uSun));
  vDir = normalize(vec3(position.x, 0.0, position.z));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const RUINS_FRAG = /* glsl */ `
uniform vec3 uHorizon, uTop, uSunColor, uSun; uniform float uNight, uStorm; varying float vY, vFar, vLit; varying vec3 vDir;
void main() {
  float toSun = dot(vDir, normalize(vec3(uSun.x, 0.0, uSun.z) + 1e-5)) * 0.5 + 0.5;
  // colour of distance: the air between you and it, so shadowed steel goes blue-grey and never brown-black
  vec3 body = mix(uHorizon, uTop, 0.50) * mix(0.60, 0.46, toSun) + uSunColor * vLit * 0.13 * (1.0 - uNight);
  float haze = clamp(exp(-max(vY, 0.0) / 58.0) * 0.72 + vFar * 0.44, 0.0, 0.94);
  gl_FragColor = vec4(mix(body, uHorizon, haze), (1.0 - uStorm * 0.85) * smoothstep(-16.0, 6.0, vY));
  #include <colorspace_fragment>
}`;

/**
 * The horizon is only ever seen from inside the Reach, near sea level, so most of every box (its back, its floor, its
 * roof, the far side) can never be drawn. Keep the triangles that face the middle: about a third of them.
 */
function facingCentre(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, keep: number[] = [];
  for (let v = 0; v < pos.length / 3; v += 3) {
    const k = v * 3, x = pos[k], z = pos[k + 2], r = Math.hypot(x, z);
    // how squarely the face looks at the centre; the player strays, so side-on faces stay unless they turn away
    if ((-x * nor[k] - z * nor[k + 2]) / r > 0.02) keep.push(v, v + 1, v + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name] as THREE.BufferAttribute, n = a.itemSize, d = new Float32Array(keep.length * n);
    keep.forEach((v, i) => { for (let c = 0; c < n; c++) d[i * n + c] = a.array[v * n + c]; });
    out.setAttribute(name, new THREE.BufferAttribute(d, n));
  }
  return out;
}

export function ruinedHorizon(rng: RNG): { geo: THREE.BufferGeometry; flares: THREE.Vector3[] } {
  const parts: THREE.BufferGeometry[] = [], flares: THREE.Vector3[] = [];
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  let frame = new THREE.Matrix4(), far = 0;
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    L.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one);
    const n = g.toNonIndexed();
    n.deleteAttribute('uv');
    n.applyMatrix4(M.multiplyMatrices(frame, L));
    n.setAttribute('aFar', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count).fill(far), 1));
    parts.push(n);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  /** a bar from a to b (cables, booms, braces) */
  const bar = (ax: number, ay: number, bx: number, by: number, t: number, z = 0) => box(Math.hypot(bx - ax, by - ay), t, t, (ax + bx) / 2, (ay + by) / 2, z, 0, 0, Math.atan2(by - ay, bx - ax));
  /** stand a new group on the sea, x running along the horizon */
  const stand = (cx: number, cz: number, ang: number, ox: number, lean = 0, depth = 0) => {
    frame = new THREE.Matrix4().compose(new THREE.Vector3(cx - Math.sin(ang) * ox + Math.cos(ang) * depth, 0, cz + Math.cos(ang) * ox + Math.sin(ang) * depth), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -ang - Math.PI / 2, lean)), one);
  };

  /** a drowned tower: solid below, gutted above, bare columns and hanging slabs at the break */
  const tower = (w: number, h: number) => {
    const solid = h * rng.range(0.5, 0.86), floor = 7.5, d = w * rng.range(0.7, 1);
    // window bands: the wall steps in and out by floor, so the edge reads as storeys
    box(w * 0.94, solid + 20, d * 0.94, 0, solid / 2 - 10, 0);
    for (let y = 6; y < solid; y += floor) if (rng.next() > 0.16) box(w, floor * 0.42, d, 0, y, 0);
    let y = solid;
    for (; y < h; y += floor) {
      const k = 1 - ((y - solid) / Math.max(1, h - solid)) * rng.range(0.1, 0.75), side = rng.next() > 0.5 ? 1 : -1;
      box(w * k, 1.5, d, side * w * (1 - k) * 0.5, y, 0, 0, 0, rng.next() > 0.8 ? rng.range(-0.12, 0.12) : 0);
      for (const c of [-0.5, -0.17, 0.17, 0.5]) if (Math.abs(c * w - side * w * (1 - k) * 0.5) < (w * k) / 2 + 1) box(1.5, floor, 1.5, c * w * 0.96, y + floor / 2, (rng.next() - 0.5) * d);
    }
    for (let i = 0; i < 3; i++) box(0.7, rng.range(8, 26), 0.7, rng.range(-0.4, 0.4) * w, y + 4, 0, 0, 0, rng.range(-0.3, 0.3));
  };

  for (let c = 0; c < 12; c++) {
    const ang = (c / 12) * Math.PI * 2 + rng.range(-0.1, 0.1), d = rng.range(2250, 2600);
    const cx = Math.cos(ang) * d, cz = Math.sin(ang) * d;
    // a paler second row behind every group: the horizon has depth
    far = 1;
    for (let k = 0, n = rng.int(5, 9); k < n; k++) {
      stand(cx, cz, ang, rng.range(-420, 420), rng.range(-0.05, 0.05), 260);
      tower(rng.range(26, 60), rng.range(40, 170));
    }
    far = 0;
    const kind = c % 6;
    if (kind === 0 || kind === 2 || kind === 4) {
      // the drowned city: one tall landmark, its neighbours stepping down, some leaning on each other
      const n = rng.int(6, 9);
      for (let k = 0; k < n; k++) {
        const near = Math.abs(k - n / 2) / (n / 2);
        stand(cx, cz, ang, (k - n / 2) * 46 + rng.range(-14, 14), k % 3 === 1 ? rng.range(-0.16, 0.16) : 0);
        tower(rng.range(24, 44), (kind === 0 ? 250 : 175) * (1.05 - near * 0.75) * rng.range(0.75, 1.1));
      }
    }
    if (kind === 1) {
      // the fallen bridge: two towers, the span dropped into the sea at one end, cables still strung
      stand(cx, cz, ang, 0);
      for (const s of [-1, 1]) {
        const lean = s > 0 ? -0.07 : 0.02, tx = s * 150;
        for (const o of [-9, 9]) box(8, 230, 9, tx + o, 95, 0, 0, 0, lean);
        for (const y of [70, 130, 196]) box(26, 6, 9, tx - lean * (y - 95), y, 0, 0, 0, lean);
      }
      const cable = (x: number) => 78 + Math.pow(x / 150, 2) * 122;
      for (let x = -150; x < 60; x += 15) {
        bar(x, cable(x), x + 15, cable(x + 15), 2.4);
        bar(x, cable(x), x, 60, 0.9);
      }
      for (let i = 0; i < 12; i++) bar(-150 - i * 16, 200 - i * 14.5, -166 - i * 16, 185.5 - i * 14.5, 2.4);
      box(420, 6, 16, -150, 57, 0);
      box(120, 6, 16, 112, 22, 0, 0, 0, -0.62);
      box(150, 6, 16, 235, 57, 0);
      for (let x = -340; x < 40; x += 20) bar(x, 60, x + 10, 68, 1.1);
    }
    if (kind === 3) {
      // an offshore rig: braced legs, stacked decks, derrick, crane and a flare boom
      stand(cx, cz, ang, rng.range(-60, 60));
      for (const x of [-40, 40]) for (const z of [-28, 28]) box(8, 130, 8, x, 36, z);
      for (const [a, b, y0, y1] of [[-40, 40, 10, 62], [40, -40, 10, 62], [-40, 40, 60, 98], [40, -40, 60, 98]]) bar(a, y0, b, y1, 2.4, 28);
      box(108, 9, 76, 0, 102, 0);
      box(92, 12, 60, -6, 118, 0);
      box(34, 20, 40, -34, 132, 0);
      for (const s of [-1, 1]) bar(8 + s * 13, 124, 8 + s * 3, 212, 2.4);
      for (let y = 134; y < 206; y += 16) bar(8 - 13 + (y - 124) * 0.11, y, 8 + 13 - (y - 108) * 0.11, y + 16, 1.4);
      bar(-46, 140, -92, 186, 2.6);
      bar(50, 112, 104, 156, 3);
      flares.push(new THREE.Vector3(108, 162, 0).applyMatrix4(frame));
    }
    if (kind === 5) {
      // the drowned port: a listing container ship under two gantry cranes, and the old fairground wheel beyond
      stand(cx, cz, ang, 40, 0.09);
      box(300, 44, 44, 0, 6, 0);
      box(38, 58, 38, 118, 54, 0);
      box(10, 22, 12, 122, 92, 0);
      for (let i = 0; i < 9; i++) for (let k = 0, n = rng.int(0, 3); k < n; k++) box(24, 10, 36, -128 + i * 25, 33 + k * 10.5, 0);
      for (const o of [-190, 215]) {
        stand(cx, cz, ang, o);
        for (const x of [-16, 16]) box(6, 180, 8, x, 72, 0);
        for (const [y0, y1] of [[20, 80], [80, 140]]) bar(-16, y0, 16, y1, 2);
        box(190, 7, 9, -36, 150, 0);
        bar(0, 190, -120, 153, 1.8);
        bar(0, 190, 56, 153, 1.8);
        box(6, 44, 6, 0, 172, 0);
      }
      stand(cx, cz, ang, -400, 0.05);
      const R = 74;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2;
        if (i !== 4 && i !== 5) bar(Math.cos(a) * R, 82 + Math.sin(a) * R, Math.cos(b) * R, 82 + Math.sin(b) * R, 3);
        if (i % 2 === 0) bar(0, 82, Math.cos(a) * R, 82 + Math.sin(a) * R, 1.3);
        if (i % 2 === 0 && i !== 4) box(8, 8, 7, Math.cos(a) * (R + 1), 82 + Math.sin(a) * R - 6, 0);
      }
      for (const s of [-1, 1]) bar(s * 40, -10, 0, 82, 4);
    }
    // stacks and a flare tower somewhere in every group
    if (rng.next() > 0.35) {
      const h = rng.range(90, 165);
      stand(cx, cz, ang, rng.range(180, 280) * (rng.next() > 0.5 ? 1 : -1));
      add(new THREE.CylinderGeometry(4.5, 8, h, 7), 0, h / 2 - 12, 0);
      add(new THREE.CylinderGeometry(6, 6, 5, 7), 0, h - 14, 0);
      if (rng.next() > 0.45) flares.push(new THREE.Vector3(0, h - 4, 0).applyMatrix4(frame));
    }
  }
  return { geo: facingCentre(mergeGeometries(parts)!), flares };
}
