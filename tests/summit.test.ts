// The Last Summit (the $10 pass, Phase 1): the postgame chapter's pure rules, its place in the Captain's Log, and
// that a captain who finished the old Log carries straight on into it.
import { beforeEach, describe, expect, it } from 'vitest';
import { SUMMIT, eyeCalm, inEye, inEyewall, strikeOutcome, strikePoint, queenHit, chargeHits, queenEntry, QUEEN, STRIKE, EYEWALL_CHART } from '../src/data/summit';
import { GOALS, MILESTONES, SUMMIT_GOALS, SUMMIT_SITES, TB_PAGES } from '../src/data/progress';
import { ISLANDS } from '../src/data/world';
import { heightAt } from '../src/world/terrain';
import { goalCost, goalProgressText } from '../src/game/goalHelp';
import { ISLAND_MAP, SALVAGE_MAP, WORLD, STRUCTURES } from '../src/data/world';
import { ITEM_MAP } from '../src/data/items';
import { COSMETICS } from '../src/data/ship';
import { RECIPES } from '../src/data/crafting';

const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
(globalThis as any).window = globalThis;
const { Store } = await import('../src/state/store');
const at = (id: string) => GOALS.findIndex((g) => g.id === id);

describe('the eye and the eyewall', () => {
  it('the eye is calm, the eyewall is not, and the summit sits in the eye', () => {
    expect(eyeCalm(SUMMIT.x, SUMMIT.z)).toBe(1);
    expect(inEye(SUMMIT.x, SUMMIT.z)).toBe(true);
    expect(eyeCalm(SUMMIT.x + SUMMIT.eyeR + SUMMIT.eyeFade + 1, SUMMIT.z)).toBe(0);
    expect(inEyewall(SUMMIT.x + SUMMIT.eyeR + 20, SUMMIT.z)).toBe(true);
    expect(inEyewall(SUMMIT.x + SUMMIT.eyewall + 1, SUMMIT.z)).toBe(false);
    const isl = ISLAND_MAP.summit;
    expect(Math.hypot(isl.x - SUMMIT.x, isl.z - SUMMIT.z)).toBeLessThan(1);
  });
  it('the eye lies inside the Stormwall and inside the world edge', () => {
    const d = Math.hypot(SUMMIT.x - WORLD.shallowsCenter.x, SUMMIT.z - WORLD.shallowsCenter.z);
    expect(d - SUMMIT.eyewall).toBeGreaterThan(WORLD.stormRadius - 200); // you cross real Stormwall to get there
    expect(Math.hypot(SUMMIT.x, SUMMIT.z) + SUMMIT.eyeR).toBeLessThan(WORLD.size / 2 - 40); // the whole eye is inside the world edge
  });
  it('the three Summit wrecks and their structures are in the eye', () => {
    for (const id of SUMMIT_SITES) {
      const s = SALVAGE_MAP[id];
      expect(s, id).toBeTruthy();
      expect(inEye(s.x, s.z), id).toBe(true);
      expect(s.heavy, id).toBe(true);
    }
    const near = STRUCTURES.filter((s) => inEye(s.x, s.z));
    expect(near.length).toBeGreaterThanOrEqual(3);
  });
});

describe('lightning', () => {
  it('a rod grounds a strike; without one the hull takes it', () => {
    expect(strikeOutcome(2)).toEqual({ rod: true, damage: 0 });
    expect(strikeOutcome(0)).toEqual({ rod: false, damage: STRIKE.damage });
  });
  it('strikes land ahead on your course, so holding a line gets you hit', () => {
    const p = strikePoint(0, 0, 0, 10, () => 0);
    expect(p.z).toBeGreaterThan(10); // heading 0 is +z
    expect(Math.abs(p.x)).toBeLessThan(8);
  });
  it('rods are craftable from scrap the player already has', () => {
    const r = RECIPES.find((x) => x.makes.id === 'storm_rod');
    expect(r).toBeTruthy();
    expect(ITEM_MAP.storm_rod.category).toBe('resource');
  });
});

describe('the Iron Queen', () => {
  it('a harpoon bites only while she wallows; a perfect shot tears out two plates', () => {
    expect(queenHit(8, 'hit', false)).toEqual({ hp: 8, bit: false });
    expect(queenHit(8, 'miss', true)).toEqual({ hp: 8, bit: false });
    expect(queenHit(8, 'hit', true)).toEqual({ hp: 7, bit: true });
    expect(queenHit(8, 'perfect', true)).toEqual({ hp: 6, bit: true });
    expect(queenHit(1, 'perfect', true)).toEqual({ hp: 0, bit: true });
  });
  it('a fight is several charges long, not one lucky shot', () => {
    // all perfect: hp / 2 exposures, each exposure allows about one shot
    expect(Math.ceil(QUEEN.hp / 2)).toBeGreaterThanOrEqual(4);
  });
  it('turning out of the lane dodges a charge', () => {
    expect(chargeHits(0, 0, 0, 50, 0, 25, 6)).toBe(true);
    expect(chargeHits(0, 0, 0, 50, 12, 25, 6)).toBe(false);
    expect(chargeHits(0, 0, 0, 50, 0, 70, 6)).toBe(false);
  });
});

describe('the Iron Queen’s entrance', () => {
  // the Summit is the only thing standing in the eye
  const open = (x: number, z: number) => heightAt(x, z) < -2;
  it('she comes in where the captain can see her, from any side of the island, with water between', () => {
    for (let a = 0; a < 6.28; a += 0.4) {
      const bx = SUMMIT.x + Math.cos(a) * (SUMMIT.eyeR - 22), bz = SUMMIT.z + Math.sin(a) * (SUMMIT.eyeR - 22);
      const p = queenEntry(bx, bz, open), d = Math.hypot(p.x - bx, p.z - bz);
      expect(inEye(p.x, p.z)).toBe(true);
      expect(d).toBeGreaterThanOrEqual(45);
      expect(d).toBeLessThanOrEqual(110);
      for (let k = 0.1; k <= 1; k += 0.1) expect(open(bx + (p.x - bx) * k, bz + (p.z - bz) * k)).toBe(true);
    }
  });
});

describe('the Captain’s Log', () => {
  it('the last line is the way home', () => {
    expect(at('g_home')).toBe(at('g_summit') + 1);
    expect(GOALS[at('g_home')].target).toEqual({ x: 6, z: 168 });
  });
  it('the Summit chapter follows the Spire and ends the Log', () => {
    const ids = GOALS.map((g) => g.id);
    expect(ids.slice(at('g_spire') + 1, -1)).toEqual([...SUMMIT_GOALS]);
    expect(ids.at(-1)).toBe('g_done');
  });
  it('every Summit goal pays and points somewhere', () => {
    for (const id of SUMMIT_GOALS) {
      const g = GOALS[at(id)];
      expect(g.reward, id).toBeGreaterThan(0);
      expect(g.target, id).toBeTruthy();
    }
  });
  it('the Summit milestones unlock real cosmetics', () => {
    for (const id of ['m_eye', 'm_queen', 'm_summit']) {
      const m = MILESTONES.find((x) => x.id === id)!;
      expect(m, id).toBeTruthy();
      expect(COSMETICS.some((c) => c.id === m.reward.cosmetic), id).toBe(true);
    }
  });
  it('the Eyewall Chart is a real gold sink', () => {
    expect(EYEWALL_CHART.gold).toBeGreaterThanOrEqual(1000);
  });
});

describe('the Tidebreaker’s log pages', () => {
  const finds = ISLANDS.flatMap((isl) => isl.finds.filter((f) => f.showFlag).map((f) => ({ isl, f })));
  it('three pages, on three different islands, each on dry land and hidden until Wren has read the chart', () => {
    expect(finds.map(({ f }) => f.loot[0].id).sort()).toEqual([...TB_PAGES].sort());
    expect(new Set(finds.map(({ isl }) => isl.id)).size).toBe(3);
    for (const { isl, f } of finds) {
      expect(f.showFlag).toBe('summit_home');
      expect(heightAt(isl.x + f.x, isl.z + f.z), f.id).toBeGreaterThan(1);
      for (const o of isl.finds) if (o !== f) expect(Math.hypot(o.x - f.x, o.z - f.z), `${f.id} vs ${o.id}`).toBeGreaterThan(4);
    }
  });
  it('the pages are Catalog entries (history)', () => {
    for (const id of TB_PAGES) expect(ITEM_MAP[id].category).toBe('history');
  });
  it('the Eyewall Chart goal tracks its materials on the Log and sends you to Wren, not Marlo', () => {
    expect(goalCost('g_eyewall')).toBe(EYEWALL_CHART);
    const rich = { data: { gold: 9999 }, countOwned: () => 99 };
    expect(goalProgressText(rich, 'g_eyewall')).toContain('Wren');
    const poor = { data: { gold: 0 }, countOwned: () => 0 };
    expect(goalProgressText(poor, 'g_eyewall')).toContain('Gold 0/1500');
  });
});

describe('save compatibility', () => {
  beforeEach(() => mem.clear());
  it('a captain who had finished the old Log (index 10, version 9) carries on at “Bring the Summit chart home”', () => {
    mem.set('tidebreakers.save.v1', JSON.stringify({ version: 9, goal: 10, quest: 'free', flags: ['reached_spire'] }));
    const d = new Store().data;
    expect(GOALS[d.goal].id).toBe('g_chart_home');
    expect(d.stats.playSec).toBe(0);
  });
  it('a captain at the Spire stays at the Spire', () => {
    mem.set('tidebreakers.save.v1', JSON.stringify({ version: 9, goal: 9, quest: 'free' }));
    expect(GOALS[new Store().data.goal].id).toBe('g_spire');
  });
});

describe('bringing the Summit chart home', () => {
  beforeEach(() => mem.clear());
  it('a tow home after a swamping counts as coming home: the chart survives the sinking and Wren sees it', async () => {
    const { keepsOnSink } = await import('../src/game/trip');
    const s = new Store({ fresh: true });
    s.addCargo('summit_chart', 1);
    s.addCargo('scrap_metal', 3);
    s.loseHold(keepsOnSink); // what swamped() does before the tow lands at Driftholm
    expect(s.countOwned('summit_chart')).toBe(1);
    s.arriveHome(); // the tow's landing, the same as a dock
    expect(s.data.flags).toContain('summit_home');
    s.arriveHome();
    expect(s.data.flags.filter((f) => f === 'summit_home')).toHaveLength(1);
  });
  it('coming home without the chart marks nothing', () => {
    const s = new Store({ fresh: true });
    s.arriveHome();
    expect(s.data.flags).not.toContain('summit_home');
  });
  it('both ways home go through arriveHome (dock and the swamping tow)', async () => {
    const src = (await import('node:fs')).readFileSync('src/game/game.ts', 'utf8');
    const body = (name: string) => src.slice(src.indexOf(`private ${name}() {`), src.indexOf('\n  }\n', src.indexOf(`private ${name}() {`)));
    expect(body('dock')).toContain('arriveHome()');
    expect(body('swamped')).toContain('arriveHome()');
  });
});
