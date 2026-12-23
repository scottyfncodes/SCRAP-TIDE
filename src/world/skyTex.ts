// Two textures baked once at boot and shared by the sky, the Stormwall, the storm cells, the sea and the sand
// (visual evolution pass, docs/visual-evolution/). Generated, not downloaded: about 5 MB of GPU memory, no network.
//
//   noiseTexture()  256² tiling: R white lattice (the shaders' value noise, one fetch instead of four hashes),
//                   G broad billow, B foam web (cell edges), A fine billow
//   cloudBank()     a 120° strip of cumulus, repeated three times round the horizon: RG the surface normal,
//                   B height within its own cloud (0 flat base, 1 crown), A coverage. Because it stores shape and not
//                   colour, one strip is relit by the sky shader for every hour of the day.
import * as THREE from 'three';
import { RNG, clamp } from '../core/noise';
import { markShared } from './lifecycle';

export const NOISE_SIZE = 256;
const N = NOISE_SIZE;

/** Tiling gradient noise on an integer lattice of period `per`, about -1..1. */
function tiling(rng: RNG, per: number) {
  const gx = new Float32Array(per * per), gy = new Float32Array(per * per);
  for (let i = 0; i < gx.length; i++) {
    const a = rng.next() * Math.PI * 2;
    gx[i] = Math.cos(a);
    gy[i] = Math.sin(a);
  }
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const x0 = xi % per, x1 = (x0 + 1) % per, y0 = (yi % per) * per, y1 = ((yi + 1) % per) * per;
    const a = gx[y0 + x0] * fx + gy[y0 + x0] * fy, b = gx[y0 + x1] * (fx - 1) + gy[y0 + x1] * fy;
    const c = gx[y1 + x0] * fx + gy[y1 + x0] * (fy - 1), d = gx[y1 + x1] * (fx - 1) + gy[y1 + x1] * (fy - 1);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.5;
  };
}

/** Billowed fbm (rounded lobes, creased valleys: cloud and rock, not fog), 0..1, tiling over `N` texels. */
function billow(rng: RNG, base: number, octaves: number) {
  const oct = Array.from({ length: octaves }, (_, o) => ({ f: tiling(rng, base << o), k: (base << o) / N, a: 0.5 ** o, smooth: o === 0 }));
  const out = new Float32Array(N * N);
  let lo = Infinity, hi = -Infinity;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let s = 0;
      for (const o of oct) {
        const n = o.f(x * o.k, y * o.k);
        s += (o.smooth ? n * 0.8 : Math.abs(n) * 1.5) * o.a;
      }
      out[y * N + x] = s;
      if (s < lo) lo = s;
      if (s > hi) hi = s;
    }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}

/** Foam web: bright where two cells meet (distance to the 2nd nearest point minus the nearest), tiling. */
function foamWeb(rng: RNG, cells: number) {
  const px = new Float32Array(cells * cells), py = new Float32Array(cells * cells);
  for (let i = 0; i < px.length; i++) {
    px[i] = rng.next();
    py[i] = rng.next();
  }
  const out = new Float32Array(N * N), s = cells / N;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const fx = x * s, fy = y * s, cx = Math.floor(fx), cy = Math.floor(fy);
      let d1 = 9, d2 = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const k = ((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells);
          const dx = cx + i + px[k] - fx, dy = cy + j + py[k] - fy, d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) d2 = d;
        }
      out[y * N + x] = 1 - Math.min(1, (d2 - d1) * 1.7);
    }
  return out;
}

let noiseTex: THREE.DataTexture | null = null;
export function noiseTexture() {
  if (noiseTex) return noiseTex;
  const rng = new RNG(61), g = billow(rng, 4, 5), b = foamWeb(rng, 18), a = billow(rng, 16, 3);
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) data.set([rng.next() * 255, g[i] * 255, b[i] * 255, a[i] * 255], i * 4);
  noiseTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.minFilter = THREE.LinearMipmapNearestFilter;
  noiseTex.generateMipmaps = true;
  noiseTex.needsUpdate = true;
  markShared(noiseTex);
  return noiseTex;
}

/** GLSL: the shaders' value noise from the lattice channel (one filtered fetch, explicit mip 0). Needs `uNoise`. */
export const NOISE_GLSL = /* glsl */ `
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / ${N}.0, 0.0).r;
}
`;

export const BANK_W = 2048, BANK_H = 512;
/** the strip covers this many radians of azimuth (a third of the horizon) and elevations 0..BANK_TOP (radians) */
export const BANK_REPEAT = 3, BANK_TOP = 0.62;

let bank: THREE.DataTexture | null = null;
export function cloudBank() {
  if (bank) return bank;
  const W = BANK_W, H = BANK_H;
  const rng = new RNG(2061);
  const nz = noiseTexture().image.data as Uint8Array;
  const warp = (x: number, y: number, c: number) => nz[((((y | 0) % N) + N) % N * N + (((x | 0) % N) + N) % N) * 4 + c] / 255 - 0.5;
  const data = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) data[i * 4] = data[i * 4 + 1] = 128;
  const z = new Float32Array(W * H); // depth within the cloud being drawn
  const stamp = new Int32Array(W * H); // which cloud last wrote here
  // one billow: a sphere's normals, its edge and surface broken into smaller billows
  const puff = (id: number, cx: number, by: number, hw: number, ht: number, px: number, py: number, pz: number, r: number) => {
    const R = Math.ceil(r * 1.35), f = Math.min(1.5, 26 / r + 0.25);
    for (let y = Math.max(0, Math.floor(by - 3), Math.floor(py - R)); y <= Math.min(H - 1, py + R); y++) {
      for (let xx = Math.floor(px - R); xx <= px + R; xx++) {
        const w1 = warp(xx * f + id * 37, y * f, 1), w2 = warp(xx * f + 91, y * f + id * 53, 3);
        const dx = ((xx - px) / r) * 0.86 + w1 * 0.34 + w2 * 0.16, dy = (y - py) / r + w2 * 0.3 - w1 * 0.16;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        const depth = pz + Math.sqrt(1 - d2) * r;
        const cov = Math.min(1, (1 - Math.sqrt(d2)) * r * 0.3) * Math.min(1, (y - by + 3 + w2 * 9) / 7);
        if (cov <= 0) continue;
        const i = y * W + (((xx % W) + W) % W), o = i * 4, a = cov * 255;
        if (!(stamp[i] === id && z[i] > depth) && (cov > 0.35 || data[o + 3] < a)) {
          // each billow leans with the whole cloud's own slope, so the mass is lit as one body and not as a pile of balls
          const nx = dx * 0.62 + clamp((xx - cx) / hw, -1, 1) * 0.36, ny = dy * 0.6 + clamp(((y - by) / ht) * 1.5 - 0.7, -1, 1) * 0.36;
          data[o] = 128 + clamp(nx, -1, 1) * 126;
          data[o + 1] = 128 + clamp(ny, -1, 1) * 126;
          data[o + 2] = Math.max(0, Math.min(1, (y - by) / ht)) * 255;
          z[i] = depth;
          stamp[i] = id;
        }
        if (data[o + 3] < a) data[o + 3] = a;
      }
    }
  };
  // a cloud, in texels: far ones are small and low, near ones large and high (drawn in that order)
  const cloud = (id: number, cx: number, by: number, hw: number, ht: number) => {
    const n = Math.round(13 + hw * 0.07);
    for (let k = 0; k < n; k++) {
      // crowns pile up near the middle; the flanks stay low: a cumulus outline, not an egg
      const t = ((k + rng.next()) / n) * 2 - 1, env = Math.pow(1 - t * t, 0.75) * (0.62 + 0.38 * Math.sin(t * 5 + id * 1.7));
      const r = ht * rng.range(0.2, 0.31) * (0.5 + 0.65 * env);
      const px = cx + t * hw, py = by + r * 0.3 + rng.next() * Math.max(0, ht * env - r), pz = rng.range(-0.5, 0.5) * ht * 0.5;
      puff(id, cx, by, hw, ht, px, py, pz, r);
      // cauliflower: smaller heads budding off the upper surface
      for (let b = 0; b < 5; b++) {
        const a = rng.range(0.1, Math.PI - 0.1), out = rng.range(0.45, 0.9), q = r * rng.range(0.24, 0.46);
        puff(id, cx, by, hw, ht, px + Math.cos(a) * r * out * 1.15, py + Math.sin(a) * r * out, pz + Math.sqrt(1 - out * out) * r * 0.9, q);
      }
    }
  };
  let id = 1;
  for (let k = 0; k < 26; k++) cloud(id++, rng.range(0, W), rng.range(14, 26), rng.range(40, 110), rng.range(20, 46)); // the far bank along the horizon
  for (let k = 0; k < 9; k++) cloud(id++, ((k + rng.next() * 0.8) / 9) * W, rng.range(48, 84), rng.range(60, 150), rng.range(52, 110)); // the middle distance
  for (const [x, y, w, h] of [[0.16, 128, 235, 235], [0.55, 168, 175, 150], [0.82, 118, 190, 290]] as const) cloud(id++, x * W, y, w, h); // three great ones
  bank = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  bank.wrapS = THREE.RepeatWrapping;
  bank.magFilter = THREE.LinearFilter;
  bank.minFilter = THREE.LinearMipmapNearestFilter;
  bank.generateMipmaps = true;
  bank.needsUpdate = true;
  markShared(bank);
  return bank;
}
