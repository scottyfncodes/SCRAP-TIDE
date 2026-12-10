// The free Drift demo and the full game (the $10 pass, Phase 4).
import { beforeEach, describe, expect, it } from 'vitest';
import { PLACEHOLDER, PURCHASE, LEMON, testUnlockLink, FULL_GAME, DEMO, pendingClaim, CLAIM_KEY, isClaim } from '../src/state/edition';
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
  beforeEach(() => mem.clear());
  it('the real store is Lemon Squeezy; the no-payment placeholder only answers a ?unlock=test link', async () => {
    expect(PURCHASE.provider).toBe(LEMON); // no location.search in the test runner
    expect(LEMON.test).toBe(false);
    expect(PLACEHOLDER.test).toBe(true);
    expect(testUnlockLink('')).toBe(false);
    expect(testUnlockLink('?unlock=test')).toBe(true);
    expect(testUnlockLink('?unlock=yes')).toBe(false);
    expect(await PLACEHOLDER.unlock()).toBe('unavailable');
  });
  it('no secret and no payment API key ship in the game: the client only talks to /api/purchase', () => {
    const src = ['state/edition.ts', 'ui/ui.ts', 'game/game.ts', 'game/purchaseFlow.ts', 'main.ts'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
    expect(src).not.toMatch(/api\.lemonsqueezy\.com|LEMONSQUEEZY_|Bearer|stripe|paypal/i);
    expect(src).toContain("PURCHASE_API = '/api/purchase'");
  });
  it('buying keeps the claim, saves the voyage, then hands over to the hosted checkout', async () => {
    const calls: string[] = [];
    const saved: string[] = [];
    (globalThis as any).fetch = async (url: string, init: RequestInit) => {
      calls.push(`${url} ${init.body}`);
      return new Response(JSON.stringify({ url: 'https://scraptide.lemonsqueezy.com/checkout/custom/x' }), { status: 200 });
    };
    (globalThis as any).location = { search: '', assign: (u: string) => saved.push(`go ${u}`) };
    expect(await LEMON.unlock(() => saved.push('saved'))).toBe('redirect');
    const claim = JSON.parse(calls[0].split(' ').slice(1).join(' ')).claim;
    expect(isClaim(claim)).toBe(true);
    expect(calls[0]).toMatch(/^\/api\/purchase\?op=checkout /);
    expect(JSON.parse(mem.get(CLAIM_KEY)!).claim).toBe(claim);
    expect(saved).toEqual(['saved', 'go https://scraptide.lemonsqueezy.com/checkout/custom/x']); // saved before it leaves
  });
  it('a store not yet configured, a network failure or a bad answer never leaves the page', async () => {
    const left: string[] = [];
    (globalThis as any).location = { search: '', assign: (u: string) => left.push(u) };
    (globalThis as any).fetch = async () => new Response('{"error":"not_configured"}', { status: 503 });
    expect(await LEMON.unlock()).toBe('unavailable');
    (globalThis as any).fetch = async () => {
      throw new TypeError('offline');
    };
    expect(await LEMON.unlock()).toBe('error');
    (globalThis as any).fetch = async () => new Response('{"url":"javascript:alert(1)"}', { status: 200 });
    expect(await LEMON.unlock()).toBe('error');
    expect(left).toEqual([]);
  });
  it('a claim comes from the return link first, else from this device for a week', () => {
    const c = '0b7c6f1e-8a5d-4c1e-9f0a-2b3c4d5e6f70';
    expect(pendingClaim(`?claim=${c}`)).toEqual({ claim: c, returning: true });
    expect(pendingClaim('?claim=nope')).toBeNull();
    mem.set(CLAIM_KEY, JSON.stringify({ claim: c, at: Date.now() }));
    expect(pendingClaim('')).toEqual({ claim: c, returning: false });
    mem.set(CLAIM_KEY, JSON.stringify({ claim: c, at: Date.now() - 8 * 86400_000 }));
    expect(pendingClaim('')).toBeNull();
  });
  it('the unlock screen names a price and only things that exist', () => {
    expect(DEMO.price).toMatch(/^\$\d/);
    expect(FULL_GAME.length).toBeGreaterThanOrEqual(4);
  });
});

describe('the end of the demo’s Log', () => {
  it('is the boat that crosses the swell, for a demo voyage only', async () => {
    const { demoLogDone, DEMO_LOG_END } = await import('../src/state/edition');
    const { GOALS } = await import('../src/data/progress');
    expect(GOALS.some((g) => g.id === DEMO_LOG_END)).toBe(true);
    expect(demoLogDone(false, 'free', DEMO_LOG_END)).toBe(true);
    expect(demoLogDone(true, 'free', DEMO_LOG_END)).toBe(false); // the full game builds her
    expect(demoLogDone(false, 'free', 'g_crew')).toBe(false);
    expect(demoLogDone(false, 'first_haul', DEMO_LOG_END)).toBe(false);
  });
  it('the Log card, the goal card and the marker all stop asking a demo voyage for the boat it can’t build', () => {
    const ui = readFileSync('src/ui/ui.ts', 'utf8');
    const game = readFileSync('src/game/game.ts', 'utf8');
    expect(ui).toMatch(/demoLogDone\(this\.store\.full[^)]*\)\) return this\.unlockScreen\('log'\)/); // the card opens the unlock screen
    expect(ui).toContain('if (demoDone) q = DEMO_LOG_DONE;');
    expect(game).toContain("demoLogDone(s.full, d.quest, next?.id) ? DEMO_LOG_DONE : next");
    expect(game).toMatch(/const g = demoLogDone\(s\.full, q, GOALS\[s\.data\.goal\]\?\.id\) \? undefined/);
  });
});

describe('owning the full game', () => {
  beforeEach(() => mem.clear());
  it('a purchase survives a New Voyage, a restored demo save code and an undo', async () => {
    const s = new Store();
    s.saveNow();
    const demoSave = mem.get('tidebreakers.save.v1')!;
    s.unlockFull('purchase');
    expect(new Store().full).toBe(true);
    s.reset(); // New Voyage: a fresh save is a demo save, but this device owns the game
    expect(s.data.edition).toBe('demo');
    expect(s.full).toBe(true);
    expect(new Store().full).toBe(true);
    const t = new Store();
    t.importSave(JSON.parse(demoSave));
    expect(new Store().full).toBe(true);
    t.undoImport();
    expect(new Store().full).toBe(true);
  });
  it('a demo voyage on a device that never bought stays a demo', () => {
    const s = new Store();
    s.reset();
    expect(new Store().full).toBe(false);
  });
});

