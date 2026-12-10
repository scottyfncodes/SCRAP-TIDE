// The full-game purchase, server side (api/purchase.ts): checkout, the signed webhook, claims and restores, against a
// stubbed Lemon Squeezy and an in-memory ledger.
import { describe, expect, it } from 'vitest';
import { handle, verifySignature, claimState, type Deps, type Ledger, type PurchaseRow } from '../api/purchase';

const SECRET = 'whsec-test';
const ENV = { apiKey: 'k', storeId: '11', variantId: '22', webhookSecret: SECRET, databaseUrl: 'postgres://x' };
const CLAIM = '0b7c6f1e-8a5d-4c1e-9f0a-2b3c4d5e6f70';

function memLedger() {
  const rows = new Map<number, PurchaseRow & { email: string; orderNumber: number }>();
  const ledger: Ledger = {
    async record(r) {
      const old = rows.get(r.orderId);
      rows.set(r.orderId, { order_id: r.orderId, claim: r.claim, status: old?.status === 'refunded' ? 'refunded' : r.status, email: r.email, orderNumber: r.orderNumber });
    },
    async setStatus(id, s) {
      const r = rows.get(id);
      if (r) r.status = s;
    },
    async byClaim(c) {
      return [...rows.values()].filter((r) => r.claim === c);
    },
  };
  return { rows, ledger };
}

function deps(fetchImpl: typeof fetch = async () => new Response('{}', { status: 500 }), env = ENV) {
  const m = memLedger();
  const calls: { url: string; init?: RequestInit }[] = [];
  const f: typeof fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return fetchImpl(url, init);
  };
  const d: Deps = { env, fetch: f, ledger: () => m.ledger };
  return { d, m, calls };
}

const post = (op: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://scraptide.vercel.app/api/purchase?op=${op}`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers });

async function sign(raw: string, secret = SECRET) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const order = (event: string, o: { id?: number; status?: string; variant?: number; claim?: string | null } = {}) =>
  JSON.stringify({
    meta: { event_name: event, custom_data: o.claim === null ? undefined : { claim: o.claim ?? CLAIM } },
    data: { type: 'orders', id: String(o.id ?? 501), attributes: { status: o.status ?? 'paid', user_email: 'Cap@Example.com', order_number: 1001, test_mode: true, first_order_item: { variant_id: o.variant ?? 22 } } },
  });

async function deliver(d: Deps, raw: string, sig?: string) {
  return handle(post('webhook', raw, { 'x-signature': sig ?? (await sign(raw)) }), d);
}
const claimOf = async (d: Deps, c = CLAIM) => (await (await handle(post('claim', { claim: c }), d)).json()).state;

describe('the purchase server', () => {
  it('says the store is closed until every secret is set, and takes POST only', async () => {
    const { d } = deps(undefined, { ...ENV, webhookSecret: '' });
    expect((await handle(post('claim', { claim: CLAIM }), d)).status).toBe(503);
    expect((await handle(new Request('https://x/api/purchase?op=claim'), deps().d)).status).toBe(405);
  });

  it('creates a hosted checkout for the full game that carries the claim and comes back with it', async () => {
    const { d, calls } = deps(async () => new Response(JSON.stringify({ data: { attributes: { url: 'https://scraptide.lemonsqueezy.com/checkout/custom/abc' } } }), { status: 201 }));
    const r = await handle(post('checkout', { claim: CLAIM }), d);
    expect(await r.json()).toEqual({ url: 'https://scraptide.lemonsqueezy.com/checkout/custom/abc' });
    expect(calls[0].url).toBe('https://api.lemonsqueezy.com/v1/checkouts');
    expect((calls[0].init!.headers as Record<string, string>).Authorization).toBe('Bearer k');
    const sent = JSON.parse(String(calls[0].init!.body));
    expect(sent.data.relationships.store.data.id).toBe('11');
    expect(sent.data.relationships.variant.data.id).toBe('22');
    expect(sent.data.attributes.checkout_data.custom).toEqual({ claim: CLAIM });
    expect(sent.data.attributes.product_options.redirect_url).toBe(`https://scraptide.vercel.app/?claim=${CLAIM}`);
    expect(sent.data.attributes.product_options.receipt_link_url).toBe(`https://scraptide.vercel.app/?claim=${CLAIM}`);
  });

  it('refuses a claim that is not a UUID, and never sends one to Lemon Squeezy', async () => {
    const { d, calls } = deps();
    expect((await handle(post('checkout', { claim: 'x' }), d)).status).toBe(400);
    expect((await handle(post('claim', { claim: "'; drop table" }), d)).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it('a checkout Lemon Squeezy refuses is a 502, not a crash', async () => {
    const { d } = deps(async () => new Response('{"errors":[]}', { status: 422 }));
    expect((await handle(post('checkout', { claim: CLAIM }), d)).status).toBe(502);
  });

  it('pending until the paid order arrives, then paid; a repeated delivery changes nothing', async () => {
    const { d, m } = deps();
    expect(await claimOf(d)).toBe('pending');
    expect((await deliver(d, order('order_created'))).status).toBe(200);
    expect(await claimOf(d)).toBe('paid');
    await deliver(d, order('order_created'));
    expect(m.rows.size).toBe(1);
    expect(m.rows.get(501)!.email).toBe('cap@example.com');
  });

  it('turns away a webhook with a wrong or missing signature', async () => {
    const { d, m } = deps();
    const raw = order('order_created');
    expect((await deliver(d, raw, await sign(raw, 'someone-else'))).status).toBe(401);
    expect((await handle(post('webhook', raw), d)).status).toBe(401);
    expect((await deliver(d, raw, (await sign(raw)).replace(/^./, (c) => (c === 'a' ? 'b' : 'a')))).status).toBe(401);
    expect(m.rows.size).toBe(0);
  });

  it('ignores orders for anything but the full game, and failed payments never unlock', async () => {
    const { d, m } = deps();
    await deliver(d, order('order_created', { variant: 99 }));
    expect(m.rows.size).toBe(0);
    await deliver(d, order('order_created', { status: 'failed' }));
    expect(await claimOf(d)).toBe('pending');
  });

  it('a refund takes the claim back, and a late repeat of the paid delivery does not undo the refund', async () => {
    const { d } = deps();
    await deliver(d, order('order_created'));
    await deliver(d, order('order_refunded', { status: 'refunded' }));
    expect(await claimOf(d)).toBe('refunded');
    await deliver(d, order('order_created'));
    expect(await claimOf(d)).toBe('refunded');
  });

  it('a claim with two orders (bought twice) stays paid when one is refunded', () => {
    expect(claimState([{ order_id: 1, claim: CLAIM, status: 'paid' }, { order_id: 2, claim: CLAIM, status: 'refunded' }])).toBe('paid');
    expect(claimState([])).toBe('pending');
  });

  it('restores on a new device from the email and the receipt’s order number, checked at Lemon Squeezy', async () => {
    const orders = { data: [{ type: 'orders', id: '501', attributes: { status: 'paid', order_number: 1001, first_order_item: { variant_id: 22 } } }] };
    const { d, calls } = deps(async () => new Response(JSON.stringify(orders), { status: 200 }));
    const ask = async (b: unknown) => (await (await handle(post('restore', b), d)).json()).state;
    expect(await ask({ email: ' Cap@Example.com ', order: '#1001' })).toBe('paid');
    expect(calls[0].url).toContain('filter%5Buser_email%5D=cap%40example.com');
    expect(calls[0].url).toContain('filter%5Bstore_id%5D=11');
    expect(await ask({ email: 'cap@example.com', order: '1002' })).toBe('not_found');
    expect((await handle(post('restore', { email: 'nope', order: '1' }), d)).status).toBe(400);
  });

  it('verifySignature is exact', async () => {
    expect(await verifySignature('a', await sign('a'), SECRET)).toBe(true);
    expect(await verifySignature('a', (await sign('a')).toUpperCase(), SECRET)).toBe(true);
    expect(await verifySignature('b', await sign('a'), SECRET)).toBe(false);
    expect(await verifySignature('a', null, SECRET)).toBe(false);
  });
});
