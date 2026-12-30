// Harbour Street (src/data/street.ts): where it is, what it does, and what a dive allows.
import { describe, it, expect } from 'vitest';
import { CROSSING, DIVE, LEFT, PARKED, STREET, canDive, fromStreet, leftFlag, lightAt, steerClear, stillThere, streetCut, swim, toStreet, type Fish } from '../src/data/street';
import { WORLD, SALVAGE_MAP } from '../src/data/world';
import { ITEM_MAP } from '../src/data/items';
import { heightAt } from '../src/world/terrain';
import { VOICE_LINES } from '../src/audio/pack';

describe('the street', () => {
  it('runs from off the pier to the foot of the Sunken Tower, and there and back is the same place', () => {
    const t = SALVAGE_MAP.sv_stump, end = fromStreet(STREET.len, 0);
    expect(Math.hypot(STREET.x, STREET.z - WORLD.harborDock.endZ)).toBeLessThan(22);
    expect(Math.hypot(end.x - t.x, end.z - t.z)).toBeLessThan(14);
    for (const [u, v] of [[0, 0], [30, 5], [61, -4]]) {
      const p = fromStreet(u, v), s = toStreet(p.x, p.z);
      expect(s.u).toBeCloseTo(u);
      expect(s.v).toBeCloseTo(v);
    }
  });
  it('lies under water deep enough to sail over, in a trench that leaves the pier and the beach alone', () => {
    for (let u = 0; u <= STREET.len; u += 4) for (const v of [-6, 0, 6]) {
      const p = fromStreet(u, v);
      expect(streetCut(p.x, p.z)).toBeCloseTo(1);
      expect(heightAt(p.x, p.z)).toBeLessThan(-1.4); // what the boat and the waves go by is not changed
      expect(heightAt(p.x, p.z)).toBeGreaterThan(STREET.bed);
    }
    for (const [x, z] of [[0, WORLD.harborDock.endZ + 1], [0, 220], [-20, 150], [40, 185]]) expect(streetCut(x, z)).toBe(0);
  });
});

describe('the traffic', () => {
  const lane = (dir: 1 | -1): Fish[] => Array.from({ length: 6 }, (_, i) => ({ u: CROSSING - dir * (8 + i * 1.6), dir, lane: 0, y: 1, v: 2, pace: 2.2 }));
  it('stops at the red, keeps its distance, and goes on the green', () => {
    for (const dir of [1, -1] as const) {
      const l = lane(dir), first = l[0];
      for (let i = 0; i < 300; i++) swim(l, 'red', 1 / 30);
      expect((CROSSING - first.u) * dir).toBeGreaterThan(2);
      expect((CROSSING - first.u) * dir).toBeLessThan(3.6);
      for (let i = 1; i < l.length; i++) expect((l[i - 1].u - l[i].u) * dir).toBeGreaterThan(0.6);
      for (let i = 0; i < 120; i++) swim(l, 'green', 1 / 30);
      expect((first.u - CROSSING) * dir).toBeGreaterThan(1);
    }
  });
  it('never runs out: whoever leaves the far end joins the back', () => {
    const l = lane(1);
    for (let i = 0; i < 9000; i++) swim(l, lightAt(i / 30), 1 / 30);
    expect(l.length).toBe(6);
    for (const f of l) expect(f.u).toBeLessThan(STREET.len + 4);
    expect(new Set(l).size).toBe(6);
  });
  it('the lights go round', () => {
    expect([0, 9, 11, 13, 19, 20, -1].map(lightAt)).toEqual(['green', 'green', 'amber', 'red', 'red', 'green', 'red']);
  });
});

describe('the dive', () => {
  const over = fromStreet(20, 0);
  it('is offered over the road once the tower has been worked, and only while something is left', () => {
    expect(canDive(over.x, over.z, [], [])).toBe(false); // the first trip out has one thing to do
    expect(canDive(over.x, over.z, [], ['sv_stump'])).toBe(true);
    expect(canDive(over.x, over.z + 40, [], ['sv_stump'])).toBe(false);
    expect(canDive(over.x, over.z, LEFT.map((l) => leftFlag(l.id)), ['sv_stump'])).toBe(false);
    expect(stillThere(['reel']).length).toBe(LEFT.length - 1);
  });
  it('keeps the box in the street and out of the cars, wherever it is pushed', () => {
    const inside = (u: number, v: number, c: { u: number; v: number }, hu: number, hv: number) => Math.abs(u - c.u) < hu + DIVE.r - 0.01 && Math.abs(v - c.v) < hv + DIVE.r - 0.01;
    for (let u = -5; u < STREET.len + 5; u += 0.7) for (let v = -9; v <= 9; v += 0.5) {
      const at = steerClear(u, v);
      expect(at.u).toBeGreaterThanOrEqual(0.5);
      expect(at.u).toBeLessThanOrEqual(STREET.len - 5);
      expect(Math.abs(at.v)).toBeLessThanOrEqual(STREET.kerb);
      expect(inside(at.u, at.v, PARKED.bus, PARKED.bus.len / 2, PARKED.bus.wide / 2)).toBe(false);
      for (const c of PARKED.cars) expect(inside(at.u, at.v, c, 2.1, 0.85), `${u} ${v}`).toBe(false);
    }
  });
  it('everything left down there is a real thing, within reach of the box, and there is air to get to the reel', () => {
    expect(new Set(LEFT.map((l) => l.id)).size).toBe(LEFT.length);
    for (const l of LEFT) {
      if (l.item) expect(ITEM_MAP[l.item], l.id).toBeTruthy();
      const at = steerClear(l.u, l.v);
      expect(Math.hypot(at.u - l.u, at.v - l.v), l.id).toBeLessThan(DIVE.reach);
    }
    expect(LEFT.filter((l) => !l.item).map((l) => l.id)).toEqual(['reel']);
    expect((STREET.len / DIVE.speed) * 2).toBeLessThan(DIVE.air);
  });
  it('Wren has something to say about it', () => {
    for (const id of ['wren_street', 'wren_dive', 'wren_down', 'wren_fourteen', 'wren_reel', 'wren_pictures']) expect(VOICE_LINES).toHaveProperty(id);
  });
});
