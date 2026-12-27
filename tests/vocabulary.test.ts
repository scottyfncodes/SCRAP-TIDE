// Phase 3, Batch 1 (docs/reforged/phase3/): the words on screen describe the reforged world, not a pirate one.
// Names and descriptions changed; ids, prices, effects and save data did not.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { ITEMS, ITEM_MAP } from '../src/data/items';
import { UPGRADES, UPGRADE_MAP, COSMETICS, PLAY_EFFECT } from '../src/data/ship';
import { MILESTONES, FIRST_VOYAGE, GOALS } from '../src/data/progress';
import { RENOWN } from '../src/data/renown';
import { SETS } from '../src/data/loot';
import { STRANGERS } from '../src/data/strangers';
import { MAP_FRAGMENTS, TREASURE_MAPS } from '../src/data/world';

// romanticised-piracy vocabulary, and names that no longer match the reforged models. Authentic nautical words
// (sea-chest, ship's bell, sextant, sailcloth, driftwood, chart, X on a chart) are deliberately not listed.
const RETIRED = /doubloon|piece-of-eight|pieces of eight|spyglass|brass compass|ash-wood|x marks the spot|treasure chest|treasure map|buried treasure|grand treasure|treasure recovered|parrot|chests opened|hydraulic boom|lattice mast|plank sled/i;

const playerText = (): [string, string][] => [
  ...STRANGERS.map((s) => [`stranger ${s.id}`, JSON.stringify(s)] as [string, string]),
  ...ITEMS.flatMap((i) => [[`item ${i.id}`, i.name], [`item ${i.id}`, i.desc]] as [string, string][]),
  ...UPGRADES.flatMap((u) => [[`upgrade ${u.id}`, u.name], [`upgrade ${u.id}`, u.desc]] as [string, string][]),
  ...COSMETICS.map((c) => [`cosmetic ${c.id}`, c.name] as [string, string]),
  ...Object.entries(PLAY_EFFECT).map(([k, v]) => [`effect ${k}`, v] as [string, string]),
  ...MILESTONES.flatMap((m) => [[`milestone ${m.id}`, m.name], [`milestone ${m.id}`, m.desc]] as [string, string][]),
  ...FIRST_VOYAGE.flatMap((q) => [[`quest ${q.id}`, q.text], [`quest ${q.id}`, q.hint ?? '']] as [string, string][]),
  ...GOALS.flatMap((g) => [[`goal ${g.id}`, g.text], [`goal ${g.id}`, g.hint ?? '']] as [string, string][]),
  ...RENOWN.flatMap((r) => [[`renown ${r.id}`, r.title], [`renown ${r.id}`, r.how]] as [string, string][]),
  ...SETS.flatMap((s) => [[`set ${s.id}`, s.name], [`set ${s.id}`, s.blurb]] as [string, string][]),
  ...MAP_FRAGMENTS.map((f) => [`fragment ${f.id}`, `${f.name} ${f.where}`] as [string, string]),
  ...TREASURE_MAPS.map((m) => [`chart ${m.id}`, `${m.name} ${m.clue}`] as [string, string]),
];

/** A source file with its comments removed, so only code and the strings it shows are scanned. */
const code = (path: string) => readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('Phase 3 vocabulary', () => {
  it('no player-facing data string uses retired vocabulary', () => {
    const hits = playerText().filter(([, t]) => RETIRED.test(t)).map(([w, t]) => `${w}: ${t}`);
    expect(hits).toEqual([]);
  });

  it('no retired phrase is shown by the UI or the game loop', () => {
    // identifiers (TREASURE_MAPS, drawTreasureMap, chestsOpened) are code, not words on screen: the phrases need spaces
    for (const f of ['src/ui/ui.ts', 'src/game/game.ts', 'src/game/salvage.ts', 'src/game/narration.ts', 'src/audio/pack.ts']) {
      expect(code(f).match(RETIRED), f).toBeNull();
    }
  });

  it('renamed things keep their ids, prices, effects and models', () => {
    expect(ITEM_MAP.doubloon).toMatchObject({ name: 'Bullion Coin', value: 12, stack: 20, rarity: 'common', category: 'treasure' });
    expect(ITEM_MAP.silver_piece).toMatchObject({ name: 'Cut Silver Dollar', value: 6, stack: 20, rarity: 'common' });
    // the deck trophy picks its model by the icon key, so the lens keeps the key it had
    expect(ITEM_MAP.spyglass).toMatchObject({ name: 'Telephoto Lens', value: 85, icon: 'spyglass', displayable: true });
    expect(ITEM_MAP.sun_mask).toMatchObject({ name: 'Sunburst Mask', icon: 'mask', value: 240 });
    expect(UPGRADE_MAP.compass_brass).toMatchObject({ name: 'Dash Compass', cost: { gold: 90 }, effects: { compass: true }, visual: 'compass' });
    expect(UPGRADE_MAP.rudder_ash).toMatchObject({ name: 'Wide-Blade Rudder', cost: { gold: 45 }, effects: { turnMul: 1.45 }, visual: 'rudder' });
    expect(UPGRADE_MAP.cargo_crate).toMatchObject({ name: 'Lashed Cargo Crate', cost: { gold: 40 }, effects: { cargo: 4 } });
    expect(MILESTONES.find((m) => m.id === 'm_first_chest')).toMatchObject({ name: 'Dug It Up', cond: { kind: 'chests', n: 1 }, reward: { gold: 25, cosmetic: 'paint_gilded' } });
  });

  it('authentic nautical terms are kept', () => {
    expect(ITEM_MAP.sextant.name).toBe('Navigator’s Sextant');
    expect(ITEM_MAP.ship_bell.name).toBe('Bronze Ship’s Bell');
    expect(ITEM_MAP.canvas.name).toBe('Sailcloth Scrap');
    expect(UPGRADE_MAP.sail_canvas.name).toBe('Canvas Mainsail');
  });
});
