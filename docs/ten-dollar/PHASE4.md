# The $10 pass · Phase 4: the demo funnel

Phase 0 scored **Demo funnel 1/5**: there was no demo, no gate and no unlock path. This phase makes **The Drift** the
free demo and puts everything past the open swell behind a clean "unlock the full game" screen, with a placeholder
purchase hook and no payment code.

## The free demo

The Drift is free: its islands, wrecks and salvage, the First Voyage, the first Captain's Log goals (salvage, the
outboard, the first crew), the Daily Tide, the Wave Runner and the Hot Air Balloon. That is roughly the first 45–60
minutes of the game.

The full game is the open swell and everything past it: the Sunken Reach, Rig Helios and the raider Graveyard, the
Scrap Trimaran, Salt Brig and Ironwake, the Stormwall and the Spire, and the Last Summit chapter.

## Where the demo player meets the gate

1. **The end of the demo, said once:** when the Log's next goal becomes *Commission the Scrap Trimaran* (the first boat
   that crosses the swell), the unlock screen opens after the Log card.
2. **The edge of the Drift:** any boat (and the Wave Runner) stops at the open swell with "The free demo ends at the edge
   of the Drift", and the first time in a session the unlock screen opens. Salvage and drifting-wreck targets out there
   are treated as unreachable, as the swell already was for a skiff.
3. **The shipwright:** the three swell-crossing boats show "Part of the full game" and a **Full game** button instead of
   their cost.
4. **Always reachable:** Settings › Full game › *See the full game*, and a "Free demo · The Drift" line on the title.

## The unlock screen

"The sea goes on": one line for why it opened, the five things the full game adds (every one in the game), "Your voyage
carries over: everything you've found, built and banked", **Unlock the full game · $9.99**, and *Keep sailing the
Drift*. The price is one constant (`DEMO.price` in `src/state/edition.ts`).

## The purchase hook (placeholder only)

**Superseded:** the real store is now Lemon Squeezy; see `docs/release/PURCHASE.md`. What follows is the Phase 4
placeholder as built.

`PURCHASE.provider.unlock()` in `src/state/edition.ts` is the one call a real store replaces (an app store's in-app
purchase, a web checkout). The shipped `PLACEHOLDER` provider takes no payment and has no payment code:

- normally it answers `unavailable`, and the screen says "The store isn't open yet. Your voyage is saved and will
  carry over when it is";
- on a link with **`?unlock=test`** it answers `purchased`, labelled **"TEST UNLOCK · no payment is taken"**, so the
  funnel can be tested end to end on the live site. Remove or replace this when a real store goes in.

An unlock is saved immediately and opens the whole sea, with a card pointing at Marlo's Scrap Trimaran.

## Existing players

**Every voyage begun before this update keeps the whole sea** (grandfathered): a save without the new `edition` field is
migrated as `full`, whatever its version. Only voyages started after the update begin in the demo. Preview, experiment
and measurement links are never gated. No save-version bump.

## Changed beyond the brief

- `tests/e2e/play.cjs`: the step that puts the e2e player in a Trimaran to sail to Rig Helios now also sets the full
  edition (a fresh e2e voyage starts in the demo).

## Checks

- `tests/edition.test.ts` (7): a new voyage is a demo; v1/v5/v9 saves are grandfathered; unlock is saved and survives a
  reload; previews are never gated; the placeholder unlocks only on `?unlock=test`; no payment API anywhere in the
  shipped source; the screen's price and list.
- Browser (Playwright, 393×852): demo title badge; the end-of-demo screen after the Log; "store isn't open" on Unlock;
  locked boats; a Trimaran forced aboard stops at z ≈ −341 (the swell) with the unlock screen; `?unlock=test` unlocks and
  saves `edition: full`; a grandfathered save has no badge and no gate. 0 errors.
