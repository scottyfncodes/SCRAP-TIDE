// Persistent player state. Saved to localStorage with schema versioning + backup slot.
import { cleanSunday, freshSunday, type SundaySave } from '../data/hunt';
import { STRANGER_MAP, type Met } from '../data/strangers';
import type { Bought } from '../data/market';
import type { Edition } from './edition';
import { earnedHonours } from '../data/achievements';
import { CATALOG_ITEMS, ITEM_MAP, item, type Category } from '../data/items';
import { VESSELS, UPGRADE_MAP, BASE_FUEL, cleanShipName, type UpgradeDef, type VesselId, type Cost } from '../data/ship';
import { CREW_MAP, type CrewRole } from '../data/crew';
import { GOALS } from '../data/progress';
import { MILESTONES, FIRST_VOYAGE, liveStep, type QuestStepId } from '../data/progress';
import { WORLD } from '../data/world';
import { seaAdvance } from './seaClock';
import type { ExperimentId } from './experiments';
import { setBonuses } from '../data/loot';
import { dealBoard, type Job } from '../game/dockJobs';

const KEY = 'tidebreakers.save.v1';
const BACKUP_KEY = 'tidebreakers.save.v1.bak';
/** the voyage that was on this device before a save code replaced it (the $10 pass, Phase 2): one tap undoes a restore */
export const PREIMPORT_KEY = 'tidebreakers.save.v1.preimport';
/**
 * The full game, bought on this device: kept apart from the voyage, so a New Voyage, a restored save code or an undo
 * never takes a purchase back (the voyage's own `edition` is only the demo marker of saves).
 */
export const OWNED_KEY = 'tidebreakers.owned.v1';
function readOwned(): boolean {
  try {
    return !!localStorage.getItem(OWNED_KEY);
  } catch {
    return false;
  }
}
export const SAVE_VERSION = 10;

export interface Stack {
  id: string;
  n: number;
}

export interface Discovery {
  first: number; // timestamp
  where: string;
  count: number; // total ever found
}

export interface SaveData {
  version: number;
  created: number;
  updated: number;
  gold: number;
  cargo: Stack[];
  vault: Stack[];
  discoveries: Record<string, Discovery>;
  fragments: string[];
  mapsRead: string[];
  mapsCompleted: string[];
  activeMap: string | null;
  cachesFound: string[];
  findsOpened: string[];
  islandsVisited: string[];
  regionsSeen: string[];
  vessel: VesselId;
  vesselsOwned: VesselId[];
  upgrades: string[];
  cosmetics: string[];
  equipped: { paint: string; sail: string; flag: string };
  trophies: (string | null)[];
  milestones: string[];
  quest: QuestStepId;
  chestsOpened: number;
  flags: string[];
  stats: { goldEarned: number; digs: number; distance: number; trips: number; playSec: number };
  ship: { x: number; z: number; heading: number; anchored: boolean; docked: boolean; dockedAt: string };
  settings: { sfx: number; music: number; haptics: boolean; calm: boolean; /** Old Wren's radio guide (voice + captions) */ narration: boolean; /** the music tape playing: 'auto' follows the sea */ tape: string };
  // v2: the drowned world
  fuel: number;
  hull: number;
  crew: string[];
  hauls: number;
  salvaged: Record<string, number>; // site id -> sea-clock time of the last haul (see seaClock.ts)
  seaClock: number; // ms; respawn timers run on it (starts at the wall time, so older Date.now() hauls still compare)
  seaWall: number; // device clock at the last sea-clock sync
  firstHauls: string[];
  castaways: string[];
  goal: number; // index into GOALS
  timeOfDay: number; // 0..1 (0.25 = sunrise, 0.5 = noon, 0.75 = sunset)
  raidersRepelled: number;
  settlementsVisited: string[];
  // v3: the living world (design bible Phase 1)
  pinned: string[]; // rumour ids pinned from Old Wren's board, in pin order
  followSide: boolean; // the waypoint follows the Captain's Log side lead instead of the main goal
  shipName: string; // what you called her ('' until named)
  renown: string; // the highest renown title announced so far (data/renown.ts)
  // v4: contracts, port standing and gardens (design bible PR 2.2)
  contracts: { active: { id: string; at: number; base: number }[]; done: string[] };
  standing: Partial<Record<'driftholm' | 'hollow' | 'helios', number>>;
  garden: Partial<Record<'driftholm' | 'hollow' | 'helios', number>>;
  bought: Bought; // taken off the traders' shelves since the last trip (data/market.ts)
  beats: string[]; // character arc beats seen (data/arcs.ts, PR 2.3)
  sunday: SundaySave; // Captain Sunday: how often he has been, and what he left or took (data/hunt.ts)
  met: Record<string, Met>; // strangers met at sea: what you chose, and on which trip (data/strangers.ts)
  // v6: push-your-luck trips (loop pass, game/trip.ts)
  trip: { on: boolean; t: number; hauls: number; startGold: number; marks?: { kind: string; x: number; z: number; id?: string }[] };
  loop: { banked: number; bestHold: number; tripsBanked: number; tripsLost: number; perfects: number };
  // v7: loot and progression (loop pass Phase 2)
  jobs: { board: Job[]; seed: number; serial: number; done: number };
  setsDone: string[]; // Salvage Log sets already announced
  tiers: { junk: number; common: number; rare: number; legendary: number }; // finds hauled, by tier
  // v8: the Daily Tide (loop pass Phase 3)
  daily: { last: string | null; streak: number; best: Record<string, number>; runs: number; active: string | null; perfects: number; legendary: number };
  // the $10 pass, Phase 2: when the player last copied or downloaded a save code (0: never)
  backupAt: number;
  // the $10 pass, Phase 3: honours earned from the Salvage Log (data/achievements.ts), in the order earned
  honours: string[];
  // the $10 pass, Phase 4: the free Drift demo or the full game (state/edition.ts); saves from before the demo are 'full'
  edition: Edition;
}

export function freshSave(): SaveData {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    created: now,
    updated: now,
    gold: 15,
    cargo: [],
    vault: [],
    discoveries: {},
    fragments: [],
    mapsRead: [],
    mapsCompleted: [],
    activeMap: null,
    cachesFound: [],
    findsOpened: [],
    islandsVisited: ['harbor'],
    regionsSeen: ['shallows'],
    vessel: 'dinghy',
    vesselsOwned: ['dinghy'],
    upgrades: [],
    cosmetics: ['paint_driftwood', 'sail_plain', 'flag_none'],
    equipped: { paint: 'paint_driftwood', sail: 'sail_plain', flag: 'flag_none' },
    trophies: [null, null, null, null],
    milestones: [],
    quest: FIRST_VOYAGE[0].id,
    chestsOpened: 0,
    flags: [],
    stats: { goldEarned: 0, digs: 0, distance: 0, trips: 0, playSec: 0 },
    ship: { x: WORLD.spawn.x, z: WORLD.spawn.z, heading: WORLD.spawn.heading, anchored: false, docked: true, dockedAt: 'driftholm' },
    settings: { sfx: 0.8, music: 0.5, haptics: true, calm: prefersReducedMotion(), narration: true, tape: 'auto' },
    fuel: 30,
    hull: 60,
    crew: [],
    hauls: 0,
    salvaged: {},
    seaClock: now,
    seaWall: now,
    firstHauls: [],
    castaways: [],
    goal: 0,
    timeOfDay: 0.33,
    raidersRepelled: 0,
    settlementsVisited: ['driftholm'],
    pinned: [],
    followSide: false,
    shipName: '',
    renown: 'drifter',
    contracts: { active: [], done: [] },
    standing: {},
    garden: {},
    bought: { trip: 0, n: {} },
    beats: [],
    sunday: freshSunday(),
    met: {},
    trip: { on: false, t: 0, hauls: 0, startGold: 0, marks: [] },
    loop: { banked: 0, bestHold: 0, tripsBanked: 0, tripsLost: 0, perfects: 0 },
    jobs: freshJobs(now),
    setsDone: [],
    tiers: { junk: 0, common: 0, rare: 0, legendary: 0 },
    daily: { last: null, streak: 0, best: {}, runs: 0, active: null, perfects: 0, legendary: 0 },
    backupAt: 0,
    honours: [],
    edition: 'demo',
  };
}

/** A new dock board: three jobs dealt from a seed. */
export function freshJobs(seedFrom: number) {
  const seed = (seedFrom % 100000) + 1;
  return { board: dealBoard(seed, 0, 0, ['harpoon', 'fish']), seed, serial: 3, done: 0 };
}

/** Any save, of any version, brought up to this one (exported for save codes: a restored code goes through it too). */
export function migrate(raw: any): SaveData {
  const base = freshSave();
  if (!raw || typeof raw !== 'object') return base;
  // Shallow-merge so new fields added in later versions get defaults.
  const merged: SaveData = { ...base, ...raw };
  merged.equipped = { ...base.equipped, ...(raw.equipped || {}) };
  merged.ship = { ...base.ship, ...(raw.ship || {}) };
  merged.stats = { ...base.stats, ...(raw.stats || {}) };
  // a voyage begun before the demo existed keeps the whole sea (grandfathered)
  merged.edition = raw.edition === 'demo' || raw.edition === 'full' ? raw.edition : 'full';
  merged.settings = { ...base.settings, ...(raw.settings || {}) };
  merged.cargo = (merged.cargo || []).filter((s) => ITEM_MAP[s.id]);
  merged.vault = (merged.vault || []).filter((s) => ITEM_MAP[s.id]);
  while (merged.trophies.length < 4) merged.trophies.push(null);
  merged.crew = (merged.crew || []).filter((c) => CREW_MAP[c]);
  merged.salvaged = { ...(raw.salvaged || {}) };
  if (!VESSELS[merged.vessel]) merged.vessel = 'dinghy';
  merged.vesselsOwned = (merged.vesselsOwned || ['dinghy']).filter((v) => VESSELS[v]);
  merged.upgrades = (merged.upgrades || []).filter((u) => UPGRADE_MAP[u]);
  if (raw.hull === undefined) merged.hull = VESSELS[merged.vessel].hull;
  merged.pinned = Array.isArray(raw.pinned) ? raw.pinned.filter((x: unknown) => typeof x === 'string') : [];
  merged.followSide = raw.followSide === true;
  merged.contracts = {
    active: (raw.contracts?.active ?? []).filter((a: any) => a && typeof a.id === 'string'),
    done: (raw.contracts?.done ?? []).filter((x: unknown) => typeof x === 'string'),
  };
  merged.standing = { ...(raw.standing ?? {}) };
  merged.garden = { ...(raw.garden ?? {}) };
  merged.bought = Number.isFinite(raw.bought?.trip) && raw.bought.n && typeof raw.bought.n === 'object' ? { trip: raw.bought.trip, n: { ...raw.bought.n } } : base.bought;
  merged.beats = Array.isArray(raw.beats) ? raw.beats.filter((x: unknown) => typeof x === 'string') : [];
  merged.sunday = cleanSunday(raw.sunday);
  merged.met = Object.fromEntries(Object.entries(raw.met ?? {}).filter(([id, m]: [string, any]) => STRANGER_MAP[id] && typeof m?.c === 'string' && Number.isFinite(m.t))) as SaveData['met'];
  // v6: trips. An older save is mid-voyage with no trip clock: it starts fresh (on, at zero) if she is at sea.
  const t = raw.trip ?? {};
  merged.trip = {
    on: typeof t.on === 'boolean' ? t.on : !(raw.ship?.docked ?? true),
    t: Number.isFinite(t.t) ? Math.max(0, t.t) : 0,
    hauls: Number.isFinite(t.hauls) ? t.hauls : 0,
    startGold: Number.isFinite(t.startGold) ? t.startGold : merged.gold,
    // v9: balloon marks of the trip in progress (loop pass Phase 4)
    marks: Array.isArray(t.marks) ? t.marks.filter((m: any) => m && typeof m.kind === 'string' && Number.isFinite(m.x) && Number.isFinite(m.z)) : [],
  };
  merged.loop = { ...base.loop, ...(raw.loop ?? {}) };
  // v7: the dock board, Salvage Log sets and tier counts. Sets an older save already completed are announced quietly
  // (marked done) so a returning captain is not buried in cards.
  const j = raw.jobs;
  merged.jobs = j && Array.isArray(j.board) && j.board.length === 3 && Number.isFinite(j.seed) ? { board: j.board, seed: j.seed, serial: j.serial | 0, done: j.done | 0 } : base.jobs;
  merged.tiers = { ...base.tiers, ...(raw.tiers ?? {}) };
  const dl = raw.daily ?? {};
  merged.daily = {
    last: typeof dl.last === 'string' ? dl.last : null,
    streak: Number.isFinite(dl.streak) ? dl.streak : 0,
    best: dl.best && typeof dl.best === 'object' ? { ...dl.best } : {},
    runs: Number.isFinite(dl.runs) ? dl.runs : 0,
    active: typeof dl.active === 'string' ? dl.active : null,
    perfects: dl.perfects | 0,
    legendary: dl.legendary | 0,
  };
  merged.setsDone = Array.isArray(raw.setsDone) ? raw.setsDone.filter((x: unknown) => typeof x === 'string') : [];
  merged.shipName = cleanShipName(raw.shipName);
  merged.quest = liveStep(merged.quest); // the First Voyage was shortened: retired steps continue from their successor
  // v5 put the Salt Barge into the Captain's Log before the Ironwake: older saves past that point move up one
  // (one back from where it stands now: v10's goal, below, went in ahead of it)
  if ((raw.version ?? 1) < 5 && (raw.goal | 0) >= GOALS.findIndex((g) => g.id === 'g_brig') - 1) merged.goal = (raw.goal | 0) + 1;
  // v10 put a call at Rooftop Hollow before the Trimaran: the same again
  if ((raw.version ?? 1) < 10 && (merged.goal | 0) >= GOALS.findIndex((g) => g.id === 'g_hollow')) merged.goal = (merged.goal | 0) + 1;
  merged.goal = Math.max(0, Math.min(GOALS.length - 1, merged.goal | 0));
  if (!Number.isFinite(merged.seaClock)) merged.seaClock = base.seaClock;
  if (!Number.isFinite(merged.seaWall)) merged.seaWall = base.seaWall;
  merged.version = SAVE_VERSION;
  return merged;
}

type Listener = () => void;

export class Store {
  data: SaveData;
  private listeners = new Set<Listener>();
  private saveTimer = 0;
  /**
   * Set once a restore or an undo has written another voyage to this device: the page reloads into it a moment later,
   * and until then this store's voyage (the one being replaced) must not be saved over it. Without this the debounced
   * save and the game's pagehide save wrote the old voyage's boat position into a restored one, and put the restored
   * voyage straight back over the one an undo had just returned.
   */
  private handedOff = false;
  lastSaved = 0;
  storageOk = true;
  isNew = false;

  /**
   * Set by a `?ship=` preview link: this visit starts in that vessel without unlocking it, on an in-memory copy of
   * the save. A preview store never writes to (or clears) localStorage, so the real saved game is untouched.
   */
  readonly preview: VesselId | null;

  /** Upgrades a `upgrades=` preview link fitted for this visit (null outside such a preview). */
  readonly previewUpgrades: string[] | null;

  /** Phase 3 experiments this visit turned on with `?exp=` (src/state/experiments.ts). Empty in normal play. */
  readonly experiments: ExperimentId[];

  /**
   * A sandbox visit (a `?ship=` preview or any `?exp=` experiment) runs on an in-memory copy of the save and never
   * writes to, or clears, localStorage: the real saved game is untouched whatever happens in it.
   */
  readonly sandbox: boolean;

  /** A developer measurement visit (`?dev=measure`, src/state/dev.ts): a sandbox visit too. Null in normal play. */
  readonly dev: string | null;

  /** performance.now() at the last sea-clock sync in this session (null before the first). */
  private perfAt: number | null = null;

  constructor(opts: { preview?: VesselId | null; upgrades?: string[] | null; experiments?: ExperimentId[]; fresh?: boolean; dev?: string | null; castCrew?: string[] | null } = {}) {
    this.experiments = opts.experiments ?? [];
    this.castCrew = opts.castCrew ?? null;
    this.dev = opts.dev ?? null;
    this.data = this.load();
    // `&fresh=1` on an experiment or measurement link: a brand-new game, held in memory only
    if ((this.experiments.length || this.dev) && opts.fresh) {
      this.data = freshSave();
      this.isNew = true;
    }
    this.seaNow(); // credit the time away since the last save (capped)
    this.previewUpgrades = opts.upgrades?.length ? opts.upgrades : null;
    // an upgrades-only link previews the save's own boat
    this.preview = opts.preview ?? (this.previewUpgrades ? this.data.vessel : null);
    if (this.preview) this.applyPreview(this.data);
    this.sandbox = !!this.preview || this.experiments.length > 0 || !!this.dev;
  }

  /** The whole sea is open: a full (or grandfathered) voyage, or any preview/experiment visit. */
  get full() {
    return this.sandbox || this.owned || this.data.edition === 'full';
  }
  /** This device has bought the full game (OWNED_KEY). */
  private owned = readOwned();
  /** The purchase went through: open the whole sea, and keep it, on this device and in the voyage (saved at once). */
  unlockFull(via = 'purchase') {
    this.owned = true;
    try {
      localStorage.setItem(OWNED_KEY, JSON.stringify({ via, at: Date.now() }));
    } catch {
      /* private mode: the voyage below still carries it */
    }
    this.data.edition = 'full';
    this.saveNow();
    this.emit();
  }

  /** Is this Phase 3 experiment on for this visit? (Always false in normal play.) */
  exp(id: ExperimentId) {
    return this.experiments.includes(id);
  }

  /** `?cast=` with a `?ship=` preview: who to put aboard (state/preview.ts). */
  private readonly castCrew: string[] | null;

  /** Fit the preview's vessel and upgrades to (an in-memory copy of) the save. */
  private applyPreview(d: SaveData) {
    const hullFrac = Math.min(1, d.hull / this.stats.hullMax);
    const fuelFrac = Math.min(1, d.fuel / this.stats.fuelCap);
    d.vessel = this.preview!;
    if (!d.vesselsOwned.includes(d.vessel)) d.vesselsOwned.push(d.vessel);
    if (this.previewUpgrades) for (const id of this.previewUpgrades) if (!d.upgrades.includes(id)) d.upgrades.push(id);
    if (this.castCrew) d.crew = this.castCrew.slice(0, Math.max(1, this.stats.berths)); // the in-memory copy only
    d.hull = Math.round(hullFrac * this.stats.hullMax); // same condition, the new boat's scale
    d.fuel = Math.round(fuelFrac * this.stats.fuelCap);
  }

  private load(): SaveData {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        this.isNew = true;
        return freshSave();
      }
      return migrate(JSON.parse(raw));
    } catch (e) {
      console.warn('Save corrupt, trying backup', e);
      try {
        const bak = localStorage.getItem(BACKUP_KEY);
        if (bak) return migrate(JSON.parse(bak));
      } catch {
        /* fall through */
      }
      this.storageOk = false;
      this.isNew = true;
      return freshSave();
    }
  }

  /** The sea clock now (ms): what salvage respawn timers run on. */
  seaNow(): number {
    const d = this.data;
    const wall = Date.now();
    const perf = typeof performance !== 'undefined' ? performance.now() : wall;
    d.seaClock += seaAdvance(this.perfAt === null ? 0 : perf - this.perfAt, wall - d.seaWall, this.perfAt !== null);
    d.seaWall = wall;
    this.perfAt = perf;
    return d.seaClock;
  }

  saveNow() {
    if (this.handedOff) return;
    this.seaNow();
    this.data.updated = Date.now();
    if (this.sandbox) return; // preview and experiment visits are never saved
    try {
      const prev = localStorage.getItem(KEY);
      if (prev) localStorage.setItem(BACKUP_KEY, prev);
      localStorage.setItem(KEY, JSON.stringify(this.data));
      this.lastSaved = Date.now();
      this.storageOk = true;
    } catch (e) {
      this.storageOk = false;
      console.warn('Save failed', e);
    }
  }

  /** Debounced save + notify listeners. Call after every meaningful change. */
  commit() {
    this.emit();
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.saveNow(), 400);
  }

  reset() {
    if (this.sandbox) {
      // in a preview or experiment, "new game" only restarts this visit; the real save stays as it is
      this.data = freshSave();
      if (this.preview) this.applyPreview(this.data);
      this.data.hull = this.stats.hullMax;
      this.isNew = true;
      this.emit();
      return;
    }
    try {
      // never wiped outright: the voyage you erase waits in its own slot until it is restored or replaced
      const cur = localStorage.getItem(KEY);
      if (cur) localStorage.setItem(PREIMPORT_KEY, cur);
      localStorage.removeItem(KEY);
      localStorage.removeItem(BACKUP_KEY);
    } catch {
      /* ignore */
    }
    this.data = freshSave();
    this.isNew = true;
    this.saveNow();
    this.emit();
  }

  /**
   * Replace this device's voyage with one from a save code (already checked by saveCode.invalidSave). Nothing is wiped:
   * the voyage it replaces is kept in its own slot, and `undoImport` puts it back. The caller reloads the page.
   */
  importSave(raw: unknown): boolean {
    if (this.sandbox) return false;
    try {
      const cur = localStorage.getItem(KEY);
      if (cur) localStorage.setItem(PREIMPORT_KEY, cur);
      const next = migrate(raw);
      next.updated = Date.now();
      next.backupAt = Date.now(); // the player holds the code they just restored from
      if (cur) localStorage.setItem(BACKUP_KEY, cur);
      localStorage.setItem(KEY, JSON.stringify(next));
      this.data = next;
      this.handOff();
      return true;
    } catch (e) {
      console.warn('Import failed', e);
      return false;
    }
  }
  /** Another voyage now owns this device's save: stop saving this one (a pending debounced save included). */
  private handOff() {
    this.handedOff = true;
    clearTimeout(this.saveTimer);
  }
  /** Is there a voyage a restore replaced, to put back? */
  get canUndoImport() {
    try {
      return !this.sandbox && !!localStorage.getItem(PREIMPORT_KEY);
    } catch {
      return false;
    }
  }
  /** Put back the voyage the last restore replaced (and keep the restored one as the backup). */
  undoImport(): boolean {
    if (this.sandbox) return false;
    try {
      const prev = localStorage.getItem(PREIMPORT_KEY);
      if (!prev) return false;
      const cur = localStorage.getItem(KEY);
      if (cur) localStorage.setItem(BACKUP_KEY, cur);
      localStorage.setItem(KEY, prev);
      localStorage.removeItem(PREIMPORT_KEY);
      this.handOff();
      return true;
    } catch {
      return false;
    }
  }

  on(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit() {
    this.listeners.forEach((f) => f());
  }

  // ── Derived ship stats ──
  get vesselDef() {
    return VESSELS[this.data.vessel];
  }
  has(upgradeId: string) {
    return this.data.upgrades.includes(upgradeId);
  }
  bestInSlot(slot: UpgradeDef['slot']): UpgradeDef | null {
    let best: UpgradeDef | null = null;
    for (const id of this.data.upgrades) {
      const u = UPGRADE_MAP[id];
      if (u && u.slot === slot && (!best || u.tier > best.tier)) best = u;
    }
    return best;
  }
  hasRole(role: CrewRole) {
    return this.data.crew.some((c) => CREW_MAP[c]?.role === role);
  }
  get stats() {
    const v = this.vesselDef;
    const b = (slot: UpgradeDef['slot']) => this.bestInSlot(slot)?.effects ?? {};
    const sail = b('sail'), storage = b('storage'), steer = b('steering'), eng = b('engine'), hull = b('hull'), nav = b('navigation');
    const power = b('power'), tank = b('tank');
    const crewNav = this.hasRole('navigator') ? 1.1 : 1;
    const sets = this.setBonus;
    return {
      speed: v.speed * (sail.speedMul ?? 1) * crewNav,
      turn: v.turn * (steer.turnMul ?? 1),
      cargo: v.cargo + (storage.cargo ?? 0) + sets.cargo,
      reef: !!hull.reef || this.data.vessel !== 'dinghy',
      compass: !!nav.compass,
      crossSwell: v.crossSwell,
      crossStorm: v.crossStorm,
      trophySlots: v.trophySlots,
      engine: eng.engine ?? 0,
      fuelUse: (eng.fuelUse ?? 0) * (this.hasRole('mechanic') ? (this.data.flags.includes('juno_diesel') ? 0.55 : 0.65) : 1),
      fuelCap: BASE_FUEL + (tank.fuelCap ?? 0),
      hullMax: v.hull + (hull.hull ?? 0) + sets.hull,
      armor: hull.armor ?? 0,
      salvage: b('salvage').salvage ?? 0,
      harpoon: (b('defense').harpoon ?? 0) * (this.data.vessel === 'brig' ? 1.3 : 1), // the brig's broadside mounts
      radar: nav.radar ?? 0,
      berths: v.berths + (b('quarters').berths ?? 0),
      light: b('lighting').light ?? 0,
      fishing: b('fishing').fishing ?? 0,
      solar: power.solar ?? 0,
      // loop pass Phase 2: what each upgrade changes in play (see data/ship.ts PLAY_EFFECT)
      tripBonus: sets.trip,
      sellMul: 1 + sets.sell / 100,
      windowAdd: sets.window,
      perfectAdd: sets.perfect,
      cranePulls: b('salvage').salvage ? 2 : 3, // the crane lifts in two pulls instead of three
      harpoonReach: b('defense').harpoon ? 18 : 0, // salvage sites and wrecks reached from further out
      shield: hull.armor ? 1 : 0, // armour plating shrugs off one big hit a trip (a ram, a rogue wave)
      nightOk: !!b('lighting').light, // night trips at the normal clock; without lights the dark eats it faster
    };
  }
  /** Permanent bonuses from completed Salvage Log sets. */
  get setBonus() {
    return setBonuses((id) => !!this.data.discoveries[id]);
  }
  get goal() {
    return GOALS[this.data.goal];
  }
  /** Advance the Captain's Log if the current goal matches. Returns the reward, or 0. */
  completeGoal(id: string): number {
    const g = GOALS[this.data.goal];
    if (!g || g.id !== id || this.data.goal >= GOALS.length - 1) return 0;
    this.data.goal++;
    this.data.gold += g.reward;
    this.data.stats.goldEarned += g.reward;
    return g.reward;
  }

  // ── Cargo ──
  slotsUsed(stacks = this.data.cargo) {
    let n = 0;
    for (const s of stacks) n += Math.ceil(s.n / item(s.id).stack);
    return n;
  }
  /** How many of `id` can fit into cargo right now. */
  room(id: string) {
    const def = item(id);
    const cap = this.stats.cargo;
    const st = this.data.cargo.find((s) => s.id === id);
    const used = this.slotsUsed();
    const free = cap - used;
    const partial = st ? (Math.ceil(st.n / def.stack) * def.stack - st.n) : 0;
    return Math.max(0, partial + free * def.stack);
  }
  addCargo(id: string, n: number): number {
    const fit = Math.min(n, this.room(id));
    if (fit <= 0) return 0;
    const st = this.data.cargo.find((s) => s.id === id);
    if (st) st.n += fit;
    else this.data.cargo.push({ id, n: fit });
    return fit;
  }
  removeFrom(list: Stack[], id: string, n: number) {
    const st = list.find((s) => s.id === id);
    if (!st) return 0;
    const take = Math.min(n, st.n);
    st.n -= take;
    if (st.n <= 0) list.splice(list.indexOf(st), 1);
    return take;
  }
  addTo(list: Stack[], id: string, n: number) {
    const st = list.find((s) => s.id === id);
    if (st) st.n += n;
    else list.push({ id, n });
  }
  countOwned(id: string) {
    const a = this.data.cargo.find((s) => s.id === id)?.n ?? 0;
    const b = this.data.vault.find((s) => s.id === id)?.n ?? 0;
    return a + b;
  }
  /** Home at Driftholm, by docking or by a tow after a swamping: with the Summit chart aboard or in the vault,
   * Wren has seen it. */
  arriveHome() {
    if (this.countOwned('summit_chart') > 0 && !this.data.flags.includes('summit_home')) this.data.flags.push('summit_home');
  }
  /** Remove from vault first then cargo. */
  consume(id: string, n: number) {
    let left = n;
    left -= this.removeFrom(this.data.vault, id, left);
    if (left > 0) left -= this.removeFrom(this.data.cargo, id, left);
    return n - left;
  }
  /** What an upgrade costs you: Marlo's welcome price (PR 2.1, the first-voyage starter part) halves the gold. */
  upgradeCost(id: string, port?: string | null): Cost {
    const u = UPGRADE_MAP[id];
    if (!u) return { gold: Infinity };
    let gold = this.data.flags.includes(`welcome_${id}`) ? Math.ceil(u.cost.gold / 2) : u.cost.gold;
    if (id === 'engine_twin' && this.data.flags.includes('twin_at_cost')) gold = Math.ceil(gold / 2); // Vik's confession: at cost
    if (port) gold = Math.round(gold * this.portDiscount(port)); // standing with the port that fits it
    return { ...u.cost, gold };
  }
  /** Price multiplier at a port for parts, fuel and repairs, from your standing there (data/contracts.ts). */
  portDiscount(port: string) {
    const n = this.data.standing[port as 'driftholm'] ?? 0;
    let m = n >= 9 ? 0.8 : n >= 5 ? 0.9 : 1;
    // Dace's ledger (PR 2.4): kept secret, he owes you for life; read out, the rig pays more for its own defence
    if (port === 'helios' && this.data.flags.includes('ledger_secret')) m *= 0.85;
    if (port === 'helios' && this.data.flags.includes('ledger_confront')) m *= 1.1;
    return m;
  }
  canAfford(c: Cost) {
    if (this.data.gold < c.gold) return false;
    for (const m of c.mats ?? []) if (this.countOwned(m.id) < m.n) return false;
    return true;
  }
  pay(c: Cost) {
    this.data.gold -= c.gold;
    for (const m of c.mats ?? []) this.consume(m.id, m.n);
  }
  /** Swamped: the hold goes over the side, except one-of-a-kind story finds. Gold, vault and upgrades are untouched. */
  loseHold(keep: (id: string) => boolean) {
    const lost: Stack[] = [];
    this.data.cargo = this.data.cargo.filter((s) => {
      if (keep(s.id)) return true;
      lost.push({ id: s.id, n: s.n });
      return false;
    });
    return lost;
  }
  unloadToVault() {
    let n = 0;
    for (const s of this.data.cargo) {
      this.addTo(this.data.vault, s.id, s.n);
      n += s.n;
    }
    this.data.cargo = [];
    return n;
  }

  // ── Discoveries ──
  /** Returns true if this is a brand-new catalog entry. */
  discover(id: string, where: string, n = 1): boolean {
    const d = this.data.discoveries[id];
    if (d) {
      d.count += n;
      return false;
    }
    this.data.discoveries[id] = { first: Date.now(), where, count: n };
    return true;
  }
  categoryCount(cat: Category) {
    return CATALOG_ITEMS.filter((i) => i.category === cat && this.data.discoveries[i.id]).length;
  }
  get discoveryCount() {
    return CATALOG_ITEMS.filter((i) => this.data.discoveries[i.id]).length;
  }

  /** Honours newly earned from the Salvage Log (recorded here; the caller announces them). */
  checkHonours(): string[] {
    const fresh = earnedHonours((id) => !!this.data.discoveries[id]).filter((id) => !this.data.honours.includes(id));
    this.data.honours.push(...fresh);
    return fresh;
  }

  /** Check milestones; returns newly completed ones (and applies rewards). */
  checkMilestones() {
    const done = [];
    for (const m of MILESTONES) {
      if (this.data.milestones.includes(m.id)) continue;
      const c = m.cond;
      let ok = false;
      if (c.kind === 'category') ok = this.categoryCount(c.category) >= c.n;
      else if (c.kind === 'chests') ok = this.data.chestsOpened >= c.n;
      else if (c.kind === 'discoveries') ok = this.discoveryCount >= c.n;
      else if (c.kind === 'hauls') ok = this.data.hauls >= c.n;
      else if (c.kind === 'flag') ok = this.data.flags.includes(c.flag);
      if (ok) {
        this.data.milestones.push(m.id);
        if (m.reward.gold) {
          this.data.gold += m.reward.gold;
          this.data.stats.goldEarned += m.reward.gold;
        }
        if (m.reward.cosmetic && !this.data.cosmetics.includes(m.reward.cosmetic)) this.data.cosmetics.push(m.reward.cosmetic);
        done.push(m);
      }
    }
    return done;
  }

  questIndex() {
    return FIRST_VOYAGE.findIndex((q) => q.id === this.data.quest);
  }
  advanceQuest(from: QuestStepId) {
    if (this.data.quest !== from) return false;
    const i = this.questIndex();
    if (i < FIRST_VOYAGE.length - 1) this.data.quest = FIRST_VOYAGE[i + 1].id;
    return true;
  }
}

/** The device asks for less motion (iOS: Settings → Accessibility → Motion → Reduce Motion). */
function prefersReducedMotion(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
