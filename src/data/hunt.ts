// Captain Sunday (game/hunt.ts): when he comes, how a shot of his is dodged, and what he remembers. No three.js here.
//
// He is Rustfang's collector of names. You hear a church bell where there is no church, then you see one headlamp in the
// haze; and he turns up when you are on your way home with something, never on your way out. The first time is the way back
// from Turtle Atoll, on the First Voyage: he only wants a look at you. After that he wants the name off your stern.

import { cleanShipName } from './ship';

/** What the save remembers of him. */
export interface SundaySave {
  /** hunts so far */
  n: number;
  /** the trip of the last one (stats.trips) */
  trip: number;
  /** how it ended: you were too quick for him, he caught you, or you put his lamp out */
  last: 'none' | 'away' | 'caught' | 'beaten';
  /** his iron, still in your transom */
  iron: boolean;
  /** the name-board he has off you, on his rack */
  name: string | null;
  /** nothing on your own stern since */
  bare: boolean;
}
export const freshSunday = (): SundaySave => ({ n: 0, trip: 0, last: 'none', iron: false, name: null, bare: false });
export function cleanSunday(raw: any): SundaySave {
  const o = freshSunday();
  if (!raw || typeof raw !== 'object') return o;
  return {
    n: Number.isFinite(raw.n) ? Math.max(0, Math.floor(raw.n)) : 0,
    trip: Number.isFinite(raw.trip) ? raw.trip : 0,
    last: ['away', 'caught', 'beaten'].includes(raw.last) ? raw.last : 'none',
    iron: raw.iron === true,
    name: cleanShipName(raw.name) || null,
    bare: raw.bare === true,
  };
}

export const HUNT = {
  /** he won't come any nearer to the harbour lamp than this (m from the pier end); the first time he cuts it fine */
  lamp: 48,
  brink: 37,
  /** the first time he has things to show you before he lets you go (beats) */
  least: 4,
  /** and he gets bored (s) */
  time: 80,
  /** the red line follows you; then it stays where it is; then the iron is on its way (s) */
  aim: 1.7,
  lock: 0.8,
  fly: 0.42,
  /** Ines at the rail makes his gunner nervous */
  slow: 1.4,
  /** how far round you have to have turned since the line locked (rad) */
  turn: 0.4,
  /** hooked: how much turning it takes to part the chain (rad), and how long it holds if you don't (s) */
  part: 0.85,
  hold: 4.5,
  /** hooks you didn't part before he has you */
  has: 2,
  /** harpoons to put his lamp out */
  hp: 3,
  /** trips between one hunt and the next */
  every: 3,
  /** he looks for you this far from home (m) */
  near: 170,
  far: 520,
  damage: { iron: 5, hold: 4, ram: 6 },
} as const;

export interface HuntContext {
  quest: string;
  /** on the way back from Turtle, before she is home */
  voyageHome: boolean;
  trips: number;
  daily: boolean;
  /** anything aboard worth following */
  laden: boolean;
  /** m to the pier at Driftholm, and rad between her bow and it */
  home: number;
  off: number;
  /** how fast she is going: a quick boat has to be met further out */
  speed: number;
  /** nobody else has any business with you just now */
  quiet: boolean;
  /** seconds before the squall (null: no squall clock) */
  squall: number | null;
}

/** Is he out there? `'first'`: the first time anybody meets him. */
export function huntDue(s: SundaySave, c: HuntContext): 'first' | 'again' | null {
  if (c.daily) return null;
  if (c.voyageHome) return s.n === 0 && c.home > 100 ? 'first' : null;
  if (c.quest !== 'free' || !c.quiet || !c.laden) return null;
  if (c.home < HUNT.near + c.speed * 9 || c.home > HUNT.far || c.off > 1) return null;
  if (c.squall !== null && c.squall < 60) return null;
  if (s.n === 0) return 'first';
  return c.trips - s.trip >= HUNT.every ? 'again' : null;
}

/** Nearest distance from a point to the line the iron flies along (m). */
export function offLine(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / l));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
/** Did she get out of its way? Turned hard enough since it locked, or simply not there any more. */
export const dodged = (turned: number, miss: number, beam: number) => Math.abs(turned) >= HUNT.turn || miss > beam + 1.1;

/** What a hit takes: he wants the name, not a wreck. He never sinks anybody (nor even comes near it, the first time). */
export const bite = (n: number, hull: number, hullMax: number, first: boolean) => Math.max(0, Math.min(n, hull - hullMax * (first ? 0.4 : 0.15)));

export type Beat = 'astern' | 'abreast' | 'ram' | 'ahead';
/** What he does next: from behind first, so you know about him; then alongside, for a look at you; then he plays. */
const FIRST: Beat[] = ['astern', 'abreast', 'ahead', 'ram'], AGAIN: Beat[] = ['abreast', 'ram', 'astern', 'ahead'];
export const beatAt = (i: number, first: boolean): Beat => {
  const l = first ? FIRST : AGAIN;
  return i < l.length ? l[i] : (['abreast', 'ram', 'ahead', 'astern'] as const)[(i - l.length) % 4];
};

/** His card, once he has had a look at you. `name`: hers, if she has one yet. */
export function sundayCard(name: string) {
  const her = name ? `<b>${name.toUpperCase()}</b>. Oh, that's very good. That's got a ring to it.` : `And nothing on her stern! No name at all. That won't do, Captain. You must give her a <i>name</i>. I'd so hate to have come out for nothing.`;
  return {
    kicker: 'Captain Sunday · Rustfang',
    title: name ? 'He reads your stern' : 'He looks for a name',
    text: `“${her} I've forty-one on the rack, and room for one more.<br><br>Not today. It's no fun when they're tired. Do give Wren my love.”`,
  };
}
