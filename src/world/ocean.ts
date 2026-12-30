// The Drowned World ocean. Gerstner swell (computed identically on CPU for floating objects and on GPU),
// depth-aware colour from silted shallows through dirty teal to oil-black abyss, drifting oil slicks with a
// thin-film sheen, sky + sun reflection, murky subsurface glow on crests, scummy crest/shore foam and
// wind-driven spindrift streaks, a live wake trail, storm swell and day/night lighting.
import * as THREE from 'three';
import { heightAt, isReef, swellFactor } from './terrain';
import { WORLD } from '../data/world';
import type { Hazard } from './hazards';
import { smoothstep } from '../core/noise';
import { NOISE_GLSL, noiseTexture } from './skyTex';
import { STREET } from '../data/street';

const DEPTH_RES = 512;
export const WAKE_N = 24;
/** Seconds a wake puff lasts on a wide screen (was 3.2 s, growing to 6 m radius; now ~2.9 m at most). */
const WAKE_LIFE = 2.5;
/** How fast the wake opens, metres a second each side: the V behind a boat under way. */
export const WAKE_SPREAD = 1.5;

// direction (x,z), wavelength, amplitude weight, steepness
const WAVES = [
  [0.94, 0.34, 64, 0.55, 0.45],
  [0.6, -0.8, 33, 0.32, 0.5],
  [-0.42, 0.91, 19, 0.18, 0.55],
  [0.86, 0.51, 9.5, 0.08, 0.5],
] as const;
const K = WAVES.map((w) => (Math.PI * 2) / w[2]);
const W = K.map((k) => Math.sqrt(9.8 * k) * 0.55);

export const oceanState = { storm: 0 };

export function waveAmp(depth: number, swell: number, storm = oceanState.storm) {
  return (0.22 + 0.78 * smoothstep(0.5, 10, depth)) * (1 + swell * 1.6) * (1 + storm * 2.4);
}

/**
 * The rogue wave (src/game/seaEvents.ts): one long ridge of the sea itself, so everything afloat climbs it and the sea
 * shades it. Its crest line passes through (x, z); it comes FROM the direction (s, c); h is the crest's height, 0 none.
 */
export const rogue = { x: 0, z: 0, s: 0, c: 1, h: 0 };
/** its shape, metres: how far the steep face and the long back run, and how far along the crest it stands at full height */
const ROGUE = { face: 11, back: 26, reach: 70 };

/** The rogue wave's height over the swell, for this depth of water (it never climbs a beach). */
export function rogueHeight(x: number, z: number, depth: number) {
  if (rogue.h <= 0) return 0;
  const dx = x - rogue.x, dz = z - rogue.z;
  const q = dx * rogue.s + dz * rogue.c, along = Math.abs(dx * rogue.c - dz * rogue.s);
  const e = q / (q < 0 ? ROGUE.face : ROGUE.back), d = (q + ROGUE.face * 2.4) / ROGUE.face;
  // the sea draws down in front of the face
  return rogue.h * (Math.exp(-e * e) - 0.14 * Math.exp(-d * d)) * (1 - smoothstep(ROGUE.reach, ROGUE.reach * 2, along)) * smoothstep(0.5, 6, depth);
}

/** The highest a crest can stand at this point of the sea: every wave of the swell peaking together. */
const CREST = WAVES.reduce((a, w) => a + w[3], 0);
export function crestHeight(x: number, z: number) {
  const depth = Math.max(0, -heightAt(x, z));
  return CREST * waveAmp(depth, swellFactor(x, z)) + Math.max(0, rogueHeight(x, z, depth));
}

export function waveHeight(x: number, z: number, t: number, amp: number) {
  let h = 0;
  for (let i = 0; i < WAVES.length; i++) {
    const [dx, dz, , a] = WAVES[i];
    h += Math.sin(K[i] * (dx * x + dz * z) - W[i] * t) * a;
  }
  return h * amp;
}

function buildDepthTexture() {
  const data = new Uint8Array(DEPTH_RES * DEPTH_RES * 4);
  const half = WORLD.size / 2;
  for (let j = 0; j < DEPTH_RES; j++) {
    for (let i = 0; i < DEPTH_RES; i++) {
      const x = -half + ((i + 0.5) / DEPTH_RES) * WORLD.size;
      const z = -half + ((j + 0.5) / DEPTH_RES) * WORLD.size;
      const h = heightAt(x, z);
      const depth = Math.max(0, -h);
      const k = (j * DEPTH_RES + i) * 4;
      data[k] = Math.min(255, Math.round(Math.sqrt(Math.min(1, depth / 22)) * 255));
      // reef breakers (drowned structures get their own waterline foam: Ocean.hazardLines)
      data[k + 1] = isReef(x, z) ? 255 : 0;
      data[k + 2] = Math.round(swellFactor(x, z) * 255);
      data[k + 3] = h > 0 ? 255 : 0;
    }
  }
  const tex = new THREE.DataTexture(data, DEPTH_RES, DEPTH_RES, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * The ocean's mesh: nested square rings of a uniform grid (geometry clipmaps), each ring twice as coarse as the one
 * inside it, all centred on one origin that recentres on the camera in steps of OCEAN_SNAP. Every ring's spacing
 * divides OCEAN_SNAP, so after a recentre every vertex lands where a vertex of its own ring was: the sea is sampled at
 * the same world points whatever the camera does, and nothing pops. Near the outer edge of each ring its odd
 * vertices slide onto the next ring's coarser lattice (CDLOD geomorphing, by the camera's continuous distance), so
 * the rings meet without cracks and a point that passes from one ring to the next blends instead of jumping.
 * The finest ring keeps the old mesh's near spacing and triangulation, so the water round the boat is unchanged.
 */
export const OCEAN_SPACING = (2200 / 240) * 0.62; // the finest ring's spacing (the old mesh's centre spacing)
/**
 * cells across each ring (5.7 m, 11.4 m, 22.7 m): the middle ring reaches far enough that it hands over to the coarse
 * one only where the day's fog is already 93% (the old stretched mesh was never finer than this inside the visible
 * sea), and the outermost reaches 1.8 km, past the old mesh's 1.6 km and the fog's 900 m
 */
export const OCEAN_CELLS = [144, 160, 160] as const;
export const OCEAN_LEVELS = OCEAN_CELLS.length;
export const OCEAN_SNAP = OCEAN_SPACING * 2 ** (OCEAN_LEVELS - 1); // recentring step: a multiple of every ring's lattice and of the next one's
/** where each ring geomorphs: [start, end] of the camera's distance (Chebyshev, metres); the outermost never does */
export const OCEAN_MORPH: [number, number][] = OCEAN_CELLS.map((cells, l) => {
  const s = OCEAN_SPACING * 2 ** l, half = (cells / 2) * s;
  if (l === OCEAN_LEVELS - 1) return [1e7, 1e7 + 1];
  // fully coarse a cell short of the ring's edge for any camera position within half a recentring step of the origin
  const end = half - OCEAN_SNAP / 2 - s;
  return [end - Math.min(100, half * 0.25), end];
});

/**
 * The rings' vertices (local x, z), their parity on their ring's lattice, their ring, and the triangles, far to near.
 *
 * The sea is see-through and does not write depth (the wake, foam and spray drawn after it must not be hidden by it),
 * so where waves overlap on screen (a crest in front of the slope behind it, at a low angle) the triangle drawn last
 * shows. Drawn far to near from the origin, the nearer face always wins, as it would with depth: whatever the
 * camera's heading (the old mesh drew in rows, so looking one way the far slopes showed through), and the same after
 * a recentre (the order of two points on one line of sight is the order of their distance from any point near the
 * camera).
 */
export function oceanGrid(rings: readonly number[] = OCEAN_CELLS, s0 = OCEAN_SPACING) {
  const nv = rings.reduce((n, c) => n + (c + 1) ** 2, 0), nq = rings.reduce((n, c) => n + c * c, 0);
  const pos = new Float32Array(nv * 3), odd = new Float32Array(nv * 2), level = new Float32Array(nv);
  const quads = new Uint32Array(nq * 4), far = new Float32Array(nq);
  let v = 0, q = 0;
  for (let l = 0; l < rings.length; l++) {
    const cells = rings[l], h = cells / 2;
    // the ring inside covers |i|, |j| <= a quarter of its own cell count, in this ring's (twice as coarse) cells
    const s = s0 * 2 ** l, hole = l ? rings[l - 1] / 4 : -1;
    const at = new Int32Array((cells + 1) ** 2).fill(-1);
    const vert = (i: number, j: number) => {
      const key = (i + h) * (cells + 1) + (j + h);
      if (at[key] < 0) {
        at[key] = v;
        pos[v * 3] = i * s;
        pos[v * 3 + 2] = j * s;
        odd[v * 2] = Math.abs(i) % 2;
        odd[v * 2 + 1] = Math.abs(j) % 2;
        level[v++] = l;
      }
      return at[key];
    };
    for (let i = -h; i < h; i++) {
      for (let j = -h; j < h; j++) {
        if (i >= -hole && i + 1 <= hole && j >= -hole && j + 1 <= hole) continue;
        // three.js's PlaneGeometry triangulation (the old mesh's), facing up
        quads[q * 4] = vert(i, j);
        quads[q * 4 + 1] = vert(i, j + 1);
        quads[q * 4 + 2] = vert(i + 1, j + 1);
        quads[q * 4 + 3] = vert(i + 1, j);
        far[q++] = s * Math.sqrt((i + 0.5) ** 2 + (j + 0.5) ** 2);
      }
    }
  }
  // far to near: a bucket sort by distance (to 25 cm, far finer than any two overlapping wave faces are apart)
  const bucket = (k: number) => Math.floor(far[k] * 4);
  let top = 0;
  for (let k = 0; k < q; k++) top = Math.max(top, bucket(k));
  const start = new Uint32Array(top + 2);
  for (let k = 0; k < q; k++) start[top - bucket(k) + 1]++;
  for (let b = 1; b < start.length; b++) start[b] += start[b - 1];
  const idx = new Uint16Array(q * 6);
  for (let k = 0; k < q; k++) {
    const o = start[top - bucket(k)]++ * 6, a = quads[k * 4], b = quads[k * 4 + 1], c = quads[k * 4 + 2], d = quads[k * 4 + 3];
    idx[o] = a;
    idx[o + 1] = idx[o + 3] = b;
    idx[o + 2] = idx[o + 5] = d;
    idx[o + 4] = c;
  }
  return { pos: pos.subarray(0, v * 3), odd: odd.subarray(0, v * 2), level: level.subarray(0, v), idx };
}

/** The shader's geomorph, on the CPU (tests/ocean-lod.test.ts): a vertex's world x, z for an origin and a camera. */
export function oceanVertexXZ(lx: number, lz: number, oddX: number, oddZ: number, level: number, ox: number, oz: number, fx: number, fz: number): [number, number] {
  const x = ox + lx, z = oz + lz;
  const [a, b] = OCEAN_MORPH[level];
  const k = Math.min(1, Math.max(0, (Math.max(Math.abs(x - fx), Math.abs(z - fz)) - a) / (b - a)));
  const s = OCEAN_SPACING * 2 ** level;
  return [x - oddX * s * k, z - oddZ * s * k];
}

const waveGLSL = /* glsl */ `
const vec4 WD[4] = vec4[4](
  vec4(${WAVES.map((w, i) => `${w[0].toFixed(3)}, ${w[1].toFixed(3)}, ${K[i].toFixed(5)}, ${W[i].toFixed(5)}`).join('), vec4(')}));
const vec2 WA[4] = vec2[4](vec2(${WAVES.map((w) => `${w[3].toFixed(3)}, ${w[4].toFixed(3)}`).join('), vec2(')}));
uniform vec4 uRogue;   // rogueHeight() on the GPU: x, z, and the way it comes from (sin, cos)
uniform float uRogueH;
// returns its height; ridge is 0..1 up the crest, slope the surface's gradient
float rogueWave(vec2 p, float depth, out float ridge, out vec2 slope) {
  vec2 d = p - uRogue.xy;
  float q = dot(d, uRogue.zw), along = abs(d.x * uRogue.w - d.y * uRogue.z);
  float w = q < 0.0 ? ${ROGUE.face.toFixed(1)} : ${ROGUE.back.toFixed(1)};
  float e = q / w, f = (q + ${(ROGUE.face * 2.4).toFixed(3)}) / ${ROGUE.face.toFixed(1)};
  float k = (1.0 - smoothstep(${ROGUE.reach.toFixed(1)}, ${(ROGUE.reach * 2).toFixed(1)}, along)) * smoothstep(0.5, 6.0, depth);
  float up = exp(-e * e), down = 0.14 * exp(-f * f);
  ridge = up * k * smoothstep(0.0, 3.0, uRogueH);
  slope = uRogue.zw * (uRogueH * k * (-2.0 * e / w * up + 2.0 * f / ${ROGUE.face.toFixed(1)} * down));
  return uRogueH * k * (up - down);
}
`;

const vert = /* glsl */ `
uniform float uTime;
uniform float uStorm;
uniform sampler2D uDepth;
uniform vec3 uWorld;
uniform vec2 uFocus;          // the camera (x, z): the rings geomorph by distance from it
uniform vec2 uMorph[${OCEAN_LEVELS}]; // per ring: geomorph start and end distance
attribute vec2 aOdd;          // the vertex's parity on its ring's lattice
attribute float aLevel;       // its ring
varying vec3 vWorld;
varying vec2 vDUv;
varying float vWave;
varying vec3 vN;
${waveGLSL}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  // geomorph: near its ring's outer edge an odd vertex slides onto the next ring's coarser lattice (see OCEAN_MORPH)
  int lv = int(aLevel + 0.5);
  vec2 mr = uMorph[0];
  for (int i = 1; i < ${OCEAN_LEVELS}; i++) if (i == lv) mr = uMorph[i];
  float mk = clamp((max(abs(wp.x - uFocus.x), abs(wp.z - uFocus.y)) - mr.x) / (mr.y - mr.x), 0.0, 1.0);
  wp.xz -= aOdd * (${OCEAN_SPACING.toFixed(6)} * exp2(aLevel)) * mk;
  vec2 duv = (wp.xz - uWorld.xy) / uWorld.z;
  vec4 dt = texture2D(uDepth, duv);
  float depth = dt.r * dt.r * 22.0;
  float swell = dt.b;
  float amp = (0.22 + 0.78 * smoothstep(0.5, 10.0, depth)) * (1.0 + swell * 1.6) * (1.0 + uStorm * 2.4);
  vec2 p = wp.xz;
  float h = 0.0;
  vec2 disp = vec2(0.0);
  vec3 n = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < 4; i++) {
    vec2 d = WD[i].xy; float k = WD[i].z; float w = WD[i].w;
    float a = WA[i].x * amp;
    float ph = k * dot(d, p) - w * uTime;
    float s = sin(ph), c = cos(ph);
    h += a * s;
    disp += d * (WA[i].y * a * c * 0.8);
    n.xz -= d * (k * a * c);
  }
  vWave = h / max(amp, 0.001);
  if (uRogueH > 0.0) {
    float ridge; vec2 sl;
    h += rogueWave(p, depth, ridge, sl);
    n.xz -= sl;
    vWave += ridge * 1.7; // past anything the swell reaches (1.13): the light through it, and its breaking lip
  }
  wp.xz += disp;
  wp.y += h;
  vN = normalize(n);
  vWorld = wp.xyz;
  vDUv = duv;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const frag = /* glsl */ `
#include <packing>
uniform float uTime;
uniform float uStorm;
uniform float uNight;
uniform sampler2D uDepth;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uSkyColor;
uniform vec3 uSkyTop;
uniform vec3 uAmbient;
uniform vec4 uWake[${WAKE_N}];
uniform vec2 uWakeShape; // x: size scale, y: lifetime (s)
uniform vec4 uHull;      // the player's hull: x, z, forward (sin, cos heading)
uniform vec4 uHullSize;  // waterline half-length, half-beam, twin-hull offset, speed 0..1 (half-length 0: no collar)
uniform sampler2D uChop; // GITCRAFT WorldCraft FFT chop normal tile (24 m, 9 m/s wind at 20°)
uniform float uChopK;    // 0 until the tile has loaded (the swell normal alone is used)
varying vec3 vWorld;
varying vec2 vDUv;
varying float vWave;
varying vec3 vN;

uniform sampler2D uNoise;       // skyTex.ts: R value lattice, G billow, B foam web, A fine billow
uniform sampler2D uShadow;      // the sun's shadow map (what the boat, the pier and the towns cast)
uniform mat4 uShadowM;
uniform float uShadowOn;
uniform vec4 uHullBox;          // the player's boat as a box, for its reflection: half-length, half-width, height, strength
uniform vec3 uHullTint;
uniform vec4 uStreet;    // Harbour Street (src/world/street.ts): its pier end x, z, and the way it runs
uniform vec3 uStreetBox; // its length, half its width, and how clear the sea is over it (0: not near it)
${NOISE_GLSL}
float caustic(vec2 p, float t){
  vec2 q = p * 0.35;
  float a = sin(q.x + t*0.8 + sin(q.y*1.3 + t*0.6));
  float b = sin(q.y*1.1 - t*0.7 + sin(q.x*0.9 - t*0.5));
  return smoothstep(0.35, 0.0, abs(a + b));
}

vec2 slopeWarp(vec2 s) { return s * 0.035; }

void main() {
  vec4 dt = texture2D(uDepth, vDUv);
  float depth = dt.r * dt.r * 22.0;
  float reef = dt.g;
  float swell = dt.b;
  vec2 p = vWorld.xz;
  float t = uTime;
  // inside the player's hull there is no sea: the hull floor sits below the waterline, and the see-through surface
  // (sky reflection, glitter, foam) was drawn as a sheet across the deck and around the crew's feet. Cut a hull-shaped
  // hole a little inside the waterline footprint: full-width amidships and at the transom, pointed at the bow; one for
  // each float of a twin hull, with the sea running between them.
  if (uHullSize.x > 0.0) {
    vec2 hq = p - uHull.xy;
    float ax = abs(abs(dot(hq, vec2(uHull.w, -uHull.z))) - uHullSize.z); // from the nearer hull's own centreline
    float al = dot(hq, uHull.zw) / uHullSize.x;
    float hw = uHullSize.y * (al > 0.0 ? 1.0 - al * al : sqrt(max(0.0, 1.0 - al * al)));
    if (abs(al) < 0.96 && ax < hw - 0.06) discard;
  }

  // wind chop on top of the swell normal: the GITCRAFT FFT tile at two scales, drifting across each other
  // downwind, so the surface never repeats visibly; the fine layer fades with distance (no shimmer at the horizon)
  float rip = 0.9 + uStorm * 1.2;
  float camD = length(cameraPosition.xz - p);
  float nearK = 1.0 - smoothstep(20.0, 90.0, camD);
  float midK = 1.0 - smoothstep(60.0, 420.0, camD);
  vec2 wdir = vec2(0.94, 0.34);
  vec2 c1 = texture2D(uChop, p / 24.0 - wdir * t * 0.022).xy * 2.0 - 1.0;
  vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * p / 8.5;
  vec2 c2 = texture2D(uChop, q + vec2(-0.031, 0.024) * t).xy * 2.0 - 1.0;
  // foam web at two scales, sliding over each other: every foam in the sea is torn along these cells
  vec2 drift = wdir * t * 0.05;
  float webA = texture2D(uNoise, p * 0.092 + slopeWarp(c1) - drift).b;
  float webB = texture2D(uNoise, p * 0.019 - slopeWarp(c1) * 0.6 - drift * 0.25).b;
  vec2 slope = (c1 * (1.0 + 0.4 * midK) + c2 * 1.1 * nearK) * rip * 1.5 * uChopK;
  vec3 N = normalize(vN + vec3(slope.x, 0.0, slope.y));
  // the sky reflection follows a gentler normal: at sunset a low, bright horizon reflected through every chop tilt
  // turned the sea into pale camouflage blotches; the full chop still drives the sun glitter below
  vec3 Nsky = normalize(vN + vec3(slope.x, 0.0, slope.y) * mix(0.10, 0.20, nearK));
  vec3 Nflat = normalize(vN);

  // depth colour (SCRAP TIDE, BEAUTIFUL RUIN): sandy shallows -> luminous Sea Glass shelf -> Abyss Blue open water ->
  // ink-blue deep. Beautiful from a distance; the silt, oil and scum below keep it weathered up close.
  // (visual cohesion pass: a little less chroma and a touch of warmth, so the sea sits in the same sun-faded world
  // as the salvage on it instead of reading as a separate, photographic layer)
  vec3 cShore = vec3(0.235, 0.310, 0.245);
  vec3 cShelf = vec3(0.030, 0.205, 0.205);
  vec3 cOpen = vec3(0.012, 0.092, 0.126);
  vec3 cDeep = vec3(0.007, 0.048, 0.080);
  vec3 cAbyss = vec3(0.004, 0.022, 0.044);
  vec3 col = mix(cShore, cShelf, smoothstep(0.0, 1.8, depth));
  col = mix(col, cOpen, smoothstep(1.8, 7.0, depth));
  col = mix(col, cDeep, smoothstep(7.0, 16.0, depth));
  col = mix(col, cAbyss, smoothstep(15.0, 22.0, depth) * 0.8 + swell * 0.3);
  col = mix(col, col * vec3(0.62, 0.64, 0.62), uStorm * 0.6);
  // suspended silt churns the shallows
  col = mix(col, vec3(0.24, 0.22, 0.15), (1.0 - smoothstep(0.0, 4.0, depth)) * noise(p * 0.08 + t * 0.03) * 0.25);

  float cs = caustic(p, t) * (1.0 - smoothstep(0.5, 6.0, depth));
  col += cs * vec3(0.08, 0.16, 0.14) * (1.0 - uNight * 0.8);

  // oil slicks: windrows drawn out down the prevailing wind (WORLD.wind), slow-drifting, that flatten the chop
  vec2 op = vec2(dot(p, vec2(-0.37, -0.93)) * 0.42, dot(p, vec2(0.93, -0.37)));
  float oilN = noise(op * 0.022 + vec2(t * 0.004, -t * 0.003)) * 0.72 + noise(op * 0.09 - t * 0.01) * 0.28;
  float oil = smoothstep(0.68, 0.76, oilN) * smoothstep(1.0, 4.0, depth);
  col *= uAmbient;
  N = normalize(mix(N, Nflat, oil * 0.8));

  vec3 V = normalize(cameraPosition - vWorld);
  // the swell has a body: the sun models its faces, troughs hold the dark, and the tops thin to Sea Glass
  float sunK = (1.0 - uNight * 0.75) * (1.0 - uStorm * 0.45);
  float face = dot(N, uSunDir) - uSunDir.y;
  col *= 1.0 + clamp(face * 1.5, -0.42, 0.7) * sunK;
  float lift = smoothstep(-0.35, 1.0, vWave + (webB - 0.5) * 0.12);
  col += vec3(0.004, 0.050, 0.056) * lift * lift * sunK * uAmbient;
  // shade on the water: the boat, the pier and the towns, broken up by the chop
  float shade = 0.0;
  if (uShadowOn > 0.5) {
    vec4 sc = uShadowM * vec4(vWorld + vec3(slope.x, 0.0, slope.y) * 0.55, 1.0);
    vec2 inS = min(sc.xy, 1.0 - sc.xy);
    if (inS.x > 0.0 && inS.y > 0.0 && sc.z < 1.0) {
      float r = 1.1 / 1024.0;
      shade = step(unpackRGBAToDepth(textureLod(uShadow, sc.xy + vec2(-r, -0.4 * r), 0.0)), sc.z)
            + step(unpackRGBAToDepth(textureLod(uShadow, sc.xy + vec2(0.4 * r, -r), 0.0)), sc.z)
            + step(unpackRGBAToDepth(textureLod(uShadow, sc.xy + vec2(r, 0.4 * r), 0.0)), sc.z)
            + step(unpackRGBAToDepth(textureLod(uShadow, sc.xy + vec2(-0.4 * r, r), 0.0)), sc.z);
      shade *= 0.25 * smoothstep(0.0, 0.08, min(inS.x, inS.y)) * sunK;
    }
  }
  col *= 1.0 - shade * 0.52;
  // subsurface: Sea Glass light through the back of the crests
  float sss = pow(max(0.0, dot(V, -uSunDir) + 0.3), 2.0) * max(0.0, vWave) * (1.0 - uNight);
  col += vec3(0.02, 0.20, 0.21) * sss * 0.85;
  // the slick itself: tar where it lies thick, and only where it thins out at the edge the film's colours, in narrow
  // bands that follow its outline (brass, rose, sea glass), closer together the thinner it gets. A film coloured all
  // over read as purple blotches in the water, not as oil on it.
  float film = (oilN - 0.68) * 38.0 + noise(p * 0.55 + t * 0.03) * 0.9 + dot(N, V) * 1.4;
  vec3 sheen = vec3(0.118, 0.110, 0.088) + vec3(0.072, 0.050, 0.055) * cos(6.2831 * (film + vec3(0.0, 0.13, 0.38)));
  float rim = smoothstep(0.69, 0.725, oilN) * (1.0 - smoothstep(0.735, 0.80, oilN)) * (0.45 + 0.55 * smoothstep(0.35, 0.65, noise(p * 0.9 - t * 0.04)));
  col = mix(col, col * 0.34 + vec3(0.020, 0.018, 0.015) * uAmbient + sheen * rim * (1.0 - uNight * 0.8) * uAmbient, oil * 0.85);

  // reflections
  // a rough sea never mirrors the last degree of sky: its facets lean toward you, so the far water keeps its own blue
  // and takes the sky from above the horizon (it used to turn into bands of horizon-coloured mud)
  float ndv = max(dot(Nsky, V), 0.0);
  float fres = 0.025 + 0.975 * pow(1.0 - min(1.0, ndv * 0.92 + 0.10), 4.6);
  vec3 R = reflect(-V, Nsky);
  float up = max(R.y, 0.0) + 0.20 * (1.0 - ndv);
  vec3 sky = mix(uSkyColor, uSkyTop, pow(smoothstep(0.0, 0.62, up), 0.62));
  // the low sun lays its colour down the water toward you
  float lane = pow(max(dot(normalize(vec3(R.x, 0.12, R.z)), normalize(vec3(uSunDir.x, 0.12, uSunDir.z))), 0.0), 10.0);
  float lowSun = 1.0 - smoothstep(0.12, 0.75, uSunDir.y);
  sky += uSunColor * lane * lowSun * 0.55 * (1.0 - uStorm);
  float fr = clamp(fres * 0.86, 0.0, 0.74);
  // the boat stands in the water: her own box, mirrored (a ray against one oriented box; no second render)
  float mirD = length(p - uHull.xy);
  if (uHullBox.w > 0.0 && mirD < 34.0) {
    vec3 Rh = reflect(-V, normalize(vN * vec3(0.35, 1.0, 0.35) + vec3(slope.x, 0.0, slope.y) * 0.22));
    vec2 ro = vec2(dot(p - uHull.xy, vec2(uHull.w, -uHull.z)), dot(p - uHull.xy, uHull.zw));
    // no straight sides on moving water: the chop drags the outline about
    ro += (vec2(noise(p * 1.9 + t * 0.7), noise(p * 2.3 - t * 0.6)) - 0.5) * 1.5;
    vec2 rd = vec2(dot(Rh.xz, vec2(uHull.w, -uHull.z)), dot(Rh.xz, uHull.zw));
    vec2 inv = 1.0 / (rd + vec2(1e-4) * (step(0.0, rd) * 2.0 - 1.0));
    vec2 t0 = (-uHullBox.yx - ro) * inv, t1 = (uHullBox.yx - ro) * inv;
    vec2 lo = min(t0, t1), hi = max(t0, t1);
    float tn = max(max(lo.x, lo.y), 0.0), tf = min(hi.x, hi.y);
    float hitY = tn * max(Rh.y, 0.02);
    // the chop lifts through it in streaks, more the farther it falls from the hull
    float mir = (1.0 - smoothstep(22.0, 34.0, mirD)) * smoothstep(0.0, 2.2, tf - tn) * (1.0 - smoothstep(uHullBox.z * 0.15, uHullBox.z, hitY + slope.y * 2.2));
    mir *= smoothstep(0.18, 0.62, noise(vec2(ro.x * 0.8, ro.y * 3.2) + t * 0.5) + 0.42 - hitY / uHullBox.z * 0.45);
    col = mix(col, uHullTint * uAmbient * mix(0.16, 1.0, smoothstep(uHullBox.z * 0.12, uHullBox.z * 0.45, hitY)), mir * uHullBox.w * (0.07 + fr * 0.8));
    fr *= 1.0 - mir * uHullBox.w * 0.7;
  }
  col = mix(col, sky * vec3(0.86, 0.90, 0.90), fr);
  vec3 H = normalize(uSunDir + V);
  float ndh = max(dot(N, H), 0.0);
  // glints: crisp cut-out highlights out on the water (the toon world's language), but close to the camera they would
  // be big hard white flecks scattered over the foreground, so there they melt into the soft sheen
  float crisp = smoothstep(10.0, 45.0, camD);
  float glint = pow(ndh, mix(1400.0, 200.0, uStorm));
  float spec = smoothstep(0.14, 0.34, glint) * 0.55 * crisp + glint * (0.12 + 0.1 * (1.0 - crisp)) + pow(ndh, 90.0) * 0.03 + pow(ndh, 600.0) * oil * 0.8;
  col += uSunColor * spec * mix(1.35, 0.5, uNight) * (1.0 - uStorm * 0.7) * (1.0 - shade);

  // foam: shoreline, reef breakers, wave crests (more in storms), and the boat's wake
  float fn = noise(p * 0.9 + vec2(t*0.6, -t*0.3));
  float shoreBand = 1.0 - smoothstep(0.0, 0.55 + fn*0.35, depth);
  float pulse = 0.5 + 0.5 * sin(depth * 9.0 - t * 2.4 + fn * 3.0);
  float foam = shoreBand * (0.55 + 0.45 * pulse);
  foam = max(foam, reef * smoothstep(0.35, 0.75, fn + 0.25 * sin(t*3.0 + p.x*0.4)));
  // whitecaps: crests break into torn lace, never solid blobs of paint
  float crest = smoothstep(0.62 - uStorm * 0.42, 1.12, vWave + fn * 0.30) * (0.34 + swell * 0.34 + uStorm * 0.52);
  crest = max(crest, smoothstep(1.15, 1.5, vWave) * 1.5); // a rogue wave's lip: white water from end to end
  // it breaks along the web: whole at the very top, cells opening as it slides down the back
  foam = max(foam, crest * smoothstep(0.42, 0.74, max(webA, webB * 0.9) * 0.46 + noise(p * 6.1 - t * 0.5) * 0.30 + crest * 0.36));
  // the wake: one continuous trail along the boat's track (uWake runs from the stern, newest first). White water
  // boils off the transom and breaks up into marbled lace; two thin bow-wave crests peel away from it in a V. Every
  // part thins as it ages by losing cover (see softFoam), never as a painted stripe with a hard edge
  float aer = 0.0; // water the hull has churned: pale, full of air, wider than the foam and longer lived
  float wk = 0.0;
  // as wide as the hull that made it (a twin hull spreads a broad wake; 0.55 m when the hull isn't known)
  float wakeBase = max(0.55, (uHullSize.y + uHullSize.z) * 0.75);
  for (int i = 0; i < ${WAKE_N} - 1; i++) {
    vec4 a = uWake[i];
    vec4 b = uWake[i + 1];
    if (a.w <= 0.0 || b.w <= 0.0) continue;
    vec2 ab = b.xy - a.xy;
    float L2 = dot(ab, ab);
    if (L2 > 64.0) continue; // a jump (teleport, respawn): no bridge across it
    float hr = dot(p - a.xy, ab) / max(L2, 1e-4);
    float h = clamp(hr, 0.0, 1.0);
    // the edges run along each piece only: wrapped round its end caps they drew rungs across a fast boat's trail
    float side = smoothstep(-0.16, -0.03, hr) * (1.0 - smoothstep(1.03, 1.16, hr)); // overlap: no gap at the joints
    float d = length(p - a.xy - ab * h);
    float age = mix(a.z, b.z, h);
    float a01 = clamp(age / uWakeShape.y, 0.0, 1.0);
    float w = (wakeBase + age * ${WAKE_SPREAD.toFixed(2)}) * uWakeShape.x;
    float aw = (0.24 + age * 0.3) * uWakeShape.x; // half the width of a crest of the V, below
    if (d > min(w * 1.3, max(w * 1.05, w * 0.94 + aw))) continue; // past the churned water and the V: nothing to draw
    // the wash: as wide as the stern left it (it does not open with the V), boiling at first, then rags
    float ww = (wakeBase * 0.72 + age * 0.35) * uWakeShape.x;
    float core = (1.0 - smoothstep(ww * 0.35, ww * 1.15, d)) * mix(0.98, 0.2, smoothstep(0.0, 0.7, a01)) * (1.0 - smoothstep(0.55, 1.0, a01));
    // the V: a crest that starts at the hull's quarter and runs outward, narrow, widening and tearing as it goes
    float arms = (1.0 - smoothstep(aw * 0.2, aw, abs(d - w * 0.94))) * (0.74 - 0.5 * a01) * (1.0 - smoothstep(0.6, 1.0, a01)) * side;
    aer = max(aer, (1.0 - smoothstep(w * 0.1, w * 1.05, d)) * (1.0 - a01) * mix(a.w, b.w, h));
    wk = max(wk, max(core, arms) * mix(a.w, b.w, h));
  }
  // torn lace: dense where the wake is strong, only the lace's peaks survive as it fades
  float softFoam = smoothstep(0.50, 0.68, webA * 0.24 + noise(p * 4.6 + vec2(t * 0.5, -t * 0.35)) * 0.26 + noise(p * 12.5 - vec2(t * 0.9, t * 0.2)) * 0.24 + wk * 0.52) * min(1.0, wk * 1.8);
  // hull collar: water piles up and breaks into foam where it meets the hull, so the boat sits IN the sea; a bow
  // wave builds with speed
  if (uHullSize.x > 0.0) {
    vec2 hd = p - uHull.xy;
    vec2 lp = vec2(abs(abs(dot(hd, vec2(uHull.w, -uHull.z))) - uHullSize.z), dot(hd, uHull.zw));
    float al = lp.y / uHullSize.x;
    float e = length(vec2(lp.x / uHullSize.y, al));
    float dm = (e - 1.0) * uHullSize.y;
    float bow = smoothstep(0.2, 1.0, al) * uHullSize.w;
    float reach = 0.32 + bow * 0.9 + uHullSize.w * 0.25;
    // thickest against the hull and at the bow, thinning to lace along the sides and outward (not a solid ring)
    float collar = smoothstep(-0.12, 0.02, dm) * (1.0 - smoothstep(0.0, reach, max(dm, 0.0)));
    float churn = noise(p * 3.1 + vec2(t * 1.3, -t * 0.9)) * 0.55 + noise(p * 8.5 - vec2(t * 1.7, t * 0.6)) * 0.45;
    float c = collar * (0.55 + bow * 0.7 + uHullSize.w * 0.15);
    softFoam = max(softFoam, c * smoothstep(0.32, 0.72, churn + c * 0.45 - 0.15));
  }
  // spindrift: long scum lines blown along the wind, thicker in a blow
  vec2 wd = normalize(vec2(0.94, 0.34));
  float along = dot(p, wd), across = dot(p, vec2(-wd.y, wd.x));
  float streaks = smoothstep(0.78, 0.96, noise(vec2(along * 0.025 - t * 0.12, across * 0.55)) * 0.8 + noise(p * 0.4) * 0.2);
  foam = max(foam, streaks * (0.35 + uStorm * 0.6) * smoothstep(2.0, 6.0, depth));
  foam *= 1.0 - oil * 0.7;
  if (aer > 0.0) col = mix(col, vec3(0.10, 0.36, 0.37) * uAmbient, aer * (0.2 + 0.26 * noise(p * 0.55 + t * 0.05)) * (1.0 - uNight * 0.5));
  // surf and scum tear along the same web, so a broad patch is lace and never a flat white shape
  // (0.29: below it even the densest web leaves nothing, and most of the sea has no foam to tear)
  if (foam <= 0.29) foam = 0.0;
  else foam = smoothstep(0.4, 0.72, foam * (0.16 + 0.62 * max(webA, webB * 0.8) + 0.30 * noise(p * 4.1 - t * 0.3) + 0.26 * noise(p * 11.3 + t * 0.4)));
  // the boat's own foam keeps its torn, soft edge (the toon cut above would turn it back into a cut-out sticker)
  foam = max(foam, softFoam * (1.0 - oil * 0.7) * 0.92);
  // foam here is never white: salt-scum the colour of old bone, stained by the water under it
  vec3 foamCol = mix(vec3(0.78, 0.76, 0.68), uSkyColor, 0.18) * (uAmbient * 0.6 + 0.4);
  foamCol *= (0.85 + 0.15 * fn) * (1.0 - shade * 0.35);
  col = mix(col, foamCol, foam * 0.82);

  float alpha = mix(0.5, 0.97, smoothstep(0.0, 6.0, depth));
  // over Harbour Street the sea is clear enough to look down into, near the boat and not at a glancing angle
  if (uStreetBox.z > 0.0) {
    vec2 so = p - uStreet.xy;
    float su = dot(so, uStreet.zw), sv = abs(dot(so, vec2(uStreet.w, -uStreet.z)));
    sv += (webB - 0.5) * 5.0;
    su += (webB - 0.5) * 6.0;
    float over = smoothstep(-7.0, 5.0, su) * (1.0 - smoothstep(uStreetBox.x + 4.0, uStreetBox.x + 16.0, su)) * (1.0 - smoothstep(uStreetBox.y - 4.0, uStreetBox.y + 7.0, sv));
    over *= uStreetBox.z * (1.0 - smoothstep(26.0, 74.0, camD)) * (1.0 - uStorm);
    alpha = mix(alpha, clamp(0.16 + fr * 0.75 + (webB - 0.5) * 0.16 + oil * 0.3, 0.0, 1.0), over);
  }
  alpha = max(alpha, foam * 0.95);

  // the same highlight shoulder as the toon materials (materials.ts GRADE_FRAG)
  vec3 over = max(col - 0.72, 0.0);
  col = min(col, 0.72) + over / (1.0 + over * 2.6);

  float dist = length(cameraPosition - vWorld);
  float fog = smoothstep(uFogNear, uFogFar, dist);
  col = mix(col, uFogColor, fog);
  alpha = mix(alpha, 1.0, fog);
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`;

/**
 * D10 B2 item 1 (src/world/renderOpt.ts, docs/perf/D10.md §17): the sea shader with the work skipped wherever its
 * result is exactly zero, derived from the shipped `frag` above (which stays untouched as the A/B control) by exact
 * edits, each of which must apply once. Every guard only skips a term where the shipped code multiplies it by zero,
 * mixes it in at weight zero or takes the max of it with zero against a value already >= 0:
 *  1 past the fog's far edge the shipped tail mixes everything to exactly the fog colour (fog = smoothstep(...) = 1).
 *    The test sits after the chop texture reads, so every texture read keeps the shipped control flow (and the same
 *    implicit derivatives for its mip level).
 *  2 silt: weight 1 - smoothstep(0, 4, depth) = 0 from depth 4.     3 caustics: 1 - smoothstep(0.5, 6, depth) = 0 from 6.
 *  4 the oil film: mixed in at oil * 0.85, so nothing without oil.  5 whitecap tearing: scaled by the crest, 0 off crests.
 *  6 the wake loop: only inside the box round every live wake point, grown by the loop's own reach (d > w * 1.3 skips a
 *    piece), computed on the CPU each frame (wakeBox); outside it every piece is skipped and wk stays 0.
 *  7 wake lace: scaled by wk.   8 hull-collar churn: scaled by the collar.   9 spindrift: smoothstep(2, 6, depth) = 0 to 2.
 */
export function leanOceanFrag(src: string): string {
  let s = src;
  const swap = (a: string, b: string) => {
    if (s.split(a).length !== 2) throw new Error(`leanOceanFrag: the shipped sea shader changed (${a.trim().slice(0, 48)}…)`);
    s = s.replace(a, b);
  };
  // 1
  swap('  vec3 Nflat = normalize(vN);\n', '  vec3 Nflat = normalize(vN);\n  if (length(cameraPosition - vWorld) >= uFogFar) {\n    gl_FragColor = vec4(uFogColor, 1.0);\n    #include <colorspace_fragment>\n    return;\n  }\n');
  // 2, 3
  swap('  col = mix(col, vec3(0.24, 0.22, 0.15), (1.0 - smoothstep(0.0, 4.0, depth))', '  if (depth < 4.0) col = mix(col, vec3(0.24, 0.22, 0.15), (1.0 - smoothstep(0.0, 4.0, depth))');
  swap('  float cs = caustic(p, t) * (1.0 - smoothstep(0.5, 6.0, depth));\n  col += cs * vec3(0.08, 0.16, 0.14) * (1.0 - uNight * 0.8);\n', '  if (depth < 6.0) {\n  float cs = caustic(p, t) * (1.0 - smoothstep(0.5, 6.0, depth));\n  col += cs * vec3(0.08, 0.16, 0.14) * (1.0 - uNight * 0.8);\n  }\n');
  // 4
  swap('  float film = ', '  if (oil > 0.0) {\n  float film = ');
  swap('  // reflections\n', '  }\n  // reflections\n');
  // 5
  swap('  foam = max(foam, crest * ', '  if (crest > 0.0) foam = max(foam, crest * ');
  // 6
  swap('uniform vec2 uWakeShape;', 'uniform vec4 uWakeBox;   // D10: x0, z0, x1, z1 round every live wake point and its reach (Ocean.wakeBox)\nuniform vec2 uWakeShape;');
  swap('  float wk = 0.0;\n', '  float wk = 0.0;\n  if (all(greaterThan(p, uWakeBox.xy)) && all(lessThan(p, uWakeBox.zw))) {\n');
  swap('  // torn lace: dense where the wake is strong', '  }\n  // torn lace: dense where the wake is strong');
  // 7
  swap('  float softFoam = ', '  float softFoam = 0.0;\n  if (wk > 0.0) softFoam = ');
  // 8
  swap(
    '    float churn = noise(p * 3.1 + vec2(t * 1.3, -t * 0.9)) * 0.55 + noise(p * 8.5 - vec2(t * 1.7, t * 0.6)) * 0.45;\n    float c = collar * (0.55 + bow * 0.7 + uHullSize.w * 0.15);\n    softFoam = max(softFoam, c * smoothstep(0.32, 0.72, churn + c * 0.45 - 0.15));\n',
    '    if (collar > 0.0) {\n    float churn = noise(p * 3.1 + vec2(t * 1.3, -t * 0.9)) * 0.55 + noise(p * 8.5 - vec2(t * 1.7, t * 0.6)) * 0.45;\n    float c = collar * (0.55 + bow * 0.7 + uHullSize.w * 0.15);\n    softFoam = max(softFoam, c * smoothstep(0.32, 0.72, churn + c * 0.45 - 0.15));\n    }\n'
  );
  // 9
  swap(
    '  float streaks = smoothstep(0.78, 0.96, noise(vec2(along * 0.025 - t * 0.12, across * 0.55)) * 0.8 + noise(p * 0.4) * 0.2);\n  foam = max(foam, streaks * (0.35 + uStorm * 0.6) * smoothstep(2.0, 6.0, depth));\n',
    '  if (depth > 2.0) {\n  float streaks = smoothstep(0.78, 0.96, noise(vec2(along * 0.025 - t * 0.12, across * 0.55)) * 0.8 + noise(p * 0.4) * 0.2);\n  foam = max(foam, streaks * (0.35 + uStorm * 0.6) * smoothstep(2.0, 6.0, depth));\n  }\n'
  );
  return s;
}
export const OCEAN_FRAG = frag;

/**
 * The lean shader's wake box: every point the wake loop can reach. Each piece of the ribbon runs between two live
 * points and reaches w * 1.3 from its centre line, with w growing with age, largest at one of its ends; so the box of
 * the live points grown by the largest end reach (plus a centimetre for float rounding) holds every pixel the loop can
 * touch. No live points: an empty box (the loop is skipped everywhere, as every piece would be).
 */
export function wakeBox(points: readonly THREE.Vector4[], hullSize: THREE.Vector4, wakeShape: THREE.Vector2, out: THREE.Vector4) {
  const base = Math.max(0.55, (hullSize.y + hullSize.z) * 0.75);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, reach = 0;
  for (const a of points)
    if (a.w > 0) {
      x0 = Math.min(x0, a.x);
      z0 = Math.min(z0, a.y);
      x1 = Math.max(x1, a.x);
      z1 = Math.max(z1, a.y);
      reach = Math.max(reach, (base + a.z * WAKE_SPREAD) * wakeShape.x * 1.3);
    }
  if (x0 > x1) return out.set(1e9, 1e9, -1e9, -1e9);
  const m = reach + 0.01;
  return out.set(x0 - m, z0 - m, x1 + m, z1 + m);
}

// Waterline foam round every solid thing in the sea, drawn on the exact outline the hull collides with
// (src/world/hazards.ts): a crisp scum line where steel meets water, lace lapping a couple of metres out from it,
// riding the same swell as the sea. It brightens as your boat comes close, so you can read the gap you are threading.
const lineVert = /* glsl */ `
uniform float uTime;
uniform float uStorm;
uniform sampler2D uDepth;
uniform vec3 uWorld;
attribute vec2 aRing; // x: 0 on the outline .. 1 at the foam's outer edge; y: metres round the outline
varying vec2 vRing;
varying vec3 vWorld;
${waveGLSL}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec2 duv = (wp.xz - uWorld.xy) / uWorld.z;
  vec4 dt = texture2D(uDepth, duv);
  float depth = dt.r * dt.r * 22.0;
  float amp = (0.22 + 0.78 * smoothstep(0.5, 10.0, depth)) * (1.0 + dt.b * 1.6) * (1.0 + uStorm * 2.4);
  vec2 p = wp.xz;
  float h = 0.0;
  vec2 disp = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 d = WD[i].xy; float k = WD[i].z; float w = WD[i].w;
    float a = WA[i].x * amp;
    float ph = k * dot(d, p) - w * uTime;
    h += a * sin(ph);
    disp += d * (WA[i].y * a * cos(ph) * 0.8);
  }
  if (uRogueH > 0.0) {
    float ridge; vec2 sl;
    h += rogueWave(p, depth, ridge, sl);
  }
  wp.xz += disp;
  wp.y += h + 0.05;
  vRing = aRing;
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
const lineFrag = /* glsl */ `
uniform float uTime;
uniform vec3 uSkyColor;
uniform vec3 uAmbient;
uniform vec4 uHull;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vRing;
varying vec3 vWorld;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  float e = vRing.x;
  float near = 1.0 - smoothstep(5.0, 30.0, distance(vWorld.xz, uHull.xy));
  // three sizes of tear, so the lace is as fine as the sea's own foam and never soft pale blots
  float n = noise(vWorld.xz * 1.6 + vec2(uTime * 0.5, -uTime * 0.3)) * 0.36 + noise(vWorld.xz * 4.7 - uTime * 0.4) * 0.34 + noise(vWorld.xz * 12.3 + uTime * 0.5) * 0.30;
  // the scum line where steel meets water: frayed, never a drawn stroke; firmer as you come close
  float line = (1.0 - smoothstep(0.03, 0.14 + 0.06 * near, e)) * smoothstep(0.22, 0.6, n + 0.25 * near);
  // lace lapping out from it: a slow surge travels round the outline, torn by noise
  float surge = 0.5 + 0.5 * sin(vRing.y * 0.9 - uTime * 1.6 + 2.0 * sin(vRing.y * 0.23 + uTime * 0.5));
  float reach = mix(0.35, 0.9, surge) * mix(0.7, 1.0, near);
  float lace = smoothstep(0.36, 0.50, (1.0 - smoothstep(0.0, reach, e)) * n);
  float a = max(line * 0.8, lace * 0.6) * mix(0.5, 1.0, near);
  vec3 col = mix(vec3(0.78, 0.76, 0.68), uSkyColor, 0.18) * (uAmbient * 0.6 + 0.4);
  float fog = smoothstep(uFogNear, uFogFar, length(cameraPosition - vWorld));
  col = mix(col, uFogColor, fog);
  a *= 1.0 - fog;
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;

export class Ocean {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  private wake: THREE.Vector4[] = [];
  private wakeHead = 0;
  private wakeTimer = 0;

  constructor(scene: THREE.Scene) {
    const tex = buildDepthTexture();
    const half = WORLD.size / 2;
    for (let i = 0; i < WAKE_N; i++) this.wake.push(new THREE.Vector4(0, 0, 0, 0));
    for (let i = 0; i < WAKE_N; i++) this.wakeOrdered.push(new THREE.Vector4(0, 0, 0, 0));
    this.uniforms = {
      uTime: { value: 0 },
      uStorm: { value: 0 },
      uNight: { value: 0 },
      uDepth: { value: tex },
      uRogue: { value: new THREE.Vector4(0, 0, 0, 1) },
      uRogueH: { value: 0 },
      uWorld: { value: new THREE.Vector3(-half, -half, WORLD.size) },
      uSunDir: { value: new THREE.Vector3(0.5, 0.6, -0.4).normalize() },
      uSunColor: { value: new THREE.Color('#fff4dc') },
      uFogColor: { value: new THREE.Color('#c1e5ee') },
      uFogNear: { value: 240 },
      uFogFar: { value: 1000 },
      uSkyColor: { value: new THREE.Color('#c4ebf4') },
      uSkyTop: { value: new THREE.Color('#2f86d8') },
      uAmbient: { value: new THREE.Color(1, 1, 1) },
      uWake: { value: this.wakeOrdered },
      uWakeShape: { value: new THREE.Vector2(1, WAKE_LIFE) },
      uHull: { value: new THREE.Vector4(0, 0, 0, 1) },
      uHullSize: { value: new THREE.Vector4(0, 1, 0, 0) },
      uChop: { value: null },
      uChopK: { value: 0 },
      uNoise: { value: noiseTexture() },
      uShadow: { value: null },
      uShadowM: { value: new THREE.Matrix4() },
      uShadowOn: { value: 0 },
      uHullBox: { value: new THREE.Vector4(0, 0, 1, 0) },
      uHullTint: { value: new THREE.Color(0.1, 0.1, 0.1) },
      uStreet: { value: new THREE.Vector4(STREET.x, STREET.z, STREET.dx, STREET.dz) },
      uStreetBox: { value: new THREE.Vector3(STREET.len, STREET.half, 0) },
    };
    // wind chop: a tileable Tessendorf FFT normal map from GITCRAFT WorldCraft (creative/ocean), 69 KB
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/tb_sea_chop_normal.png`, (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = 4;
      this.uniforms.uChop.value = t;
      this.uniforms.uChopK.value = 1;
    });
    // nested rings, finest round the camera, world-stable as it moves (oceanGrid, OCEAN_MORPH above)
    const grid = oceanGrid();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(grid.pos, 3));
    geo.setAttribute('aOdd', new THREE.Float32BufferAttribute(grid.odd, 2));
    geo.setAttribute('aLevel', new THREE.Float32BufferAttribute(grid.level, 1));
    geo.setIndex(new THREE.BufferAttribute(grid.idx, 1));
    this.uniforms.uFocus = { value: new THREE.Vector2() };
    this.uniforms.uMorph = { value: OCEAN_MORPH.map(([a, b]) => new THREE.Vector2(a, b)) };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
    });
    this.shippedMat = mat;
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.renderOrder = 1;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050a0b }));
    floor.position.y = -21;
    scene.add(floor);
  }

  /** The waterline foam round every hazard (see lineVert): one mesh, built once the drowned world is placed. */
  hazardLines(list: Hazard[], scene: THREE.Scene) {
    const OUT = 2.4, IN = 0.25; // foam reaches 2.4 m out; a hair inward so the swell's sideways sway never opens a gap
    const pos: number[] = [], ring: number[] = [], idx: number[] = [];
    for (const h of list) {
      const p = h.pts, n = p.length / 2;
      if (n < 3) continue;
      const base = pos.length / 3;
      let run = 0;
      for (let i = 0; i <= n; i++) {
        const k = i % n, a = (k - 1 + n) % n, c = (k + 1) % n;
        const x = p[k * 2], z = p[k * 2 + 1];
        if (i > 0) run += Math.hypot(x - p[((i - 1) % n) * 2], z - p[((i - 1) % n) * 2 + 1]);
        // the corner's outward direction: the mean of its two edges' normals, held to a sane mitre
        const e0x = x - p[a * 2], e0z = z - p[a * 2 + 1], e1x = p[c * 2] - x, e1z = p[c * 2 + 1] - z;
        const l0 = Math.hypot(e0x, e0z) || 1, l1 = Math.hypot(e1x, e1z) || 1;
        let nx = e0z / l0 + e1z / l1, nz = -e0x / l0 - e1x / l1;
        const nl = Math.hypot(nx, nz) || 1;
        nx /= nl;
        nz /= nl;
        const cosHalf = Math.max(0.5, nx * (e1z / l1) + nz * (-e1x / l1));
        const m = 1 / cosHalf;
        pos.push(x - nx * IN, 0, z - nz * IN, x + nx * OUT * m, 0, z + nz * OUT * m);
        ring.push(0, run, 1, run);
        if (i > 0) {
          const v = base + i * 2;
          idx.push(v - 2, v - 1, v, v - 1, v + 1, v);
        }
      }
    }
    if (!idx.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aRing', new THREE.Float32BufferAttribute(ring, 2));
    geo.setIndex(idx);
    const u = this.uniforms;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: u.uTime, uStorm: u.uStorm, uDepth: u.uDepth, uWorld: u.uWorld, uRogue: u.uRogue, uRogueH: u.uRogueH, uSkyColor: u.uSkyColor, uAmbient: u.uAmbient, uHull: u.uHull, uFogColor: u.uFogColor, uFogNear: u.uFogNear, uFogFar: u.uFogFar },
      vertexShader: lineVert,
      fragmentShader: lineFrag,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  /**
   * Narrow (portrait phone) screens see the wake trail close and large; shrink the puffs and shorten their life
   * there. aspect = width / height.
   */
  setWakeAspect(aspect: number) {
    const k = Math.min(1, Math.max(0.45, aspect));
    this.uniforms.uWakeShape.value.set(0.7 + 0.3 * k, WAKE_LIFE * (0.75 + 0.25 * k));
  }

  /** Where the player's hull meets the water (the foam collar). halfLen 0 hides it (the captain is ashore). */
  setHull(x: number, z: number, heading: number, halfLen: number, halfBeam: number, twinOffset: number, speed01: number) {
    this.uniforms.uHull.value.set(x, z, Math.sin(heading), Math.cos(heading));
    this.uniforms.uHullSize.value.set(halfLen, halfBeam, twinOffset, speed01);
  }

  /** How clear the sea is over Harbour Street, 0 to 1 (0 also when nobody is near: then it costs nothing). */
  look(clear: number) {
    this.uniforms.uStreetBox.value.z = clear;
  }

  /** The boat's reflection: her box above the water and the colour of her sides. strength 0 hides it. */
  setReflection(halfLen: number, halfWidth: number, height: number, strength: number, tint?: THREE.ColorRepresentation) {
    this.uniforms.uHullBox.value.set(halfLen, halfWidth, height, strength);
    if (tint !== undefined) this.uniforms.uHullTint.value.set(tint);
  }

  /** The sun whose shadows fall on the water. Its map is drawn before the sea each frame, so the two always agree. */
  shadowsFrom(light: THREE.DirectionalLight) {
    this.sun = light;
    this.uniforms.uShadowM.value = light.shadow.matrix;
  }
  private sun: THREE.DirectionalLight | null = null;

  /** Drop a wake point (call every frame while the boat moves). strength 0..1 */
  addWake(x: number, z: number, strength: number, dt: number) {
    this.stern.set(x, z, 0, strength); // the ribbon always reaches the stern, between dropped points too
    this.sternFresh = true;
    this.wakeTimer -= dt;
    if (this.wakeTimer > 0) return;
    this.wakeTimer = 0.11;
    const w = this.wake[this.wakeHead];
    w.set(x, z, 0, strength);
    this.wakeHead = (this.wakeHead + 1) % WAKE_N;
  }
  /** The shipped sea material (the A/B control) and the lean one (D10 B2 item 1), made on first use. */
  private shippedMat: THREE.ShaderMaterial;
  private leanMat: THREE.ShaderMaterial | null = null;
  /** Draw the sea with the lean shader (identical pixels, less work) or the shipped one (src/world/renderOpt.ts). */
  optimize(on: boolean) {
    if (on && !this.leanMat) {
      const box = { value: new THREE.Vector4(1e9, 1e9, -1e9, -1e9) };
      const m = this.shippedMat;
      // the same uniform objects as the shipped material (one update drives both), plus the wake box
      this.leanMat = new THREE.ShaderMaterial({ uniforms: { ...this.uniforms, uWakeBox: box }, vertexShader: m.vertexShader, fragmentShader: leanOceanFrag(m.fragmentShader), transparent: true, depthWrite: false });
      const u = this.uniforms;
      // at draw time, after everything this frame has set the wake, the hull and the wake shape
      this.mesh.onBeforeRender = (_r, _s, _c, _g, mat) => {
        if (mat === this.leanMat) wakeBox(u.uWake.value, u.uHullSize.value, u.uWakeShape.value, box.value);
      };
    }
    this.mesh.material = on ? this.leanMat! : this.shippedMat;
  }
  private stern = new THREE.Vector4();
  private sternFresh = false;
  /** the shader's copy, in track order: the live stern first, then the dropped points newest to oldest */
  private wakeOrdered: THREE.Vector4[] = [];

  update(t: number, dt: number, focus: THREE.Vector3) {
    this.uniforms.uTime.value = t;
    this.uniforms.uRogue.value.set(rogue.x, rogue.z, rogue.s, rogue.c);
    this.uniforms.uRogueH.value = rogue.h;
    const map = this.sun?.shadow.map?.texture ?? null; // null until the first frame has drawn it
    this.uniforms.uShadow.value = map;
    this.uniforms.uShadowOn.value = map ? 1 : 0;
    for (const w of this.wake) if (w.w > 0) {
      w.z += dt;
      if (w.z > this.uniforms.uWakeShape.value.y) w.w = 0;
    }
    const out = this.wakeOrdered;
    out[0].copy(this.stern);
    if (!this.sternFresh) out[0].w = 0;
    this.sternFresh = false;
    for (let k = 1; k < WAKE_N; k++) out[k].copy(this.wake[(this.wakeHead - k + WAKE_N * 2) % WAKE_N]);
    // recentre on the camera by whole steps of the coarsest lattice: every vertex lands on a point its ring sampled
    // before, so the sea does not shift; the rings geomorph by the camera's own (continuous) distance
    this.mesh.position.x = Math.round(focus.x / OCEAN_SNAP) * OCEAN_SNAP;
    this.mesh.position.z = Math.round(focus.z / OCEAN_SNAP) * OCEAN_SNAP;
    (this.uniforms.uFocus.value as THREE.Vector2).set(focus.x, focus.z);
  }

  /** Surface height + approximate slope for floating objects. */
  sample(x: number, z: number, t: number) {
    const h = heightAt(x, z);
    const depth = Math.max(0, -h);
    const amp = waveAmp(depth, swellFactor(x, z));
    const y = waveHeight(x, z, t, amp) + rogueHeight(x, z, depth);
    const yx = waveHeight(x + 1, z, t, amp) + rogueHeight(x + 1, z, depth);
    const yz = waveHeight(x, z + 1, t, amp) + rogueHeight(x, z + 1, depth);
    return { y, dx: yx - y, dz: yz - y, depth };
  }
}
