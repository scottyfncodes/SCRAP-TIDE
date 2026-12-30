// Harbour Street (world/street.ts, game/dive.ts): the drowned street that runs from Driftholm's pier to the front door of
// the Sunken Tower. Its frame, its lamps and its traffic lights, and what the dive allows. No three.js here.
//
// Everybody sails over it on their first trip: the pier, the tower and the way between them were there already.

/** the pier end of the street, at the kerb line's middle (x, z), and the way it runs: toward the tower */
const A = { x: 13, z: 157 }, B = { x: 80.5, z: 147.5 };
const LEN = Math.hypot(B.x - A.x, B.z - A.z);
export const STREET = {
  x: A.x, z: A.z, len: LEN,
  /** unit vector along it, and its heading (three's +z turned by `ry` looks down it) */
  dx: (B.x - A.x) / LEN, dz: (B.z - A.z) / LEN, ry: Math.atan2(B.x - A.x, B.z - A.z),
  /** the tarmac, world height */
  bed: -9.2,
  /** half the road, half of road and pavements together, and where the building fronts stand */
  road: 4, kerb: 6.4, half: 13,
} as const;

/** World to street: `u` metres along it from the pier end, `v` metres to its left (looking at the tower). */
export function toStreet(x: number, z: number): { u: number; v: number } {
  const ox = x - STREET.x, oz = z - STREET.z;
  return { u: ox * STREET.dx + oz * STREET.dz, v: ox * STREET.dz - oz * STREET.dx };
}
export function fromStreet(u: number, v: number): { x: number; z: number } {
  return { x: STREET.x + u * STREET.dx + v * STREET.dz, z: STREET.z + u * STREET.dz - v * STREET.dx };
}

const smooth = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** How far the seabed is dug down to the street here: 0 away from it, 1 on it. The sea's own depth is left alone. */
export function streetCut(x: number, z: number): number {
  const { u, v } = toStreet(x, z);
  if (u < -12 || u > STREET.len + 22 || Math.abs(v) > STREET.half + 6) return 0;
  return smooth(-12, -2, u) * (1 - smooth(STREET.len + 12, STREET.len + 22, u)) * (1 - smooth(STREET.half, STREET.half + 6, Math.abs(v)));
}

/** The lamps, alternating down the street (u, and which side). */
export const LAMPS = Array.from({ length: 9 }, (_, i) => ({ u: 5 + i * 7.4, side: (i % 2 ? -1 : 1) as 1 | -1 }));
/** a lamp comes on when a hull is this near (they are motion sensors, and still good ones) */
export const LAMP_WAKES = 17;

/** The crossing, and the lights that still change. */
export const CROSSING = 22;
const CYCLE = { green: 10, amber: 2, red: 8 };
export type Light = 'green' | 'amber' | 'red';
export function lightAt(t: number): Light {
  const k = ((t % 20) + 20) % 20;
  return k < CYCLE.green ? 'green' : k < CYCLE.green + CYCLE.amber ? 'amber' : 'red';
}

/** One fish in the traffic. `dir` 1 swims to the tower, -1 to the pier; each keeps to its own side of the road. */
export interface Fish { u: number; dir: 1 | -1; lane: number; y: number; v: number; pace: number }
/**
 * A step of the traffic: they keep their distance and they stop for the light. The fish of one lane must be in order,
 * the leader first. Round again at the far end.
 */
export function swim(lane: Fish[], light: Light, dt: number) {
  for (let i = 0; i < lane.length; i++) {
    const f = lane[i], lead = lane[(i - 1 + lane.length) % lane.length];
    let want = f.pace;
    // the car in front (if it really is in front, and not the one that has just gone round)
    const gap = (lead.u - f.u) * f.dir;
    if (lead !== f && gap > 0 && gap < 6) want = Math.min(want, Math.max(0, (gap - 1.1) * 1.4));
    // the stop line, unless already over it
    const stop = (CROSSING - f.dir * 2.6 - f.u) * f.dir;
    if (light !== 'green' && stop > -0.2 && stop < 9) want = Math.min(want, Math.max(0, stop * 0.9));
    f.v += (want - f.v) * Math.min(1, dt * 2.4);
    f.u += f.v * f.dir * dt;
  }
  // round again: whoever is out of the far end becomes the last in line
  const lead = lane[0], out = lead && (lead.dir > 0 ? lead.u > STREET.len + 3 : lead.u < -5);
  if (out) {
    const tail = lane[lane.length - 1];
    lane.shift();
    lead.u = lead.dir > 0 ? Math.min(-5, tail.u - 1.6) : Math.max(STREET.len + 3, tail.u + 1.6);
    lead.v = lead.pace;
    lane.push(lead);
  }
}

/** What is parked, u and v (+ is the picture-house side), which way it points, how far round it you have to swing. */
export const PARKED = {
  bus: { u: 33.5, v: -2.65, ry: Math.PI, len: 7.8, wide: 2.3 },
  cars: [
    { u: 11.5, v: 2.9, ry: 0, color: '#c95f4a' }, { u: 44, v: 2.95, ry: Math.PI, color: '#e0b34a', taxi: true }, { u: 14, v: -2.9, ry: 0.06, color: '#7fb0a6' },
    { u: 52, v: -2.8, ry: Math.PI, color: '#d9cdb0' }, { u: 58.6, v: 2.7, ry: -0.16, color: '#6f8db0' },
  ],
} as const;

// ───────────────────────────── the dive ─────────────────────────────
// A phone box on a chain, with you in it. Air for so long, and a street with things still in the windows.

export const DIVE = {
  /** seconds of air, and how much is left when the box starts to say so */
  air: 55, low: 14,
  /** going down, and coming up */
  down: 3.6, up: 2.8,
  /** how fast it swings along, how near a thing has to be to be hooked, and how wide the box is */
  speed: 4.8, reach: 2.5, r: 0.75,
  /** when the Fourteen comes through, seconds into the dive */
  fourteen: 13,
} as const;

/** Something still where somebody left it. Each is there once. `item` null: the reel (a thing for the town, not the hold). */
export interface Left { id: string; u: number; v: number; y?: number; item: string | null; n: number; note: string; kind: 'case' | 'reel' | 'crate' }
export const LEFT: Left[] = [
  { id: 'duck', u: 3.2, v: 5.3, item: 'rubber_duck', n: 1, note: 'It was in the last machine, still going round.', kind: 'case' },
  { id: 'lp', u: 2.6, v: -5.3, item: 'vinyl_record', n: 1, note: 'The window display at Records.', kind: 'crate' },
  { id: 'watch', u: 10.4, v: 5.4, item: 'gold_watch', n: 1, note: 'By the barber’s mirror. He took it off to cut hair.', kind: 'case' },
  { id: 'globe', u: 11.2, v: -5.3, item: 'snow_globe', n: 1, note: 'Lost property at the hotel. Nobody came back for it.', kind: 'case' },
  { id: 'reel', u: 31.4, v: 5.1, y: 0.5, item: null, n: 1, note: '“Dry Land.” Tonight’s feature.', kind: 'reel' },
  { id: 'photo', u: 41.1, v: -5.2, y: 0.95, item: 'polaroid', n: 1, note: 'In a suitcase at the bus stop. They were early.', kind: 'case' },
  { id: 'radio', u: 50.5, v: -5.3, item: 'transistor_radio', n: 1, note: 'Still tuned to the shipping forecast.', kind: 'case' },
  { id: 'float', u: 45.5, v: 5.3, item: 'doubloon', n: 3, note: 'The bank’s small change.', kind: 'crate' },
  { id: 'motors', u: 55.4, v: 5.3, item: 'engine_parts', n: 1, note: 'One careful owner.', kind: 'crate' },
];
export const leftFlag = (id: string) => (id === 'reel' ? 'reel' : `st_${id}`);
export const stillThere = (flags: readonly string[]) => LEFT.filter((l) => !flags.includes(leftFlag(l.id)));

/** May she put the box over the side here? Over the road, with something down there, once the tower has been worked. */
export function canDive(x: number, z: number, flags: readonly string[], firstHauls: readonly string[]): boolean {
  if (!firstHauls.includes('sv_stump') || !stillThere(flags).length) return false;
  const { u, v } = toStreet(x, z);
  return u > -3 && u < STREET.len - 1 && Math.abs(v) < STREET.half - 2;
}

/** Keep the box in the street, and out of the traffic. */
export function steerClear(u: number, v: number): { u: number; v: number } {
  const w = STREET.kerb - DIVE.r;
  u = Math.min(STREET.len - 6, Math.max(0.5, u));
  v = Math.min(w, Math.max(-w, v));
  const out = (cu: number, cv: number, hu: number, hv: number) => {
    const du = u - cu, dv = v - cv, pu = hu + DIVE.r - Math.abs(du), pv = hv + DIVE.r - Math.abs(dv);
    if (pu <= 0 || pv <= 0) return;
    if (pu < pv) u += (du < 0 ? -1 : 1) * pu;
    else v += (dv < 0 ? -1 : 1) * pv;
  };
  const b = PARKED.bus;
  out(b.u, b.v, b.len / 2, b.wide / 2);
  for (const c of PARKED.cars) out(c.u, c.v, 2.1, 0.85);
  return { u, v };
}
