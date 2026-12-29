// The two hills the voyage climbs to, built so they are known from the water (docs/art-direction/STYLE-GUIDE.md §15):
//
// - Canopy Rise, a hanging garden: the hill's terraces (data/world.ts `terraces`) are held up by retaining walls of
//   whatever would stand on end, planted on every step. The salt has had the low beds; the high ones went wild and hang
//   over the walls. On the crown the last tree stands in the lee of a row of old sails, rigged to keep the spray off it.
// - The Last Summit, a mountaintop with a chairlift: ledges of bare stone, a tor, grass, and the lift that used to
//   bring people up for the view, going down its cable into the sea.
//
// Everything is plain vertex-coloured geometry for the island's own batches. Each island draws from its own seeded run,
// so nothing else in the world moves.
import * as THREE from 'three';
import { RNG } from '../core/noise';
import { TREASURE_MAPS, type IslandDef } from '../data/world';
import type { Collider } from './environment';
import { merge, paint, xf } from './materials';
import { grassTuft, LEAF } from './props';
import { SALVAGE } from './shanty';
import { heightAt, onWay, riserAt } from './terrain';

export interface Works { geos: THREE.BufferGeometry[]; glows: THREE.BufferGeometry[]; sway: THREE.BufferGeometry[]; colliders: Collider[] }
type P3 = [number, number, number];
/** Where the last tree stands, in metres from the middle of Canopy Rise. */
export const LAST_TREE = { x: 12, z: 6 };
/** The two beds of vegetables on its lowest step, turned to lie along the hill. */
export const LOW_BEDS = [{ x: 40.4, z: 8.1, ry: 1.37 }, { x: 3.2, z: 45.2, ry: 0.07 }] as const;
/** Nothing here is built on a landmark, a find, a cache or a dig: is (x, z) free of them all, with `r` to spare? */
const clearOf = (isl: IslandDef) => {
  const keep = [
    ...isl.landmarks.map((l) => ({ x: l.x, z: l.z, r: l.type === 'waterfall' ? 7 : 5 })),
    ...[...isl.finds, ...isl.caches, ...TREASURE_MAPS.filter((m) => m.island === isl.id)].map((p) => ({ x: p.x, z: p.z, r: 3 })),
  ];
  return (x: number, z: number, r: number) => keep.every((k) => Math.hypot(x - isl.x - k.x, z - isl.z - k.z) >= r + k.r);
};
const works = (): Works => ({ geos: [], glows: [], sway: [], colliders: [] });
const DEAD = ['#8f7c55', '#7c6b48', '#9a8a63'];

/** A bar from a to b: rope, pole, cable, rail. */
function bar(a: P3, b: P3, r: number, color: string, n = 5, r1 = r): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CylinderGeometry(r1, r, d.length(), n, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  const m = A.addScaledVector(d, 0.5);
  return paint(g.translate(m.x, m.y, m.z), color, 0.06);
}
const clump = (x: number, y: number, z: number, r: number, h: number, color: string, ry: number) => paint(xf(new THREE.IcosahedronGeometry(1, 0), x, y, z, 0, ry, 0, [r, h, r * 0.8]), color, 0.12, 0.25);

/** Canopy Rise's terraces: the walls, what grows on them, and the sleepers laid up each way to the top. */
export function hangingGarden(isl: IslandDef): Works {
  const clear = clearOf(isl), out = works(), rng = new RNG(isl.seed * 131), T = isl.terraces!, tiers = Math.round((T.to - T.from) / T.step);
  for (let i = 0; i < tiers; i++) {
    const foot = T.from + (i + 0.1) * T.step, high = i / (tiers - 1);
    let ang = 0, prev: { x: number; z: number; ang: number } | null = null, lamp = 0;
    while (ang < Math.PI * 2) {
      const d = riserAt(isl, i, ang), x = d === null ? 0 : isl.x + Math.cos(ang) * d, z = d === null ? 0 : isl.z + Math.sin(ang) * d;
      const here = d !== null && onWay(isl, ang) < 0.25 && clear(x, z, 1) ? { x, z, ang } : null;
      if (here && prev && Math.hypot(x - prev.x, z - prev.z) < 4.6) panel(out, rng, prev, here, foot - 0.7, T.step * 0.92 + 0.7, high);
      if (here) {
        const g = heightAt(x - Math.cos(ang) * 1.5, z - Math.sin(ang) * 1.5);
        // posts at every joint, a lantern on some of them: somebody still comes up at dusk
        out.geos.push(bar([x, foot - 1, z], [x + Math.cos(ang) * 0.15, g + 0.75 + rng.range(0, 0.35), z + Math.sin(ang) * 0.15], 0.13, rng.pick(SALVAGE.wood)));
        out.colliders.push({ x, z, r: 0.85 });
        if (lamp++ % 7 === 3) out.glows.push(paint(xf(new THREE.BoxGeometry(0.26, 0.34, 0.26), x, g + 1.25, z), SALVAGE.lamp));
        // the bed behind the wall, a stride back from its edge
        const bx = x - Math.cos(ang) * 2.4, bz = z - Math.sin(ang) * 2.4;
        if (clear(bx, bz, 0.8)) bed(out, rng, bx, bz, ang, rng.next() < 0.16 + high * 0.72);
      }
      if (here && prev) out.colliders.push({ x: (x + prev.x) / 2, z: (z + prev.z) / 2, r: 0.85 });
      prev = here;
      ang += 2.7 / Math.max(8, d ?? 30);
    }
  }
  // the ways up: railway sleepers, one to a pace
  for (const [k, w] of T.ways.entries()) {
    const great = k === 0; // the one that faces home: twice the width, paler for the feet that have used it, and lit
    for (let d = isl.r * 1.02, n = 0; d > 15; d -= great ? 1.1 : 1.35, n++) {
      const a = w + Math.sin(d * 0.22) * (great ? 0.02 : 0.05), x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d, h = heightAt(x, z);
      if (h < 0.9 || !clear(x, z, -1)) continue;
      out.geos.push(paint(xf(new THREE.BoxGeometry(great ? 0.62 : 0.34, 0.3, great ? rng.range(4.2, 4.8) : rng.range(2, 2.7)), x, h + 0.06, z, 0, -a + rng.range(-0.04, 0.04), 0), great ? rng.pick(['#b8a27c', '#a89470', '#c4b08a']) : rng.pick(SALVAGE.wood), 0.1));
      if (!great || n % 5) continue;
      for (const s of [-1, 1]) {
        const px = x - Math.sin(a) * 2.9 * s, pz = z + Math.cos(a) * 2.9 * s, py = heightAt(px, pz);
        if (!clear(px, pz, 0)) continue;
        out.geos.push(bar([px, py - 0.5, pz], [px, py + 2.3, pz], 0.12, SALVAGE.wood[1]), paint(xf(new THREE.BoxGeometry(0.44, 0.1, 0.44), px, py + 2.72, pz), SALVAGE.rust[2]));
        out.glows.push(paint(xf(new THREE.BoxGeometry(0.28, 0.36, 0.28), px, py + 2.48, pz), SALVAGE.lamp));
        out.colliders.push({ x: px, z: pz, r: 0.3 });
      }
    }
  }
  windbreak(out, isl);
  crown(out, isl.x + LAST_TREE.x, heightAt(isl.x + LAST_TREE.x, isl.z + LAST_TREE.z), isl.z + LAST_TREE.z);
  return out;
}

/** One bay of retaining wall between two posts: planks, painted tin, a van's side, or a stack of tyres. */
function panel(out: Works, rng: RNG, a: { x: number; z: number; ang: number }, b: { x: number; z: number; ang: number }, y0: number, h: number, high: number) {
  const L = Math.hypot(b.x - a.x, b.z - a.z), ry = -Math.atan2(b.z - a.z, b.x - a.x), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, H = h + rng.range(-0.25, 0.35);
  // (u along the wall, v up it, w out from the hill)
  const put = (w: number, hh: number, dd: number, u: number, v: number, o: number, color: string) => out.geos.push(paint(xf(xf(new THREE.BoxGeometry(w, hh, dd), u, v, o), mx, y0, mz, 0, ry, 0), color, 0.05));
  const k = rng.next();
  if (k < 0.42) {
    const n = 4;
    for (let i = 0; i < n; i++) put(L + rng.range(-0.1, 0.35), H / n - 0.06, 0.16, rng.range(-0.1, 0.1), (i + 0.5) * (H / n), rng.range(-0.05, 0.05), rng.pick(SALVAGE.wood));
  } else if (k < 0.82) {
    const c = rng.next() < 0.45 ? rng.pick(SALVAGE.rust) : rng.pick([...SALVAGE.tin, ...SALVAGE.paint]);
    put(L + 0.12, H, 0.1, 0, H / 2, 0, c);
    for (const u of [-0.33, 0, 0.33]) put(0.16, H - 0.1, 0.2, u * L, H / 2, 0, c);
    if (rng.next() < 0.4) put(L * 0.45, H * 0.34, 0.24, rng.range(-0.2, 0.2) * L, H * rng.range(0.3, 0.6), 0, rng.pick(SALVAGE.paint)); // the patch
  } else {
    const c = rng.pick(SALVAGE.paint);
    put(L + 0.1, H, 0.14, 0, H / 2, 0, c);
    put(L * 0.78, H * 0.26, 0.2, 0, H * 0.74, 0, SALVAGE.dark);
    put(L + 0.1, 0.16, 0.22, 0, H * 0.5, 0, SALVAGE.tin[2]);
  }
  put(L + 0.2, 0.14, 0.3, 0, H + 0.04, 0, rng.pick(SALVAGE.wood));
  // gone wild, and over the wall
  if (rng.next() < 0.1 + high * 0.5) {
    const hue = rng.pick(LEAF), n = rng.int(3, 5);
    out.sway.push(paint(xf(xf(new THREE.IcosahedronGeometry(1, 1), 0, H + 0.12, 0.12, 0, 0, 0, [L * 0.56, 0.42, 0.55]), mx, y0, mz, 0, ry, 0), hue, 0.1, 0.35));
    for (let i = 0; i < n; i++) {
      const drop = rng.range(0.9, 2.9), w = rng.range(0.38, 0.62), fall = xf(new THREE.ConeGeometry(w, drop, 5), (i / (n - 1) - 0.5) * L * 0.86, H + 0.2 - drop / 2, 0.3, Math.PI, i * 1.3, rng.range(-0.08, 0.08), [1, 1, 0.55]);
      out.sway.push(paint(xf(fall, mx, y0, mz, 0, ry, 0), rng.next() < 0.6 ? hue : rng.pick(LEAF), 0.12, 0.35));
    }
  }
}

/** A bed on a terrace: a row of cabbages, or beans up a tripod. Alive, or what the salt left of it. */
function bed(out: Works, rng: RNG, x: number, z: number, ang: number, alive: boolean) {
  const tx = -Math.sin(ang), tz = Math.cos(ang), hues = alive ? LEAF : DEAD, y = heightAt(x, z);
  if (rng.next() < 0.3) {
    for (let i = 0; i < 3; i++) { const a = i * 2.1; out.geos.push(bar([x + Math.cos(a) * 0.55, y - 0.1, z + Math.sin(a) * 0.55], [x - Math.cos(a) * 0.12, y + 2.3, z - Math.sin(a) * 0.12], 0.05, SALVAGE.wood[2], 4)); }
    for (let i = 0; i < (alive ? 3 : 1); i++) out.sway.push(paint(xf(new THREE.ConeGeometry(0.72 - i * 0.16, 1.05, 6), x, y + 0.5 + i * 0.52, z, 0, i * 0.7, rng.range(-0.06, 0.06)), rng.pick(hues), 0.12, 0.35));
    return;
  }
  for (const k of [-0.85, 0, 0.85]) {
    if (rng.next() < (alive ? 0.12 : 0.45)) continue;
    const px = x + tx * k, pz = z + tz * k, r = rng.range(0.34, 0.56);
    out.sway.push(clump(px, heightAt(px, pz) + r * 0.45, pz, r, r * (alive ? 0.85 : 0.5), rng.pick(hues), k * 3));
  }
}

/** The last tree's crown, thirty years on from the pot it was planted in: heavy boughs and a roof of leaves over the hilltop. */
function crown(out: Works, x: number, y: number, z: number) {
  y -= 1.6; // (its lowest boughs sit in the leaves of the kit's own tree)
  const rng = new RNG(4711), BARK = '#5d4433', boughs = 7;
  out.geos.push(bar([x, y + 3, z], [x + 0.3, y + 11, z - 0.2], 0.95, BARK, 8, 0.6));
  for (let i = 0; i < boughs; i++) {
    const a = (i / boughs) * Math.PI * 2 + rng.range(-0.2, 0.2), d = rng.range(4.6, 6.2), h = y + rng.range(11.4, 13), tip: P3 = [x + Math.cos(a) * d, h, z + Math.sin(a) * d];
    out.geos.push(bar([x + Math.cos(a) * 0.3, y + 6.8 + (i % 3) * 0.9, z + Math.sin(a) * 0.3], tip, 0.4, BARK, 6, 0.2));
    out.sway.push(leaves(rng, tip[0], h + 0.9, tip[2], rng.range(3.1, 3.9), rng.range(1.7, 2.2), i));
  }
  for (const [dx, dz, h, r] of [[1.6, 0.8, 14.6, 4], [-1.9, 1.2, 14.9, 3.7], [0.2, -2.1, 15.2, 3.8], [0.3, 0.2, 16.9, 3.1]] as const) out.sway.push(leaves(rng, x + dx, y + h, z + dz, r, r * 0.62, dx * 3));
}
/** a mass of leaves: faceted, lit on top, dark underneath */
function leaves(rng: RNG, x: number, y: number, z: number, r: number, h: number, ry: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const n = 1 + Math.sin(p.getX(i) * 7 + ry) * Math.cos(p.getZ(i) * 6 + p.getY(i) * 5) * 0.13; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * (p.getY(i) < 0 ? 0.6 : 1), p.getZ(i) * n); }
  const f = xf(g, x, y, z, 0, ry, 0, [r, h, r]);
  f.computeVertexNormals();
  return paint(f, rng.pick(LEAF), 0.1, 0.45);
}

/** The sails round the last tree: masts to windward of it, canvas laced between them, every cloth from another boat. */
function windbreak(out: Works, isl: IslandDef) {
  const rng = new RNG(isl.seed * 17), cx = isl.x + LAST_TREE.x, cz = isl.z + LAST_TREE.z;
  const cloths = ['#a8553a', '#e4d8b6', '#6f9294', '#d9c596'];
  const run = (from: number, to: number, n: number, first: number) => {
    const masts = Array.from({ length: n }, (_, i) => {
      const a = from + ((to - from) * i) / (n - 1), x = cx + Math.cos(a) * 9.4, z = cz + Math.sin(a) * 9.4, y = heightAt(x, z), h = 12.5 - Math.abs(i - (n - 1) / 2) * 1.3 + rng.range(-0.4, 0.6);
      const lean = 0.05 * h, top: P3 = [x + Math.cos(a) * lean, y + h, z + Math.sin(a) * lean];
      out.geos.push(bar([x, y - 0.6, z], top, 0.24, SALVAGE.wood[i % 3], 7, 0.14));
      out.geos.push(bar(top, [x + Math.cos(a) * 5.2, heightAt(x + Math.cos(a) * 5.2, z + Math.sin(a) * 5.2), z + Math.sin(a) * 5.2], 0.05, SALVAGE.rope, 4)); // the stay, to windward
      out.colliders.push({ x, z, r: 0.6 });
      return { x, z, y, top, h, a };
    });
    for (let i = 0; i + 1 < n; i++) sail(out, masts[i], masts[i + 1], cloths[(first + i) % cloths.length], cloths[(first + i + 2) % cloths.length], rng);
  };
  run(Math.PI * 1.17, Math.PI * 1.53, 4, 0);
}

/** Canvas between two masts, bellied away from the wind, hung clear of the ground, with one panel sewn in from another sail. */
function sail(out: Works, a: { x: number; z: number; y: number; h: number; a: number }, b: { x: number; z: number; y: number; h: number; a: number }, cloth: string, patch: string, rng: RNG) {
  const U = 4, V = 5, c = (a.a + b.a) / 2, at = (u: number, v: number): P3 => {
    const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, low = Math.max(a.y, b.y) + 1.5, high = (a.y + a.h) * (1 - u) + (b.y + b.h) * u - 0.35;
    const belly = Math.sin(u * Math.PI) * Math.sin((0.2 + v * 0.8) * Math.PI) * 1.05, droop = Math.sin(u * Math.PI) * (v === 1 ? 0.55 : v === 0 ? -0.35 : 0);
    return [x - Math.cos(c) * belly, low + (high - low) * v - droop, z - Math.sin(c) * belly];
  };
  const pu = rng.int(0, U - 1), pv = rng.int(1, V - 2), tris: Record<string, number[]> = { [cloth]: [], [patch]: [] };
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    const [p, q, r, s] = [at(i / U, j / V), at((i + 1) / U, j / V), at((i + 1) / U, (j + 1) / V), at(i / U, (j + 1) / V)];
    tris[(i === pu && (j === pv || j === pv + 1)) || (cloth === '#e4d8b6' && j === V - 1) ? patch : cloth].push(...p, ...q, ...r, ...p, ...r, ...s);
  }
  for (const [hex, pos] of Object.entries(tris)) {
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    out.sway.push(paint(g, hex, 0.03, 0.22));
  }
}

const STONE = ['#8f8772', '#7f7762', '#9d947d', '#736b58'];
/** A block of the hill's own stone: a drum of a few sides, wider than it is high, never quite level. */
function slab(rng: RNG, x: number, y: number, z: number, w: number, h: number, d: number, ry: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.44, 0.52, 1, 7, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 91 + p.getZ(i) * 47 + x) * 0.05; p.setXYZ(i, p.getX(i) + n, p.getY(i) + (p.getY(i) > 0 ? n * 1.2 : 0), p.getZ(i) - n); }
  const f = xf(g.toNonIndexed(), x, y, z, rng.range(-0.06, 0.06), ry, rng.range(-0.06, 0.06), [w, h, d]);
  f.computeVertexNormals(); // broken stone has faces
  return paint(f, rng.pick(STONE), 0.05);
}

/** The Last Summit: broken ledges, the tor, long grass, and the chairlift. */
export function summitCrag(isl: IslandDef): Works {
  const clear = clearOf(isl), out = works(), rng = new RNG(isl.seed * 131), T = isl.terraces!, tiers = Math.round((T.to - T.from) / T.step), y = (x: number, z: number) => heightAt(isl.x + x, isl.z + z);
  // the ledges: the bedrock shows in a broken line along every riser
  for (let i = 0; i < tiers; i++) {
    for (let ang = rng.range(0, 0.3); ang < Math.PI * 2; ) {
      const d = riserAt(isl, i, ang), w = rng.range(4.2, 7.6), step = (w * 0.86) / Math.max(5, d ?? 20);
      const a = ang + step / 2;
      ang += step + (rng.next() < 0.2 ? step * 0.5 : 0);
      if (d === null || onWay(isl, a) > 0.15) continue;
      const x = Math.cos(a) * (d - 0.4), z = Math.sin(a) * (d - 0.4);
      if (!clear(isl.x + x, isl.z + z, w * 0.4) || (Math.abs(z - LIFT(x)) < 2 && x > 0)) continue;
      const foot = T.from + (i + 0.1) * T.step, h = T.step * rng.range(0.8, 1.05), lay = rng.range(0.4, 0.62), ry = -a + Math.PI / 2;
      // two beds of it, the upper one set back
      out.geos.push(slab(rng, isl.x + x, foot + (h * lay) / 2 - 0.5, isl.z + z, w, h * lay + 1, rng.range(2.6, 3.4), ry));
      out.geos.push(slab(rng, isl.x + x * 0.955 - Math.sin(a) * rng.range(-0.6, 0.6), foot + h * lay + (h * (1 - lay)) / 2 - 0.1, isl.z + z * 0.955, w * rng.range(0.7, 0.95), h * (1 - lay) + 0.2, rng.range(2.2, 2.8), ry + rng.range(-0.12, 0.12)));
      if (rng.next() < 0.4) out.geos.push(slab(rng, isl.x + x * 1.1, foot + 0.2, isl.z + z * 1.1, w * 0.5, 1.3, 1.4, rng.range(0, 6))); // what came off it
      out.colliders.push({ x: isl.x + x, z: isl.z + z, r: Math.min(1.7, w * 0.42) });
    }
  }
  // the tor: the last thing the ice left standing, the highest stone there is
  const tx = -6.5, tz = -3.5, base = y(tx, tz);
  let up = base - 0.8;
  for (const [w, h, d, dx, dz] of [[7.4, 2.4, 5.6, 0, 0], [6, 1.7, 4.8, 0.4, 0.2], [6.6, 1.5, 4.4, -0.3, -0.1], [4.6, 1.9, 3.6, 0.5, 0.1], [5.2, 1.1, 3.4, 0.2, 0], [2.6, 1.3, 2.2, 0.9, 0.2]] as const) {
    out.geos.push(slab(rng, isl.x + tx + dx + rng.range(-0.45, 0.45), up + h / 2, isl.z + tz + dz + rng.range(-0.3, 0.3), w, h, d, rng.range(-0.9, 1.4)));
    up += h * 0.93;
  }
  out.colliders.push({ x: isl.x + tx, z: isl.z + tz, r: 3 }, { x: isl.x + tx + 4, z: isl.z + tz + 0.9, r: 1.9 }, { x: isl.x + tx - 3.4, z: isl.z + tz + 0.9, r: 1.6 });
  for (const [w, h, d, dx, dz, at] of [[4.4, 3, 3.6, 4.1, 0.9, 0], [3.2, 1.5, 2.9, 4.4, 0.7, 2.2], [3.4, 2.4, 2.8, -3.6, 1.1, 0]] as const) out.geos.push(slab(rng, isl.x + tx + dx, y(tx + dx, tz + dz) - 0.9 + at + h / 2, isl.z + tz + dz, w, h, d, rng.range(0, 3)));
  // the path the walkers took up from the beach: a stone to a stride
  for (const w of T.ways) for (let d = isl.r * 1.02; d > 9; d -= 1.05) {
    const a = w + Math.sin(d * 0.5) * 0.045, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (y(x, z) > 0.8 && clear(isl.x + x, isl.z + z, -1.6)) out.geos.push(slab(rng, isl.x + x, y(x, z), isl.z + z, rng.range(1.7, 2.3), 0.5, 0.95, -a + Math.PI / 2 + rng.range(-0.15, 0.15)));
  }
  // long grass, and flowers in it
  const m = isl.meadow!;
  for (let i = 0; i < 280; i++) {
    const a = rng.range(0, Math.PI * 2), d = Math.sqrt(rng.next()) * m.r * 0.82, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d;
    if (Math.hypot(x - tx, z - tz) < 4 || Math.hypot(x + 9, z - 11) < 3) continue;
    out.sway.push(xf(grassTuft(rng, rng.pick(LEAF)), isl.x + x, y(x, z) - 0.05, isl.z + z, 0, a, 0, rng.range(0.45, 1)));
    if (i % 4 === 0) out.sway.push(paint(xf(new THREE.IcosahedronGeometry(0.1, 0), isl.x + x + 0.2, y(x, z) + rng.range(0.55, 0.8), isl.z + z), rng.pick(['#f1e6c8', '#e8c9c0', '#e5c65e']), 0, 0.6));
  }
  chairlift(out, isl);
  return out;
}

/** The line the lift runs down, as z along x. */
const LIFT = (x: number) => -5 + (x - 4) * 0.22;
/** The lift that brought people up here for the view: its top wheel, three pylons, and the chairs still on the cable, down into the sea. */
function chairlift(out: Works, isl: IslandDef) {
  const y = (x: number, z: number) => heightAt(isl.x + x, isl.z + z), at = (x: number, h: number, o = 0): P3 => [isl.x + x - 0.215 * o, h, isl.z + LIFT(x) + 0.977 * o];
  const POST = '#8a9391', RED = '#a8452f', GREY = '#5e6a6e', ry = -Math.atan(0.22);
  const top = y(4, LIFT(4)), box = (w: number, h: number, d: number, p: P3, c: string, rz = 0) => out.geos.push(paint(xf(new THREE.BoxGeometry(w, h, d), p[0], p[1], p[2], 0, ry, rz), c, 0.05));
  // the top station: a slab, two legs, the drive housing, the big wheel lying flat under it
  box(5, 0.7, 5, at(4, top + 0.05), '#a39f92');
  for (const o of [-1.7, 1.7]) out.geos.push(bar(at(3.4, top, o), at(3.4, top + 5.2, o * 0.5), 0.26, POST, 7));
  box(3.6, 1.1, 2.6, at(3.8, top + 5.6), RED);
  box(3.8, 0.2, 2.9, at(3.8, top + 6.25), '#d8ccb0');
  out.geos.push(paint(xf(new THREE.TorusGeometry(1.75, 0.16, 6, 18), ...at(4.8, top + 4.75), Math.PI / 2, 0, 0), GREY, 0.05));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI, c = at(4.8, top + 4.75); out.geos.push(bar([c[0] - Math.cos(a) * 1.7, c[1], c[2] - Math.sin(a) * 1.7], [c[0] + Math.cos(a) * 1.7, c[1], c[2] + Math.sin(a) * 1.7], 0.08, GREY, 4)); }
  out.colliders.push({ x: isl.x + 4, z: isl.z + LIFT(4), r: 2.4 });
  // the pylons: the last one stands in the sea, going over
  const pylons = [{ x: 15.5, h: 7.4, lean: 0 }, { x: 27, h: 7.6, lean: -0.05 }, { x: 40, h: 8.2, lean: -0.2 }].map((p) => {
    const foot = Math.max(-3.2, y(p.x, LIFT(p.x))), head = foot + p.h, hx = p.x + Math.sin(-p.lean) * p.h;
    out.geos.push(bar(at(p.x, foot - 1), at(hx, head), 0.34, POST, 8, 0.22));
    out.geos.push(bar(at(hx, head, -1.9), at(hx, head, 1.9), 0.15, POST, 6));
    for (const o of [-1.75, 1.75]) { box(1.5, 0.2, 0.2, at(hx, head - 0.28, o), RED); for (const k of [-0.5, 0, 0.5]) out.geos.push(paint(xf(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 8), ...at(hx + k, head - 0.36, o), Math.PI / 2, 0, 0), GREY)); }
    out.colliders.push({ x: isl.x + p.x, z: isl.z + LIFT(p.x), r: 0.6 });
    return { x: hx, h: head - 0.45 };
  });
  // the cable, sagging from one to the next and at last under the water, with the chairs that were on it that day
  const line = [{ x: 5.4, h: top + 4.75 }, ...pylons, { x: 54, h: -5 }];
  for (const o of [-1.75, 1.75]) for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], N = 6, sag = i === line.length - 2 ? 0.4 : 1.1, p = (t: number) => at(a.x + (b.x - a.x) * t, a.h + (b.h - a.h) * t - Math.sin(t * Math.PI) * sag, o);
    for (let k = 0; k < N; k++) out.geos.push(bar(p(k / N), p((k + 1) / N), 0.055, '#3c4448', 4));
    for (const t of o > 0 ? [0.3, 0.72] : [0.5, 0.92]) {
      const c = p(t);
      if (c[1] > 2.6) chair(out, c, ry, (i + (o > 0 ? 0 : 1) + Math.round(t * 3)) % 3);
    }
  }
}
/** Two seats on a hanger, the paint gone on the weather side; one in three has lost its bar. */
function chair(out: Works, [x, y, z]: P3, ry: number, k: number) {
  const parts = [
    bar([0, 0, 0], [0, -1.5, 0], 0.06, '#5e6a6e', 5),
    paint(xf(new THREE.BoxGeometry(0.62, 0.1, 1.5), 0.05, -2.05, 0), ['#b0603a', '#4f7884', '#c9a24a'][k], 0.05),
    paint(xf(new THREE.BoxGeometry(0.1, 0.72, 1.5), -0.28, -1.7, 0, 0, 0, 0.12), ['#b0603a', '#4f7884', '#c9a24a'][k], 0.05),
    bar([0, -1.5, 0], [-0.28, -1.5, -0.7], 0.05, '#5e6a6e', 4),
    bar([0, -1.5, 0], [-0.28, -1.5, 0.7], 0.05, '#5e6a6e', 4),
  ];
  if (k) parts.push(bar([0.42, -1.72, -0.72], [0.42, -1.72, 0.72], 0.05, '#8d9592', 4), bar([0.42, -1.72, 0], [-0.24, -1.45, 0], 0.045, '#8d9592', 4));
  out.geos.push(xf(merge(parts), x, y, z, 0, ry, (k - 1) * 0.07));
}
