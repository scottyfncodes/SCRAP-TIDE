// The people you meet at sea (data/strangers.ts): every meeting can be got out of, pays what it says, and leads somewhere.
import { describe, expect, it } from 'vitest';
import { BACK_AFTER, STRANGERS, STRANGER_MAP, atTheHollow, canPay, hearts, osricAtSinking, pickStranger, priceText, rollOutcome, vetchInRaid, whoIsOut, withCrew, type MeetCtx } from '../src/data/strangers';
import { ITEM_MAP } from '../src/data/items';
import { CREW_MAP } from '../src/data/crew';
import { readyBeats, type ArcCtx } from '../src/data/arcs';
import { bestOfHold } from '../src/game/trip';
import { freshSave, migrate } from '../src/state/store';

const ctx = (o: Partial<MeetCtx> = {}): MeetCtx => ({ trip: 0, met: {}, engine: false, ...o });
const ids = (c: MeetCtx) => whoIsOut(c).map((s) => s.id);

describe('strangers: the cards', () => {
  it('always leave a penniless captain a way out, and never offer fewer than two choices', () => {
    for (const s of STRANGERS) {
      expect(s.choices.length, s.id).toBeGreaterThanOrEqual(2);
      expect(s.choices.length, s.id).toBeLessThanOrEqual(4);
      expect(s.choices.some((c) => canPay(c.cost, { gold: 0, fuel: 0 })), s.id).toBe(true);
      expect(new Set(s.choices.map((c) => c.id)).size, s.id).toBe(s.choices.length);
    }
  });
  it('hand over only things that exist, and read short enough for a phone', () => {
    for (const s of STRANGERS) {
      expect(s.text.length, s.id).toBeLessThan(330);
      expect(s.hail.length, s.id).toBeLessThan(60);
      for (const c of s.choices) for (const o of c.out) {
        expect(o.text.length, `${s.id}.${c.id}`).toBeGreaterThan(20);
        for (const it of o.items ?? []) expect(ITEM_MAP[it.id], `${s.id}.${c.id}: ${it.id}`).toBeDefined();
      }
    }
  });
  it('go the way the words say they do', () => {
    const way = (id: string, c: string) => STRANGER_MAP[id].choices.find((x) => x.id === c)!.leaves ?? 'off';
    expect(STRANGER_MAP.swan.circles).toBe(true);
    expect(way('swan', 'fix')).toBe('off'); // dead straight
    expect(way('swan', 'wish')).toBe('round'); // already turning left again
    expect(way('swan_empty', 'leave')).toBe('round');
    // with nobody aboard, nothing drives off by itself
    for (const s of STRANGERS) if (!s.face && !s.circles) for (const c of s.choices) expect(c.leaves, `${s.id}.${c.id}`).toBe('stays');
  });
  it('say what a choice costs', () => {
    expect(priceText({ gold: 20, time: 30 })).toBe('20 gold · the squall gains 30 s');
    expect(priceText(undefined)).toBe('');
    expect(canPay({ fuel: 12 }, { gold: 99, fuel: 11 })).toBe(false);
  });
  it('roll every outcome by its weight', () => {
    const c = STRANGER_MAP.crates.choices.find((x) => x.id === 'rattle')!;
    expect([0, 0.49, 0.51, 0.83, 0.84, 0.999].map((r) => c.out.indexOf(rollOutcome(c, () => r)))).toEqual([0, 0, 1, 1, 2, 2]);
  });
});

describe('strangers: your crew has something to say', () => {
  const helped = STRANGERS.flatMap((s) => s.choices.filter((c) => c.crew).map((c) => ({ s, c })));

  it('every one of the six matters to somebody out there, and never costs more than going without', () => {
    expect(new Set(helped.map((h) => h.c.crew!.id))).toEqual(new Set(Object.keys(CREW_MAP)));
    for (const { s, c } of helped) {
      const w = withCrew(c, [c.crew!.id]);
      for (const k of ['gold', 'fuel', 'time'] as const) expect(w.cost?.[k] ?? 0, `${s.id}.${c.id}`).toBeLessThanOrEqual(c.cost?.[k] ?? 0);
      for (const o of w.out) for (const i of o.items ?? []) expect(ITEM_MAP[i.id], i.id).toBeTruthy();
      expect(w.id).toBe(c.id); // the save, and who comes back because of it, are the same either way
      expect(w.who).toBe(c.crew!.id);
    }
  });

  it('changes nothing while they are ashore', () => {
    for (const { c } of helped) expect(withCrew(c, ['nobody'])).toBe(c);
  });
});

describe('strangers: who is out there', () => {
  it('the first person anyone meets is the swan', () => {
    for (const r of [0, 0.5, 0.99]) expect(pickStranger(ctx({ trip: 9, engine: true }), () => r)!.id).toBe('swan');
  });
  it('what you did decides who comes back, and not straight away', () => {
    const after = (c: string, trip: number) => ids(ctx({ trip, met: { swan: { c, t: 1 } } }));
    expect(after('fix', BACK_AFTER)).not.toContain('swan_home');
    expect(after('fix', 1 + BACK_AFTER)).toContain('swan_home');
    expect(after('fix', 9)).not.toContain('swan_empty');
    expect(after('wish', 9)).toContain('swan_empty');
    expect(after('fix', 9)).not.toContain('swan'); // once is once
  });
  it('every follow-up hangs off a choice that exists', () => {
    for (const s of STRANGERS) if (s.after) for (const c of s.after.c) expect(STRANGER_MAP[s.after.id].choices.map((x) => x.id), s.id).toContain(c);
  });
  it('nobody out of fuel hails a boat with no engine', () => {
    expect(ids(ctx())).not.toContain('osric');
    expect(ids(ctx({ engine: true }))).toContain('osric');
  });
  it('regulars come round again after a few trips, so there is always somebody to meet', () => {
    const met: MeetCtx['met'] = {};
    const seen: string[] = [];
    let seed = 7;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let empty = 0;
    for (let trip = 0; trip < 60; trip++) {
      const s = pickStranger(ctx({ trip, met, engine: true }), rng);
      if (!s) { empty++; continue; }
      expect(s.id === seen[seen.length - 1], `trip ${trip}: ${s.id} twice running`).toBe(false);
      seen.push(s.id);
      const pay = s.choices[Math.floor(rng() * s.choices.length)];
      met[s.id] = { c: pay.id, t: trip };
    }
    expect(empty).toBeLessThan(12);
    expect(new Set(seen).size).toBeGreaterThan(11);
  });
  it('word gets round, both ways', () => {
    const kind = { swan: { c: 'fix', t: 0 }, osric: { c: 'give', t: 1 }, vetch: { c: 'draw', t: 2 }, nib: { c: 'home', t: 3 }, halves: { c: 'free', t: 4 } };
    expect(hearts(kind)).toEqual({ kind: 5, hard: 0 });
    expect(ids(ctx({ trip: 5, met: kind }))).toContain('word_kind');
    const hard = { swan: { c: 'sell', t: 0 }, osric: { c: 'radio', t: 1 }, vetch: { c: 'sell', t: 2 }, halves: { c: 'cut', t: 4 } };
    expect(ids(ctx({ trip: 5, met: hard }))).toContain('word_hard');
    expect(ids(ctx({ trip: 5, met: hard }))).not.toContain('word_kind');
  });
});

describe('strangers: what they do about it', () => {
  const met = (o: Record<string, string>): MeetCtx['met'] => Object.fromEntries(Object.entries(o).map(([k, c]) => [k, { c, t: 1 }]));
  const talk = (port: string, m: MeetCtx['met'], seen: string[] = []) => readyBeats(seen, { aboard: () => false, port, flags: [], has: () => false, owns: () => false, regions: [], done: [], discoveries: 0, standing: {}, items: () => 0, mapsDone: [], met: m } as ArcCtx)[0]?.id;
  it('Hal waits at the Hollow for a swan you left turning, and what you tell him decides who stands under the lamp', () => {
    expect(atTheHollow({})).toBeNull();
    const left = { swan: 'wish', swan_empty: 'leave' };
    expect(atTheHollow(met(left))).toBe('waiting');
    expect(talk('hollow', met(left))).toBe('sal_hal');
    expect(ids(ctx({ trip: 9, met: met(left) }))).toContain('hal');
    expect(atTheHollow(met({ ...left, hal: 'tell' }))).toBe('together');
    expect(talk('hollow', met({ ...left, hal: 'tell' }))).toBe('sal_nine');
    expect(atTheHollow(met({ ...left, hal: 'nothing' }))).toBe('lamp');
    expect(talk('hollow', met({ ...left, hal: 'nothing' }))).toBe('sal_lamp');
    expect(atTheHollow(met({ swan: 'fix', swan_home: 'take' }))).toBe('together');
    expect(ids(ctx({ trip: 9, met: met({ swan: 'wish', swan_empty: 'look' }) }))).not.toContain('hal');
  });
  it('Vetch turns one of them round, or rides with them; not on the trip you met', () => {
    expect(vetchInRaid(met({ vetch: 'draw' }), 1)).toBeNull();
    expect(vetchInRaid(met({ vetch: 'draw' }), 2)).toBe('friend');
    expect(vetchInRaid(met({ vetch: 'sell' }), 2)).toBe('sold');
    expect(vetchInRaid({}, 9)).toBeNull();
  });
  it('Osric tows you in, or drives on until you have made it up to him', () => {
    expect(osricAtSinking(met({ osric: 'give' }))).toBe('tows');
    expect(osricAtSinking(met({ osric: 'radio' }))).toBe('passes');
    expect(osricAtSinking(met({ osric: 'radio', osric_toll: 'sorry' }))).toBeNull();
    expect(osricAtSinking(met({ osric: 'no' }))).toBeNull();
    expect(bestOfHold([{ id: 'scrap_metal', n: 2 }, { id: 'pearl', n: 1 }])).toBe('pearl');
    expect(bestOfHold([])).toBeNull();
  });
});

describe('strangers: the save', () => {
  it('an older save has met nobody; a damaged record is dropped, a good one kept', () => {
    const { met: _, ...old } = freshSave() as any;
    expect(migrate(old).met).toEqual({});
    expect(migrate({ ...old, met: { swan: { c: 'fix', t: 3 }, nobody: { c: 'x', t: 1 }, osric: { t: 'soon' } } }).met).toEqual({ swan: { c: 'fix', t: 3 } });
  });
});
