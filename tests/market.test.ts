// What the ports sell and pay extra for (src/data/market.ts).
import { describe, expect, it } from 'vitest';
import { MARKETS, SHELF_MARKUP, TASTE_BONUS, shelfAt, shelfPrice, soldAt, tasteAt, type Bought } from '../src/data/market';
import { portDiscount, type PortId } from '../src/data/contracts';
import { ITEMS, item } from '../src/data/items';
import { SALVAGE_SITES } from '../src/data/world';
import { UPGRADES, VESSELS } from '../src/data/ship';

const PORTS = Object.keys(MARKETS) as PortId[];
const none: Bought = { trip: 0, n: {} };

describe('the shelves', () => {
  it('nothing you build with is left to luck: a salvage site drops it, or a port sells it', () => {
    const dropped = new Set(SALVAGE_SITES.flatMap((s) => s.loot.map((l) => l.id)));
    const costs = [...UPGRADES.map((u) => u.cost), ...Object.values(VESSELS).map((v) => v.cost)];
    for (const c of costs) for (const m of c?.mats ?? []) expect(dropped.has(m.id) || soldAt(m.id).length > 0, m.id).toBe(true);
  });

  it('sells what every port says it does, and restocks on the next trip', () => {
    const b: Bought = { trip: 7, n: { 'driftholm:driftwood': 4, 'hollow:driftwood': 1 } };
    const left = (p: PortId, trip: number) => shelfAt(p, trip, b).find((x) => x.id === 'driftwood')!.left;
    expect(left('driftholm', 7)).toBe(0);
    expect(left('hollow', 7)).toBe(3);
    expect(left('driftholm', 8)).toBe(4);
    for (const p of PORTS) for (const { id, left: n } of shelfAt(p, 1, none)) expect(item(id) && n, id).toBeGreaterThan(0);
  });

  it('there is no profit in buying off a shelf and selling it on, at any port, at the best standing', () => {
    const best = portDiscount(99);
    for (const p of PORTS) for (const { id } of MARKETS[p].stock) {
      expect(shelfPrice(id, best), id).toBeGreaterThan(item(id).value * TASTE_BONUS * 1.5);
      expect(shelfPrice(id)).toBe(item(id).value * SHELF_MARKUP);
    }
  });
});

describe('what a trader likes', () => {
  it('each port pays extra for something the others don’t, and says so', () => {
    const likes = PORTS.flatMap((p) => MARKETS[p].likes);
    expect(new Set(likes).size).toBe(likes.length);
    for (const p of PORTS) {
      const found = ITEMS.filter((i) => MARKETS[p].likes.includes(i.category));
      expect(found.length, p).toBeGreaterThan(3);
      expect(tasteAt(p, found[0].id)).toBe(TASTE_BONUS);
      expect(MARKETS[p].says.length).toBeGreaterThan(20);
    }
    expect(tasteAt(null, 'pearl')).toBe(1); // nobody to sell to at sea
  });
});
