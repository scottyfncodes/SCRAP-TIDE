// Captain Sunday (data/hunt.ts, game/hunt.ts): when he comes, how you get away, and what he can and can't take from you.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { HUNT, beatAt, bite, cleanSunday, dodged, freshSunday, huntDue, offLine, sundayCard, type HuntContext } from '../src/data/hunt';
import { freshSave, migrate } from '../src/state/store';
import { VESSELS } from '../src/data/ship';
import { VOICE_LINES } from '../src/audio/pack';
import { NAMES } from '../src/world/hearse';

const sea = (o: Partial<HuntContext> = {}): HuntContext => ({ quest: 'free', voyageHome: false, trips: 9, daily: false, laden: true, home: 300, off: 0.2, speed: 6, quiet: true, squall: 200, ...o });
const met = (trip: number) => ({ ...freshSunday(), n: 1, trip });

describe('when he comes', () => {
  it('on the way back from Turtle, once, wherever you are looking and whether or not she is loaded', () => {
    const c = sea({ quest: 'return_harbor', voyageHome: true, laden: false, quiet: false, off: 3, home: 180, squall: null });
    expect(huntDue(freshSunday(), c)).toBe('first');
    expect(huntDue(met(0), c)).toBeNull();
    expect(huntDue(freshSunday(), { ...c, home: 60 })).toBeNull(); // nearly in: too late to be frightened
  });
  it('never on the rest of the First Voyage', () => {
    for (const quest of ['leave_dock', 'first_haul', 'bank_haul', 'upgrade', 'reach_turtle', 'ashore', 'dig_x']) expect(huntDue(freshSunday(), sea({ quest })), quest).toBeNull();
  });
  it('after that when you are going home with something, and have the sea to yourself', () => {
    expect(huntDue(freshSunday(), sea())).toBe('first'); // a captain from before he was in the game
    expect(huntDue(met(9 - HUNT.every), sea())).toBe('again');
    expect(huntDue(met(9 - HUNT.every + 1), sea())).toBeNull();
    for (const no of [{ laden: false }, { quiet: false }, { off: 2 }, { home: 120 }, { home: 700 }, { squall: 30 }, { daily: true }]) expect(huntDue(met(0), sea(no)), JSON.stringify(no)).toBeNull();
  });
  it('further out for a quick boat, so there is still a chase in it', () => {
    expect(huntDue(met(0), sea({ home: 250, speed: 6 }))).toBe('again');
    expect(huntDue(met(0), sea({ home: 250, speed: 14 }))).toBeNull();
  });
});

describe('the red line', () => {
  it('sail on and it hits you; turn, or be somewhere else, and it goes by', () => {
    expect(dodged(0, 0.3, 1.2)).toBe(false);
    expect(dodged(0.1, 0.3, 1.2)).toBe(false);
    expect(dodged(HUNT.turn, 0.3, 1.2)).toBe(true);
    expect(dodged(-HUNT.turn, 0.3, 1.2)).toBe(true);
    expect(dodged(0, 4, 1.2)).toBe(true);
  });
  it('is measured to the line, not to where it ends', () => {
    expect(offLine(5, 3, 0, 0, 10, 0)).toBeCloseTo(3);
    expect(offLine(-4, 3, 0, 0, 10, 0)).toBeCloseTo(5);
  });
  it('gives every boat time to turn out of it', () => {
    // the slowest helm in the game, and two thirds of it while she comes round, from the lock to the iron
    const slowest = Math.min(...Object.values(VESSELS).map((v) => v.turn)) * 0.66;
    expect(slowest * (HUNT.lock + HUNT.fly)).toBeGreaterThan(HUNT.turn);
    expect(slowest * HUNT.hold).toBeGreaterThan(HUNT.part * 1.5);
  });
});

describe('what he takes', () => {
  it('never sinks anybody', () => {
    for (const first of [true, false]) {
      let hull = 60;
      for (let i = 0; i < 40; i++) hull -= bite(HUNT.damage.ram, hull, 60, first);
      expect(hull).toBeGreaterThanOrEqual(60 * 0.149);
      if (first) expect(hull).toBeCloseTo(24);
    }
    expect(bite(5, 4, 60, false)).toBe(0);
  });
  it('is remembered in the save, and a broken record is a fresh one', () => {
    expect(freshSave().sunday).toEqual(freshSunday());
    expect(migrate({ version: 9 }).sunday).toEqual(freshSunday());
    const s = { n: 3, trip: 12, last: 'caught', iron: true, name: 'Magpie', bare: true };
    expect(migrate({ ...freshSave(), sunday: s }).sunday).toEqual(s);
    expect(cleanSunday({ n: -2, trip: 'x', last: 'eaten', iron: 1, name: 7, bare: 'yes' })).toEqual(freshSunday());
  });
  it('a name is only ever a name: no markup from a save code reaches the card', () => {
    const s = migrate({ ...freshSave(), shipName: '<img src=x onerror=a()>', sunday: { name: '<b>Gull</b>' } });
    expect(sundayCard(s.shipName).text).not.toMatch(/<img/i);
    expect(s.sunday.name).toBe('bGull/b');
  });
  it('reads her name off her stern, or tells you to give her one', () => {
    expect(sundayCard('Magpie').text).toContain('MAGPIE');
    expect(sundayCard('').text).toMatch(/give her a <i>name/);
    expect(new Set(NAMES).size).toBe(NAMES.length);
  });
});

it('shows himself from behind first, then alongside, and never the same thing twice running', () => {
  expect([0, 1, 2, 3].map((i) => beatAt(i, true))).toEqual(['astern', 'abreast', 'ahead', 'ram']);
  for (const first of [true, false]) for (let i = 0; i < 14; i++) expect(beatAt(i, first), `${i}`).not.toBe(beatAt(i + 1, first));
});

it('every line of his is recorded, in both formats, and licensed', () => {
  const lic = JSON.parse(readFileSync('public/audio/vo/LICENSE.assets.json', 'utf8'));
  const mine = Object.keys(VOICE_LINES).filter((k) => k.includes('sunday') || k.startsWith('wren_bell'));
  expect(mine).toHaveLength(15);
  for (const id of mine) {
    for (const ext of ['ogg', 'm4a']) expect(existsSync(`public/audio/vo/${id}.${ext}`), id).toBe(true);
    expect(lic[`${id}.ogg`]?.license, id).toBe('LicenseRef-Project-Owned');
  }
});
