// Back from the checkout page (or from the receipt email's button): confirm the claim with the server and unlock.
//
// The order's webhook usually lands within seconds of payment, so a player arriving with `?claim=` sees "Confirming
// your purchase…" under Continue while the game asks a few times. A claim this device kept from a checkout it left
// (Back, a closed tab) is checked once, quietly. See src/state/edition.ts and api/purchase.ts.
import { CLAIM_KEY, checkClaim, forgetClaim, pendingClaim, type ClaimAnswer } from '../state/edition';

export interface PurchaseHost {
  readonly full: boolean;
  unlock(): void;
  note(text: string): void;
}

/** How long to wait between asks, while the order's webhook is on its way: about 40 s in all. */
export const CLAIM_WAITS = [0, 1500, 2000, 2500, 3000, 3000, 4000, 4000, 5000, 5000, 6000];

export async function settleClaim(
  host: PurchaseHost,
  opts: { search?: string; check?: (claim: string) => Promise<ClaimAnswer>; sleep?: (ms: number) => Promise<void>; waits?: number[] } = {},
): Promise<ClaimAnswer | 'none'> {
  const p = pendingClaim(opts.search);
  if (!p) return 'none';
  stripClaimFromUrl();
  if (host.full) {
    forgetClaim();
    return 'paid';
  }
  const check = opts.check ?? checkClaim;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const waits = p.returning ? (opts.waits ?? CLAIM_WAITS) : [0];
  if (p.returning) host.note('Confirming your purchase…');
  let last: ClaimAnswer = 'error';
  for (const w of waits) {
    if (w) await sleep(w);
    last = await check(p.claim);
    if (last === 'paid') {
      forgetClaim();
      host.unlock();
      return last;
    }
    if (last === 'refunded' || last === 'unavailable') break;
  }
  if (last === 'refunded') forgetClaim();
  if (p.returning) {
    host.note(
      last === 'refunded' ? 'That purchase was refunded'
      : last === 'pending' ? 'Payment not confirmed yet · we’ll check again next time · your receipt email can unlock it too'
      : 'Couldn’t confirm the purchase yet · reload to try again',
    );
    // keep the claim (it came on the link): the next visit checks it again, quietly
    if (last !== 'refunded') rememberClaim(p.claim);
  }
  return last;
}

function rememberClaim(claim: string) {
  try {
    localStorage.setItem(CLAIM_KEY, JSON.stringify({ claim, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

/** A reload or a shared screenshot of the address bar should not carry the claim around. */
function stripClaimFromUrl() {
  try {
    const u = new URL(location.href);
    if (!u.searchParams.has('claim')) return;
    u.searchParams.delete('claim');
    history.replaceState(history.state, '', u.pathname + (u.search ? u.search : '') + u.hash);
  } catch {
    /* not in a browser */
  }
}
