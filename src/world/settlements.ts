// Settlement signatures (Phase 3, Batch 4, docs/reforged/phase3/): one structure per port that names it from the sea,
// in silhouette alone. Driftholm's is the Signal Stack (src/world/jury.ts). These are the other two:
//
//   ROOFTOP HOLLOW  the roof plant of a drowned apartment block, crowned with salvaged satellite dishes that do every
//                   job but receive: dishes turned face-up as rain catchers piped into the water tanks, stacked on a
//                   pole as drying trays for the catch, and one hung upside down as a parasol over the gutting bench.
//                   Silhouette: a block wearing a broad, uneven canopy of discs.
//   RIG HELIOS      the production platform's own flare boom, taken over: a stair street of planks laid up the boom's
//                   truss, with stalls hung off it wherever they fit (half a shipping container on chain slings, a
//                   crane's man-basket, a tarp lean-to on a scaffold landing), and the flare still burning at the tip
//                   as the port's beacon. Silhouette: a thick diagonal arm of boxes climbing to a flame.
//
// Night light is what the people would need and could rig: a work lamp over each counter and bench, a lamp where a
// ladder lands, a floodlight on the water where boats tie up. No strings of bulbs for show.
//
// Output is plain vertex-coloured geometry in a Kit (jury.ts), merged into each settlement's existing static batch
// (drowned.ts): no new draw calls. Plastic is painted from the five style.ts accents so the shader fades it.
import * as THREE from 'three';
import { Kit, RUSTFANG } from './jury';
import { PLASTIC_ACCENTS as ACC } from './style';
import { SALVAGE } from './shanty';

type V3 = [number, number, number];

/** Galvanised dish steel, sun-chalked: the dishes' own colour, never painted. */
const DISH = ['#c9c8bf', '#b4b8b2', '#d6d1c2'] as const;
const WATER = '#4d6a6e'; // rainwater standing in a dish, under a grey sky
const STEEL = '#7e8b8d';
const CATCH = ['#aeb8b8', '#8f9c9e', '#c2b59a'] as const; // split fish drying: silver, grey, salted

/**
 * A satellite dish as a lathed shell with real thickness, so it reads from above (the inside) and below (the back).
 * Opening up the local +Y axis; rim at y = 0, radius r, depth d. Turn it with `rot` (x, y, z).
 */
function dish(k: Kit, r: number, d: number, pos: V3, color: string, rot: V3 = [0, 0, 0], seg = 12) {
  const t = Math.max(0.05, r * 0.025);
  const pts: THREE.Vector2[] = [];
  const us = [0.02, 0.55, 1];
  for (const u of us) pts.push(new THREE.Vector2(u * r, d * (u * u - 1) - t)); // the back, centre to rim
  pts.push(new THREE.Vector2(r + t, 0.02)); // the rolled rim
  for (const u of [...us].reverse()) pts.push(new THREE.Vector2(u * r, d * (u * u - 1))); // the face, rim to centre
  return k.add(new THREE.LatheGeometry(pts, seg), color, pos, rot, 0.04);
}

/** Water standing in a face-up dish: a flat disc just under its rim. */
function puddle(k: Kit, r: number, d: number, pos: V3) {
  const depth = d * 0.35;
  const rr = r * Math.sqrt(1 - depth / d) * 0.98;
  k.add(new THREE.CircleGeometry(rr, 12).rotateX(-Math.PI / 2), WATER, [pos[0], pos[1] - depth, pos[2]], [0, 0, 0], 0.02);
}

/** Lamplit timber: a work surface under a lamp. Unlit glow, so by day it reads as pale wood in the shade, at night as lit. */
const LAMPLIT = '#b08a5a';

/**
 * A caged work lamp: the lit lens (glow, a little larger than life so it carries at night) and the wire guard around
 * it. Hung at `pos`, facing down. `under`: the surface it lights, [w, d, y below the lamp, yaw], drawn lamplit.
 */
function workLamp(k: Kit, pos: V3, size = 0.32, under?: [number, number, number, number]) {
  k.cyl(size * 0.75, size * 0.55, size * 0.7, [pos[0], pos[1] + size * 0.45, pos[2]], '#2b2f36', [0, 0, 0], 8);
  k.glow(new THREE.SphereGeometry(size * 0.85, 8, 5), SALVAGE.lamp, pos);
  if (under) k.glow(new THREE.BoxGeometry(under[0], 0.03, under[1]), LAMPLIT, [pos[0], pos[1] - under[2], pos[2]], [0, under[3], 0]);
  k.torus(size * 0.62, 0.025, [pos[0], pos[1] - size * 0.1, pos[2]], STEEL, [Math.PI / 2, 0, 0], Math.PI * 2, 8);
}

/** A string of split fish hung from a line between a and b (the drying racks' catch). */
function fishLine(k: Kit, a: V3, b: V3, n: number, len = 0.55) {
  k.beam(a, b, 0.03, SALVAGE.rope, 3);
  for (let i = 1; i <= n; i++) {
    const u = i / (n + 1);
    const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - len / 2 - 0.04, a[2] + (b[2] - a[2]) * u];
    k.box(0.22, len, 0.05, p, CATCH[i % CATCH.length], [0, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, 0]);
  }
}

// ───────────────────────────── Rooftop Hollow: the dish farm ─────────────────────────────

/**
 * Rooftop Hollow's roof plant, in the tower block's own frame (tb_tower_brick: roof x −9..9, z −6..6) with y = 0 on
 * the roof. Kept clear of what is already up there: the model's blue-tarp shack (x −6.5..−1.5, z −3..1), the fish
 * market (x 0.5..6.5, z −5.5..−0.5), the water module (about (−4, 2.5)) and the wind turbine (about (6, 3)).
 */
export function dishFarm(k: Kit) {
  const start = k.mark();
  const startGlow = k.glows.length;
  // ── the tank stand on the north-west corner: two roof tanks on a scaffold table, higher than anything but the dishes
  const tx = -6.8, tz = -4.4, ty = 3.2;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.beam([tx + sx * 1.9, 0, tz + sz * 1.3], [tx + sx * 1.9, ty, tz + sz * 1.3], 0.16, STEEL, 6);
  for (const sz of [-1, 1]) k.beam([tx - 1.9, ty * 0.5, tz + sz * 1.3], [tx + 1.9, ty * 0.5, tz + sz * 1.3], 0.08, SALVAGE.rust[0], 5);
  k.box(4.3, 0.18, 3.1, [tx, ty, tz], SALVAGE.wood[3]);
  k.cyl(1.25, 1.25, 2.6, [tx - 0.95, ty + 1.39, tz], ACC.bleachWhite, [0, 0, 0], 14); // a plastic roof tank
  k.cyl(1.3, 1.3, 0.12, [tx - 0.95, ty + 2.72, tz], '#c8c0ad', [0, 0, 0], 14);
  k.cyl(1.0, 1.0, 2.2, [tx + 1.15, ty + 1.19, tz], SALVAGE.tin[1], [0, 0, 0], 12); // a galvanised one, patched
  k.box(0.9, 0.7, 0.05, [tx + 1.2, ty + 1.0, tz + 1.0], SALVAGE.rust[1]);
  for (const ry of [0.7, 1.7]) k.torus(1.02, 0.04, [tx + 1.15, ty + ry, tz], SALVAGE.rust[2], [Math.PI / 2, 0, 0], Math.PI * 2, 10);
  // a tap and a hose run off the stand, over the parapet and down the face to the pontoon: the water is the trade
  k.beam([tx + 1.15, ty + 0.25, tz + 1.0], [tx + 1.6, 0.3, tz + 2.6], 0.07, '#26323b', 4);
  k.beam([tx + 1.6, 0.3, tz + 2.6], [-9.1, 0.6, tz + 2.6], 0.07, '#26323b', 4);
  k.beam([-9.25, 0.6, tz + 2.6], [-9.25, -14, tz + 2.6], 0.07, '#26323b', 4);

  // ── the catchers: big dishes turned face-up on masts, a downpipe from each one's centre into the tanks
  // high on their masts on purpose: the higher the dish, the more head the water has into the tanks below
  const catchers: { p: V3; r: number; d: number; tilt: [number, number] }[] = [
    { p: [-3.6, 15.0, -0.8], r: 6.0, d: 1.8, tilt: [0.16, -0.12] }, // the big one, off a drowned teleport station
    { p: [0.6, 11.4, -6.2], r: 3.8, d: 1.2, tilt: [-0.24, 0.14] },
    { p: [-8.8, 10.2, 5.0], r: 3.4, d: 1.05, tilt: [0.18, 0.26] },
    { p: [9.4, 9.0, 1.2], r: 3.0, d: 0.95, tilt: [0.08, -0.28] },
  ];
  catchers.forEach(({ p, r, d, tilt }, i) => {
    const foot: V3 = [p[0] + 0.3, 0, p[2] + 0.2];
    // the mast: scaffold pole on a tripod of angle iron, the dish's own yoke bolted on top
    k.beam(foot, [p[0], p[1] - d - 0.15, p[2]], 0.08 * r, STEEL, 6);
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * Math.PI * 2 + i;
      k.beam([foot[0] + Math.cos(a) * r * 0.45, 0, foot[2] + Math.sin(a) * r * 0.45], [p[0] + 0.15, p[1] * 0.55, p[2] + 0.1], 0.035 * r, SALVAGE.rust[j % 3]);
    }
    k.box(0.5, 0.35, 0.5, [p[0], p[1] - d - 0.2, p[2]], '#4f5a5e');
    dish(k, r, d, p, DISH[i % DISH.length], [tilt[0], 0, tilt[1]], i === 0 ? 16 : 12);
    puddle(k, r, d, p);
    // the feed arm is gone; a drainpipe drops from the dish's centre and runs across to the tank stand
    const down: V3 = [p[0], p[1] - d - 0.3, p[2]];
    const elbow: V3 = [p[0] + (tx - p[0]) * 0.15, ty + 3.2 + (3 - i) * 0.25, p[2] + (tz - p[2]) * 0.15];
    k.beam(down, elbow, 0.18, i === 1 ? ACC.poolBlue : '#5e6a6e', 6);
    k.beam(elbow, [tx - 0.95 + (i - 1.5) * 0.4, ty + 2.85, tz + (i - 1.5) * 0.3], 0.18, i === 1 ? ACC.poolBlue : '#5e6a6e', 6);
  });
  // the big dish is patched with a tarp where the mesh rusted through, and guyed against the wind
  k.add(new THREE.CircleGeometry(1.8, 7).rotateX(-Math.PI / 2), ACC.poolBlue, [-1.0, 14.7, 0.6], [0.16, 0, -0.12], 0.03);
  for (const g of [[-9.0, 0, -6.0], [-1.0, 0, 1.6], [-9.0, 0, 1.0]] as V3[]) k.beam([-3.6, 12.6, -0.8], g, 0.045, SALVAGE.rope, 3);

  // ── the drying trays: three small dishes stacked face-up on one pole, split fish laid out in them, a line of
  // fish strung from the pole to the parapet (the south-east corner, over the pontoon)
  const dx = 7.6, dz = -4.6;
  k.beam([dx, 0, dz], [dx, 11.2, dz], 0.2, STEEL, 6);
  [[3.6, 2.3, 0.5], [6.6, 2.0, 0.45], [9.5, 1.6, 0.38]].forEach(([y, r, d], i) => {
    dish(k, r, d, [dx, y, dz], DISH[(i + 1) % 3], [0.05 * (i - 1), 0, 0.04], 10);
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + i, rr = r * 0.55;
      k.box(0.5, 0.05, 0.18, [dx + Math.cos(a) * rr, y - d * 0.55, dz + Math.sin(a) * rr], CATCH[(j + i) % 3], [0, a, 0]);
    }
  });
  k.box(0.5, 0.4, 0.4, [dx, 11.35, dz], ACC.coneOrange); // a cut float as a pole cap
  fishLine(k, [dx, 8.0, dz], [9.0, 1.2, -1.0], 7);
  fishLine(k, [dx, 5.0, dz], [3.2, 2.6, -6.0], 5);

  // ── the parasol: a dish hung upside down over the gutting bench at the head of the ladder, its work lamp under it
  const px = 3.2, pz = 3.8;
  k.beam([px - 1.4, 0, pz], [px - 0.2, 4.0, pz], 0.14, SALVAGE.rust[0], 5);
  k.beam([px + 1.3, 0, pz + 0.6], [px + 0.2, 4.0, pz], 0.14, SALVAGE.rust[2], 5);
  dish(k, 2.3, 0.5, [px, 3.7, pz], DISH[0], [Math.PI + 0.05, 0, 0.06]);
  k.box(2.2, 0.12, 0.9, [px, 0.95, pz], SALVAGE.wood[1]); // the bench, on two crates
  for (const sx of [-0.8, 0.8]) k.box(0.55, 0.9, 0.8, [px + sx, 0.45, pz], sx < 0 ? ACC.poolBlue : SALVAGE.wood[3]);
  k.box(1.1, 0.4, 0.6, [px + 0.4, 1.2, pz], '#e0d9c8'); // a cool box
  workLamp(k, [px, 2.6, pz], 0.32, [2.1, 0.85, 1.57, 0]); // the bench top under it
  // where the ladder from the pontoon lands at the parapet: a hand lamp on a hook
  k.beam([8.6, 0, 5.4], [8.6, 2.2, 5.4], 0.08, STEEL, 5);
  workLamp(k, [8.6, 1.9, 5.8], 0.26);
  return { start, startGlow };
}

// ───────────────────────────── Rig Helios: the flare-boom market ─────────────────────────────

/** The flare boom of tb_oil_rig in the rig's own frame: a strut from the lower deck's corner up to the flare. */
export const FLARE_BOOM = { base: [-14, 13.0, -10] as V3, tip: [-26, 30.0, -20] as V3 };

/**
 * Rig Helios's market, in the rig's own frame. The boom's bare strut becomes the bottom chord of a box truss; planks
 * laid up its back make a stair street from the lower deck to the flare; the stalls hang off it where they fit.
 */
export function flareMarket(k: Kit) {
  const start = k.mark();
  const startGlow = k.glows.length;
  const A = new THREE.Vector3(...FLARE_BOOM.base), B = new THREE.Vector3(...FLARE_BOOM.tip);
  const u = B.clone().sub(A);
  const L = u.length();
  u.normalize();
  const side = new THREE.Vector3(-u.z, 0, u.x).normalize(); // across the boom, level
  const up = new THREE.Vector3().crossVectors(side, u).normalize(); // square to the boom, upward
  if (up.y < 0) up.negate();
  const at = (t: number, s = 0, n = 0): V3 => {
    const p = A.clone().addScaledVector(u, t * L).addScaledVector(side, s).addScaledVector(up, n);
    return [p.x, p.y, p.z];
  };
  const yaw = Math.atan2(u.x, u.z); // the boom's heading, for things set square to it
  const W = 1.45, Hh = 2.0; // half-width and depth of the truss
  // ── the truss: the old strut is the bottom chord's line; three more chords, rungs and braces of scaffold tube
  for (const [s, n] of [[-W, 0], [W, 0], [-W, Hh], [W, Hh]] as const) k.beam(at(0.02, s, n), at(0.97, s * 0.8, n * 0.8), 0.2, s < 0 ? '#55605f' : SALVAGE.rust[2], 6);
  const bays = 7;
  for (let i = 0; i <= bays; i++) {
    const t = 0.02 + (i / bays) * 0.95, f = 1 - (i / bays) * 0.2;
    k.beam(at(t, -W * f, Hh * f), at(t, W * f, Hh * f), 0.12, '#4f5a5e');
    k.beam(at(t, -W * f, 0), at(t, -W * f, Hh * f), 0.12, '#4f5a5e');
    k.beam(at(t, W * f, 0), at(t, W * f, Hh * f), 0.12, '#4f5a5e');
    if (i < bays) {
      const t2 = 0.02 + ((i + 1) / bays) * 0.95, f2 = 1 - ((i + 1) / bays) * 0.2;
      k.beam(at(t, -W * f, i % 2 ? 0 : Hh * f), at(t2, -W * f2, i % 2 ? Hh * f2 : 0), 0.09, SALVAGE.rust[i % 3]);
      k.beam(at(t, W * f, i % 2 ? Hh * f : 0), at(t2, W * f2, i % 2 ? 0 : Hh * f2), 0.09, SALVAGE.rust[(i + 1) % 3]);
    }
  }
  // ── the stair street: scaffold boards across the truss top as treads, a rope handrail on stanchions each side
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const t = 0.03 + (i / steps) * 0.9;
    const p = at(t, 0, Hh * (1 - t * 0.2) + 0.08);
    k.box(W * 2.1 * (1 - t * 0.2), 0.07, 0.42, p, SALVAGE.wood[i % 5], [0, yaw, 0]);
  }
  for (const s of [-1, 1]) {
    const posts = [0.06, 0.24, 0.42, 0.6, 0.78, 0.92];
    posts.forEach((t, j) => {
      const f = 1 - t * 0.2;
      const base = at(t, s * W * f, Hh * f);
      k.beam(base, [base[0], base[1] + 1.05, base[2]], 0.06, STEEL);
      if (j) {
        const pt = posts[j - 1], pf = 1 - pt * 0.2, pb = at(pt, s * W * pf, Hh * pf);
        k.beam([pb[0], pb[1] + 1.0, pb[2]], [base[0], base[1] + 1.0, base[2]], 0.04, SALVAGE.rope, 3);
      }
    });
  }

  // a stall's level landing: a plank deck square to the boom, hung from the truss on chain, out to one side
  const landing = (t: number, s: 1 | -1, w: number, d: number) => {
    const c = at(t, s * (W + d / 2 + 0.1), 0);
    const y = c[1] - 0.2;
    k.box(w, 0.14, d, [c[0], y, c[2]], SALVAGE.wood[2], [0, yaw, 0]);
    // two chains from the truss's upper chord to the landing's outer corners
    for (const e of [-0.45, 0.45]) {
      const o = at(t + e * (w / L), s * (W + d), 0);
      k.beam(at(t + e * (w / L), s * W, Hh), [o[0], y + 0.07, o[2]], 0.045, '#4f5a5e', 3);
    }
    return { c: [c[0], y + 0.07, c[2]] as V3 };
  };
  // level offsets from a point: s across the boom, `along` its heading (horizontal), h up
  const hl = Math.hypot(u.x, u.z), hx = u.x / hl, hz = u.z / hl;
  const off = (p: V3, s: number, along: number, h: number): V3 => [p[0] + side.x * s + hx * along, p[1] + h, p[2] + side.z * s + hz * along];

  // ── stall 1 (east): half a shipping container on its landing, the door bent up as an awning, crates out front
  {
    const { c } = landing(0.34, 1, 4.0, 2.8);
    const box = off(c, 0.1, 0, 1.3);
    k.box(3.6, 2.6, 2.4, box, '#8c3a2a', [0, yaw, 0]);
    for (let i = -3; i <= 3; i++) k.box(0.06, 2.4, 0.06, off(box, -1.23, i * 0.5, 0), '#6e2e22', [0, yaw, 0]); // corrugation
    k.box(3.4, 0.08, 1.4, off(c, -1.7, 0, 2.65), '#7a3424', [0, yaw, -0.35 * Math.sign(side.x || 1)]);
    k.box(0.9, 0.6, 0.6, off(c, -1.0, -1.0, 0.3), SALVAGE.wood[0], [0, yaw, 0]);
    k.cyl(0.3, 0.3, 0.85, off(c, -1.0, 0.2, 0.43), ACC.poolBlue, [0, 0, 0], 8); // a water drum for sale
    k.cyl(0.3, 0.3, 0.85, off(c, -1.0, 0.85, 0.43), SALVAGE.drum[0], [0, 0, 0], 8);
    workLamp(k, off(c, -1.5, 0, 2.3), 0.32, [3.0, 1.6, 2.19, yaw]); // the landing in front of the stall
  }
  // ── stall 2 (west): a tarp lean-to on its landing, tyres and jerrycans hung along the truss for sale
  {
    const { c } = landing(0.46, -1, 3.6, 2.4);
    k.beam(off(c, 1.1, -1.6, 0), off(c, 1.1, -1.6, 2.4), 0.08, STEEL, 4);
    k.beam(off(c, 1.1, 1.6, 0), off(c, 1.1, 1.6, 2.4), 0.08, STEEL, 4);
    k.box(3.6, 0.05, 2.6, off(c, 0, 0, 2.15), SALVAGE.canvas[2], [0, yaw, 0.22 * Math.sign(-side.x || 1)]);
    k.box(2.8, 0.9, 0.7, off(c, 0.6, 0, 0.45), SALVAGE.wood[3], [0, yaw, 0]); // the counter
    for (let i = 0; i < 2; i++) k.torus(0.38, 0.13, off(c, 1.25, -0.9 + i * 1.0, 1.3), RUSTFANG.rubber, [0, yaw, 0], Math.PI * 2, 8);
    for (let i = 0; i < 3; i++) k.box(0.22, 0.34, 0.14, off(c, -0.2, -0.9 + i * 0.4, 1.12), i === 1 ? ACC.buoyRed : '#55603f', [0, yaw, 0]);
    workLamp(k, off(c, 0.2, 0, 1.95), 0.32, [2.7, 0.65, 1.0, yaw]); // the counter top
  }
  // a unit hung level under the truss on four chain slings, square to the boom's heading (bottom of its box at y)
  const hang = (t: number, len: number, w: number, h: number, drop: number) => {
    const top = at(t, 0, 0);
    const c: V3 = [top[0], top[1] - drop, top[2]];
    for (const e of [-1, 1]) for (const sd of [-1, 1]) {
      const corner: V3 = [c[0] + hx * e * len * 0.4 + side.x * sd * w * 0.45, c[1] + h, c[2] + hz * e * len * 0.4 + side.z * sd * w * 0.45];
      const hook = at(t + (e * len * 0.4) / hl / L, sd * W * 0.8, 0); // the truss point above the corner
      k.beam(hook, corner, 0.05, '#4f5a5e', 3);
    }
    return c;
  };
  // ── the container: a 20-foot box slung under the outer bays, out past the platform, the far end's doors swung open as the shop front,
  // a cargo-net ramp up to the street, crates on its roof
  {
    const c = hang(0.6, 6.0, 2.4, 2.6, 6.0);
    const mid: V3 = [c[0], c[1] + 1.3, c[2]];
    k.box(2.44, 2.6, 6.06, mid, '#2f5b6c', [0, yaw, 0]);
    for (let i = -2; i <= 2; i++) for (const sd of [-1, 1]) k.box(0.05, 2.4, 0.1, off(mid, sd * 1.24, i * 1.1, 0), '#264b59', [0, yaw, 0]);
    k.glow(new THREE.BoxGeometry(2.3, 2.4, 0.04), '#7a5634', off(mid, 0, 3.05, 0), [0, yaw, 0]); // the open end: the lamplit inside
    for (const sd of [-1, 1]) k.box(0.06, 2.5, 1.2, off(mid, sd * 1.85, 3.0, 0), '#2f5b6c', [0, yaw + sd * 0.25, 0]); // doors swung wide
    k.box(3.0, 0.07, 1.6, off(mid, 0, 3.6, 1.45), SALVAGE.canvas[0], [0.25, yaw, 0]); // a canvas awning on the doors
    k.box(1.0, 0.7, 0.8, off(mid, 0.5, -1.5, 1.65), SALVAGE.wood[0], [0, yaw + 0.2, 0]);
    k.box(0.8, 0.5, 0.7, off(mid, -0.6, -0.4, 1.55), ACC.poolBlue, [0, yaw - 0.1, 0]);
    workLamp(k, off(mid, 0, 3.4, 0.9), 0.34);
  }
  // ── the site cabin: a white portacabin slung under the last bays before the flare, a lit window, a stovepipe
  {
    const c = hang(0.84, 4.6, 2.5, 2.5, 4.6);
    const mid: V3 = [c[0], c[1] + 1.25, c[2]];
    k.box(2.5, 2.5, 4.6, mid, '#d9d3c2', [0, yaw, 0]);
    k.box(2.7, 0.12, 4.8, off(mid, 0, 0, 1.3), SALVAGE.tin[2], [0, yaw, 0]);
    k.box(2.6, 0.3, 4.7, off(mid, 0, 0, -1.15), SALVAGE.rust[2], [0, yaw, 0]); // rust tide-line where the skirt was
    for (const sd of [-1, 1]) k.glow(new THREE.BoxGeometry(0.05, 0.7, 1.1), SALVAGE.lamp, off(mid, sd * 1.27, 0.6, 0.25), [0, yaw, 0]);
    k.beam(off(mid, 0.6, -1.4, 1.3), off(mid, 0.6, -1.4, 2.6), 0.14, '#3a4148', 6);
  }
  // ── stall 3 (east): a crane's man-basket hung under the truss on its sling, a cook's stall with a stovepipe
  {
    const t = 0.72;
    const top = at(t, 0, 0);
    const c: V3 = [top[0] + side.x * 2.6, top[1] - 3.2, top[2] + side.z * 2.6];
    k.beam(at(t, W, 0), [c[0], c[1] + 2.4, c[2]], 0.05, '#4f5a5e', 3);
    k.beam(at(t, W * 0.3, Hh), [c[0], c[1] + 2.4, c[2]], 0.05, '#4f5a5e', 3);
    k.box(2.2, 0.12, 1.8, c, '#3a4148', [0, yaw, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.beam(off(c, sz * 0.85, sx * 1.05, 0), off(c, sz * 0.85, sx * 1.05, 1.1), 0.08, ACC.coneOrange, 4);
    for (const sz of [-1, 1]) k.beam(off(c, sz * 0.85, -1.05, 1.1), off(c, sz * 0.85, 1.05, 1.1), 0.08, ACC.coneOrange, 4);
    k.box(2.1, 0.8, 0.04, off(c, 0.85, 0, 0.55), '#a7afb5', [0, yaw, 0]); // mesh side
    k.cyl(0.35, 0.35, 0.7, off(c, -0.2, 0.4, 0.42), RUSTFANG.soot, [0, 0, 0], 8); // a drum stove
    k.beam(off(c, -0.2, 0.4, 0.75), off(c, -0.4, 0.4, 2.6), 0.14, '#3a4148', 6);
    k.box(1.2, 0.05, 1.3, off(c, -0.3, -0.5, 1.75), SALVAGE.canvas[0], [0, yaw, 0]);
    workLamp(k, off(c, 0, -0.5, 1.5), 0.3);
  }
  // ── stall 4 (west): a scaffold landing out over the water, nets and floats strung out over the water
  {
    const { c } = landing(0.7, -1, 2.8, 2.2);
    k.box(2.4, 1.4, 1.6, off(c, 0.2, 0, 0.7), SALVAGE.tin[0], [0, yaw, 0]);
    k.box(2.6, 0.08, 1.9, off(c, 0.2, 0, 1.45), SALVAGE.rust[1], [0, yaw, 0]);
    for (let i = 0; i < 4; i++) k.cyl(0.18, 0.18, 0.24, off(c, -0.9, -1.1 + i * 0.7, 1.6 - (i % 2) * 0.3), i % 2 ? ACC.coneOrange : ACC.bleachWhite, [Math.PI / 2, yaw, 0], 8);
    workLamp(k, off(c, -0.6, 0, 1.3), 0.3);
  }
  // ── where boats tie up: a floodlight clamped under the truss's first bay, on the water below the street
  {
    const p = at(0.12, 0, -0.1);
    k.box(0.7, 0.45, 0.35, p, '#2b2f36', [0.6, yaw, 0]);
    k.glow(new THREE.BoxGeometry(0.58, 0.34, 0.06), '#f2dcb0', [p[0] - up.x * 0.05, p[1] - 0.22, p[2] - up.z * 0.05], [0.6 + Math.PI / 2, yaw, 0]);
    // and a bucket on a rope from the street down to the boats: goods go down, payment comes up
    const b = at(0.3, W + 0.5, 0);
    k.beam(at(0.3, W, Hh), [b[0], 1.6, b[2]], 0.03, SALVAGE.rope, 3);
    k.cyl(0.28, 0.22, 0.45, [b[0], 1.4, b[2]], ACC.buoyRed, [0, 0, 0], 8);
  }
  // ── the beacon: the flare still burns at the tip (the rig's own flame); a windshield of cut drum halves round its
  // foot keeps it alight in a blow
  {
    const tp: V3 = [B.x, B.y + 0.3, B.z];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      k.box(0.95, 1.4, 0.06, [tp[0] + Math.cos(a) * 1.2, tp[1] + 0.5, tp[2] + Math.sin(a) * 1.2], SALVAGE.rust[i % 3], [0, -a + Math.PI / 2, 0.1]);
    }
  }
  return { start, startGlow, length: L };
}
