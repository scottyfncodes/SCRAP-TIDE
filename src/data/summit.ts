// The Last Summit (the $10 pass, Phase 1): the postgame chapter after the Meridian Spire.
//
// Wren's partner's chart points north-east, deep inside the Stormwall, to a calm eye around the last mountaintop above
// the water. Around the eye the wall turns to lightning (the eyewall): no hull crosses it without Wren's Eyewall Chart.
// Inside: three wrecks nobody has worked, the Rustfang flagship (the Iron Queen) when you have worked them, and on the
// summit itself something growing wild.
//
// Pure data and rules only: the game reads them every frame (game/summit.ts), the tests read them directly.
import type { Cost } from './ship';

export const SUMMIT = {
  x: 560,
  z: -876,
  /** the calm eye: no wall inside this radius */
  eyeR: 105,
  /** metres over which the wall fades into the eye */
  eyeFade: 30,
  /** lightning walks the water out to here from the summit (the eyewall) */
  eyewall: 235,
  /** the island (the last mountaintop) */
  islandR: 26,
};

/** 1 in the calm eye, 0 outside it, fading over `eyeFade`. */
export function eyeCalm(x: number, z: number): number {
  const d = Math.hypot(x - SUMMIT.x, z - SUMMIT.z);
  return Math.min(1, Math.max(0, 1 - (d - SUMMIT.eyeR) / SUMMIT.eyeFade));
}

/** Is a point in the eyewall: the lightning band round the eye (not in the eye itself)? */
export function inEyewall(x: number, z: number): boolean {
  const d = Math.hypot(x - SUMMIT.x, z - SUMMIT.z);
  return d > SUMMIT.eyeR && d < SUMMIT.eyewall;
}

/** Is a point inside the eye (the zone of the Last Summit)? */
export function inEye(x: number, z: number): boolean {
  return Math.hypot(x - SUMMIT.x, z - SUMMIT.z) < SUMMIT.eyeR;
}

/** Wren draws the way through the lightning from the Summit chart. Sold at her cartographer's table in Driftholm. */
export const EYEWALL_CHART: Cost = { gold: 1500, mats: [{ id: 'electronics', n: 6 }, { id: 'engine_parts', n: 3 }, { id: 'wire', n: 6 }] };

/** Eyewall lightning: a strike every few seconds near the boat, telegraphed by a ring of light on the water. */
export const STRIKE = {
  /** seconds between strikes (min, max) */
  every: [3.6, 6.2] as const,
  /** seconds from the ring appearing to the strike */
  warn: 1.7,
  /** metres: inside this the strike hits the boat */
  radius: 9,
  /** hull damage of a hit, before armour */
  damage: 24,
};

/**
 * What a strike that lands on the boat does. A Lightning Rod carried aboard takes it to ground and is spent; without
 * one the hull takes the strike (armour reduces it as it reduces any hit, in Game.damage).
 */
export function strikeOutcome(rodsAboard: number): { rod: boolean; damage: number } {
  return rodsAboard > 0 ? { rod: true, damage: 0 } : { rod: false, damage: STRIKE.damage };
}

/** Where the next strike lands: ahead of the boat on her course, so holding a line gets you hit and turning saves you. */
export function strikePoint(x: number, z: number, heading: number, speed: number, rng: () => number) {
  const lead = speed * STRIKE.warn * 0.9;
  const a = rng() * Math.PI * 2, r = rng() * 7;
  return { x: x + Math.sin(heading) * lead + Math.cos(a) * r, z: z + Math.cos(heading) * lead + Math.sin(a) * r };
}

/** The Iron Queen, Rustfang's flagship: a Jawboat at three times the size, with a saw you could drive a car through. */
export const QUEEN = {
  hp: 8,
  /** metres from the summit she patrols at */
  ring: 62,
  /** seconds circling between charges (min, max) */
  stalk: [6, 9] as const,
  /** seconds she lines up (horn, red lane on the water) */
  windup: 2.2,
  /** seconds of the charge, and its speed (m/s) */
  charge: 2.6,
  chargeSpeed: 21,
  /** seconds she wallows broadside after a charge: the only time a harpoon bites */
  exposed: 4.5,
  /** hull damage if her saw connects, before armour */
  ram: 26,
  /** harpoon reach at her (she is big): metres */
  reach: 52,
  /** hp at which she calls her riders */
  escorts: [5, 2] as const,
};

/**
 * Where the Queen comes through the wall: on the rim of the eye, the nearest way round from the boat that has open
 * water (`open`) all the way to her, 45 to 110 m off. The Summit stands in the middle of the eye, and from the far side
 * of it nobody saw her arrive.
 */
export function queenEntry(bx: number, bz: number, open: (x: number, z: number) => boolean): { x: number; z: number } {
  const a0 = Math.atan2(bz - SUMMIT.z, bx - SUMMIT.x), r = SUMMIT.eyeR - 12;
  const at = (off: number) => ({ x: SUMMIT.x + Math.cos(a0 + off) * r, z: SUMMIT.z + Math.sin(a0 + off) * r });
  for (let off = 0.7; off < Math.PI; off += 0.15)
    for (const s of [off, -off]) {
      const p = at(s), d = Math.hypot(p.x - bx, p.z - bz);
      if (d < 45 || d > 110) continue;
      let clear = true;
      for (let k = 0.1; k <= 1 && clear; k += 0.1) clear = open(bx + (p.x - bx) * k, bz + (p.z - bz) * k);
      if (clear) return p;
    }
  return at(Math.PI);
}

/** A harpoon at the Queen: it bites only while she wallows after a charge. A perfect shot tears out two plates. */
export function queenHit(hp: number, grade: 'perfect' | 'hit' | 'miss', exposed: boolean): { hp: number; bit: boolean } {
  if (grade === 'miss' || !exposed) return { hp, bit: false };
  return { hp: Math.max(0, hp - (grade === 'perfect' ? 2 : 1)), bit: true };
}

/** Does a straight charge from (x0, z0) to (x1, z1) pass within `r` of the boat at (bx, bz)? */
export function chargeHits(x0: number, z0: number, x1: number, z1: number, bx: number, bz: number, r: number): boolean {
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz;
  const t = L2 > 0 ? Math.max(0, Math.min(1, ((bx - x0) * dx + (bz - z0) * dz) / L2)) : 0;
  return Math.hypot(x0 + dx * t - bx, z0 + dz * t - bz) < r;
}
