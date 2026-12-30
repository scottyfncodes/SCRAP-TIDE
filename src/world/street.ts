// Harbour Street: the drowned street under everybody's first voyage, from Driftholm's pier to the front door of the Sunken
// Tower. You look down into it through the sea (Ocean.look), and you can dive for it (game/dive.ts).
//
//   - the lamps come on as a hull goes over: motion sensors, and still good ones;
//   - the traffic lights still change, and the fish still stop for them;
//   - the bus is at its stop, the washing is in the machines, and the pictures are showing DRY LAND.
//
// One merged mesh, one of glows, one of signs and one of fish: four draws, and none at all when nobody is near.
import * as THREE from 'three';
import { Kit } from './jury';
import { merge, canvasTex, paint } from './materials';
import { LEAN } from './firstTower';
import { RNG } from '../core/noise';
import { CROSSING, LAMPS, LAMP_WAKES, PARKED, STREET, fromStreet, lightAt, swim, type Fish } from '../data/street';

type V3 = [number, number, number];
const H = STREET.bed;
/** the live lights, by slot: the lamps, then these */
const N = LAMPS.length;
export const SLOT = { marquee: N, rooms: N + 1, red: N + 2, amber: N + 3, green: N + 4, reel: N + 5 } as const;
const SLOTS = N + 6;

/** where the Sunken Tower stands (data/world.ts), and the lean it has (world/firstTower.ts) */
const TOWER = new THREE.Matrix4().makeTranslation(92, -2.5, 150).multiply(LEAN);
const TAR = '#3d4346', PAVE = '#8c8676', KERB = '#a8a08c', LINE = '#d8d2bd', SILT = '#9a8a62', DARK = '#23292b', GLASS = '#1d3438';
const WALLS = ['#c98a70', '#7fae9c', '#d6b25e', '#8fa9c0', '#d9cdb0', '#b8655a', '#a9b58a'];

/** Everything still, in the street's own frame: x across (+ left, looking at the tower), y up from the tarmac, z along. */
class Works extends Kit {
  /** light slot and how strongly it falls on each vertex, worked out once everything is placed */
  signs: { geo: THREE.BufferGeometry; cell: number }[] = [];
  halos: { at: V3; size: number; slot: number; color: string; phase?: number }[] = [];
  halo(at: V3, size: number, slot: number, color: string, phase = 0) { this.halos.push({ at, size, slot, color, phase }); }
  /** a flat sign `w` x `h`, facing `ry`, printed with cell `cell` of the sheet */
  sign(w: number, h: number, at: V3, ry: number, cell: number) {
    const geo = new THREE.PlaneGeometry(w, h);
    geo.applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(...at));
    this.signs.push({ geo, cell });
  }
}

const SIGNS = ['HARBOUR ST', 'LAUNDERETTE', 'CUTS & SHAVES', 'THE REGAL', 'NOW SHOWING|DRY LAND', 'BREAD', 'RECORDS', 'HOTEL', 'MOTORS', '14  PIER HEAD', 'BUS|STOP', 'BANK'] as const;
const CELL = Object.fromEntries(SIGNS.map((s, i) => [s, i])) as Record<(typeof SIGNS)[number], number>;
const SHEET = { cols: 2, rows: 6, w: 512, h: 768 };
function signSheet() {
  const look: [string, string][] = [['#e9e2cc', '#2a4a3c'], ['#2f6f86', '#f1e7cf'], ['#f1e7cf', '#a8322c'], ['#7c1f22', '#f3c766'], ['#f6ecd0', '#1f1a18'], ['#d8a94a', '#3b2418'], ['#24282c', '#e8784a'], ['#8c2b2b', '#f5e3b8'], ['#e9e2cc', '#25568a'], ['#1d1f1e', '#f2b33d'], ['#f1e7cf', '#b0342b'], ['#c9bfa4', '#333a36']];
  return canvasTex(SHEET.w, SHEET.h, (c) => {
    const cw = SHEET.w / SHEET.cols, ch = SHEET.h / SHEET.rows;
    SIGNS.forEach((s, i) => {
      const x = (i % SHEET.cols) * cw, y = Math.floor(i / SHEET.cols) * ch, [back, ink] = look[i];
      c.fillStyle = back;
      c.fillRect(x, y, cw, ch);
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const rows = s.split('|');
      rows.forEach((r, k) => {
        const big = rows.length > 1 && k === 1;
        c.font = `900 ${rows.length > 1 ? (big ? 66 : 34) : 62}px "Arial Narrow", Impact, sans-serif`;
        c.fillText(r, x + cw / 2, y + ch * (rows.length > 1 ? (big ? 0.66 : 0.24) : 0.53), cw * 0.9);
      });
      // what the sea has been at
      c.globalAlpha = 0.16;
      c.fillStyle = '#1c3a34';
      for (let k = 0; k < 14; k++) c.fillRect(x + ((k * 53) % cw), y, 3 + (k % 4) * 3, ch * (0.2 + ((k * 37) % 60) / 100));
      c.globalAlpha = 1;
    });
  });
}

function build(): Works {
  const k = new Works(), rng = new RNG(1958), R = STREET.road, K = STREET.kerb, L = STREET.len;
  // ── the ground: cut fine, so the lamps have something to fall on ──
  for (let z = -4; z < L + 14; z += 1.8) for (let x = -K; x < K - 0.01; x += 1.6) {
    const mid = x + 0.8, road = Math.abs(mid) < R, silt = rng.next() < (road ? 0.1 : 0.2);
    k.box(1.61, 0.2, 1.81, [mid, (road ? -0.1 : 0.06), z + 0.9], silt ? SILT : road ? TAR : PAVE);
  }
  for (const s of [-1, 1]) for (let z = -4; z < L + 12; z += 3.6) k.box(0.22, 0.3, 3.5, [s * R, 0.05, z + 1.8], KERB);
  for (let z = -2; z < L + 4; z += 3.4) if (Math.abs(z - CROSSING) > 4) k.box(0.2, 0.03, 1.7, [0, 0.03, z], LINE);
  for (let i = 0; i < 7; i++) k.box(0.62, 0.03, 3, [-R + 0.7 + i * 1.1, 0.03, CROSSING], LINE);
  for (const s of [-1, 1]) k.box(R - 0.3, 0.03, 0.26, [s * -R / 2, 0.03, CROSSING + s * 2.6], LINE);
  // drifts of silt against the kerbs, with weed standing in them
  for (let i = 0; i < 26; i++) {
    const s = rng.next() < 0.5 ? -1 : 1, z = rng.next() * (L + 4), w = 0.8 + rng.next() * 1.5;
    k.add(new THREE.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(w, 0.16 + rng.next() * 0.2, w * 1.5), SILT, [s * (R - 0.5 + rng.next() * 1.4), 0, z]);
    if (i % 2) weed(k, s * (R + rng.next() * 1.8), 0.1, z, 0.9 + rng.next() * 1.6, rng);
  }
  LAMPS.forEach((l, i) => lamp(k, l.side * (R + 0.55), l.u, l.side, i));

  // ── left of the road (away from the town), looking at the tower ──
  let z = -1;
  const row = (s: 1 | -1, parts: (() => void)[]) => { z = -1; void s; parts.forEach((p) => p()); };
  const shop = (s: 1 | -1, w: number, h: number, color: string, sign: number | null, awning?: string, lit = false) => {
    front(k, s, z + w / 2, w, h, color, rng, sign, awning, lit);
    z += w + 0.12;
  };
  row(1, [
    () => shop(1, 8.4, 5.2, WALLS[1], CELL.LAUNDERETTE, undefined, true),
    () => shop(1, 5.4, 4.4, WALLS[4], CELL['CUTS & SHAVES'], '#a8322c'),
    () => { z += 3.4; },
    () => shop(1, 7.2, 5.8, WALLS[0], CELL.BREAD, '#d8a94a'),
    () => { cinema(k, z + 7); z += 14.2; },
    () => { z += 2.4; },
    () => shop(1, 8.2, 6, WALLS[3], CELL.BANK),
    () => shop(1, 9.4, 4.8, WALLS[6], CELL.MOTORS, undefined, true),
  ]);
  row(-1, [
    () => shop(-1, 7, 4.8, WALLS[2], CELL.RECORDS, '#e8784a', true),
    () => shop(-1, 9, 6.1, WALLS[5], CELL.HOTEL),
    () => { z += 6.4; },
    () => shop(-1, 6.6, 4.6, WALLS[4], null, '#5a9fbf'),
    () => shop(-1, 8, 5.6, WALLS[1], null),
    () => shop(-1, 7.4, 4.7, WALLS[0], null, '#d69a94', true),
    () => { z += 2.2; },
    () => shop(-1, 9.6, 5.9, WALLS[3], null),
    () => shop(-1, 7, 4.9, WALLS[2], null, '#8fa98c'),
  ]);

  tower(k, rng);

  // ── the traffic, parked where it stopped ──
  bus(k, PARKED.bus.v, PARKED.bus.u);
  busStop(k, -R - 0.9, 38.6);
  for (const c of PARKED.cars) car(k, c.v, c.u, c.ry, c.color, 'taxi' in c);
  for (const s of [-1, 1] as const) trafficLight(k, s * (R + 0.4), CROSSING + s * 2.9, s);
  // the street's name, on the corner by the pier
  k.cyl(0.06, 0.07, 3, [R + 0.8, 1.5, 0.6], '#5e6a6e', [0, 0, 0], 6);
  k.sign(1.9, 0.62, [R + 0.8, 2.8, 0.55], Math.PI, CELL['HARBOUR ST']);
  k.sign(1.9, 0.62, [R + 0.8, 2.8, 0.65], 0, CELL['HARBOUR ST']);
  // a pram, a pillar box, bins; a bicycle nobody unlocked
  k.cyl(0.36, 0.4, 1.5, [-R - 1.4, 0.9, 20], '#b0342b', [0, 0, 0], 10);
  k.cyl(0.42, 0.42, 0.16, [-R - 1.4, 1.7, 20], '#8c2b2b', [0, 0, 0], 10);
  for (const [x, q] of [[R + 1.7, 27], [-R - 1.7, 49], [R + 1.5, 56]]) k.cyl(0.3, 0.24, 0.8, [x, 0.55, q], '#5e6a6e', [0.05, 0, 0.12], 8);
  for (const q of [0, 1.05]) k.torus(0.34, 0.045, [R + 1.3, 0.55, 17.4 + q], DARK, [0, Math.PI / 2, 0], Math.PI * 2, 12);
  k.beam([R + 1.3, 0.55, 17.4], [R + 1.3, 1, 17.8], 0.06, '#5a9fbf');
  k.beam([R + 1.3, 1, 17.8], [R + 1.3, 0.55, 18.45], 0.06, '#5a9fbf');
  k.beam([R + 1.3, 1, 17.8], [R + 1.3, 1.15, 18.3], 0.06, '#5a9fbf');
  return k;
}

/** The Sunken Tower, all the way down: the floors under the four everybody knows, and its front door at the end of the road. */
function tower(k: Works, rng: RNG) {
  const to = new THREE.Matrix4().makeRotationY(STREET.ry).setPosition(STREET.x, H, STREET.z).invert();
  k.frame.copy(to).multiply(TOWER);
  // (its own axes: x -4.4..7.6, z -6..6, the road about 7 under its feet)
  for (const [x, z] of [[-4.2, -5.8], [1.6, -5.8], [7.4, -5.8], [-4.2, 0], [7.4, 0], [-4.2, 5.8], [1.6, 5.8], [7.4, 5.8]]) k.box(0.7, 9, 0.7, [x, -3.6, z], '#a59e92');
  for (const y of [-0.4, -3.6]) k.box(12.4, 0.5, 12.4, [1.6, y, 0], '#a59e92');
  k.box(9.5, 8.6, 9.5, [1.6, -4, 0], '#2a3a3d');
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const lit = rng.next() < 0.14;
    k.box(1.7, 2.1, 0.1, [-3.4 + i * 2, -2, s * 5.2], lit ? '#e8b968' : GLASS);
    k.box(0.1, 2.1, 1.7, [1.6 + s * 5.2, -2, -5 + i * 2], lit ? '#e8b968' : GLASS);
  }
  k.frame.identity();
  // the way in: steps, a canopy, and a revolving door that has not finished turning
  const z = STREET.len + 4.6;
  for (let i = 0; i < 3; i++) k.box(7 - i * 0.8, 0.22, 1.2, [0, 0.1 + i * 0.2, z - 1.6 + i * 0.9], '#a59e92');
  k.box(6.4, 0.3, 2.6, [0, 3.5, z - 0.4], '#d9cdb0');
  for (const s of [-1, 1]) k.cyl(0.13, 0.13, 3.3, [s * 2.9, 1.8, z - 1.4], '#d8a94a', [0, 0, 0], 8);
  k.box(5.4, 2.9, 0.2, [0, 2, z + 0.9], '#e8b968');
  k.cyl(1.25, 1.25, 2.7, [0, 1.95, z + 0.5], GLASS, [0, 0, 0], 12);
  for (const a of [0.4, 0.4 + Math.PI / 2]) k.box(2.4, 2.6, 0.07, [0, 1.95, z + 0.4], '#d8a94a', [0, a, 0]);
  k.halo([0, 2, z - 0.6], 6, SLOT.rooms, '#ffb765');
  k.halo([0, 3.2, z - 1.2], 3, SLOT.rooms, '#ffd9a0');
}

/** A shopfront: a box with a face, glass that has kept its dark, a door, a fascia, and a flat roof you see from above. */
function front(k: Works, s: 1 | -1, z: number, w: number, h: number, color: string, rng: RNG, sign: number | null, awning?: string, lit = false) {
  const x = s * (STREET.kerb + 3.2), face = s * STREET.kerb, d = 6.4;
  // (the walls in bays, so a lamp lights the bay it stands by)
  for (let i = 0, n = Math.max(2, Math.round(w / 2)); i < n; i++) {
    const bw = w / n;
    k.box(d, h, bw + 0.01, [x, h / 2, z - w / 2 + bw * (i + 0.5)], color);
  }
  k.box(d + 0.24, 0.3, w + 0.06, [x, h + 0.02, z], KERB);
  k.box(d - 0.6, 0.14, w - 0.6, [x, h + 0.13, z], '#6d6f66');
  // on the roof: a tank, a skylight, weed
  if (rng.next() < 0.6) k.cyl(0.6, 0.6, 0.9, [x + s * 0.8, h + 0.6, z - w * 0.2], '#8a6a4c', [0, 0, 0], 8);
  k.box(1.5, 0.35, 1.2, [x - s * 0.9, h + 0.3, z + w * 0.18], GLASS, [0, 0, 0.16]);
  weed(k, x + s * 1.6, h + 0.1, z + w * 0.3, 0.8 + rng.next(), rng);
  if (rng.next() < 0.45) { // gone in, and the joists with it
    k.box(2.6, 0.12, w * 0.34, [x + s * 0.2, h + 0.17, z - w * 0.08], '#0d1719', [0, 0.2, 0]);
    for (let i = 0; i < 4; i++) k.beam([x - 1.3 + rng.next() * 0.5, h + 0.24, z - w * 0.2 + i * w * 0.08], [x + 1.2, h + 0.1 - rng.next() * 0.3, z - w * 0.2 + i * w * 0.08 + 0.3], 0.13, '#6b543a');
  }
  // the shop window and its door
  const gw = w - 2.4;
  k.box(0.12, 1.7, gw, [face - s * 0.02, 1.25, z - 0.7], lit ? '#e8b968' : GLASS);
  if (lit) k.halo([face - s * 0.5, 1.5, z - 0.7], 2.6, SLOT.rooms, '#ffb765');
  for (let q = -gw / 2; q <= gw / 2 + 0.01; q += gw / Math.max(1, Math.round(gw / 1.7))) k.box(0.18, 1.8, 0.1, [face - s * 0.03, 1.25, z - 0.7 + q], KERB);
  k.box(0.14, 2.1, 0.95, [face - s * 0.02, 1.15, z + w / 2 - 0.85], DARK);
  k.box(0.2, 0.7, w - 0.3, [face - s * 0.05, 2.62, z], '#3b4a48');
  if (sign !== null) k.sign(Math.min(w - 0.6, 4.6), 0.72, [face - s * 0.2, 2.62, z], s > 0 ? -Math.PI / 2 : Math.PI / 2, sign);
  // upstairs
  if (h > 4) for (let q = -w / 2 + 1.1; q < w / 2 - 0.6; q += 1.75) {
    k.box(0.12, 1.15, 0.86, [face - s * 0.02, 3.9 + (h - 4.4) * 0.3, z + q], GLASS);
    k.box(0.24, 0.1, 1.05, [face - s * 0.06, 3.28 + (h - 4.4) * 0.3, z + q], KERB);
  }
  if (awning) for (let i = 0, n = Math.round(w / 0.8); i < n; i++) k.box(1.5, 0.06, w / n - 0.02, [face - s * 0.75, 2.2, z - w / 2 + (w / n) * (i + 0.5)], i % 2 ? '#d9cdb0' : awning, [0, 0, s * 0.32]);
}

/** THE REGAL: a stepped front with a fin, and a lit canopy out over the pavement. */
function cinema(k: Works, z: number) {
  const f = STREET.kerb, x = f + 3.2;
  for (let i = 0; i < 7; i++) k.box(6.4, 5.4, 2.02, [x, 2.7, z - 6 + i * 2], '#a8474a');
  k.box(6.7, 0.3, 14.2, [x, 5.45, z], '#d9cdb0');
  k.box(5.6, 0.14, 13.2, [x, 5.6, z], '#6d6f66');
  for (const [i, h] of [[-3, 6], [-2, 6.3], [-1, 6.6], [1, 6.6], [2, 6.3], [3, 6]]) k.box(0.5, h, 0.7, [f - 0.1, h / 2, z + i * 0.95], '#e6d6b2');
  k.box(0.9, 7, 0.6, [f - 0.35, 3.5, z], '#7c1f22');
  k.sign(4.4, 0.86, [f - 0.85, 5.3, z], -Math.PI / 2, CELL['THE REGAL']);
  // the canopy
  k.box(2.7, 0.5, 9.4, [f - 1.2, 3.1, z], '#f0e2bd');
  k.box(2.5, 0.1, 9.2, [f - 1.2, 2.82, z], '#fff0c4');
  k.sign(9, 1.5, [f - 2.62, 3.9, z], -Math.PI / 2, CELL['NOW SHOWING|DRY LAND']);
  k.box(0.14, 1.62, 9.2, [f - 2.52, 3.9, z], '#7c1f22');
  for (const q of [-1, 1]) k.sign(3, 1.5, [f - 1.1, 3.95, z + q * 4.72], q > 0 ? 0 : Math.PI, CELL['NOW SHOWING|DRY LAND']);
  for (let i = 0; i < 15; i++) k.halo([f - 2.7, 3.02, z - 4.5 + i * 0.643], 0.5, SLOT.marquee, '#ffe3a0', 1 + (i % 3));
  for (let i = 0; i < 15; i++) k.halo([f - 2.7, 4.76, z - 4.5 + i * 0.643], 0.5, SLOT.marquee, '#ffe3a0', 1 + ((i + 1) % 3));
  k.halo([f - 2.2, 2.4, z], 6.5, SLOT.marquee, '#ffcf7a');
  // the doors, one of them open, and the box office between
  for (const q of [-3.1, -1.7, 1.7, 3.1]) k.box(0.14, 2.3, 1.2, [f - 0.06, 1.25, z + q], q === 1.7 ? '#0c1213' : GLASS);
  k.box(1.3, 2.4, 1.5, [f - 0.6, 1.3, z], '#d8a94a');
  k.box(0.1, 0.9, 1.1, [f - 1.28, 1.75, z], '#ffe9b0');
}

/** A street lamp with its arm over the road. It leans a little: they all do. */
function lamp(k: Works, x: number, z: number, s: 1 | -1, i: number) {
  const lean = (((i * 37) % 7) - 3) * 0.02, at = (y: number, out = 0): V3 => [x - s * out + y * lean, y, z];
  k.cyl(0.2, 0.26, 0.7, at(0.45), '#3b4a48', [0, 0, 0], 8);
  k.beam(at(0.6), at(4.7), 0.15, '#4e6460', 6);
  k.beam(at(4.7), at(5.25, 0.5), 0.12, '#4e6460', 6);
  k.beam(at(5.25, 0.5), at(5.3, 1.5), 0.12, '#4e6460', 6);
  const head = at(5.2, 1.75);
  k.box(0.9, 0.16, 0.42, [head[0], head[1] + 0.06, z], '#3b4a48');
  k.box(0.74, 0.08, 0.32, [head[0], head[1] - 0.06, z], '#ffe2a6');
  k.halo([head[0], head[1] - 0.15, z], 3.1, i, '#ffc069');
  k.halo([head[0], 0.25, z], 5.5, i, '#c9762e');
}

function trafficLight(k: Works, x: number, z: number, s: 1 | -1) {
  k.cyl(0.08, 0.1, 3.1, [x, 1.6, z], '#5e6a6e', [0, 0, 0], 6);
  k.box(0.44, 1.3, 0.36, [x, 3.6, z], '#20272a');
  for (const [i, [slot, c]] of ([[SLOT.red, '#ff4a36'], [SLOT.amber, '#ffab38'], [SLOT.green, '#43e08a']] as const).entries()) {
    k.cyl(0.13, 0.13, 0.05, [x, 4 - i * 0.4, z + s * 0.2], '#39413f', [Math.PI / 2, 0, 0], 8);
    k.halo([x, 4 - i * 0.4, z + s * 0.3], 1.5, slot, c);
  }
}

function car(k: Works, x: number, z: number, ry: number, color: string, taxi = false) {
  const from = k.mark();
  k.box(1.7, 0.55, 4, [0, 0.62, 0], color);
  k.box(1.74, 0.16, 4.2, [0, 0.42, 0], '#a8a08c');
  k.box(1.48, 0.56, 1.9, [0, 1.13, -0.15], GLASS);
  k.box(1.5, 0.12, 1.7, [0, 1.45, -0.15], color);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(0.33, 0.33, 0.24, [a * 0.8, 0.33, b * 1.25], DARK, [0, 0, Math.PI / 2], 10);
  for (const a of [-1, 1]) k.cyl(0.15, 0.15, 0.06, [a * 0.55, 0.68, 2.01], '#e6dcc0', [Math.PI / 2, 0, 0], 8);
  if (taxi) k.box(0.7, 0.24, 0.3, [0, 1.62, -0.1], '#f1e7cf');
  k.box(1.1, 0.07, 1.2, [0.1, 1.53, -0.2], SILT);
  k.place(from, x, 0, z, ry);
}

/** The number 14, both decks, still at its stop with its doors open. */
function bus(k: Works, x: number, z: number) {
  const red = '#b8372e', from = k.mark();
  for (let i = 0; i < 4; i++) k.box(2.3, 1.5, 1.95, [0, 1.05, -2.92 + i * 1.95], red);
  k.box(2.32, 0.7, 7.5, [0, 2.1, 0], GLASS);
  k.box(2.34, 0.4, 7.84, [0, 2.6, 0], '#ecdfbd');
  k.box(2.32, 0.75, 7.5, [0, 3.15, 0], GLASS);
  for (let i = 0; i < 4; i++) k.box(2.3, 0.3, 1.95, [0, 3.62, -2.92 + i * 1.95], red);
  for (let i = 0; i < 5; i++) for (const y of [2.1, 3.15]) k.box(2.38, 0.8, 0.12, [0, y, -3.7 + i * 1.85], red);
  for (const [a, b] of [[-1, -2.3], [1, -2.3], [-1, 2.5], [1, 2.5]]) k.cyl(0.48, 0.48, 0.26, [a * 1.05, 0.48, b], DARK, [0, 0, Math.PI / 2], 12);
  k.box(0.1, 1.9, 1, [-1.17, 1.3, 2.9], '#0c1213');
  for (const a of [-1, 1]) k.cyl(0.18, 0.18, 0.06, [a * 0.75, 0.95, 3.93], '#ffe9b0', [Math.PI / 2, 0, 0], 8);
  k.place(from, x, 0, z, Math.PI);
  k.sign(1.9, 0.5, [x, 3.62, z - 3.98], Math.PI, CELL['14  PIER HEAD']);
}
function busStop(k: Works, x: number, z: number) {
  k.cyl(0.06, 0.06, 2.8, [x, 1.4, z], '#5e6a6e', [0, 0, 0], 6);
  k.sign(0.85, 0.7, [x, 2.55, z + 0.07], 0, CELL['BUS|STOP']);
  k.sign(0.85, 0.7, [x, 2.55, z - 0.07], Math.PI, CELL['BUS|STOP']);
  // the bench, and what somebody left on it
  k.box(0.6, 0.12, 2.2, [x - 0.9, 0.62, z + 2], '#8a6a4c');
  for (const q of [-0.8, 0.8]) k.box(0.5, 0.45, 0.12, [x - 0.9, 0.36, z + 2 + q], KERB);
  k.box(0.5, 0.36, 0.7, [x - 0.9, 0.86, z + 2.5], '#7a4a32');
  k.box(0.06, 0.1, 0.26, [x - 0.9, 1.08, z + 2.5], DARK);
}

/** Kelp: ribbons that lean and sway (the `sway` attribute, 0 at the root). */
function weed(k: Works, x: number, y: number, z: number, h: number, rng: RNG) {
  for (let i = 0; i < 3; i++) {
    const g = new THREE.PlaneGeometry(0.2, h, 1, 6).translate(0, h / 2, 0), p = k.add(g, i % 2 ? '#5f7d3a' : '#7f8f45', [x + (rng.next() - 0.5) * 0.7, y, z + (rng.next() - 0.5) * 0.7], [0, rng.next() * 3, (rng.next() - 0.5) * 0.3]);
    const sw = p.attributes.sway as THREE.BufferAttribute, uvy = p.attributes.position;
    for (let v = 0; v < sw.count; v++) sw.setX(v, Math.max(0, (uvy.getY(v) - y) / h) * 1.5);
  }
}

// ───────────────────────────── how it is lit ─────────────────────────────

/** Shared by all four draws: what the water does to a colour on its way to you, from above it or from in it. */
const WATER = /* glsl */ `
uniform vec3 uWater;     // the colour of the water, lit as it is now
uniform float uIn;       // 0 looking down through the surface, 1 in it
uniform float uThick;    // per metre
vec3 through(vec3 col, vec3 p, float glow){
  vec3 v = cameraPosition - p;
  float d = length(v);
  float path = mix(max(-p.y, 0.0) / max(v.y / d, 0.22), d, uIn);
  // red goes first
  vec3 left = exp(-path * uThick * vec3(1.5, 0.82, 0.86) * (1.0 - glow * 0.55));
  return mix(uWater * (1.0 - glow), col, left);
}`;

const VERT = /* glsl */ `
attribute float sway;
attribute vec2 aLight;     // x: the light it is nearest, y: how much of it reaches here
uniform float uTime;
uniform float uIn;
uniform float uLamp[${SLOTS}];
varying vec3 vCol; varying vec3 vN; varying vec3 vP; varying float vLit;
#ifdef SHEET
varying vec2 vUv;
#endif
#ifdef MOVES
uniform vec4 uSwim; // how the whale is swimming: beat, bend, and the light on her belly
#endif
void main(){
  vec3 p = position;
  vec3 nn = normal;
  #ifdef MOVES
  // the beat runs down her from the shoulders, and the flippers row
  float back = clamp((3.0 - p.z) / 9.0, 0.0, 1.0);
  p.y += sin(uSwim.x - back * 2.4) * back * back * 1.15 + sin(uSwim.x * 0.5) * sway * 0.7;
  p = (modelMatrix * vec4(p, 1.0)).xyz;
  nn = normalize(mat3(modelMatrix) * nn);
  #else
  p.x += sin(uTime * 0.9 + p.z * 0.7 + p.y) * sway * 0.35;
  p.z += cos(uTime * 0.7 + p.x * 0.6) * sway * 0.25;
  // seen through a moving surface, everything down there moves a little
  p.xz += vec2(sin(uTime * 1.7 + p.x * 0.55 + p.y), cos(uTime * 1.4 + p.z * 0.5)) * 0.05 * (1.0 - uIn);
  #endif
  vN = nn; vP = p;
  #ifdef MOVES
  vLit = max(-nn.y * 0.8 + 0.2, 0.0) * uSwim.z;
  #else
  vLit = aLight.y * uLamp[int(aLight.x + 0.5)];
  #endif
  #ifdef SHEET
  vUv = uv;
  #else
  vCol = color;
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const FRAG = /* glsl */ `
uniform float uTime; uniform vec3 uDay; uniform vec3 uSunDir;
varying vec3 vCol; varying vec3 vN; varying vec3 vP; varying float vLit;
#ifdef SHEET
uniform sampler2D uMap;
varying vec2 vUv;
#endif
${WATER}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float soft(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float net(vec2 p, float t){
  p += vec2(sin(p.y * 0.9 + t * 0.7), cos(p.x * 0.8 - t * 0.6)) * 0.55;
  float a = abs(sin(p.x * 1.25 + t * 0.5) + sin(p.y * 1.4 - t * 0.45) + sin((p.x + p.y) * 0.9 + t * 0.3));
  return smoothstep(0.42, 0.0, a);
}
void main(){
  #ifdef SHEET
  vec3 base = texture2D(uMap, vUv).rgb;
  #else
  vec3 base = vCol;
  #endif
  vec3 n = normalize(vN);
  float up = n.y * 0.5 + 0.5;
  float deep = clamp(-vP.y / ${(-H).toFixed(1)}, 0.0, 1.0);
  // fifty years of it: silt lies on what faces up, weed grows down from the top of every wall, and the paint comes off in maps
  bool flat_ = abs(n.y) > 0.6;
  vec2 q = flat_ ? vP.xz : vec2((vP.x + vP.z) * 2.1, vP.y * 0.42);
  float age = soft(q * 0.9) * 0.6 + soft(q * 3.1) * 0.4, fine = soft(q * 7.0);
  float roof = smoothstep(${(H + 2.4).toFixed(1)}, ${(H + 4.6).toFixed(1)}, vP.y);
  float grown = (flat_ ? smoothstep(0.60 - roof * 0.2, 0.70 - roof * 0.2, age * 0.8 + fine * 0.2) * mix(0.55, 1.0, roof)
    : smoothstep(0.66 - roof * 0.3, 0.86 - roof * 0.3, age * 0.75 + fine * 0.25)) * GROW;
  base = mix(base, mix(vec3(0.085, 0.14, 0.055), vec3(0.17, 0.20, 0.07), smoothstep(0.35, 0.65, fine)), grown * 0.85);
  base = mix(base, base * vec3(0.62, 0.60, 0.50), smoothstep(0.42, 0.7, soft(q * 1.3 + 9.0)) * 0.75 * GROW);
  base *= 0.62 + 0.38 * smoothstep(${H.toFixed(1)}, ${(H + 1.6).toFixed(1)}, vP.y + age * 0.9);
  // two steps of light, as everywhere in this world, and the sun's net thrown over whatever faces it
  float sun = step(0.12, dot(n, uSunDir)) * 0.42 + up * 0.5 + 0.18;
  vec3 light = uDay * sun * mix(1.25, 0.72, deep);
  light += uDay * vec3(0.75, 1.0, 0.85) * net(vP.xz * 1.1 + vP.y * 0.4, uTime) * max(n.y, 0.0) * mix(0.45, 0.75, deep);
  light += vec3(3.4, 1.85, 0.62) * vLit;
  #ifdef SHEET
  light += vLit * 0.5;
  #endif
  gl_FragColor = vec4(through(base * light, vP, 0.0), 1.0);
  #include <colorspace_fragment>
}`;

const HALO_VERT = /* glsl */ `
attribute vec3 aAt; attribute vec4 aHalo; // size, slot, phase (0 steady, 1..3 the chase round the canopy)
uniform float uTime; uniform float uLamp[${SLOTS}];
varying vec2 vQ; varying vec3 vCol; varying vec3 vP;
void main(){
  vQ = position.xy;
  float on = uLamp[int(aHalo.y + 0.5)];
  if (aHalo.z > 0.5) on *= 0.35 + 0.65 * step(0.5, fract(uTime * 0.9 + aHalo.z / 3.0));
  vCol = color * on; vP = aAt;
  vec4 mv = viewMatrix * vec4(aAt, 1.0);
  mv.xy += position.xy * aHalo.x * (0.75 + 0.25 * on);
  gl_Position = projectionMatrix * mv;
}`;
const HALO_FRAG = /* glsl */ `
varying vec2 vQ; varying vec3 vCol; varying vec3 vP;
${WATER}
void main(){
  float r = length(vQ) * 2.0;
  if (r > 1.0) discard;
  float a = pow(1.0 - r, 2.4) * 0.75 + smoothstep(0.2, 0.05, r) * 0.7;
  gl_FragColor = vec4(through(vCol * a, vP, 1.0), 1.0);
}`;

const FISH_VERT = /* glsl */ `
attribute vec4 aSwim; // tail beat's phase, 0..1 tint, spare, spare
uniform float uTime;
varying vec3 vP; varying vec3 vN; varying float vT; varying float vZ;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 9.0 + aSwim.x + p.z * 5.0) * (0.10 - p.z * 0.16);
  vec4 w = instanceMatrix * vec4(p, 1.0);
  vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vT = aSwim.y; vZ = p.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FISH_FRAG = /* glsl */ `
uniform vec3 uDay;
varying vec3 vP; varying vec3 vN; varying float vT; varying float vZ;
${WATER}
void main(){
  if (distance(cameraPosition, vP) < 1.5) discard; // (one of them always swims at you)
  vec3 c = mix(vec3(0.95, 0.42, 0.10), vec3(0.62, 0.58, 0.40), step(0.6, vT));
  c = mix(c * 0.55, c, smoothstep(-0.12, 0.10, vZ));
  gl_FragColor = vec4(through(c * uDay * (0.5 + 0.45 * max(vN.y, 0.0)) + c * 0.08, vP, 0.0), 1.0);
  #include <colorspace_fragment>
}`;

export class Street {
  root = new THREE.Group();
  /** 0 seen from above, 1 from in the water (game/dive.ts) */
  under = 0;
  /** the film is still in its can at the picture house (world/pictures.ts takes it from there) */
  reel = true;
  private lamps = new Float32Array(SLOTS);
  private u = {
    uTime: { value: 0 }, uIn: { value: 0 }, uThick: { value: 0.045 }, uWater: { value: new THREE.Color() }, uDay: { value: new THREE.Color(1, 1, 1) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.2) }, uLamp: { value: this.lamps },
  };
  private lanes: Fish[][] = [];
  private shoal: THREE.InstancedMesh;
  /** where a lamp stands, world (x, z) */
  private posts = LAMPS.map((l) => fromStreet(l.u, l.side * STREET.road));

  constructor(scene: THREE.Object3D) {
    const k = build();
    const frame = new THREE.Matrix4().makeRotationY(STREET.ry).setPosition(STREET.x, H, STREET.z);
    const lit = this.lights(k);
    const still = merge(k.geos);
    light(still, lit);
    still.applyMatrix4(frame);
    still.deleteAttribute('accent');
    this.root.add(this.mesh(still, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, defines: { GROW: '1.0' }, vertexColors: true, side: THREE.DoubleSide })));

    // the signs, off one sheet
    const sheet = new THREE.ShaderMaterial({ uniforms: { ...this.u, uMap: { value: signSheet() } }, vertexShader: VERT, fragmentShader: FRAG, defines: { SHEET: '', GROW: '0.45' } });
    this.root.add(this.mesh(printed(k.signs, lit, frame), sheet));

    // the glows
    const quad = new THREE.PlaneGeometry(1, 1), halos = new THREE.InstancedBufferGeometry();
    halos.index = quad.index;
    halos.setAttribute('position', quad.attributes.position);
    const at: number[] = [], how: number[] = [], col: number[] = [], v = new THREE.Vector3(), c = new THREE.Color();
    for (const h of k.halos) {
      at.push(...v.set(...h.at).applyMatrix4(frame).toArray());
      how.push(h.size, h.slot, h.phase ?? 0, 0);
      col.push(...c.set(h.color).toArray());
    }
    halos.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3));
    halos.setAttribute('aHalo', new THREE.InstancedBufferAttribute(new Float32Array(how), 4));
    halos.setAttribute('color', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
    halos.instanceCount = k.halos.length;
    const glow = this.mesh(halos, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: HALO_VERT, fragmentShader: HALO_FRAG, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.renderOrder = 0.5; // over the street, under the sea
    this.root.add(glow);

    // the traffic
    const rng = new RNG(14);
    for (const dir of [1, -1] as const) {
      const lane: Fish[] = [];
      for (let i = 0, u = dir > 0 ? STREET.len - 3 : 3; i < 34; i++) {
        lane.push({ u, dir, lane: dir * -1.9 + (rng.next() - 0.5) * 1.3, y: 0.9 + rng.next() * 1.5, v: 2, pace: 2 + rng.next() * 0.5 });
        u -= dir * (1.15 + (i % 7 === 6 ? 5 + rng.next() * 4 : rng.next() * 0.5));
      }
      this.lanes.push(lane);
    }
    const n = this.lanes[0].length + this.lanes[1].length;
    const fish = fishGeo(), swimA = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) swimA.set([rng.next() * 6, rng.next(), 0, 0], i * 4);
    fish.setAttribute('aSwim', new THREE.InstancedBufferAttribute(swimA, 4));
    this.shoal = new THREE.InstancedMesh(fish, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: FISH_VERT, fragmentShader: FISH_FRAG, side: THREE.DoubleSide }), n);
    this.shoal.frustumCulled = false;
    this.shoal.name = 'street_fish';
    this.root.add(this.shoal);

    // the Fourteen
    const w = whale();
    this.fourteen = this.mesh(w, new THREE.ShaderMaterial({ uniforms: { ...this.u, uSwim: { value: new THREE.Vector4() } }, vertexShader: VERT, fragmentShader: FRAG, defines: { MOVES: '', GROW: '0.0' }, vertexColors: true }));
    this.fourteen.visible = false;
    this.fourteen.name = 'the_fourteen';
    this.root.add(this.fourteen);
    this.root.name = 'harbour_street';
    scene.add(this.root);
  }

  private mesh(geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial) {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false; // it is all in one place: `visible` decides (update)
    m.userData.glow = true; // never outlined, never in the shadow map
    return m;
  }

  /** What each lit slot throws, and how far: positions in the street's own frame. */
  private lights(k: Works): { x: number; y: number; z: number; slot: number; r: number; k: number }[] {
    const f = STREET.kerb;
    const out = LAMPS.map((l, i) => ({ x: l.side * (STREET.road - 1.1), y: 3.4, z: l.u, slot: i, r: 6.6, k: 1 }));
    for (const h of k.halos) if (h.slot === SLOT.rooms) out.push({ x: h.at[0], y: 1.4, z: h.at[2], slot: SLOT.rooms, r: 3.6, k: 0.7 });
    const m = k.halos.find((h) => h.slot === SLOT.marquee && h.size > 5)!;
    for (const q of [-3.2, 0, 3.2]) out.push({ x: f - 2.4, y: 2.6, z: m.at[2] + q, slot: SLOT.marquee, r: 5.2, k: 0.5 });
    return out;
  }

  private fourteen: THREE.Mesh;
  private service: { u: number; dir: 1 | -1; past: () => void; at: number } | null = null;
  /** The Fourteen comes down the street toward `u`, and over the top of whoever is there (`past`, once). */
  bus14(u: number, toward: 1 | -1, past: () => void) {
    this.service = { u: u - toward * 46, dir: toward, past, at: u };
  }
  /** How much there is to look up at from `u`, 0 to 1: she fills the street. */
  overhead(u: number): number {
    const s = this.service;
    if (!s) return 0;
    const d = (u - s.u) * s.dir; // how far she still has to come (less than nothing: she is over, and going)
    return Math.min(1, Math.max(0, d > 0 ? (30 - d) / 14 : (6 + d) / 6));
  }
  /** where her head is, for whoever is looking */
  head(out: THREE.Vector3) {
    return out.set(0, 0, 4).applyEuler(this.fourteen.rotation).add(this.fourteen.position);
  }
  private drive(t: number, dt: number) {
    const s = this.service, w = this.fourteen;
    w.visible = !!s;
    if (!s) return;
    const was = s.u;
    s.u += s.dir * dt * 6.4;
    if ((was - s.at) * s.dir < 0 && (s.u - s.at) * s.dir >= 0) s.past();
    const sway = Math.sin(t * 0.5) * 0.5;
    w.position.set(STREET.x + s.u * STREET.dx + sway * STREET.dz, H + 6.35 + Math.sin(t * 0.8) * 0.15, STREET.z + s.u * STREET.dz - sway * STREET.dx);
    w.rotation.set(Math.sin(t * 0.8) * 0.03, STREET.ry + (s.dir < 0 ? Math.PI : 0), Math.sin(t * 0.5) * 0.06, 'YXZ');
    // the lamps come on for her too
    let under = 0;
    LAMPS.forEach((l, i) => (under = Math.max(under, this.lamps[i] * Math.max(0, 1 - Math.abs(l.u - s.u) / 8))));
    (this.fourteen.material as THREE.ShaderMaterial).uniforms.uSwim.value.set(t * 2.1, 0, 0.12 + under * 0.4, 0);
    if ((s.u - s.at) * s.dir > 46) this.service = null;
  }

  private near = 0;
  /**
   * Each frame. `x, z`: whoever is looking at it (the boat, or the diver). `sea`: how it is up there. Returns how clear the
   * water should be over the street (Ocean.look).
   */
  update(t: number, dt: number, x: number, z: number, sea: { night: number; storm: number; day: THREE.Color; water: THREE.Color; sun: THREE.Vector3 }): number {
    const ox = x - STREET.x, oz = z - STREET.z, u = ox * STREET.dx + oz * STREET.dz, v = ox * STREET.dz - oz * STREET.dx;
    const off = Math.hypot(u - Math.min(STREET.len, Math.max(0, u)), Math.max(0, Math.abs(v) - STREET.half));
    const near = this.under > 0 ? 1 : Math.min(1, Math.max(0, (95 - off) / 40));
    this.near = near;
    this.root.visible = near > 0;
    if (!near) return 0;
    this.u.uTime.value = t;
    this.u.uIn.value = this.under;
    this.u.uThick.value = this.under > 0.5 ? 0.04 : 0.085;
    this.u.uDay.value.copy(sea.day);
    this.u.uWater.value.copy(sea.water);
    this.u.uSunDir.value.copy(sea.sun);
    const L = this.lamps, to = (i: number, want: number, r: number) => (L[i] += (want - L[i]) * Math.min(1, dt * r));
    this.posts.forEach((p, i) => {
      const wakes = Math.hypot(p.x - x, p.z - z) < LAMP_WAKES * (this.under > 0 ? 1.4 : 1);
      // a tube warming up: it stutters, then holds
      const flick = wakes && L[i] < 0.8 ? (Math.sin(t * 47 + i * 9) > -0.1 ? 1.15 : 0) : 1;
      to(i, (wakes ? 1 : 0) * flick, wakes ? 5 : 0.7);
    });
    to(SLOT.marquee, off < 30 ? 1 : 0.25 + sea.night * 0.5, 1.6);
    to(SLOT.rooms, 0.75 + Math.sin(t * 0.7) * 0.08, 2);
    const light = lightAt(t);
    for (const [slot, k] of [[SLOT.red, 'red'], [SLOT.amber, 'amber'], [SLOT.green, 'green']] as const) to(slot, light === k ? 1 : 0, 14);
    this.drive(t, dt);
    let i = 0;
    for (const lane of this.lanes) {
      swim(lane, light, dt);
      for (const f of lane) {
        const bob = Math.sin(t * 1.3 + i * 1.7) * 0.12, a = STREET.ry + (f.dir < 0 ? Math.PI : 0);
        const wx = STREET.x + f.u * STREET.dx + f.lane * STREET.dz, wz = STREET.z + f.u * STREET.dz - f.lane * STREET.dx;
        M.makeRotationY(a).scale(S.setScalar(0.78 + (i % 5) * 0.09)).setPosition(wx, H + f.y + bob, wz);
        this.shoal.setMatrixAt(i++, M);
      }
    }
    this.shoal.instanceMatrix.needsUpdate = true;
    return near;
  }
  /** Is anybody near enough to see it? */
  get seen() { return this.near > 0; }
}
const M = new THREE.Matrix4(), S = new THREE.Vector3();

/** Which light falls on each vertex, and how much: the strongest one there. */
function light(g: THREE.BufferGeometry, lights: { x: number; y: number; z: number; slot: number; r: number; k: number }[]) {
  const p = g.attributes.position, a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    let best = 0, slot = 0;
    for (const l of lights) {
      const d = Math.hypot(p.getX(i) - l.x, (p.getY(i) - l.y) * 0.7, p.getZ(i) - l.z);
      const w = l.k * Math.max(0, 1 - d / l.r) ** 1.2;
      if (w > best) { best = w; slot = l.slot; }
    }
    a[i * 2] = slot;
    a[i * 2 + 1] = best;
  }
  g.setAttribute('aLight', new THREE.BufferAttribute(a, 2));
}

function printed(signs: Works['signs'], lights: Parameters<typeof light>[1], frame: THREE.Matrix4) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const { geo, cell } of signs) {
    const b = pos.length / 3, cx = cell % SHEET.cols, cy = Math.floor(cell / SHEET.cols);
    pos.push(...geo.attributes.position.array);
    nor.push(...geo.attributes.normal.array);
    for (let i = 0; i < 4; i++) uv.push((cx + geo.attributes.uv.getX(i)) / SHEET.cols, 1 - (cy + 1 - geo.attributes.uv.getY(i)) / SHEET.rows);
    idx.push(...Array.from(geo.index!.array, (i) => i + b));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  g.setIndex(idx);
  light(g, lights);
  return g.applyMatrix4(frame);
}

/** The Fourteen: thirteen metres of whale, nose to +z, in rings, with a pale pleated throat and what has grown on her. */
function whale() {
  const k = new Kit(), rings = 15, seg = 12, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const c = new THREE.Color(), dark = new THREE.Color('#2c4450'), pale = new THREE.Color('#c9cdb8'), mark = new THREE.Color('#7f9390');
  // (half height, half width, how the middle line runs) from the chin to the root of the tail
  const cut: [number, number, number][] = [[0.12, 0.2, -0.1], [0.6, 0.75, -0.12], [0.98, 1.1, -0.1], [1.25, 1.36, -0.04], [1.4, 1.52, 0], [1.45, 1.56, 0], [1.42, 1.5, 0.02], [1.32, 1.36, 0.06], [1.16, 1.16, 0.12], [0.98, 0.94, 0.18], [0.78, 0.7, 0.24], [0.58, 0.48, 0.28], [0.42, 0.32, 0.3], [0.3, 0.2, 0.3], [0.2, 0.12, 0.3]];
  for (let i = 0; i < rings; i++) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * Math.PI * 2, [h, w, y] = cut[i], s = Math.sin(a), low = Math.max(0, -Math.cos(a)), z = 6 - (i / (rings - 1)) * 10.8;
    const pleat = i < 8 && low > 0.35 ? (j % 2 ? 0.94 : 1.02) : 1;
    pos.push(s * w * pleat, y + Math.cos(a) * h * pleat, z);
    c.copy(low > (i < 8 ? 0.3 : 0.72) ? pale : dark);
    if ((i * 7 + j * 5) % 11 === 0) c.lerp(mark, 0.6);
    if (pleat < 1) c.multiplyScalar(0.72);
    col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  body.setIndex(idx);
  body.computeVertexNormals();
  for (const s of [-1, 1]) {
    // flippers, flukes, an eye
    const f = k.geos.length;
    k.box(0.8, 0.16, 1.3, [s * 1.7, -0.7, 2.5], '#2c4450', [0, s * -0.35, s * -0.35]);
    k.box(1.3, 0.12, 0.95, [s * 2.6, -1.02, 2], '#38525c', [0, s * -0.45, s * -0.3]);
    k.box(0.9, 0.08, 0.6, [s * 3.5, -1.28, 1.45], '#7f9390', [0, s * -0.55, s * -0.25]);
    for (const g of k.geos.slice(f)) {
      const sw = g.attributes.sway as THREE.BufferAttribute, p = g.attributes.position;
      for (let v = 0; v < sw.count; v++) sw.setX(v, Math.max(0, Math.abs(p.getX(v)) - 1.3) / 2.6);
    }
    k.box(1.5, 0.12, 1.1, [s * 0.8, 0.3, -5.3], '#2c4450', [0, s * 0.42, s * 0.05]);
    k.box(1.1, 0.08, 0.7, [s * 1.75, 0.34, -5.85], '#38525c', [0, s * 0.6, s * 0.05]);
    k.add(new THREE.SphereGeometry(0.11, 6, 5), '#0c1213', [s * 1.17, -0.1, 3.7]);
    k.add(new THREE.SphereGeometry(0.2, 6, 5), '#54707a', [s * 1.1, -0.06, 3.68]);
  }
  k.box(0.14, 0.45, 0.8, [0, 1.35, -1.6], '#2c4450', [-0.5, 0, 0]);
  const rng = new RNG(14);
  for (let i = 0; i < 26; i++) {
    const a = rng.next() * Math.PI * 2, z = 5.2 - rng.next() * 3.6, r = 0.75 + (5.6 - z) * 0.18;
    k.add(new THREE.CylinderGeometry(0.05, 0.12, 0.12, 5), '#d9d2bd', [Math.sin(a) * Math.min(1.45, r), Math.cos(a) * Math.min(1.32, r * 0.9) - 0.05, z], [0, 0, -a]);
  }
  const rest = merge(k.geos), n = body.attributes.position.count;
  body.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(n), 1));
  rest.deleteAttribute('accent');
  const g = merge([body.toNonIndexed(), rest.index ? rest.toNonIndexed() : rest]);
  g.setAttribute('aLight', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}

/** A fish, nose to +z. */
function fishGeo() {
  const body = new THREE.SphereGeometry(1, 8, 6).scale(0.075, 0.14, 0.36), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0) p.setY(i, p.getY(i) * (1 + p.getZ(i) * 1.4)); // (tapered to the tail)
  const fin = new THREE.BufferGeometry(), v: V3[] = [[0, 0.015, -0.3], [0, 0.15, -0.52], [0, 0.02, -0.43], [0, -0.13, -0.52], [0, 0.11, 0.1], [0, 0.21, -0.08], [0, 0.1, -0.16]];
  fin.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 4, 5, 6].flatMap((i) => v[i]), 3));
  fin.computeVertexNormals();
  return merge([paint(body, '#fff'), paint(fin, '#fff')]);
}
