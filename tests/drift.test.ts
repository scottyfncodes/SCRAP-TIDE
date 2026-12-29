// The people of the Drift (scripts/drift, src/world/drift.ts): made at build time from characters the repository may not hold,
// so what is tested is whoever was made here (`pretest`), and that the game does without any who were not.
import { beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { CAST } from '../scripts/drift/cast.mjs';
import { STAND_IN, driftFile, driftPerson, type DriftId } from '../src/world/drift';
import { TRADERS } from '../src/world/ports';
import { STRANGERS, STRANGER_MAP, facesOf } from '../src/data/strangers';
import { CAST_FILES, CREW_CAST, FOLK_FILES } from '../src/world/assets';
import { iou, loadPerson, outline, type Loaded } from './helpers/person';

const cast = CAST as Record<string, { from: string; moves: Record<string, unknown> }>;
const ids = Object.keys(STAND_IN) as DriftId[], path = (id: DriftId) => `public/models/${driftFile(id)}.glb`;
const here = ids.filter((id) => existsSync(path(id)));
const all = new Map<DriftId, Loaded>();
beforeAll(async () => {
  for (const id of here) all.set(id, await loadPerson(driftFile(id)));
});

describe('the people of the Drift', () => {
  it('each has a recipe, from a file named by its own checksum', () => {
    expect(Object.keys(cast).sort()).toEqual([...ids].sort());
    for (const id of ids) expect(cast[id].from, id).toMatch(/^[a-z-]+\.[0-9a-f]{16}$/);
    expect(new Set(ids.map((id) => cast[id].from.split('.')[0])).size).toBe(ids.length);
  });
  it('keep to their licence: recorded, and never in the repository', () => {
    const lic = JSON.parse(readFileSync('public/models/LICENSE.assets.json', 'utf8'));
    for (const id of ids) {
      expect(lic[`${driftFile(id)}.glb`]?.license, id).toBe('LicenseRef-OpenGame-GCD');
      expect(lic[`${driftFile(id)}.glb`].source, id).toBe(`https://opengame.io/gcd/${cast[id].from.split('.')[0]}`);
    }
    expect(execFileSync('git', ['ls-files', 'public/models/tb_cast_drift_*'], { encoding: 'utf8' })).toBe('');
    expect(readFileSync('.gitignore', 'utf8')).toContain('public/models/tb_cast_drift_*.glb');
  });
  it('replace nobody who was designed for the game', () => {
    for (const f of [...Object.values(CREW_CAST), ...FOLK_FILES]) expect(CAST_FILES).toContain(f);
    for (const id of ids) expect(CAST_FILES as readonly string[]).not.toContain(driftFile(id));
  });
  it('are played by somebody else, or by nobody, until they have come', () => {
    for (const id of ids) expect(() => driftPerson(id)).not.toThrow();
    for (const f of Object.values(STAND_IN)) if (f) expect(CAST_FILES).toContain(f);
  });

  it('whoever was made keeps the cast’s contract: one draw, the same bones, the budgets, every move', () => {
    for (const id of here) {
      const p = all.get(id)!, bones = p.mesh.skeleton.bones.map((b) => b.name);
      expect(p.skinned, id).toBe(1);
      expect(bones.filter((b) => b.startsWith('mixamorig')), id).toHaveLength(22);
      expect(bones.length, id).toBeLessThanOrEqual(25);
      expect(p.mesh.geometry.index!.count / 3, id).toBeLessThanOrEqual(7000);
      expect(statSync(path(id)).size, id).toBeLessThanOrEqual(400 * 1024);
      expect(p.clips.map((c) => c.name).sort(), id).toEqual(Object.keys(cast[id].moves).sort());
      expect(p.mesh.geometry.attributes.color, id).toBeDefined();
    }
  });
  it('stand on their feet, at their own height', () => {
    for (const id of here) {
      const p = all.get(id)!, v = new THREE.Vector3();
      p.actions.Idle.play();
      p.mixer.setTime(0.2);
      p.root.updateMatrixWorld(true);
      p.mesh.skeleton.update();
      let lo = 9, hi = -9;
      for (let i = 0; i < p.mesh.geometry.attributes.position.count; i++) {
        const y = p.mesh.getVertexPosition(i, v).applyMatrix4(p.mesh.matrixWorld).y;
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
      expect(Math.abs(lo), `${id} feet`).toBeLessThan(0.08);
      expect(hi, id).toBeGreaterThan(id === 'nib' ? 1.15 : 1.5);
      expect(hi, id).toBeLessThan(id === 'nib' ? 1.45 : 2.2);
    }
  });
  it('nobody has the outline of somebody they are seen beside', () => {
    const beside: DriftId[][] = [['sal', 'nori'], ['dace', 'vik'], ['bett', 'hal'], ['hal', 'osric', 'quill', 'isobar', 'tam', 'nib', 'brother']];
    const mask = new Map(here.map((id) => [id, outline(all.get(id)!)]));
    for (const g of beside) for (const a of g) for (const b of g) if (a < b && mask.has(a) && mask.has(b)) expect(iou(mask.get(a)!, mask.get(b)!), `${a}/${b}`).toBeLessThan(0.8);
  });
});

describe('who is where', () => {
  it('everybody met at sea is somebody, with something to do about how it went', () => {
    const by = new Map<string, string[]>();
    for (const s of STRANGERS) if (s.face) {
      expect(ids, s.id).toContain(s.face);
      by.set(s.face, [...(by.get(s.face) ?? []), s.id]);
    }
    for (const id of [...by.keys()] as DriftId[]) for (const m of ['Idle', 'Interact', 'Glad', 'Sore']) expect(Object.keys(cast[id].moves), `${id} ${m}`).toContain(m);
  });
  it('when word gets round, it is the people you wronged who come, worst first', () => {
    const s = STRANGER_MAP.word_hard, worst = (id: string) => STRANGER_MAP[id].choices.find((c) => c.heart === -1);
    expect(facesOf(s, {})).toEqual(['brother']);
    const wronged = STRANGERS.filter((x) => x.face && worst(x.id) && !['bett', 'vetch'].includes(x.face));
    const met = Object.fromEntries(wronged.map((x) => [x.id, { c: worst(x.id)!.id, t: 0 }]));
    const came = facesOf(s, met);
    expect(came.length).toBeLessThanOrEqual(4);
    expect(new Set(came).size).toBe(came.length);
    for (const f of came.slice(0, Math.min(3, wronged.length))) expect(wronged.map((x) => x.face)).toContain(f);
    expect(facesOf(STRANGER_MAP.swan, met)).toEqual(['bett']);
  });
  it('the traders stand on their own stalls', () => {
    for (const t of TRADERS) {
      expect(Math.abs(t.x), t.id).toBeLessThan(3.2);
      expect(Math.abs(t.z), t.id).toBeLessThan(2.8);
    }
  });
});
