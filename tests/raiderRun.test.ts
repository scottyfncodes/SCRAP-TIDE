// Rustfang after your hold (src/game/raiderRun.ts): one thing each, then gone; what stopping them and your crew change.
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/world/raiderRunner', () => ({ buildRaiderRunner: () => ({ obj: new THREE.Group() }), poseRaider: () => {}, mountRider: () => {} }));
vi.mock('../src/audio/audio', () => ({ audio: { raiderHorn() {}, deny() {}, clunk() {}, discover() {} } }));
const { RaiderRun } = await import('../src/game/raiderRun');
const { eventPool, planEvents, dailyPlan } = await import('../src/game/daily');

type Load = { id: string; n: number };
function sea(o: { crew?: string[]; speed?: number; hold?: Load[]; queen?: boolean } = {}) {
  const cargo: Load[] = o.hold ?? [{ id: 'gold_watch', n: 1 }, { id: 'wire', n: 9 }];
  const said: string[] = [];
  const add = (id: string, n: number) => {
    const c = cargo.find((x) => x.id === id);
    if (c) c.n += n;
    else cargo.push({ id, n });
    return n;
  };
  const g = {
    summit: { queen: o.queen ? {} : null },
    boat: { x: 0, z: 0, speed: o.speed ?? 0 }, ship: { beam: 2 }, scene: new THREE.Scene(), renderT: 0,
    store: {
      data: { cargo, met: {}, raidersRepelled: 0, stats: { trips: 9 } }, commit() {}, addCargo: add,
      hasRole: (r: string) => !!o.crew?.includes(r),
      removeFrom: (list: Load[], id: string, n: number) => { list.find((x) => x.id === id)!.n -= n; },
    },
    ocean: { sample: () => ({ y: 0, dx: 0, dz: 0 }) }, vehicles: { active: null, thrown: 0, rSpeed: 0, rx: 0, rz: 0 },
    foam: { emit() {} }, wakeFoam: { emit() {} }, ui: { stamp() {}, toast() {} }, haptic() {}, kick() {},
    crewBark: (t: string) => (said.push(t), true),
  };
  const run = new RaiderRun(g as never);
  run.start();
  const play = (s: number, each?: () => void) => {
    for (let t = 0; t < s; t += 0.05) {
      const r = run.update(0.05);
      if (r) return r;
      each?.();
    }
    return null;
  };
  return { run, cargo, d: g.store.data, said, play, count: () => cargo.reduce((a, c) => a + c.n, 0) };
}

beforeEach(() => vi.useFakeTimers());

describe('a raid', () => {
  it('sat still, each rider takes one thing and goes: never the whole hold', () => {
    const s = sea();
    expect(s.play(80)).toBe('lost');
    expect(s.run.stolen).toBe(3);
    expect(s.count()).toBe(7);
  });

  it('under full engine nothing is taken', () => {
    const s = sea({ speed: 12 });
    s.play(80);
    expect(s.run.stolen).toBe(0);
  });

  it('with a lookout and a fast boat they still have to come: seen further out is not outrun', () => {
    expect(sea({ crew: ['lookout'], speed: 12 }).play(6)).toBe(null);
  });

  it('nobody outruns the Iron Queen’s own riders while she is afloat', () => {
    const s = sea({ crew: ['lookout'], speed: 12, queen: true });
    expect(s.play(20)).toBe(null);
  });

  it('stop a rider with your things aboard and you get them back', () => {
    const s = sea();
    s.play(60, () => {
      const thief = s.run.riders.find((r) => r.loot && r.state !== 'out');
      if (thief) s.run.knockOut(thief, 'Harpooned');
    });
    expect(s.run.out).toBe(3);
    expect(s.d.raidersRepelled).toBe(3); // and the Log’s “Drive off a raider” counts them
    expect(s.run.stolen).toBe(0);
    expect(s.count()).toBe(10);
  });

  it('a defender turns one of them round, and a lookout buys you time', () => {
    const first = (crew: string[]) => {
      const s = sea({ crew });
      let t = 0;
      s.play(60, () => { if (!s.run.stolen) t += 0.05; });
      return { t, stolen: s.run.stolen, said: s.said };
    };
    const alone = first([]), ines = first(['defender']), kai = first(['lookout']);
    expect(ines.stolen).toBeLessThan(alone.stolen);
    expect(ines.said).toContain('repelled');
    expect(kai.t).toBeGreaterThan(alone.t + 3);
  });
});

describe('when they come', () => {
  const pool = ['rogue_wave', 'surfacing_wreck', 'rival', 'creature', 'raiders'] as const;
  it('not on the first trips, nor for a while on a boat with no answer to them', () => {
    const on = (trips: number, armed: boolean) => eventPool([...pool], { trips, armed }).includes('raiders');
    expect([on(2, false), on(2, true), on(4, true), on(4, false), on(8, false)]).toEqual([false, false, true, false, true]);
    for (let i = 0; i < 200; i++) expect(planEvents(Math.random, 180, eventPool([...pool], { trips: 2, armed: false })).some((e) => e.kind === 'raiders')).toBe(false);
  });
  it('the Daily Tide keeps the whole pool: the same sea for everyone', () => {
    const days = Array.from({ length: 28 }, (_, i) => dailyPlan(`2026-11-${String(i + 1).padStart(2, '0')}`, [...pool]));
    expect(days.some((d) => d.events.some((e) => e.kind === 'raiders'))).toBe(true);
  });
});
