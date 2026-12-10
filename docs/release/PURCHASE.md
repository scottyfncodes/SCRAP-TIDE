# Selling the full game: Lemon Squeezy

SCRAP TIDE's free demo is the Drift. The full game is a one-time **$9.99** purchase through Lemon Squeezy's hosted
checkout. This page covers how it works, the one-time setup, how to test it, and the release checklist.

## How it works

```
Unlock screen ── Buy ──▶ /api/purchase?op=checkout ──▶ Lemon Squeezy hosted checkout (same tab)
                          (claim = random UUID,                 │  pays
                           kept on the device)                  ▼
                                                 redirect ─▶ /?claim=<uuid> ── "Confirming your purchase…"
Lemon Squeezy ── order_created webhook (signed) ─▶ /api/purchase?op=webhook ─▶ Neon: purchases(order, claim, status)
Game ── /api/purchase?op=claim (polls ~40 s) ─▶ paid ─▶ full game unlocked, kept on the device
```

- **The claim.** Before checkout the game makes a random UUID. It is sent as checkout custom data and comes back on the
  order's webhook, so only the browser that paid, or the receipt email's button, can claim the order.
- **Verification is server-side.** The game unlocks only when the server has recorded a **paid** order for the
  full-game variant. The webhook's `X-Signature` (HMAC-SHA256 of the raw body with the signing secret) is checked first.
- **Ownership persists on the device** in its own record (`tidebreakers.owned.v1`), apart from the voyage. A refresh,
  a New Voyage, or restoring or undoing a save code never takes the purchase back.
- **A new device or cleared data:**
  - **Receipt button.** The receipt email's **Play the full game** button is the claim link, and it unlocks any
    device.
  - **Restore form.** On the unlock screen, *Already bought it? Restore your purchase* takes the email the player paid
    with and the order number. The server checks both directly with Lemon Squeezy.
- **Cancelled, failed and duplicate purchases.**
  - **Back out of checkout:** nothing unlocks. The kept claim is checked once, quietly, on the next visit, for up to
    7 days.
  - **Failed payment:** no paid order is recorded, so nothing unlocks.
  - **Refund:** the claim reads `refunded`. A device that already unlocked keeps working, because the game is fully
    client-side.
  - **Webhook delivered twice:** changes nothing.
  - **Owned device:** never shows the buy button.
  - **Bought twice:** still paid if one order is refunded.
- **No secrets in the game.** The client only calls `/api/purchase`, and a test checks that the source never mentions
  Lemon Squeezy's API or keys.
- **Until it is configured, nothing changes for players.** `GET /api/purchase` answers `{"open": false}`. The buy
  button then says *The store isn't open yet*, as before. `?unlock=test` links still unlock without payment, for
  testing the funnel.

Code: `api/purchase.ts` (server), `src/state/edition.ts` (provider, claims), `src/game/purchaseFlow.ts` (back from
checkout), `src/ui/ui.ts` (`unlockScreen`, `celebrateUnlock`), `src/state/store.ts` (`OWNED_KEY`). Tests:
`tests/purchase-api.test.ts`, `tests/purchaseFlow.test.ts`, `tests/edition.test.ts`.

## One-time setup

1. **Lemon Squeezy store and product** (app.lemonsqueezy.com):
   - Create the store. Live payments need the store activated (identity and payout details).
   - Create a product, *SCRAP TIDE — Full Game*: a **single payment** of **$9.99** with one variant.
   - Note the **store ID** (Settings → Stores) and the **variant ID** (the product's variant; the API's
     `/v1/variants` also lists it).
2. **API key:** Settings → API → create a key.
3. **Webhook:** Settings → Webhooks → add:
   - URL: `https://scraptide.vercel.app/api/purchase?op=webhook`
   - Events: **order_created** and **order_refunded**
   - Signing secret: a long random string. Keep it; it goes in Vercel below.
4. **Database:** Vercel → project *tidebreakers* → Storage → Create Database → **Neon** → connect it to the project.
   This sets `DATABASE_URL` (the code also accepts `POSTGRES_URL`). The `purchases` table creates itself on first use.
5. **Environment variables** (Vercel → Settings → Environment Variables; Production, and Preview to test on previews):

   | Name | Value | Type |
   |---|---|---|
   | `LEMONSQUEEZY_API_KEY` | the API key | Sensitive |
   | `LEMONSQUEEZY_WEBHOOK_SECRET` | the webhook signing secret | Sensitive |
   | `LEMONSQUEEZY_STORE_ID` | e.g. `12345` | Plain |
   | `LEMONSQUEEZY_VARIANT_ID` | e.g. `678901` | Plain |
   | `DATABASE_URL` | set by the Neon connection | (automatic) |

6. **Redeploy** production (environment variables apply to new deployments). Then
   `https://scraptide.vercel.app/api/purchase` should answer `{"open":true}`.

## Testing a purchase (test mode)

Lemon Squeezy's test mode takes no real money:

1. Turn on **Test mode** in Lemon Squeezy.
2. Use a **test-mode API key**, a test-mode product variant, and a test-mode webhook, set up as above.
3. Put those values in Vercel. A Preview-only set is enough to test on a preview deployment; the webhook URL must
   then point at that deployment.
4. Buy with the card **4242 4242 4242 4242**, any future expiry and any CVC.
5. Then swap in the live key, variant and webhook secret, and redeploy.

The customer journey to walk, on an iPhone in Safari:

1. Start the demo (*FREE DEMO · THE DRIFT* under Set Sail).
2. Reach the unlock screen: the end of the demo's Log, the Drift's edge, or Menu → Settings → *See the full game*.
3. Tap **Unlock the full game · $9.99**. The Lemon Squeezy checkout opens in the same tab. Pay.
4. Back in the game, the title says *Confirming your purchase…*, then **FULL GAME UNLOCKED**.
5. **Continue Voyage**: the stamp, then *The whole sea is open*.
6. Close Safari completely and come back: still full, and no demo line.
7. On a second device, check both ways to restore: the restore form (email plus order number), and the receipt email's
   button.

The same journey runs automatically in this repository's test setup: the client, the real server handler, and a stand-in
for Lemon Squeezy (the release PR lists the 15 checks). That proves the code, not the account: the first real test-mode
purchase is still the check that proves the account settings.

## Release checklist

- [ ] Lemon Squeezy store activated for live payments; product at $9.99, single payment
- [ ] Webhook to `/api/purchase?op=webhook` with order_created and order_refunded
- [ ] Neon connected to the Vercel project; all four `LEMONSQUEEZY_*` variables set; production redeployed
- [ ] `GET /api/purchase` → `{"open":true}`
- [ ] Test-mode purchase on iPhone Safari: unlocks, persists after closing Safari, restores on a second device
- [ ] Switched to live keys; one live purchase, then refund it from the Lemon Squeezy dashboard
- [ ] iPhone Safari checklist (`docs/release/IPHONE.md`) signed off
