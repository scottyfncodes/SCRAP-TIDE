// One world, one palette: the small rules that keep the screens, the horizon and the harbour looking like one game.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { RARITY_COLOR, RARITY_INK, SUN_GOLD } from '../src/data/items';
import { TIER_COLOR } from '../src/data/loot';
import { SKYLINE_ORDER } from '../src/world/sky';
import { berthX } from '../src/world/environment';

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

describe('one gold', () => {
  it('is Sun Gold, in the brand, the loot and the stylesheet', () => {
    const css = readFileSync('src/ui/styles.css', 'utf8');
    expect(css.match(/--sun-gold:\s*(#[0-9a-f]{6})/i)![1].toLowerCase()).toBe(SUN_GOLD);
    expect(RARITY_COLOR.legendary).toBe(SUN_GOLD);
    expect(TIER_COLOR.legendary).toBe(SUN_GOLD);
  });

  it('has no rival left on any screen', () => {
    const files = [...readdirSync('src/ui').map((f) => `src/ui/${f}`), ...readdirSync('src/game').map((f) => `src/game/${f}`)].filter((f) => /\/(ui\.ts|styles\.css|summit\.ts|vehicles\.ts|salvage\.ts|raiderRun\.ts|seaEvents\.ts|game\.ts|raiders\.ts)$/.test(f));
    expect(files.length).toBe(9);
    for (const f of files) expect(readFileSync(f, 'utf8').match(/#(f0c445|ffd25e|d6a62a|e8b83a)/gi), f).toBeNull();
  });
});

it('writes every rarity in ink that can be read on its chip', () => {
  for (const r of Object.keys(RARITY_COLOR) as (keyof typeof RARITY_COLOR)[]) expect(contrast(RARITY_COLOR[r], RARITY_INK[r]), r).toBeGreaterThanOrEqual(4.5);
});

it('draws the drowned skyline behind the weather, and in front of the sky', () => {
  // the dome is -10 and the storm cells and the Stormwall are -1: drawn after them, the towers stood out white
  expect(SKYLINE_ORDER + 0.5).toBeLessThan(-1);
  expect(SKYLINE_ORDER).toBeGreaterThan(-10);
});

it('moors nobody between your boat and the camera at Driftholm', () => {
  for (let i = 0; i < 5; i++) if (i % 2) expect(Math.abs(berthX(i, 1))).toBeGreaterThan(9);
  const all = [0, 1, 2, 3, 4].map((i) => berthX(i, i % 2 ? 1 : -1));
  expect(new Set(all).size).toBe(5);
});
