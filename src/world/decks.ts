// Walkable decks (C0, docs/visual-audit/): where the captain stands on planks rather than on the ground beneath them.
// Driftholm's pier and its two fingers are laid out here, so the environment that builds them and the walk that
// crosses them read the same numbers. Pure: no three.js, so tests can check it against the real terrain.
import { WORLD } from '../data/world';
import { heightAt } from './terrain';

export interface Deck {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** the plank surface, metres above sea level */
  y: number;
}

/** where Driftholm's pier sections are placed (`environment.ts`, the coast kit's 4 m `pier_section`) */
export const PIER_DECK_Y = 1.3;
/** the coast kit's planks sit 0.11 m above a section's origin (measured from `tb_coast_kit` pier and finger sections) */
const PLANK_TOP = 0.11;
/** the plank extents of one section about its origin, measured from the kit (the fenders and posts stand outside) */
const PIER_HALF_WIDTH = 2.6;
const FINGER_HALF_WIDTH = 1.7;
const SECTION_HALF = 2.1;
export const PIER_FINGERS = [
  { z: 186, dir: -1, len: 16 },
  { z: 196, dir: 1, len: 18 },
] as const;

/** the biggest step the captain takes onto or off a deck: up from the beach at the pier root, never up out of the sea */
export const DECK_STEP = 0.5;
/** deeper than this, the captain can't wade */
export const WADE_DEPTH = 0.7;

/** Driftholm's shoreline along x = 0: where the pier meets the beach */
export function harborShoreZ(): number {
  for (let z = 160; z < 300; z += 0.5) if (heightAt(0, z) > 0.6) return z;
  return 230;
}

/** The stilt houses over the flats below Driftholm's shops: x, z, turn, roof, accent, storeys. They stand between the
 *  water and the beach, so they are in the way of a hull (world/drowned.ts) and of anyone on foot (environment.ts). */
export const WATERFRONT = [
  [-57, 209, 0.12, 'gable', 'mast', 2], [-31, 207, -0.06, 'lean', 'chimney', 1], [-9, 209, 0.05, 'barrel', 'aerial', 1],
  [9, 208, -0.08, 'gable', 'chimney', 1], [31, 207, 0.1, 'gable', 'mast', 2], [57, 209, -0.12, 'lean', 'aerial', 1],
] as const;
export const HOUSE_R = 4.6;

/** The section centres the environment places, so a deck ends where its last section does. */
export function pierSections(shoreZ: number) {
  const pierEnd = WORLD.harborDock.endZ;
  const pierStart = shoreZ + 6;
  const main: number[] = [];
  for (let z = pierEnd + 2; z - 2 < pierStart; z += 4) main.push(z);
  const fingers = PIER_FINGERS.map((f) => {
    const xs: number[] = [];
    for (let x = 2.5 + 2; x - 2 < f.len; x += 4) xs.push(x);
    return { ...f, xs };
  });
  return { pierEnd, pierStart, main, fingers };
}

/** Driftholm's walkable decks: the pier and its two fingers, at their plank surface. */
export function harborDecks(shoreZ = harborShoreZ()): Deck[] {
  const { main, fingers } = pierSections(shoreZ);
  const y = PIER_DECK_Y + PLANK_TOP;
  const decks: Deck[] = [{ x0: -PIER_HALF_WIDTH, x1: PIER_HALF_WIDTH, z0: main[0] - SECTION_HALF, z1: main[main.length - 1] + SECTION_HALF, y }];
  for (const f of fingers) {
    const end = f.xs[f.xs.length - 1] + SECTION_HALF;
    decks.push({ x0: f.dir > 0 ? PIER_HALF_WIDTH : -end, x1: f.dir > 0 ? end : -PIER_HALF_WIDTH, z0: f.z - FINGER_HALF_WIDTH, z1: f.z + FINGER_HALF_WIDTH, y });
  }
  return decks;
}

export function deckAt(decks: readonly Deck[], x: number, z: number): Deck | null {
  for (const d of decks) if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) return d;
  return null;
}

/** What the captain's feet stand on: the planks over a deck (or the ground, where it rises above them), else the ground. */
export function groundAt(decks: readonly Deck[], x: number, z: number): number {
  const h = heightAt(x, z);
  const d = deckAt(decks, x, z);
  return d ? Math.max(h, d.y) : h;
}

/**
 * Can the captain walk from (fx, fz) to (x, z)? Off the decks the rule is the one it always was (no wading deeper
 * than WADE_DEPTH). Onto, off or along a deck, the step between the two surfaces must be at most DECK_STEP: the pier is
 * boarded from the beach at its root, and its edges hold. It can't be climbed out of the sea or stepped off into it.
 */
export function canWalk(decks: readonly Deck[], fx: number, fz: number, x: number, z: number): boolean {
  const to = deckAt(decks, x, z);
  if (!to && heightAt(x, z) < -WADE_DEPTH) return false;
  if (!to && !deckAt(decks, fx, fz)) return true;
  return Math.abs(groundAt(decks, x, z) - groundAt(decks, fx, fz)) <= DECK_STEP;
}
