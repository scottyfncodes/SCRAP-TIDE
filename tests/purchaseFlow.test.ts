// Back from checkout: settling the claim (src/game/purchaseFlow.ts).
import { beforeEach, describe, expect, it } from 'vitest';

const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
const { settleClaim } = await import('../src/game/purchaseFlow');
const { CLAIM_KEY } = await import('../src/state/edition');

const C = '0b7c6f1e-8a5d-4c1e-9f0a-2b3c4d5e6f70';
function host(full = false) {
  const h = { full, unlocked: 0, notes: [] as string[], unlock() { h.unlocked++; h.full = true; }, note(t: string) { h.notes.push(t); } };
  return h;
}
const answers = (...a: string[]) => {
  const asked: string[] = [];
  return { asked, check: async (c: string) => (asked.push(c), (a.length > 1 ? a.shift() : a[0]) as any) };
};
const sleep = async () => {};

describe('settling a purchase claim', () => {
  beforeEach(() => mem.clear());
  it('back from checkout: confirming…, then unlocked once the webhook has landed; the claim is spent', async () => {
    const h = host();
    const a = answers('pending', 'pending', 'paid');
    expect(await settleClaim(h, { search: `?claim=${C}`, check: a.check, sleep })).toBe('paid');
    expect(h.unlocked).toBe(1);
    expect(h.notes).toEqual(['Confirming your purchase…']);
    expect(a.asked).toEqual([C, C, C]);
    expect(mem.has(CLAIM_KEY)).toBe(false);
  });
  it('still unconfirmed after the wait: says so and keeps the claim for the next visit', async () => {
    const h = host();
    expect(await settleClaim(h, { search: `?claim=${C}`, check: answers('pending').check, sleep, waits: [0, 1, 1] })).toBe('pending');
    expect(h.unlocked).toBe(0);
    expect(h.notes.at(-1)).toMatch(/not confirmed yet/);
    expect(JSON.parse(mem.get(CLAIM_KEY)!).claim).toBe(C);
  });
  it('a checkout left unfinished is checked once, quietly, on a later visit', async () => {
    mem.set(CLAIM_KEY, JSON.stringify({ claim: C, at: Date.now() }));
    const h = host();
    const a = answers('pending');
    expect(await settleClaim(h, { search: '', check: a.check, sleep })).toBe('pending');
    expect(a.asked).toHaveLength(1);
    expect(h.notes).toEqual([]);
  });
  it('a refund unlocks nothing and forgets the claim', async () => {
    const h = host();
    expect(await settleClaim(h, { search: `?claim=${C}`, check: answers('refunded').check, sleep })).toBe('refunded');
    expect(h.unlocked).toBe(0);
    expect(mem.has(CLAIM_KEY)).toBe(false);
  });
  it('a device that already owns the game asks nothing (a duplicate return link, a second tap)', async () => {
    const h = host(true);
    const a = answers('paid');
    expect(await settleClaim(h, { search: `?claim=${C}`, check: a.check, sleep })).toBe('paid');
    expect(a.asked).toEqual([]);
    expect(h.unlocked).toBe(0);
  });
  it('no claim, nothing to do', async () => {
    expect(await settleClaim(host(), { search: '', check: answers('paid').check, sleep })).toBe('none');
  });
});
