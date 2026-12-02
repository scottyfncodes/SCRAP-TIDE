// A reforged skin (the skiff's sign, the Trimaran's pylon sign) hangs beside its mast and must never pass through it:
// not as the game swings it to the wind or flogs it (game.ts turns the sail mesh), nor as its cloth flutters
// (animateShip). The skiff's scaffold pole is 7.5 cm round, its marker bands 8.5 cm where the sail flies.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animateShip, SKIN_HANG, type ShipParts } from '../src/ship/shipModel';

const POLE = 0.085;

/** a skin like the skiff's Canvas Mainsail (x -0.5..1.5, 2.9 m tall), its cloth facets ~0.3 m across, as built */
function skin(hungFromMast: boolean) {
  const xs = [-0.5, -0.2, 0.1, 0.4, 0.7, 1.0, 1.3, 1.5], ys = [0, 0.58, 1.16, 1.74, 2.32, 2.9];
  const pos: number[] = [];
  const z = hungFromMast ? SKIN_HANG : 0;
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const a = [xs[i], ys[j]], b = [xs[i + 1], ys[j]], c = [xs[i + 1], ys[j + 1]], d = [xs[i], ys[j + 1]];
    for (const p of [a, b, c, a, c, d]) pos.push(p[0], p[1], z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.userData.base = Float32Array.from(pos);
  g.userData.bb = [-0.5, 0, 2, 2.9];
  if (hungFromMast) g.userData.mast = SKIN_HANG;
  const m = new THREE.Mesh(g);
  // as built: turning about the mast (the fix), or about a point SKIN_HANG beside it (before)
  m.position.set(hungFromMast ? 0 : SKIN_HANG, 0, 0);
  return m;
}

/** the nearest the cloth comes to the mast's axis (x 0, z 0), over the game's swing and flog and the flutter */
function closest(m: THREE.Mesh) {
  const parts = { rotors: [], sails: [m] } as unknown as ShipParts;
  const P = m.geometry.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let worst = Infinity;
  for (const swing of [-1.32, -0.9, -0.5, 0, 0.5, 0.9, 1.32]) {
    m.rotation.y = Math.PI / 2 + swing;
    m.updateMatrixWorld(true);
    for (const [fill, luff] of [[0, 0], [0.15, 0], [0.5, 0.5], [1, 0], [0.3, 1]]) {
      for (let t = 0; t < 2; t += 0.07) {
        animateShip(parts, t, fill, luff);
        for (let k = 0; k < P.count; k += 3) {
          a.fromBufferAttribute(P, k).applyMatrix4(m.matrixWorld);
          b.fromBufferAttribute(P, k + 1).applyMatrix4(m.matrixWorld);
          c.fromBufferAttribute(P, k + 2).applyMatrix4(m.matrixWorld);
          for (let u = 0; u <= 8; u++) for (let v = 0; v <= 8 - u; v++) {
            const w = 8 - u - v;
            worst = Math.min(worst, Math.hypot((a.x * u + b.x * v + c.x * w) / 8, (a.z * u + b.z * v + c.z * w) / 8));
          }
        }
      }
    }
  }
  return worst;
}

describe('a reforged skin never passes through its mast', () => {
  it('before: turned about a point beside the mast, the cloth swept through the pole', () => {
    expect(closest(skin(false))).toBeLessThan(POLE);
  });
  it('turned about the mast, and kept from fluttering into it, the cloth stays clear of the pole at every angle', () => {
    expect(closest(skin(true))).toBeGreaterThanOrEqual(SKIN_HANG - 1e-6);
    expect(SKIN_HANG).toBeGreaterThan(POLE);
  });
  it('at rest it hangs exactly where it did, and away from the mast it still flutters both ways', () => {
    const m = skin(true), parts = { rotors: [], sails: [m] } as unknown as ShipParts;
    m.rotation.y = Math.PI / 2;
    m.updateMatrixWorld(true);
    const v = new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, 0).applyMatrix4(m.matrixWorld);
    const old = skin(false);
    old.rotation.y = Math.PI / 2;
    old.updateMatrixWorld(true);
    const w = new THREE.Vector3().fromBufferAttribute(old.geometry.attributes.position, 0).applyMatrix4(old.matrixWorld);
    expect(v.distanceTo(w)).toBeLessThan(1e-6);
    // slack cloth (fill 0) ripples toward the mast side too, a metre and more from it
    let inward = 0;
    const base = m.geometry.userData.base as Float32Array, P = m.geometry.attributes.position;
    for (let t = 0; t < 2; t += 0.05) {
      animateShip(parts, t, 0, 0);
      for (let i = 0; i < P.count; i++) if (Math.abs(base[i * 3]) >= 1 && P.getZ(i) < base[i * 3 + 2] - 0.01) inward++;
    }
    expect(inward).toBeGreaterThan(0);
  });
});
