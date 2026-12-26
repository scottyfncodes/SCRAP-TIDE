// The follow camera ashore: how high it has to stand to see the captain over whatever is behind them.
import type { Collider } from '../world/environment';
import { heightAt } from '../world/terrain';

/** thinner than this (a trunk, a post) and it hides nobody */
const SOLID_R = 0.9;
/** as steep as it goes: past this the horizon and the way ahead are lost */
export const STEEPEST = 0.85;

/**
 * The camera pitch, `pitch` or steeper, that looks over a boulder, a hut or a hull standing between the captain
 * (`target`) and the camera (`dist` back along `yaw`). Colliders are the footprints the captain walks round; a thing is
 * taken to stand a little taller than its radius.
 */
export function pitchOver(
  list: readonly Collider[], target: { x: number; y: number; z: number }, yaw: number, pitch: number, dist: number,
  ground: (x: number, z: number) => number = heightAt,
): number {
  const bx = -Math.sin(yaw), bz = -Math.cos(yaw); // from the captain toward the camera
  let out = pitch;
  for (const c of list) {
    if (c.r < SOLID_R) continue;
    const dx = c.x - target.x, dz = c.z - target.z;
    const along = dx * bx + dz * bz;
    if (along <= 0 || along - c.r > dist || Math.abs(dx * bz - dz * bx) >= c.r) continue;
    const top = ground(c.x, c.z) + c.r * 1.3 - target.y;
    if (top > 0) out = Math.max(out, Math.atan2(top, Math.max(along - c.r * 0.5, 0.5)));
  }
  return Math.min(out, Math.max(STEEPEST, pitch));
}

/**
 * Where to step ashore: `at`, or the nearest spot along the beach (up to 10 m either way) with dry sand underfoot and
 * nothing solid at the captain's elbow or behind them, in the camera's way. Landing in a boulder's shadow made the
 * first sight of an island the back of a rock.
 */
export function clearLanding(
  list: readonly Collider[], at: { x: number; z: number }, heading: number,
  ground: (x: number, z: number) => number = heightAt,
): { x: number; z: number } {
  for (let step = 0; step <= 10; step++) {
    for (const side of step ? [step, -step] : [0]) {
      const x = at.x + Math.cos(heading) * side, z = at.z - Math.sin(heading) * side;
      const y = ground(x, z);
      if (side && (y < 0.15 || y > 3)) continue; // in the water, or up a bank
      if (list.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.8)) continue;
      if (pitchOver(list, { x, y: y + 1.4, z }, heading, 0.25, 8.6, ground) > 0.25) continue;
      return { x, z };
    }
  }
  return at;
}
