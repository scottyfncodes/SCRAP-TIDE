// The full-game purchase (Lemon Squeezy), server side. One Vercel function, four operations (`?op=`):
//
//   checkout  POST {claim}           → {url}: a hosted Lemon Squeezy checkout for the full game, carrying the claim
//   webhook   POST (Lemon Squeezy)   → records paid and refunded orders, signature-checked, keyed by the claim
//   claim     POST {claim}           → {state}: 'paid' | 'pending' | 'refunded', for the game back from checkout
//   restore   POST {email, order}    → {state}: the same, for a player on a new device (looked up at Lemon Squeezy)
//
// The claim is a random UUID the game makes before checkout and keeps; it rides through checkout as custom data and
// comes back on the order's webhook, so only the browser that bought (or the receipt email's link) can claim the order.
// Every secret stays here, in Vercel environment variables (docs/release/PURCHASE.md):
//   LEMONSQUEEZY_API_KEY, LEMONSQUEEZY_STORE_ID, LEMONSQUEEZY_VARIANT_ID, LEMONSQUEEZY_WEBHOOK_SECRET, DATABASE_URL
import { neon } from '@neondatabase/serverless';

declare const process: { env: Record<string, string | undefined> };

const LS_API = 'https://api.lemonsqueezy.com/v1';
const CLAIM_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ClaimState = 'paid' | 'pending' | 'refunded';
export interface PurchaseRow {
  order_id: number;
  claim: string | null;
  status: string;
}
/** Where orders are kept: Postgres in production, a map in the tests. */
export interface Ledger {
  record(r: { orderId: number; claim: string | null; email: string; orderNumber: number; status: string; testMode: boolean }): Promise<void>;
  setStatus(orderId: number, status: string): Promise<void>;
  byClaim(claim: string): Promise<PurchaseRow[]>;
}
export interface Env {
  apiKey?: string;
  storeId?: string;
  variantId?: string;
  webhookSecret?: string;
  databaseUrl?: string;
}
export interface Deps {
  env: Env;
  fetch: typeof fetch;
  ledger: () => Ledger;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/** Lemon Squeezy signs the raw body: X-Signature is its HMAC-SHA256 with the webhook secret, in hex. */
export async function verifySignature(raw: string, signature: string | null, secret: string): Promise<boolean> {
  if (!signature || !secret) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  const sig = signature.trim().toLowerCase();
  if (sig.length !== hex.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

/** What a claim adds up to: paid if any of its orders is paid; refunded only if every one was. */
export function claimState(rows: PurchaseRow[]): ClaimState {
  if (rows.some((r) => r.status === 'paid')) return 'paid';
  if (rows.length && rows.every((r) => r.status === 'refunded')) return 'refunded';
  return 'pending';
}

const configured = (e: Env) => !!(e.apiKey && e.storeId && e.variantId && e.webhookSecret && e.databaseUrl);

const ls = (d: Deps, path: string, init: RequestInit = {}) =>
  d.fetch(`${LS_API}${path}`, {
    ...init,
    headers: { Accept: 'application/vnd.api+json', 'Content-Type': 'application/vnd.api+json', Authorization: `Bearer ${d.env.apiKey}` },
  });

async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === 'object' ? (b as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function checkout(req: Request, d: Deps) {
  const { claim } = await body(req);
  if (typeof claim !== 'string' || !CLAIM_RE.test(claim)) return json({ error: 'bad_claim' }, 400);
  const origin = new URL(req.url).origin;
  // back to the game with the claim; the receipt email's button is the same link, so it unlocks any device later
  const back = `${origin}/?claim=${claim}`;
  const r = await ls(d, '/checkouts', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        type: 'checkouts',
        attributes: {
          checkout_data: { custom: { claim } },
          product_options: {
            redirect_url: back,
            receipt_button_text: 'Play the full game',
            receipt_link_url: back,
            receipt_thank_you_note: 'Thank you for buying SCRAP TIDE. The button above unlocks the full game on any device.',
          },
          checkout_options: { embed: false },
        },
        relationships: {
          store: { data: { type: 'stores', id: String(d.env.storeId) } },
          variant: { data: { type: 'variants', id: String(d.env.variantId) } },
        },
      },
    }),
  });
  if (!r.ok) {
    console.error('checkout create failed', r.status, await r.text().catch(() => ''));
    return json({ error: 'checkout_failed' }, 502);
  }
  const out = (await r.json()) as { data?: { attributes?: { url?: string } } };
  const url = out.data?.attributes?.url;
  return url ? json({ url }) : json({ error: 'checkout_failed' }, 502);
}

interface OrderPayload {
  meta?: { event_name?: string; custom_data?: { claim?: unknown } };
  data?: {
    type?: string;
    id?: string;
    attributes?: { status?: string; user_email?: string; order_number?: number; test_mode?: boolean; first_order_item?: { variant_id?: number } };
  };
}

async function webhook(req: Request, d: Deps) {
  const raw = await req.text();
  if (!(await verifySignature(raw, req.headers.get('x-signature'), d.env.webhookSecret ?? ''))) return json({ error: 'bad_signature' }, 401);
  let p: OrderPayload;
  try {
    p = JSON.parse(raw);
  } catch {
    return json({ error: 'bad_json' }, 400);
  }
  const event = p.meta?.event_name ?? req.headers.get('x-event-name');
  const a = p.data?.attributes;
  const orderId = Number(p.data?.id);
  // only orders for the full game; anything else is acknowledged and ignored (so Lemon Squeezy does not retry it)
  if (p.data?.type !== 'orders' || !a || !Number.isFinite(orderId)) return json({ ok: true, ignored: true });
  if (String(a.first_order_item?.variant_id) !== String(d.env.variantId)) return json({ ok: true, ignored: true });
  const claim = typeof p.meta?.custom_data?.claim === 'string' && CLAIM_RE.test(p.meta.custom_data.claim) ? p.meta.custom_data.claim : null;
  const ledger = d.ledger();
  if (event === 'order_created') {
    await ledger.record({ orderId, claim, email: (a.user_email ?? '').toLowerCase(), orderNumber: Number(a.order_number) || 0, status: a.status ?? 'pending', testMode: !!a.test_mode });
  } else if (event === 'order_refunded') {
    await ledger.setStatus(orderId, 'refunded');
  }
  return json({ ok: true });
}

async function claim(req: Request, d: Deps) {
  const { claim } = await body(req);
  if (typeof claim !== 'string' || !CLAIM_RE.test(claim)) return json({ error: 'bad_claim' }, 400);
  return json({ state: claimState(await d.ledger().byClaim(claim)) });
}

/** A player on a new device: the email they paid with and the order number on their receipt, checked at Lemon Squeezy. */
async function restore(req: Request, d: Deps) {
  const b = await body(req);
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const order = Number(String(b.order ?? '').replace(/[^0-9]/g, ''));
  if (!email.includes('@') || email.length > 200 || !order) return json({ error: 'bad_request' }, 400);
  const q = new URLSearchParams({ 'filter[store_id]': String(d.env.storeId), 'filter[user_email]': email, 'page[size]': '50' });
  const r = await ls(d, `/orders?${q}`);
  if (!r.ok) return json({ error: 'lookup_failed' }, 502);
  const out = (await r.json()) as { data?: OrderPayload['data'][] };
  const mine = (out.data ?? []).filter((o) => o?.attributes?.order_number === order && String(o.attributes.first_order_item?.variant_id) === String(d.env.variantId));
  if (!mine.length) return json({ state: 'not_found' });
  return json({ state: mine.some((o) => o?.attributes?.status === 'paid') ? 'paid' : mine.every((o) => o?.attributes?.status === 'refunded') ? 'refunded' : 'pending' });
}

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (!configured(d.env)) return json({ error: 'not_configured' }, 503);
  const op = new URL(req.url).searchParams.get('op');
  try {
    if (op === 'checkout') return await checkout(req, d);
    if (op === 'webhook') return await webhook(req, d);
    if (op === 'claim') return await claim(req, d);
    if (op === 'restore') return await restore(req, d);
    return json({ error: 'unknown_op' }, 404);
  } catch (e) {
    console.error('purchase', op, e);
    return json({ error: 'server' }, 500);
  }
}

/** The orders table in Neon Postgres (created on first use). */
function pgLedger(url: string): Ledger {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const init = () =>
    (ready ??= sql`CREATE TABLE IF NOT EXISTS purchases (
      order_id bigint PRIMARY KEY, claim text, email text, order_number integer, status text NOT NULL,
      test_mode boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`.then(
      () => sql`CREATE INDEX IF NOT EXISTS purchases_claim ON purchases (claim)`,
    ));
  return {
    async record(r) {
      await init();
      // a repeated delivery of the same order changes nothing but the time
      await sql`INSERT INTO purchases (order_id, claim, email, order_number, status, test_mode)
        VALUES (${r.orderId}, ${r.claim}, ${r.email}, ${r.orderNumber}, ${r.status}, ${r.testMode})
        ON CONFLICT (order_id) DO UPDATE SET status = CASE WHEN purchases.status = 'refunded' THEN purchases.status ELSE EXCLUDED.status END, updated_at = now()`;
    },
    async setStatus(orderId, status) {
      await init();
      await sql`UPDATE purchases SET status = ${status}, updated_at = now() WHERE order_id = ${orderId}`;
    },
    async byClaim(claim) {
      await init();
      return (await sql`SELECT order_id, claim, status FROM purchases WHERE claim = ${claim}`) as PurchaseRow[];
    },
  };
}

const env = (): Env => ({
  apiKey: process.env.LEMONSQUEEZY_API_KEY,
  storeId: process.env.LEMONSQUEEZY_STORE_ID,
  variantId: process.env.LEMONSQUEEZY_VARIANT_ID,
  webhookSecret: process.env.LEMONSQUEEZY_WEBHOOK_SECRET,
  databaseUrl: process.env.DATABASE_URL ?? process.env.POSTGRES_URL,
});

export function POST(req: Request) {
  const e = env();
  return handle(req, { env: e, fetch, ledger: () => pgLedger(e.databaseUrl!) });
}
export function GET(req: Request) {
  // a quick public check for the game and for setup: is the store open? (no secrets in the answer)
  void req;
  return json({ open: configured(env()) });
}
