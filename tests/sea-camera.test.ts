// Stormwall follow camera: the camera is lifted over the crest envelope (src/game/game.ts updateCamera), so the
// envelope has to bound the real sea everywhere, at any time and storm, and stay below the low sea camera in the
// Drift's ordinary seas (where the camera must not move at all).
import { afterEach, describe, expect, it } from 'vitest';
import { crestHeight, oceanState, waveAmp, waveHeight } from '../src/world/ocean';
import { heightAt, swellFactor } from '../src/world/terrain';
import { SEA_PITCH } from '../src/game/game';

const sea = (x: number, z: number, t: number) => waveHeight(x, z, t, waveAmp(Math.max(0, -heightAt(x, z)), swellFactor(x, z)));

describe('sea camera: the crest envelope', () => {
  afterEach(() => { oceanState.storm = 0; });
  it('no wave ever stands above it, calm or in full storm', () => {
    for (const storm of [0, 0.5, 1]) {
      oceanState.storm = storm;
      for (let i = 0; i < 400; i++) {
        const x = -1100 + ((i * 137) % 2200), z = -1100 + ((i * 271) % 2200);
        const c = crestHeight(x, z);
        for (let t = 0; t < 60; t += 0.37) expect(sea(x, z, t)).toBeLessThanOrEqual(c + 1e-9);
      }
    }
  });
  it('in a full storm it is taller than the Ironwake camera (the defect), and in calm water below the dinghy camera', () => {
    oceanState.storm = 1;
    // open water in the Stormwall on the way to the Spire
    expect(crestHeight(-205, -900) + 0.6).toBeGreaterThan(1.5 + Math.sin(SEA_PITCH) * 30);
    oceanState.storm = 0;
    // calm deep water in the Drift, and the open swell of the Reach: the dinghy's camera (15 m back) is not lifted
    expect(crestHeight(-20, 90) + 0.6).toBeLessThan(1.5 + Math.sin(SEA_PITCH) * 15);
    expect(crestHeight(100, -300) + 0.6).toBeLessThan(1.5 + Math.sin(SEA_PITCH) * 15);
  });
});
