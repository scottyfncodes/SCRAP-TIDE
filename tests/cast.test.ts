// The cast (creative/3d-cast, STYLE-GUIDE §14): sixteen people. What the game depends on is fixed (22 Mixamo-named bones, the
// clips each part plays, one skinned draw, the budgets); what makes them somebody is measured too: no two outlines alike.
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { CAST_FILES, CREW_CAST, FOLK_FILES, formShade } from '../src/world/assets';
import { CREW } from '../src/data/crew';
import { CHARACTER_MAP } from '../src/data/characters';
import { loadPerson, type Loaded } from './helpers/person';

const all = new Map<string, Loaded>();
beforeAll(async () => {
  for (const f of CAST_FILES) all.set(f, await loadPerson(f));
});

/** Front outline of a person as they stand in Idle, on a 5 cm grid 2.4 m wide and high. */
const N = 48, CELL = 0.05;
function outline(p: Loaded) {
  p.mixer.clipAction(p.clips.find((c) => c.name === 'Idle')!).play();
  p.mixer.setTime(0.2);
  p.root.updateMatrixWorld(true);
  p.mesh.skeleton.update();
  const g = p.mesh.geometry, at = Array.from({ length: g.attributes.position.count }, (_, i) => p.mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(p.mesh.matrixWorld));
  const mask = new Uint8Array(N * N);
  const ix = g.index!;
  for (let t = 0; t < ix.count; t += 3) {
    const [a, b, c] = [at[ix.getX(t)], at[ix.getX(t + 1)], at[ix.getX(t + 2)]];
    const area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(area) < 1e-9) continue;
    const cell = (v: number, o: number) => Math.floor(v / CELL + o);
    for (let i = Math.max(0, cell(Math.min(a.x, b.x, c.x), N / 2)); i <= Math.min(N - 1, cell(Math.max(a.x, b.x, c.x), N / 2)); i++)
      for (let j = Math.max(0, cell(Math.min(a.y, b.y, c.y), 0)); j <= Math.min(N - 1, cell(Math.max(a.y, b.y, c.y), 0)); j++) {
        const x = (i + 0.5 - N / 2) * CELL, y = (j + 0.5) * CELL;
        const u = ((b.x - x) * (c.y - y) - (c.x - x) * (b.y - y)) / area, v = ((c.x - x) * (a.y - y) - (a.x - x) * (c.y - y)) / area;
        if (u >= 0 && v >= 0 && u + v <= 1) mask[j * N + i] = 1;
      }
  }
  return mask;
}
const iou = (a: Uint8Array, b: Uint8Array) => {
  let i = 0, u = 0;
  for (let k = 0; k < a.length; k++) (i += a[k] & b[k]), (u += a[k] | b[k]);
  return i / u;
};

describe('the cast keeps the game\'s contract', () => {
  it.each([...CAST_FILES])('%s: one skinned draw, the 22 Mixamo bones and a few that swing, within budget', (f) => {
    const p = all.get(f)!;
    expect(p.skinned).toBe(1);
    const bones = p.mesh.skeleton.bones.map((b) => b.name);
    expect(bones.filter((b) => b.startsWith('mixamorig'))).toHaveLength(22);
    expect(bones.length - 22).toBeLessThanOrEqual(3);
    for (const b of bones.slice()) expect(b).toMatch(/^(mixamorig|dangle_)/);
    expect(p.mesh.geometry.index!.count / 3).toBeLessThanOrEqual(7000);
    expect(statSync(`public/models/${f}.glb`).size).toBeLessThanOrEqual(400 * 1024);
  });
  it('every person the game names has a body: the crew by role, the shopkeepers by their portraits', () => {
    for (const c of CREW) expect(CREW_CAST[c.role], c.id).toBe(`tb_cast_${c.id}`);
    for (const f of FOLK_FILES.slice(0, 4)) expect(CHARACTER_MAP[f.replace('tb_cast_', '')], f).toBeDefined();
  });
  it('comes with the licence record of a project-made model', () => {
    const lic = JSON.parse(readFileSync('public/models/LICENSE.assets.json', 'utf8'));
    for (const f of CAST_FILES) expect(lic[`${f}.glb`]?.license, f).toBe('LicenseRef-Project-Owned');
  });
});

describe('nobody is anybody else', () => {
  // The cast before this one, measured the same way: any two shared 79 % of their outline on average, the closest 89 %.
  it('no two outlines are alike, standing, from the front', () => {
    const masks = [...all].map(([f, p]) => [f, outline(p)] as const);
    let worst = { k: 0, pair: '' }, sum = 0, pairs = 0;
    for (let i = 0; i < masks.length; i++) for (let j = i + 1; j < masks.length; j++) {
      const k = iou(masks[i][1], masks[j][1]);
      sum += k;
      pairs++;
      if (k > worst.k) worst = { k, pair: `${masks[i][0]} / ${masks[j][0]}` };
    }
    console.log(`[cast] closest outlines: ${worst.pair} share ${(worst.k * 100).toFixed(0)} %, any two ${((sum / pairs) * 100).toFixed(0)} %`);
    expect(worst.k, worst.pair).toBeLessThan(0.76);
    expect(sum / pairs).toBeLessThan(0.6);
  });
  it('the captain is known by the hat: the widest thing above the shoulders of anyone aboard', () => {
    const top = (f: string) => {
      const m = outline(all.get(f)!);
      let w = 0;
      for (let j = 30; j < N; j++) w = Math.max(w, m.slice(j * N, j * N + N).reduce((s, x) => s + x, 0));
      return w * CELL;
    };
    expect(top('tb_cast_captain')).toBeGreaterThan(0.6);
    for (const f of Object.values(CREW_CAST)) expect(top('tb_cast_captain'), f).toBeGreaterThan(top(f));
  });
});

describe('formShade', () => {
  it('never lifts a colour past white (an 8-bit channel would wrap to black: a white lantern pane turned green)', () => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(n * 3).fill(254), 3, true));
    formShade(g, { contactHeight: 0, contactFloor: 1, underside: 1, topLift: 1.3, blackLift: 0 });
    const c = g.attributes.color;
    for (let i = 0; i < n; i++) for (const v of [c.getX(i), c.getY(i), c.getZ(i)]) expect(v).toBeGreaterThan(0.9);
  });
});
