// The painted sky and the drowned horizon (src/world/skyTex.ts, ruins.ts, stormClouds.ts): what the pictures rely on.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { noiseTexture, cloudBank } from '../src/world/skyTex';
import { ruinedHorizon } from '../src/world/ruins';
import { RNG } from '../src/core/noise';

/** mean step between neighbouring columns, and across the wrap from the last column to the first */
function seam(t: THREE.Texture, ch: number) {
  const { data, width: w, height: h } = t.image as { data: Uint8Array; width: number; height: number };
  const at = (x: number, y: number) => data[(y * w + x) * 4 + ch];
  let inner = 0, wrap = 0;
  for (let y = 0; y < h; y++) {
    wrap += Math.abs(at(w - 1, y) - at(0, y));
    for (let x = 1; x < w; x++) inner += Math.abs(at(x, y) - at(x - 1, y));
  }
  return { inner: inner / (h * (w - 1)), wrap: wrap / h };
}

describe('the baked sky', () => {
  it('noise wraps with no seam, in every channel', () => {
    for (let ch = 0; ch < 4; ch++) {
      const s = seam(noiseTexture(), ch);
      expect(s.wrap).toBeLessThan(s.inner * 1.6 + 1);
    }
  });
  it('the cloud bank closes round the horizon with no seam in its cover', () => {
    const s = seam(cloudBank(), 3);
    expect(s.wrap).toBeLessThan(s.inner * 2 + 2);
  });
  it('the bank has both cloud and open sky, and is empty at the top edge', () => {
    const { data, width: w, height: h } = cloudBank().image as { data: Uint8Array; width: number; height: number };
    let full = 0, empty = 0, top = 0;
    for (let i = 3; i < data.length; i += 4) data[i] > 240 ? full++ : data[i] < 8 && empty++;
    for (let x = 0; x < w; x++) top = Math.max(top, data[((h - 1) * w + x) * 4 + 3]);
    expect(full / (w * h)).toBeGreaterThan(0.08);
    expect(empty / (w * h)).toBeGreaterThan(0.25);
    expect(top).toBeLessThan(8);
  });
});

describe('the drowned horizon', () => {
  it('is the same city every visit, and light enough for a phone', () => {
    const a = ruinedHorizon(new RNG(5)).geo, b = ruinedHorizon(new RNG(5)).geo;
    const pa = a.getAttribute('position').array, pb = b.getAttribute('position').array;
    expect(pa.length).toBe(pb.length);
    expect(pa.every((v, i) => v === pb[i] && Number.isFinite(v))).toBe(true);
    expect((a.index ? a.index.count : a.getAttribute('position').count) / 3).toBeLessThan(20000);
  });
});
