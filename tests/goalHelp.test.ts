import { describe, expect, it } from 'vitest';
import { goalNeeds, goalProgressText, goalTarget, missingMats, spares } from '../src/game/goalHelp';
import { SALVAGE_SITES } from '../src/data/world';
import { GOALS } from '../src/data/progress';
import { CONTRACTS } from '../src/data/contracts';

const store = (gold: number, owned: Record<string, number>) => ({ data: { gold }, countOwned: (id: string) => owned[id] ?? 0 });
const HOME = { x: 5.5, z: 200 };
const all = () => true;

describe('Captain’s Log help for build goals', () => {
  it('lists the outboard’s cost against what the player owns', () => {
    const n = goalNeeds(store(60, { scrap_metal: 2 }), 'g_engine')!;
    expect(n.map((x) => [x.id, x.have, x.need])).toEqual([
      ['gold', 60, 90],
      ['scrap_metal', 2, 4],
      ['wire', 0, 2],
    ]);
    expect(goalProgressText(store(60, { scrap_metal: 2 }), 'g_engine')).toBe('Gold 60/90 · Scrap Metal 2/4 · Copper Wire 0/2');
  });

  it('ticks off what is done and says where to go when everything is aboard', () => {
    expect(goalProgressText(store(120, { scrap_metal: 5 }), 'g_engine')).toBe('✓ Gold 90/90 · ✓ Scrap Metal 4/4 · Copper Wire 0/2');
    expect(goalProgressText(store(90, { scrap_metal: 4, wire: 2 }), 'g_engine')).toMatch(/dock at Driftholm/);
  });

  it('is silent for goals that aren’t builds', () => {
    expect(goalNeeds(store(0, {}), 'g_salvage')).toBeNull();
    expect(goalProgressText(store(0, {}), 'g_crew')).toBeNull();
    expect(goalTarget(store(0, {}), 'g_helios', { x: 0, z: 0 }, HOME, all)).toBeNull();
  });

  it('points at the nearest site that drops a missing material, then home', () => {
    const t = goalTarget(store(0, { scrap_metal: 4 }), 'g_engine', { x: 6, z: 168 }, HOME, all)!;
    const site = SALVAGE_SITES.find((s) => s.id === t.site)!;
    expect(site.loot.some((l) => l.id === 'wire')).toBe(true);
    expect(t.site).toBe('sv_stump'); // the Sunken Tower is the closest wire source to Driftholm
    // only gold short: selling finds covers that, so go home
    expect(missingMats(store(10, { scrap_metal: 4, wire: 2 }), 'g_engine')).toEqual([]);
    expect(goalTarget(store(10, { scrap_metal: 4, wire: 2 }), 'g_engine', { x: 0, z: 0 }, HOME, all)).toEqual(HOME);
  });

  it('skips sites the boat can’t use right now', () => {
    const t = goalTarget(store(0, {}), 'g_engine', { x: 6, z: 168 }, HOME, (s) => s.id !== 'sv_stump');
    expect(t?.site).not.toBe('sv_stump');
  });

  it('when every material site is picked clean, points at the one that refills soonest instead of vanishing', () => {
    const none = () => false;
    const wait: Record<string, number> = { sv_stump: 200, sv_hollow_sub: 40 };
    const t = goalTarget(store(0, {}), 'g_engine', { x: 6, z: 168 }, HOME, none, (s) => wait[s.id] ?? Infinity);
    expect(t?.site).toBe('sv_hollow_sub');
    // minutes of nothing beside an empty wreck, and Pip has scrap on the shelf: go and buy it
    expect(goalTarget(store(0, {}), 'g_engine', { x: 90, z: 150 }, HOME, none, () => 300)).toEqual(HOME);
    // nobody sells wire, so that one is worth waiting for
    expect(goalTarget(store(0, { scrap_metal: 4 }), 'g_engine', { x: 6, z: 168 }, HOME, none, () => 300)?.site).toBeTruthy();
    // nothing will ever refill for this boat: a trader sells it, so go there; no marker if nobody does
    expect(goalTarget(store(0, {}), 'g_engine', { x: 6, z: 168 }, HOME, none, () => Infinity)).toEqual(HOME); // Pip has scrap
    expect(goalTarget(store(0, { scrap_metal: 4 }), 'g_engine', { x: 6, z: 168 }, HOME, none, () => Infinity)).toBeNull(); // nobody sells wire
    // a ready site still wins over any refilling one
    expect(goalTarget(store(0, { scrap_metal: 4 }), 'g_engine', { x: 6, z: 168 }, HOME, all, () => 0)?.site).toBe('sv_stump');
  });
});

describe('builds that need a port', () => {
  const need = Object.fromEntries(goalNeeds(store(0, {}), 'g_trimaran')!.map((n) => [n.id, n.need]));

  it('driftwood drops at no salvage site: the marker goes to the nearest port that sells it', () => {
    expect(SALVAGE_SITES.some((s) => s.loot.some((l) => l.id === 'driftwood'))).toBe(false);
    const short = store(1000, { ...need, driftwood: 0 });
    expect(goalTarget(short, 'g_trimaran', { x: 6, z: 168 }, HOME, all)).toEqual(HOME);
    const hollow = goalTarget(short, 'g_trimaran', { x: -220, z: -40 }, HOME, all)!;
    expect(Math.hypot(hollow.x + 228, hollow.z + 48)).toBeLessThan(40);
  });

  it('driving off a raider starts with a harpoon: what it takes and Vik’s yard, then their waters', () => {
    const turret = Object.fromEntries(goalNeeds(store(0, {}), 'g_raiders')!.map((n) => [n.id, n.need]));
    expect(goalProgressText(store(999, turret), 'g_raiders')).toMatch(/Rig Helios and see Vik/);
    const armed = { ...store(0, {}), data: { gold: 0, upgrades: ['harpoon_turret'] } };
    expect(goalNeeds(armed, 'g_raiders')).toBeNull();
    expect(goalTarget(armed, 'g_raiders', { x: 0, z: 0 }, HOME, all)).toBeNull(); // so the marker is the goal’s own
  });

  it('the Salt Barge is Vik’s work: a finished list sends you to Rig Helios, unless Juno can build her', () => {
    const barge = Object.fromEntries(goalNeeds(store(0, {}), 'g_brig')!.map((n) => [n.id, n.need]));
    const ready = store(9999, barge);
    expect(goalProgressText(ready, 'g_brig')).toMatch(/Rig Helios and see Vik/);
    expect(goalTarget(ready, 'g_brig', { x: 0, z: 0 }, HOME, all)).not.toEqual(HOME);
    const juno = { ...ready, data: { gold: 9999, flags: ['juno_diesel'] } };
    expect(goalProgressText(juno, 'g_brig')).toMatch(/Driftholm and see Marlo/);
    expect(goalTarget(juno, 'g_brig', { x: 0, z: 0 }, HOME, all)).toEqual(HOME);
  });
});

describe('selling the finds in one tap', () => {
  const save = (over: object) => ({ data: { goal: 0, contracts: { active: [] }, trophies: [], vault: [], cargo: [], ...over } }) as unknown as Parameters<typeof spares>[0];
  it('takes old-world finds from the vault and the hold, and leaves materials and living things', () => {
    const v = save({ vault: [{ id: 'transistor_radio', n: 1 }, { id: 'scrap_metal', n: 9 }, { id: 'seed_packet', n: 1 }], cargo: [{ id: 'transistor_radio', n: 1 }, { id: 'rubber_duck', n: 2 }] });
    expect(spares(v)).toEqual([{ id: 'transistor_radio', n: 2 }, { id: 'rubber_duck', n: 2 }]);
  });
  it('keeps what a job in hand asks for and the find on display', () => {
    const job = CONTRACTS.find((c) => c.need.item === 'transistor_radio')!;
    const v = save({ contracts: { active: [{ id: job.id }] }, trophies: ['rubber_duck', null], vault: [{ id: 'transistor_radio', n: 3 }, { id: 'rubber_duck', n: 1 }] });
    expect(spares(v)).toEqual([{ id: 'transistor_radio', n: 2 }]);
  });
  it('never offers a material the Log is asking for', () => {
    for (let goal = 0; goal < GOALS.length; goal++) {
      const need = goalNeeds(store(0, {}), GOALS[goal].id)?.filter((n) => n.id !== 'gold') ?? [];
      expect(spares(save({ goal, vault: need.map((n) => ({ id: n.id, n: n.need })) })), GOALS[goal].id).toEqual([]);
    }
  });
});
