// The follow camera ashore (game/followCam.ts): it looks over what stands behind the captain, and a landing never
// starts in a boulder's shadow.
import { describe, expect, it } from 'vitest';
import { STEEPEST, clearLanding, pitchOver } from '../src/game/followCam';
import { HOUSE_R, WATERFRONT } from '../src/world/decks';
import { findShore, nearestIsland } from '../src/world/terrain';

const flat = () => 0.5;
const at = { x: 0, y: 1.9, z: 0 };

describe('the camera ashore', () => {
  it('leaves an open beach alone', () => {
    expect(pitchOver([], at, 0, 0.3, 8.6, flat)).toBe(0.3);
    // ahead of the captain, off to the side, or too thin to hide anyone
    expect(pitchOver([{ x: 0, z: 5, r: 2 }, { x: 5, z: -4, r: 2 }, { x: 0, z: -4, r: 0.6 }], at, 0, 0.3, 8.6, flat)).toBe(0.3);
  });
  it('rises to look over a boulder behind the captain, never past its steepest', () => {
    const over = pitchOver([{ x: 0, z: -4, r: 2.6 }], at, 0, 0.3, 8.6, flat);
    expect(over).toBeGreaterThan(0.4);
    expect(pitchOver([{ x: 0, z: -1.5, r: 9 }], at, 0, 0.3, 8.6, flat)).toBe(STEEPEST);
  });
  it('steps ashore clear of rocks, on dry sand', () => {
    const rock = { x: 0, z: -2, r: 2 };
    const p = clearLanding([rock], { x: 0, z: 0 }, 0, flat);
    expect(Math.hypot(p.x - rock.x, p.z - rock.z)).toBeGreaterThan(rock.r + 0.8);
    expect(Math.abs(p.x)).toBeLessThanOrEqual(10);
    // the sea on one side: it goes the other way
    expect(clearLanding([rock], { x: 0, z: 0 }, 0, (x) => (x > 0 ? -1 : 0.5)).x).toBeLessThan(0);
  });
  it('keeps the plain landing when the beach is clear, or when there is nowhere better', () => {
    const here = { x: 3, z: 4 };
    expect(clearLanding([], here, 1, flat)).toEqual(here);
    expect(clearLanding([{ x: 3, z: 4, r: 40 }], here, 1, flat)).toEqual(here);
  });
  it('never steps ashore at Driftholm behind a house on the front, with the camera inside it', () => {
    const houses = WATERFRONT.map(([x, z]) => ({ x, z, r: HOUSE_R }));
    let landed = 0;
    for (let x = -40; x <= 40; x += 2) {
      for (const z of [160, 166, 180, 195]) {
        const beach = findShore(x, z, 60);
        if (!beach) continue;
        const { isl } = nearestIsland(beach.x, beach.z);
        if (isl.id !== 'harbor') continue;
        const p = clearLanding(houses, beach, Math.atan2(isl.x - beach.x, isl.z - beach.z));
        const h = Math.atan2(isl.x - p.x, isl.z - p.z);
        for (let back = 0; back <= 8.6; back += 0.5) {
          for (const c of houses) expect(Math.hypot(p.x - Math.sin(h) * back - c.x, p.z - Math.cos(h) * back - c.z)).toBeGreaterThan(c.r - 0.2);
        }
        landed++;
      }
    }
    expect(landed).toBeGreaterThan(30);
  });
});
