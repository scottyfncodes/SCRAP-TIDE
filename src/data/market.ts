// What a port sells, and what it pays over the odds for. Every trader keeps a short shelf of materials, restocked each
// time you come in from a trip: dearer than hauling it yourself, but it turns gold into the last plank a build is
// waiting for (driftwood drops at no salvage site, so without a shelf a full purse could still be stuck). Each trader
// also has a taste: a couple of kinds of find they pay extra for, so where you sell is worth a thought.
// Plain data and pure functions (tests/market.test.ts); the save keeps only what you took off the shelves this trip.
import type { PortId } from './contracts';
import { item, type Category } from './items';

export interface Shelf {
  /** what they sell, and how many a trip */
  stock: { id: string; n: number }[];
  /** kinds of find they pay TASTE_BONUS over the odds for */
  likes: Category[];
  /** the trader, on what they like (a line of theirs, for the counter) */
  says: string;
}

export const MARKETS: Record<PortId, Shelf> = {
  driftholm: {
    stock: [{ id: 'driftwood', n: 4 }, { id: 'iron_nails', n: 4 }, { id: 'scrap_metal', n: 3 }],
    likes: ['artifact', 'history'],
    says: 'Relics and old papers, I pay over the odds. Somebody has to remember it all, and I’ve got the shelves.',
  },
  hollow: {
    stock: [{ id: 'driftwood', n: 4 }, { id: 'rope', n: 4 }, { id: 'canvas', n: 2 }],
    likes: ['ocean', 'curiosity'],
    says: 'Shells and daft things, I pay extra. Forty mouths on this roof, and eleven of them are children.',
  },
  helios: {
    stock: [{ id: 'fuel_can', n: 3 }, { id: 'engine_parts', n: 1 }, { id: 'alloy_plate', n: 2 }],
    likes: ['treasure', 'wreck'],
    says: 'Gold, stones, ship’s brass: top price. Rig men are far from home, and they buy presents.',
  },
};

/** What a taste adds to the price. */
export const TASTE_BONUS = 1.25;
/** Off the shelf costs this many times what the trader would give you for it: always worse than hauling your own. */
export const SHELF_MARKUP = 4;

/** What a trader at `port` pays for a find, against its usual price. */
export function tasteAt(port: string | null | undefined, id: string): number {
  return port && port in MARKETS && MARKETS[port as PortId].likes.includes(item(id).category) ? TASTE_BONUS : 1;
}

/** One of `id` off the shelf at a port, after what your standing there takes off. */
export function shelfPrice(id: string, discount = 1): number {
  return Math.max(1, Math.round(item(id).value * SHELF_MARKUP * discount));
}

/** What you have taken off the shelves since you last came in: `trip` is the trip it was, and the shelves restock on the next. */
export interface Bought {
  trip: number;
  n: Record<string, number>; // `port:item` → how many
}

/** What is left on a port's shelf this trip. */
export function shelfAt(port: PortId, trip: number, b: Bought): { id: string; left: number }[] {
  return MARKETS[port].stock.map(({ id, n }) => ({ id, left: Math.max(0, n - (b.trip === trip ? b.n[`${port}:${id}`] ?? 0 : 0)) }));
}

/** The ports that sell something, nearest home first. */
export function soldAt(id: string): PortId[] {
  return (Object.keys(MARKETS) as PortId[]).filter((p) => MARKETS[p].stock.some((s) => s.id === id));
}
