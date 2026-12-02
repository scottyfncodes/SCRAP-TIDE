// The ocean's mesh (src/world/ocean.ts): nested rings that sample the sea at fixed world points, so it does not pop
// as the camera moves (the distant band below the horizon used to jump every time the old stretched mesh recentred).
import { describe, expect, it } from 'vitest';
import { oceanGrid, oceanVertexXZ, OCEAN_SPACING, OCEAN_CELLS, OCEAN_LEVELS, OCEAN_SNAP, OCEAN_MORPH } from '../src/world/ocean';

const grid = oceanGrid();
const n = grid.pos.length / 3;
const spacing = (l: number) => OCEAN_SPACING * 2 ** l;
const half = (l: number) => (OCEAN_CELLS[l] / 2) * spacing(l);
const near = (a: number, b: number, e = 1e-6) => Math.abs(a - b) < e;
/** the sea's sample points (world x, z) for a camera at (fx, fz), from the origin the game would use (or one given) */
function pointsFor(fx: number, fz: number, reach: number, ox = Math.round(fx / OCEAN_SNAP) * OCEAN_SNAP, oz = Math.round(fz / OCEAN_SNAP) * OCEAN_SNAP) {
  const out: [number, number][] = [];
  for (let v = 0; v < n; v++) {
    const p = oceanVertexXZ(grid.pos[v * 3], grid.pos[v * 3 + 2], grid.odd[v * 2], grid.odd[v * 2 + 1], grid.level[v], ox, oz, fx, fz);
    if (Math.max(Math.abs(p[0] - fx), Math.abs(p[1] - fz)) < reach) out.push(p);
  }
  return out;
}
/** how many points of `a` have no point of `b` within 1 cm (float rounding aside, the same sample point) */
function unmatched(a: [number, number][], b: [number, number][]) {
  const cell = new Map<string, [number, number][]>();
  for (const p of b) {
    const k = `${Math.floor(p[0] * 50)},${Math.floor(p[1] * 50)}`;
    (cell.get(k) ?? cell.set(k, []).get(k)!).push(p);
  }
  let miss = 0;
  for (const [x, z] of a) {
    let hit = false;
    for (let dx = -1; dx <= 1 && !hit; dx++) for (let dz = -1; dz <= 1 && !hit; dz++)
      hit = (cell.get(`${Math.floor(x * 50) + dx},${Math.floor(z * 50) + dz}`) ?? []).some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.01);
    if (!hit) miss++;
  }
  return miss;
}

describe('ocean mesh: world-stable rings', () => {
  it('reaches past the fog with about as many vertices as the old mesh, and fits 16-bit indices', () => {
    expect(half(OCEAN_LEVELS - 1)).toBeGreaterThan(1600); // the old mesh reached 1,643 m; fog is opaque by 900 m
    expect(n).toBeLessThan(241 * 241 * 1.1); // the old 240 x 240 grid, within 10%
    expect(n).toBeLessThan(65536);
    expect(grid.idx.reduce((a, b) => Math.max(a, b), 0)).toBe(n - 1);
  });
  it('samples at least as finely as the old stretched mesh wherever the fog leaves the sea visible', () => {
    // the old mesh: 5.68 m within 82 m, then stretched to 22.8 m at 1.6 km (spacing 5.68 * (k + 1.6 r), k = 1 + 1.6 (r - 0.12));
    // the day's fog (src/world/atmosphere.ts: 165 m to 900 m) is 90% by 746 m, and thicker at night and in a storm
    const fog = (R: number) => { const t = Math.min(1, Math.max(0, (R - 165) / 735)); return t * t * (3 - 2 * t); };
    for (let R = 100; R <= 1600; R += 25) {
      if (fog(R) > 0.9) break;
      let r = 0.12;
      while (682 * r * (1 + 1.6 * (r - 0.12)) < R) r += 0.001;
      const old = OCEAN_SPACING * (1 + 1.6 * (r - 0.12) + 1.6 * r);
      // the ring that owns distance R, and how far its geomorph has gone toward the next ring's spacing there
      const level = [0, 1, 2].find((l) => R < OCEAN_MORPH[l][1]) ?? OCEAN_LEVELS - 1;
      const [a, b] = OCEAN_MORPH[level];
      const ours = spacing(level) * (1 + Math.min(1, Math.max(0, (R - a) / (b - a))));
      expect(ours, `at ${R} m`).toBeLessThanOrEqual(old + 0.05);
    }
  });
  it('recentres by a step every ring’s lattice divides, so its vertices land where its vertices were', () => {
    for (let l = 0; l < OCEAN_LEVELS; l++) expect(OCEAN_SNAP / spacing(l)).toBeCloseTo(Math.round(OCEAN_SNAP / spacing(l)), 9);
    for (let l = 0; l < OCEAN_LEVELS - 1; l++) expect((OCEAN_SNAP / (2 * spacing(l))) % 1).toBeCloseTo(0, 9);
  });
  it('the rings meet without cracks: each ring’s edge is fully on the next ring’s lattice for any camera position', () => {
    for (let l = 0; l < OCEAN_LEVELS - 1; l++) {
      const [, end] = OCEAN_MORPH[l];
      // the edge is never nearer the camera than half the ring less half a recentring step
      expect(end).toBeLessThan(half(l) - OCEAN_SNAP / 2);
      // and the next ring starts its own geomorph well outside the inner ring's reach
      expect(OCEAN_MORPH[l + 1][0]).toBeGreaterThan(half(l) + OCEAN_SNAP / 2);
    }
  });
  it('THE FIX: crossing a recentring, every sample point stays put (no pop): a hair of camera motion moves none by more than a hair', () => {
    // just before and just after the camera crosses a recentring boundary (0.1 mm apart): every point the sea is
    // sampled at, within the fog's reach, has a match within 1 cm on the other side. (The old mesh moved its distant
    // points by metres here.)
    for (const [bx, bz] of [[0.5, 0.2], [1.5, -0.3], [-2.5, 3.1]]) {
      // a boundary in x (and, on the last, z too), with the camera elsewhere along the other axis
      const x0 = (bx > 0 ? Math.floor(bx) + 0.5 : Math.ceil(bx) - 0.5) * OCEAN_SNAP;
      const before = pointsFor(x0 - 1e-4, bz * OCEAN_SNAP, 900), after = pointsFor(x0 + 1e-4, bz * OCEAN_SNAP, 900);
      expect(Math.round((x0 - 1e-4) / OCEAN_SNAP)).not.toBe(Math.round((x0 + 1e-4) / OCEAN_SNAP)); // it is a recentre
      expect(unmatched(before, after), `points lost at x ${x0.toFixed(2)}`).toBe(0);
      expect(unmatched(after, before), `points gained at x ${x0.toFixed(2)}`).toBe(0);
    }
  });
  it('a recentre alone changes nothing: the same camera, the origin a step either way, gives the same surface', () => {
    // the geomorph and the lattice are world-anchored, so only which ring owns a fully-morphed point can change
    // the camera exactly between two origins (the game keeps it within half a step of the origin it rounds to)
    const fx = OCEAN_SNAP / 2, fz = -7.7;
    expect(Math.abs(Math.round(fz / OCEAN_SNAP))).toBe(0);
    const a = pointsFor(fx, fz, 800, 0, 0), b = pointsFor(fx, fz, 800, OCEAN_SNAP, 0);
    expect(unmatched(a, b)).toBe(0);
    expect(unmatched(b, a)).toBe(0);
  });
  it('draws far to near, so where waves overlap on screen the nearer face shows (the sea does not write depth)', () => {
    // every quad's two triangles are drawn after every farther quad's (by distance from the origin, to 25 cm)
    let last = Infinity;
    for (let t = 0; t < grid.idx.length; t += 6) {
      const vs = [grid.idx[t], grid.idx[t + 1], grid.idx[t + 2], grid.idx[t + 4]];
      const cx = vs.reduce((a, v) => a + grid.pos[v * 3], 0) / 4, cz = vs.reduce((a, v) => a + grid.pos[v * 3 + 2], 0) / 4;
      const d = Math.hypot(cx, cz);
      expect(d).toBeLessThanOrEqual(last + 0.25);
      last = Math.min(last, d);
    }
    expect(last).toBeLessThan(OCEAN_SPACING); // and the last drawn are under the camera
  });
  it('the finest ring keeps the old near water: the same 5.68 m world lattice round the boat', () => {
    expect(OCEAN_SPACING).toBeCloseTo((2200 / 240) * 0.62, 12);
    expect(OCEAN_MORPH[0][0]).toBeGreaterThan(250); // fully fine well past the old mesh's uniform 82 m
    const v = grid.level.findIndex((l) => l === 0);
    for (let k = v; k < v + 500; k++) {
      // (to float32 precision, as the GPU sees it)
      const r = Math.abs(grid.pos[k * 3] % OCEAN_SPACING);
      expect(near(r, 0, 1e-4) || near(r, OCEAN_SPACING, 1e-4)).toBe(true);
    }
  });
});
