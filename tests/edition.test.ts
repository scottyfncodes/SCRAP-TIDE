// The free Drift demo and the full game (the $10 pass, Phase 4).
import { beforeEach, describe, expect, it } from 'vitest';
import { PLACEHOLDER, PURCHASE, testUnlockLink, FULL_GAME, DEMO } from '../src/state/edition';
import { readFileSync } from 'node:fs';

const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
(globalThis as any).window = globalThis;
const { Store } = await import('../src/state/store');

describe('editions', () => {
  beforeEach(() => mem.clear());
  it('a new voyage starts in the free demo', () => {
    const s = new Store();
    expect(s.data.edition).toBe('demo');
    expect(s.full).toBe(false);
  });
  it('every voyage begun before the demo existed keeps the whole sea (grandfathered), whatever its version', () => {
    for (const v of [1, 5, 9]) {
      mem.set('tidebreakers.save.v1', JSON.stringify({ version: v, gold: 30 }));
      expect(new Store().full, `v${v}`).toBe(true);
    }
  });
  it('a demo voyage stays a demo across reloads; unlocking is saved at once', () => {
    const s = new Store();
    s.saveNow();
    expect(new Store().full).toBe(false);
    s.unlockFull();
    expect(new Store().full).toBe(true);
  });
  it('a preview or experiment visit is never gated', () => {
    expect(new Store({ preview: 'ironwake' }).full).toBe(true);
  });
});

describe('the purchase hook', () => {
  it('the placeholder takes no payment and unlocks nothing, except on a ?unlock=test link', async () => {
    expect(PURCHASE.provider).toBe(PLACEHOLDER);
    expect(PLACEHOLDER.test).toBe(true);
    expect(testUnlockLink('')).toBe(false);
    expect(testUnlockLink('?unlock=test')).toBe(true);
    expect(testUnlockLink('?unlock=yes')).toBe(false);
    expect(await PLACEHOLDER.unlock()).toBe('unavailable'); // no location.search in the test runner
  });
  it('no payment code ships: nothing in src talks to a payment API', () => {
    const src = ['state/edition.ts', 'ui/ui.ts', 'game/game.ts'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
    expect(src).not.toMatch(/stripe|paypal|PaymentRequest|checkout\.session|billing/i);
  });
  it('the unlock screen names a price and only things that exist', () => {
    expect(DEMO.price).toMatch(/^\$\d/);
    expect(FULL_GAME.length).toBeGreaterThanOrEqual(4);
  });
});
