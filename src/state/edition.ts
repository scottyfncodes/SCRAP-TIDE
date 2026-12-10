// The demo and the full game (the $10 pass, Phase 4).
//
// The Drift is free: its islands, wrecks, the First Voyage, the Daily Tide, the Wave Runner and the Balloon. The open
// swell beyond it (the Sunken Reach, Rig Helios, the Stormwall, the Last Summit) and the boats that cross it are the
// full game. A voyage records which it is in `SaveData.edition`; every save made before the demo existed is 'full'
// (grandfathered in the store's migration), so nobody loses water they could already sail.
//
// Buying goes through `PURCHASE.provider`: Lemon Squeezy's hosted checkout (below, and api/purchase.ts on the server),
// or, on a `?unlock=test` link, a placeholder that takes no payment and says plainly that it is a test. Ownership is
// kept on the device apart from the voyage (store.ts OWNED_KEY). Setup and the release checklist:
// docs/release/PURCHASE.md.

export type Edition = 'demo' | 'full';

export const DEMO = {
  /** what the full game costs, shown on the unlock screen (one place to change it) */
  price: '$9.99',
  /** the free zone, by name */
  zone: 'The Drift',
};

/** What the full game adds, for the unlock screen. Every line is in the game. */
export const FULL_GAME = [
  'The Sunken Reach, Rig Helios and the raider Graveyard',
  'Three more boats: the Scrap Trimaran, the Salt Brig, the Ironwake',
  'The Stormwall, the Meridian Spire and its ending',
  'The Last Summit: the eyewall, the Iron Queen and the true ending',
  'The whole Captain’s Log and the whole Discovery Catalog',
];

/**
 * The demo's Log ends where the first boat that crosses the swell would be commissioned. From there a demo voyage's
 * Log card says so, and a tap on it opens the unlock screen, instead of asking for a boat the demo can't build.
 */
export const DEMO_LOG_END = 'g_trimaran';
export const DEMO_LOG_DONE = {
  text: `${DEMO.zone} is yours to sail`,
  hint: 'The Captain’s Log goes on past the swell in the full game. Salvage, trade and the Daily Tide go on here.',
  chip: 'Full game ›',
};
/** True when a demo voyage's Log has reached its end (the goal it can't build). */
export function demoLogDone(full: boolean, quest: string, goalId: string | undefined): boolean {
  return !full && quest === 'free' && goalId === DEMO_LOG_END;
}

export type PurchaseResult = 'purchased' | 'redirect' | 'unavailable' | 'cancelled' | 'error';

export interface PurchaseProvider {
  /** shown on the unlock screen under the button */
  readonly note: string;
  /** true when this provider never takes money (the placeholder) */
  readonly test: boolean;
  /** `beforeLeave` saves the voyage when the purchase happens on another page (a hosted checkout) */
  unlock(beforeLeave?: () => void): Promise<PurchaseResult>;
}

/** A link with `?unlock=test`: the placeholder's one way through, for testing the funnel. */
export function testUnlockLink(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
  return new URLSearchParams(search).get('unlock') === 'test';
}

/** The placeholder: no payment, for `?unlock=test` links (it unlocks and says plainly that it is a test). */
export const PLACEHOLDER: PurchaseProvider = {
  get test() {
    return true;
  },
  get note() {
    return testUnlockLink() ? 'TEST UNLOCK · no payment is taken' : 'The store isn’t open yet.';
  },
  async unlock() {
    return testUnlockLink() ? 'purchased' : 'unavailable';
  },
};

// ───────── the real store: Lemon Squeezy, through api/purchase.ts ─────────
// Buying makes a claim (a random UUID kept on this device), opens Lemon Squeezy's hosted checkout in this tab, and the
// checkout sends the player back with `?claim=`. The game then asks the server whether that claim's order is paid
// (src/game/purchaseFlow.ts). The receipt email's button is the same link, so it unlocks any other device too.

export const PURCHASE_API = '/api/purchase';
/** The claim of the last checkout this device opened, until it is settled. */
export const CLAIM_KEY = 'tidebreakers.claim.v1';
const CLAIM_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isClaim(v: unknown): v is string {
  return typeof v === 'string' && CLAIM_RE.test(v);
}
function newClaim(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
/** A claim waiting to be settled: from the link the player arrived on, else the one this device kept. */
export function pendingClaim(search: string = typeof location !== 'undefined' ? location.search : ''): { claim: string; returning: boolean } | null {
  const fromLink = new URLSearchParams(search).get('claim');
  if (isClaim(fromLink)) return { claim: fromLink, returning: true };
  try {
    const kept = JSON.parse(localStorage.getItem(CLAIM_KEY) ?? 'null') as { claim?: string; at?: number } | null;
    // an abandoned checkout is checked quietly for a week, then forgotten
    if (kept && isClaim(kept.claim) && Date.now() - (kept.at ?? 0) < 7 * 86400_000) return { claim: kept.claim, returning: false };
  } catch {
    /* ignore */
  }
  return null;
}
export function forgetClaim() {
  try {
    localStorage.removeItem(CLAIM_KEY);
  } catch {
    /* ignore */
  }
}

export type ClaimAnswer = 'paid' | 'pending' | 'refunded' | 'not_found' | 'unavailable' | 'error';
async function ask(op: string, payload: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
  const r = await fetch(`${PURCHASE_API}?op=${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  let body: Record<string, unknown> = {};
  try {
    body = await r.json();
  } catch {
    /* not JSON (e.g. no server on a static preview) */
  }
  return { status: r.status, body };
}
const answer = (r: { status: number; body: Record<string, unknown> }): ClaimAnswer =>
  r.status === 503 ? 'unavailable' : r.status !== 200 ? 'error' : (['paid', 'pending', 'refunded', 'not_found'] as const).find((s) => s === r.body.state) ?? 'error';

/** Has this claim's order been paid? */
export async function checkClaim(claim: string): Promise<ClaimAnswer> {
  try {
    return answer(await ask('claim', { claim }));
  } catch {
    return 'error';
  }
}
/** A player on a new device: the email they paid with and the order number from their receipt. */
export async function restorePurchase(email: string, order: string): Promise<ClaimAnswer> {
  try {
    return answer(await ask('restore', { email, order }));
  } catch {
    return 'error';
  }
}

export const LEMON: PurchaseProvider = {
  test: false,
  note: 'One payment, no subscription · secure checkout by Lemon Squeezy',
  async unlock(beforeLeave) {
    const claim = newClaim();
    let r: { status: number; body: Record<string, unknown> };
    try {
      r = await ask('checkout', { claim });
    } catch {
      return 'error';
    }
    if (r.status === 503 || r.status === 404) return 'unavailable';
    const url = typeof r.body.url === 'string' ? r.body.url : '';
    if (r.status !== 200 || !url.startsWith('https://')) return 'error';
    try {
      localStorage.setItem(CLAIM_KEY, JSON.stringify({ claim, at: Date.now() }));
    } catch {
      /* the claim still comes back on the link */
    }
    beforeLeave?.();
    location.assign(url);
    return 'redirect';
  },
};

/** The purchase hook the game calls: the real store, or the placeholder on a `?unlock=test` link. */
export const PURCHASE = {
  get provider(): PurchaseProvider {
    return testUnlockLink() ? PLACEHOLDER : LEMON;
  },
};
