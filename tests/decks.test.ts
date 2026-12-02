// C0 (docs/visual-audit/): on foot the captain stands on Driftholm's pier, not on the sand under it. Checked against
// the real terrain: before this, the feet followed heightAt() alone, and the shallows under the pier (down to -0.68 m,
// all wadeable) cut the captain off at the waist, or hid them under the planks altogether.
import { describe, expect, it } from 'vitest';
import { heightAt } from '../src/world/terrain';
import { canWalk, DECK_STEP, deckAt, groundAt, harborDecks, harborShoreZ, pierSections, WADE_DEPTH } from '../src/world/decks';

const shoreZ = harborShoreZ();
const decks = harborDecks(shoreZ);
const [pier] = decks;

describe('Driftholm\'s pier is a deck the captain walks on', () => {
  it('the decks cover every pier and finger section the environment lays', () => {
    const { main, fingers } = pierSections(shoreZ);
    for (const z of main) expect(deckAt(decks, 0, z), `pier section at z ${z}`).toBe(pier);
    for (const f of fingers) for (const x of f.xs) expect(deckAt(decks, f.dir * x, f.z), `finger section at x ${f.dir * x}`).not.toBeNull();
    expect(pier.y).toBeCloseTo(1.41, 2); // the coast kit's plank surface, where the townsfolk stand
  });

  it('over the shallows the feet are on the planks: the old ground was up to 2 m below them', () => {
    let worst = 0;
    for (let z = pier.z0; z <= pier.z1; z += 0.5) {
      const h = heightAt(0, z);
      worst = Math.max(worst, pier.y - h);
      expect(groundAt(decks, 0, z)).toBeCloseTo(Math.max(h, pier.y), 6);
    }
    expect(worst).toBeGreaterThan(2); // the size of the bug: feet up to 2.8 m under the deck at its seaward end
    expect(groundAt(decks, -10, 186)).toBeCloseTo(pier.y, 6); // a finger
  });

  it('a walk from the beach to the end of the pier: every step allowed, the feet on the planks all the way out', () => {
    let x = 0, z = shoreZ + 14;
    while (z > pier.z0 + 0.5) {
      const nz = z - 0.25;
      expect(canWalk(decks, x, z, x, nz), `step to z ${nz}`).toBe(true);
      z = nz;
      if (deckAt(decks, x, z)) expect(groundAt(decks, x, z)).toBeGreaterThanOrEqual(pier.y - 1e-9);
    }
    // and on along a finger
    for (x = 0; x > -15; x -= 0.25) expect(canWalk(decks, x, 186, x - 0.25, 186), `finger step to x ${x - 0.25}`).toBe(true);
  });

  it('its edges hold: no stepping off into the shallows, no climbing up out of them', () => {
    for (let z = pier.z0 + 1; z < 214; z += 2) {
      if (deckAt(decks, pier.x1 + 0.2, z)) continue; // where a finger joins, the step is onto its planks
      expect(canWalk(decks, pier.x1 - 0.1, z, pier.x1 + 0.2, z), `off the side at z ${z}`).toBe(false);
      expect(canWalk(decks, pier.x1 + 0.2, z, pier.x1 - 0.1, z), `up the side at z ${z}`).toBe(false);
    }
    expect(DECK_STEP).toBeLessThan(0.6);
  });

  it('away from the pier the walk is exactly what it was: wade anywhere no deeper than 0.7 m', () => {
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    let checked = 0;
    while (checked < 4000) {
      const x = -400 + rnd() * 800, z = -400 + rnd() * 900;
      if (Math.abs(x) < 30 && z > 160 && z < 240) continue; // the harbour itself
      const nx = x + (rnd() - 0.5), nz = z + (rnd() - 0.5);
      expect(canWalk(decks, x, z, nx, nz)).toBe(heightAt(nx, nz) >= -WADE_DEPTH);
      expect(groundAt(decks, x, z)).toBe(heightAt(x, z));
      checked++;
    }
  });
});
