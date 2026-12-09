// Honours from the Salvage Log, and the Daily Tide's live streak and share link (the $10 pass, Phase 3).
import { beforeEach, describe, expect, it } from 'vitest';
import { HONOURS, earnedHonours } from '../src/data/achievements';
import { CATALOG_ITEMS, CATEGORY_LABEL } from '../src/data/items';
import { MILESTONES } from '../src/data/progress';
import { liveStreak, shareText, scoreDaily } from '../src/game/daily';

const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
(globalThis as any).window = globalThis;
const { Store } = await import('../src/state/store');

describe('honours', () => {
  it('every honour is earnable and reads off the Catalog', () => {
    const everything = earnedHonours(() => true);
    expect(everything).toEqual(HONOURS.map((h) => h.id));
    expect(earnedHonours(() => false)).toEqual([]);
    for (const h of HONOURS) expect(h.progress({ found: () => true }).need, h.id).toBeGreaterThan(0);
  });
  it('every Catalog category has its own honour', () => {
    const cats = new Set(CATALOG_ITEMS.map((i) => i.category));
    for (const c of cats) expect(HONOURS.some((h) => h.desc.toLowerCase().includes(CATEGORY_LABEL[c].toLowerCase().replace(/s$/, '')) || h.id === `h_${c}`), c).toBe(true);
  });
  it('ids and names are unique (and no honour shares a name with a milestone), and the names fit a toast', () => {
    expect(new Set(HONOURS.map((h) => h.id)).size).toBe(HONOURS.length);
    const names = [...HONOURS.map((h) => h.name), ...MILESTONES.map((m) => m.name)].map((n) => n.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    for (const h of HONOURS) expect(h.name.length, h.id).toBeLessThanOrEqual(26);
  });
  it('the count honours climb in order', () => {
    const at = (n: number) => earnedHonours((id) => CATALOG_ITEMS.findIndex((i) => i.id === id) < n);
    expect(at(1)).toContain('h_first');
    expect(at(9)).not.toContain('h_10');
    expect(at(10)).toContain('h_10');
    expect(at(25)).toContain('h_25');
  });
});

describe('the store records honours once', () => {
  beforeEach(() => mem.clear());
  it('an old save loads with none recorded, then earns what it deserves in one check, and never twice', () => {
    const discoveries = Object.fromEntries(CATALOG_ITEMS.slice(0, 12).map((i) => [i.id, { first: 1, where: 'x', count: 1 }]));
    mem.set('tidebreakers.save.v1', JSON.stringify({ version: 9, gold: 5, discoveries }));
    const s = new Store();
    expect(s.data.honours).toEqual([]);
    const got = s.checkHonours();
    expect(got).toContain('h_first');
    expect(got).toContain('h_10');
    expect(s.checkHonours()).toEqual([]);
  });
});

describe('the Daily Tide streak and share', () => {
  it('a streak is alive today and tomorrow, and gone after a missed day', () => {
    expect(liveStreak(null, 0, '2026-12-09')).toBe(0);
    expect(liveStreak('2026-12-09', 4, '2026-12-09')).toBe(4);
    expect(liveStreak('2026-12-08', 4, '2026-12-09')).toBe(4);
    expect(liveStreak('2026-12-07', 4, '2026-12-09')).toBe(0);
  });
  it('the share text ends with a link to the game when given one', () => {
    const sc = scoreDaily({ banked: 120, perfects: 2, events: 1, legendary: 0, sunk: false });
    expect(shareText('2026-12-09', sc, 3, ['rival'], 'https://example.test/').split('\n').at(-1)).toBe('https://example.test/');
    expect(shareText('2026-12-09', sc, 3, ['rival'])).not.toContain('http');
  });
});
