// D10 B2 (docs/perf/D10.md §17): the render optimizations' rules. The pixel-identity proof is the browser check
// (scripts/render-opt-check.mjs); these pin down the parts that check relies on: the lean shaders are derived from the
// shipped ones by edits that must each apply, the shipped text is left alone, the lights patch survives three.js's loop
// unrolling with the switch the page asked for, and the wake box never cuts off a pixel the wake loop can touch.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { leanOceanFrag, OCEAN_FRAG, wakeBox, WAKE_N, WAKE_SPREAD } from '../src/world/ocean';
import { leanDomeFrag, DOME_FRAG } from '../src/world/sky';
import { parseOpt, patchPointLights, isLit, SKIP_DEFINE, KEEP_DEFINE } from '../src/world/renderOpt';

describe('which optimizations a visit asks for', () => {
  const on = (s: string) => [...parseOpt(s).on].sort();
  it('a normal visit is on the shipped path, with nothing switchable', () => {
    expect(parseOpt('')).toEqual({ switchable: false, on: new Set() });
    expect(parseOpt('?ship=brig&dev=perf').switchable).toBe(false);
  });
  it('reads names, all and none, and ignores the rest', () => {
    expect(on('?opt=all')).toEqual(['lights', 'ocean', 'stars']);
    expect(on('?opt=ocean,%20Stars,bogus')).toEqual(['ocean', 'stars']);
    expect(parseOpt('?opt=none')).toEqual({ switchable: true, on: new Set() });
    expect(parseOpt('?opt=')).toEqual({ switchable: true, on: new Set() });
  });
  it('the B3 device test always starts on the shipped path', () => {
    expect(parseOpt('?dev=perf&diag=3&opt=all')).toEqual({ switchable: true, on: new Set() });
  });
});

describe('the lean sea shader', () => {
  const lean = leanOceanFrag(OCEAN_FRAG);
  it('is the shipped shader plus guards: every shipped line is still there, in order', () => {
    const shipped = OCEAN_FRAG.split('\n').map((l) => l.trim()).filter((l) => l);
    const leanLines = lean.split('\n').map((l) => l.trim());
    let k = 0;
    // a guarded line keeps the shipped statement after its `if (...)`; a hoisted declaration keeps its assignment
    for (const l of leanLines) if (k < shipped.length && (l === shipped[k] || l.endsWith(shipped[k].replace(/^float /, '')))) k++;
    expect(shipped[k]).toBeUndefined();
  });
  it('adds only guards, the early fog exit and the wake box', () => {
    const shipped = new Set(OCEAN_FRAG.split('\n').map((l) => l.trim()));
    const added = lean.split('\n').map((l) => l.trim()).filter((l) => l && !shipped.has(l));
    expect(added).toEqual([
      'uniform vec4 uWakeBox;   // D10: x0, z0, x1, z1 round every live wake point and its reach (Ocean.wakeBox)',
      'if (length(cameraPosition - vWorld) >= uFogFar) {',
      'gl_FragColor = vec4(uFogColor, 1.0);',
      'return;',
      'if (depth < 4.0) col = mix(col, vec3(0.24, 0.22, 0.15), (1.0 - smoothstep(0.0, 4.0, depth)) * noise(p * 0.08 + t * 0.03) * 0.25);',
      'if (depth < 6.0) {',
      'if (oil > 0.0) {',
      'if (crest > 0.0) foam = max(foam, crest * smoothstep(0.42, 0.74, max(webA, webB * 0.9) * 0.46 + noise(p * 6.1 - t * 0.5) * 0.30 + crest * 0.36));',
      'if (all(greaterThan(p, uWakeBox.xy)) && all(lessThan(p, uWakeBox.zw))) {',
      'float softFoam = 0.0;',
      'if (wk > 0.0) softFoam = smoothstep(0.50, 0.68, webA * 0.24 + noise(p * 4.6 + vec2(t * 0.5, -t * 0.35)) * 0.26 + noise(p * 12.5 - vec2(t * 0.9, t * 0.2)) * 0.24 + wk * 0.52) * min(1.0, wk * 1.8);',
      'if (collar > 0.0) {',
      'if (depth > 2.0) {',
    ]);
  });
  it('exits for fog only after every texture read (the shipped control flow for their mip levels)', () => {
    const exit = lean.indexOf('>= uFogFar');
    expect(lean.lastIndexOf('texture2D(', exit)).toBeGreaterThan(0);
    expect(lean.indexOf('texture2D(', exit)).toBe(-1);
  });
  it('refuses a shipped shader it no longer matches', () => {
    expect(() => leanOceanFrag(OCEAN_FRAG.replace('float film = ', 'float film2 = '))).toThrow(/changed/);
  });
});

describe('the wake box', () => {
  // the shipped wake loop's reach test, in JS: can piece i touch the point at all?
  function reaches(px: number, pz: number, pts: THREE.Vector4[], hull: THREE.Vector4, shape: THREE.Vector2) {
    const base = Math.max(0.55, (hull.y + hull.z) * 0.75);
    for (let i = 0; i < WAKE_N - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (a.w <= 0 || b.w <= 0) continue;
      const abx = b.x - a.x, abz = b.y - a.y, L2 = abx * abx + abz * abz;
      if (L2 > 64) continue;
      const h = Math.min(1, Math.max(0, ((px - a.x) * abx + (pz - a.y) * abz) / Math.max(L2, 1e-4)));
      const d = Math.hypot(px - a.x - abx * h, pz - a.y - abz * h);
      const w = (base + (a.z + (b.z - a.z) * h) * WAKE_SPREAD) * shape.x;
      if (d <= w * 1.3) return true;
    }
    return false;
  }
  it('holds every point any piece of the ribbon reaches (random trails, dead points, jumps)', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let trial = 0; trial < 200; trial++) {
      const pts: THREE.Vector4[] = [];
      let x = rnd() * 200 - 100, z = rnd() * 200 - 100;
      for (let i = 0; i < WAKE_N; i++) {
        x += rnd() * 3 - 1.5;
        z += rnd() * 3 - 1.5;
        if (rnd() < 0.05) x += 20; // a jump: no bridge across it
        pts.push(new THREE.Vector4(x, z, i * 0.11 * (0.5 + rnd()), rnd() < 0.15 ? 0 : rnd()));
      }
      const hull = new THREE.Vector4(0, rnd() * 3, rnd() * 2, rnd());
      const shape = new THREE.Vector2(0.7 + 0.3 * rnd(), 2.3);
      const box = wakeBox(pts, hull, shape, new THREE.Vector4());
      for (let k = 0; k < 400; k++) {
        const px = box.x - 6 + (box.z - box.x + 12) * rnd(), pz = box.y - 6 + (box.w - box.y + 12) * rnd();
        const inside = px > box.x && pz > box.y && px < box.z && pz < box.w;
        if (!inside) expect(reaches(px, pz, pts, hull, shape)).toBe(false);
      }
    }
  });
  it('is empty with no live wake', () => {
    const pts = Array.from({ length: WAKE_N }, () => new THREE.Vector4(5, 5, 0, 0));
    const b = wakeBox(pts, new THREE.Vector4(), new THREE.Vector2(1, 2.3), new THREE.Vector4());
    expect(b.x > b.z && b.y > b.w).toBe(true);
  });
});

describe('the lean sky dome', () => {
  it('guards only the star field, with the two uniforms that zero it', () => {
    const lean = leanDomeFrag(DOME_FRAG);
    const guard = '  if (h > 0.02 && uNight != 0.0 && uStorm != 1.0) {\n';
    expect(lean.split(guard).length).toBe(2);
    expect(lean.replace(guard, '  if (h > 0.02) {\n')).toBe(DOME_FRAG);
    // everything the guarded block adds to the colour is scaled by both: nothing else may move into it
    const block = lean.slice(lean.indexOf(guard) + guard.length).split('\n  }\n')[0];
    const adds = block.split('\n').filter((l) => /^\s*c\s*(\+=|=|\*=)/.test(l));
    expect(adds.length).toBeGreaterThan(0);
    for (const l of adds) expect(l).toMatch(/\) \* seen;$/);
    expect(block).toMatch(/float seen = .*\* uNight \* clear;/);
    expect(DOME_FRAG).toContain('clear = 1.0 - uStorm;');
  });
});

describe('the point-light patch', () => {
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  // three.js's own loop unrolling (WebGLProgram.js unrollLoops), applied once NUM_POINT_LIGHTS is a number
  const unroll = (s: string) =>
    s.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g, (_m, a, b, body) => {
      let out = '';
      for (let i = parseInt(a); i < parseInt(b); i++) out += body.replace(/\[\s*i\s*\]/g, '[ ' + i + ' ]').replace(/UNROLLED_LOOP_INDEX/g, i);
      return out;
    });
  for (const startOn of [false, true]) {
    it(`unrolls into one guarded block per light (page starts ${startOn ? 'with' : 'without'} it)`, () => {
      const p = unroll(patchPointLights(chunk, startOn).replace(/NUM_POINT_LIGHTS/g, '2'));
      const guard = startOn ? `#ifndef ${KEEP_DEFINE}` : `#ifdef ${SKIP_DEFINE}`;
      expect(p.split(guard).length - 1).toBe(4); // open and close, per light
      expect(p).toContain('if ( any( notEqual( pointLights[ 0 ].color, vec3( 0.0 ) ) ) ) {');
      expect(p).toContain('if ( any( notEqual( pointLights[ 1 ].color, vec3( 0.0 ) ) ) ) {');
      // spot, rect-area, hemisphere and directional lights are untouched
      expect(p.slice(p.indexOf('#if ( NUM_SPOT_LIGHTS'))).toBe(unroll(chunk.replace(/NUM_POINT_LIGHTS/g, '2')).slice(unroll(chunk.replace(/NUM_POINT_LIGHTS/g, '2')).indexOf('#if ( NUM_SPOT_LIGHTS')));
    });
  }
  it('without its switch, preprocesses to exactly the shipped loop', () => {
    // drop the guarded lines as the preprocessor would (page started off, no SKIP define)
    const p = patchPointLights(chunk, false).replace(new RegExp(`\\t\\t#ifdef ${SKIP_DEFINE}\\n[^\\n]*\\n\\t\\t#endif\\n`, 'g'), '');
    expect(p).toBe(chunk);
  });
  it('knows which materials compile the lights chunk', () => {
    expect(isLit(new THREE.MeshToonMaterial())).toBe(true);
    expect(isLit(new THREE.MeshStandardMaterial())).toBe(true);
    expect(isLit(new THREE.MeshBasicMaterial())).toBe(false);
    expect(isLit(new THREE.ShaderMaterial())).toBe(false);
    expect(isLit(new THREE.ShaderMaterial({ lights: true }))).toBe(true);
  });
});
