// Honours (the $10 pass, Phase 3): achievements read straight off the Discovery Catalog (the Salvage Log). Every one
// is earned by finding things: counts, whole categories, the rarest finds, completed sets and the story's own pages.
// Pure: progress is computed from the save, so an old save earns what it already deserves on its first load.
import { CATALOG_ITEMS, type Category } from './items';
import { SETS } from './loot';
import { TB_PAGES } from './progress';

export interface HonourCtx {
  /** has this item been discovered? */
  found(id: string): boolean;
}
export interface HonourDef {
  id: string;
  name: string;
  desc: string;
  /** a spoiler: shown as ??? until earned */
  secret?: boolean;
  progress(c: HonourCtx): { have: number; need: number };
}

const count = (c: HonourCtx, ids: string[]) => ids.filter((id) => c.found(id)).length;
const all = (ids: string[]) => (c: HonourCtx) => ({ have: count(c, ids), need: ids.length });
const ids = (f: (i: (typeof CATALOG_ITEMS)[number]) => boolean) => CATALOG_ITEMS.filter(f).map((i) => i.id);
const catAll = (cat: Category) => all(ids((i) => i.category === cat));
const total = (n: number) => (c: HonourCtx) => ({ have: count(c, CATALOG_ITEMS.map((i) => i.id)), need: n });

export const HONOURS: HonourDef[] = [
  { id: 'h_first', name: 'First Find', desc: 'Log your first discovery.', progress: total(1) },
  { id: 'h_10', name: 'Magpie', desc: 'Log 10 discoveries.', progress: total(10) },
  { id: 'h_25', name: 'Collector', desc: 'Log 25 discoveries.', progress: total(25) },
  { id: 'h_40', name: 'Curator', desc: 'Log 40 discoveries.', progress: total(40) },
  { id: 'h_all', name: 'The Whole Salvage Log', desc: 'Log every discovery there is.', progress: all(CATALOG_ITEMS.map((i) => i.id)) },
  { id: 'h_treasure', name: 'Treasure Hunter', desc: 'Every treasure in the Log.', progress: catAll('treasure') },
  { id: 'h_artifact', name: 'Archaeologist', desc: 'Every artifact in the Log.', progress: catAll('artifact') },
  { id: 'h_history', name: 'Historian', desc: 'Every piece of history in the Log.', progress: catAll('history') },
  { id: 'h_ocean', name: 'Marine Biologist', desc: 'Every ocean find in the Log.', progress: catAll('ocean') },
  { id: 'h_wreck', name: 'Wreck Diver', desc: 'Every piece of wreckage in the Log.', progress: catAll('wreck') },
  { id: 'h_curiosity', name: 'Cabinet of Curiosities', desc: 'Every curiosity in the Log.', progress: catAll('curiosity') },
  { id: 'h_living', name: 'Keeper of Green', desc: 'Every living thing in the Log.', progress: catAll('living') },
  { id: 'h_legend', name: 'Legend', desc: 'Find a legendary.', progress: (c) => ({ have: Math.min(1, count(c, ids((i) => i.rarity === 'legendary'))), need: 1 }) },
  { id: 'h_legends', name: 'Every Legend', desc: 'Find every legendary.', progress: all(ids((i) => i.rarity === 'legendary')) },
  { id: 'h_epics', name: 'Epic Haul', desc: 'Find every epic.', progress: all(ids((i) => i.rarity === 'epic')) },
  { id: 'h_set', name: 'Set Piece', desc: 'Complete a set in the Salvage Log.', progress: (c) => ({ have: Math.min(1, SETS.filter((s) => s.items.every((id) => c.found(id))).length), need: 1 }) },
  { id: 'h_sets', name: 'Full House', desc: 'Complete every set in the Salvage Log.', progress: (c) => ({ have: SETS.filter((s) => s.items.every((id) => c.found(id))).length, need: SETS.length }) },
  { id: 'h_pages', name: 'The Tidebreaker’s Log', desc: 'Find all three of her captain’s log pages.', secret: true, progress: all([...TB_PAGES]) },
  { id: 'h_seedling', name: 'Nobody Planted It', desc: 'Take the wild seedling from the Last Summit.', secret: true, progress: all(['wild_seedling']) },
];

export const HONOUR_MAP: Record<string, HonourDef> = Object.fromEntries(HONOURS.map((h) => [h.id, h]));

/** Honours the save has earned (in list order). */
export function earnedHonours(found: (id: string) => boolean): string[] {
  const c = { found };
  return HONOURS.filter((h) => {
    const p = h.progress(c);
    return p.need > 0 && p.have >= p.need;
  }).map((h) => h.id);
}
