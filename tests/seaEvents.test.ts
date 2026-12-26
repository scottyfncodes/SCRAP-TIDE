// Loop pass Phase 3: the sea events' pure decisions.
import { describe, expect, it } from 'vitest';

(globalThis as any).window = globalThis;
const { rideWave, WAVE_HIT, CREATURE_R } = await import('../src/game/seaEvents');
const { rogue, rogueHeight } = await import('../src/world/ocean');

describe('rogue wave', () => {
  it('bow into the wave with way on rides over it; on the beam or dead in the water it hits', () => {
    const from = Math.PI / 2; // the wave comes from the east
    expect(rideWave(Math.PI / 2, from, 6)).toBe(true);
    expect(rideWave(Math.PI / 2 + 0.5, from, 6)).toBe(true); // ~29° off
    expect(rideWave(Math.PI / 2 + 0.9, from, 6)).toBe(false); // ~52° off
    expect(rideWave(0, from, 6)).toBe(false); // beam on
    expect(rideWave(Math.PI / 2, from, 0.5)).toBe(false); // no way on
    expect(WAVE_HIT).toBeGreaterThan(8); // big enough that Armour Plating's shield takes it
    expect(CREATURE_R).toBeGreaterThan(5);
  });

  it('stands up out of the sea itself: steep toward the boat, long behind, spent at its ends, never up a beach', () => {
    const deep = 20;
    Object.assign(rogue, { x: 0, z: 0, s: 1, c: 0, h: 7 }); // from the east (+x)
    const at = (x: number, z = 0, depth = deep) => rogueHeight(x, z, depth);
    expect(at(0)).toBeCloseTo(7, 1);
    expect(at(-12)).toBeLessThan(at(12)); // the face is steeper than the back
    expect(at(-22)).toBeLessThan(0); // the sea draws down in front of it
    expect(at(0, 50)).toBeCloseTo(at(0), 5);
    expect(at(0, 145)).toBe(0);
    expect(Math.abs(at(-60)) + Math.abs(at(150))).toBeLessThan(0.01);
    expect(at(0, 0, 0)).toBe(0);
    rogue.h = 0;
    expect(at(0)).toBe(0);
  });
});
