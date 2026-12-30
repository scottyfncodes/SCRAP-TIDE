// Paint that breaks (src/world/materials.ts, BREAK): who gets it, and the outboard's smoke (src/world/engineSmoke.ts).
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, fillRect() {} }) }) });
const { groundMat, vcMat, weather } = await import('../src/world/materials');
const { heroize, HERO_COLOR } = await import('../src/world/hero');
const { EngineSmoke } = await import('../src/world/engineSmoke');

const breaks = (m: THREE.Material) => 'WX_BREAK' in (m.defines ?? {});

describe('paint that breaks', () => {
  it('is on everything built and painted, and not on the ground or anything barely weathered', () => {
    expect(breaks(vcMat())).toBe(true);
    expect(breaks(groundMat())).toBe(false);
    expect(breaks(weather(new THREE.MeshToonMaterial(), 0.3))).toBe(false); // skin, cloth
  });
  it('is on her own boat in full, though she keeps her colour', () => {
    const src = vcMat(), m = new THREE.Mesh(new THREE.BoxGeometry(), src);
    heroize(m);
    const hers = m.material as THREE.Material;
    expect(hers).not.toBe(src);
    expect(hers.userData.weather.value).toBeCloseTo(src.userData.weather.value * HERO_COLOR.bleach);
    expect(hers.userData.breaks).toBe(src.userData.breaks);
    expect(breaks(hers)).toBe(true);
  });
  it('does not share a program between striped and plain hulls', () => {
    const [a, b] = [true, false].map((accent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), vcMat({ accent })); heroize(m); return (m.material as THREE.Material).customProgramCacheKey(); });
    expect(a).not.toBe(b);
  });
});

describe('engine smoke', () => {
  it('runs with the engine, stays in its one draw call, and clears when she is shut off', () => {
    const s = new EngineSmoke(new THREE.Scene()), at = new THREE.Vector3();
    s.update(0.05, null);
    expect(s.mesh.visible).toBe(false);
    for (let i = 0; i < 100; i++) s.update(0.05, at.set(i * 0.4, 1, 0));
    expect(s.live).toBeGreaterThan(8);
    expect(s.live).toBeLessThanOrEqual(s.mesh.count);
    for (let i = 0; i < 50; i++) s.update(0.05, null);
    expect(s.live).toBe(0);
    expect(s.mesh.visible).toBe(false);
  });
});
