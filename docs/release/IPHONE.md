# SCRAP TIDE: iPhone Safari release check

Your iPhone, Safari (not an in-app browser), Low Power Mode **off**, at least 50% battery, not charging, at room
temperature. Write down the model and iOS version. About 45 minutes in all.

## A. Real-device acceptance (live build: https://scraptide.vercel.app)

Use a Private tab first, so you start as a new player. Then repeat steps 1–3 in a normal tab with your own voyage.

| # | Do this | Pass if |
|---|---|---|
| 1 | Open the link | Title appears within about 10 s and shows **FREE DEMO · THE DRIFT** (private tab), or your voyage and no demo label (old save) |
| 2 | Tap Set Sail; the first touch | Music and sound start; nothing behind the notch or home bar is cut off; the HUD isn't clipped |
| 3 | Steer with the wheel for 1 minute | Boat follows your thumb, no page scroll or zoom, no rubber-band bounce, no text selection |
| 4 | Salvage the Sunken Tower (winch) | REEL responds to each tap with no lag; you feel the haptic (if your phone vibrates) |
| 5 | Dock, sell to Pip, refit with Marlo | Panels scroll, every button is easy to hit, keyboard never opens unasked |
| 6 | Go ashore at Turtle Atoll, find the bottle, dig | Walking works; the DIG meter twitches at the spot |
| 7 | Switch to another app for 30 s, come back | Game resumes where you were; no reload; sound returns |
| 8 | Lock the phone for 1 minute, unlock | Same as 7 |
| 9 | Rotate to landscape and back | Layout recovers; nothing stuck off-screen |
| 10 | Close the tab, reopen the link | Voyage continues where you left it |
| 11 | Menu › Settings › Your save › **Copy save code**, paste into Notes | A long line starting `SCRAPTIDE.1.` |
| 12 | Play on until the Log asks for the Scrap Trimaran (≈ 15–25 min) | The **unlock screen** appears once; "later" returns you to play; the demo keeps working |

| 13 | On the unlock screen tap **Unlock the full game · $9.99** | Lemon Squeezy checkout opens in the same tab; nothing zooms; Apple Pay is offered if set up |
| 14 | Tap Back without paying | The game comes back, still the demo, and the buy button works again |
| 15 | Buy (test mode: card 4242 4242 4242 4242) | Back in the game: *Confirming your purchase…*, then **FULL GAME UNLOCKED**; Continue shows the stamp and *The whole sea is open* |
| 16 | Close Safari fully (swipe it away), reopen the link | Still the full game, no demo label |
| 17 | Menu › Settings › Start a new voyage | The new voyage is the full game too |
| 18 | On a second device or another browser: unlock screen › *Already bought it?* › email + order number | Unlocks; the fields don't zoom the page; the keyboard doesn't hide the Restore button |
| 19 | Open the receipt email's **Play the full game** button on another device | Unlocks there too |

Save-code restore and undo were fixed in #119.

## B. Frame pacing vs the previous main build (same phone, same session)

The tour runs by itself for about 4 minutes and never touches your save. Run the two builds back to back. If the phone
gets warm, let it cool for 10 minutes between runs.

1. **Current main:** https://scraptide.vercel.app/?dev=perf&cast=c1. Tap Set Sail, leave it alone; when the results
   card appears, tap Copy and paste the results into Notes, labelled with the commit.
2. **The build to compare against:** its preview deployment with the same `?dev=perf&cast=c1` (previews are behind
   Vercel login: sign in to Vercel in Safari first). Same steps.
3. Run **1 again** (A-B-A: it catches the phone slowing down as it warms).
4. Compare the runs stop by stop against the D10 floors (everyday stops ≥ 90% on time, p95 ≤
   25 ms; raiders and storm ≥ 75%, p95 ≤ 34 ms; CPU p95 ≤ 8 ms). No mobile performance claim is made until this is in.

## C. Completion time (item 4, real players)

At three moments, copy the save code (Settings › Your save) and keep it: **the unlock screen**, **the Spire
ending**, **the true ending**. Each code holds `stats.playSec`, the game's own play clock, so the codes give real
completion times. Bots can't measure human pace.

Purchase setup and the release checklist: `docs/release/PURCHASE.md`.
