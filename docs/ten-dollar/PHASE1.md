# The $10 pass · Phase 1: an ending, and the Last Summit

The Phase 0 audit scored **Ending / postgame 1/5**: the Captain's Log ended at the Meridian Spire on "Find the Last
Summit · To be continued…", with no reward and no way to complete it. This phase replaces that dead end with a real
ending beat and a postgame chapter, built from the game's existing systems and look.

## What a player gets

1. **The Stormwall ending.** Salvaging the Meridian Spire (the crane lifts the Summit chart off the top) now completes
   the Log goal and plays an ending: the HUD clears, letterbox bars come in, the camera circles the Spire in the storm
   and Wren talks over the radio. Then a card with the voyage in numbers (discoveries, hauls, gold earned, meters
   sailed, raiders repelled, time at sea). Skippable.
2. **The postgame chapter, "The Last Summit"** (seven new Log goals):
   - *Bring the Summit chart home to Wren* — dock at Driftholm with it.
   - *Find the Tidebreaker's three log pages* — Wren's father hid the way through in three oilskin bundles on Turtle
     Atoll, Lantern Rock and Canopy Rise. They only appear now. Three new History entries in the Catalog.
   - *Buy Wren's Eyewall Chart* — 1,500 gold, 6 circuit boards, 3 engine parts, 6 wire at her table. The Log tracks the
     materials and points at sites that drop them (the existing build-goal helper).
   - *Cross the eyewall to the Last Summit* — north-east, deep inside the Stormwall, around a calm eye. Without the
     chart the lightning turns you back. With it, lightning walks the water: a ring of light telegraphs each strike
     ahead on your course; turn out of it or carry **Lightning Rods** (new workbench recipe: 2 wire + 1 scrap metal
     makes 2), which take a strike each.
   - *Salvage the Summit's three wrecks* — the Tidebreaker (Wren's father's boat), the Observatory Dome and the Seed
     Vault Door, all heavy, in the calm eye.
   - *Sink the Iron Queen* — the boss set piece. Rustfang's flagship (the Jawboat at 2.7×) circles, lines up with a
     horn and a red lane on the water, then charges. Turn out of the lane; when she wallows broadside, **HARPOON THE
     QUEEN** with the existing timing ring. One bite per wallow (a perfect shot tears out two plates of eight). She calls
     her riders at 5 and 2 plates. Plate bar replaces the Log card while she is afloat.
   - *Go ashore on the Last Summit* — climb to a wild seedling nobody planted. Taking it aboard plays **the true
     ending**: the camera over the summit, Wren on the radio, the voyage card and "Thank you for sailing".
3. **Rewards:** five new Catalog entries plus the three pages (Catalog 47 → 55), three milestones (Into the Eye, Queen's
   Bane, Summit) with three legendary cosmetics (Eye of the Storm sail, the Queen's Ensign flag, Summit Stone paint),
   gold on every goal.

## Old saves

Never wiped, and no save-version bump (new fields default through the existing migration):

- A captain who had already finished the old Log (index 10, "Find the Last Summit") now sits on *Bring the Summit chart
  home to Wren* — the same index — and sees the Stormwall ending once on their next load (the camera circles their own
  boat when they are not at the Spire).
- A captain at the Spire goal stays there; the goal now completes on hauling the chart instead of on arriving.
- `stats.playSec` (time at sea) starts counting from this update for existing saves; the stat is hidden under 10
  minutes.

## Time to a first completion

Phase 0 estimated **≈3.6 h (range 3–4 h)** to the end of the old Log. The added chapter, with the same method (Ironwake
speeds, ~75 s a haul, late-game earning from `campaign.json`: ≈4.8–6.6 k gold over a run):

| Part | Estimate |
|---|---|
| Stormwall ending (radio + card) | ~2 min |
| Spire → Driftholm with the chart (≈1.2 km, out through the wall), Wren's scene | ~5 min |
| The three log pages (Turtle, Lantern, Canopy: ≈2 km of sailing, three landings and walks) | ~15–20 min |
| Earning the Eyewall Chart (≈700–1,200 gold after the 850 the chapter pays so far, plus circuit boards) | ~25–40 min |
| Driftholm → the eyewall and through it (≈1.2 km, lightning) | ~5 min |
| Three heavy wrecks in the eye, and a run home to bank | ~10–15 min |
| The Iron Queen (one or two attempts: a fight is 4–8 wallows) | ~4–10 min |
| The summit, the true ending | ~4 min |
| **Added** | **≈70–100 min** |
| **First completion** | **≈4.8–5.3 h (central ≈5.0 h)** |

This is an estimate, not a measured playtest: the central figure meets the 5-hour target, the low end is just under it.

## Measured in the browser (Playwright, 393×852, software GL)

Scripted with fast-forwarded simulation (`window.__game.update`), because SwiftShader runs the game at ~4 fps:

- Spire haul → ending: captions, card, +300 gold, Log moves to *Bring the Summit chart home*.
- No chart → the boat is held at the eyewall with Wren's message and a bolt ahead.
- With the chart: 4 strikes in ~15 s of game time crossing the band, each grounded by a rod (4 → 0), then the eye
  ("THE EYE · Calm water inside the Stormwall"), the *Into the Eye* milestone, goal → wrecks.
- The Queen (bot dodging and firing perfect shots): stalk → windup → charge → wallow ×4, sunk, Queen's Mask reveal,
  goal → summit. Hull 160 → 126 (her saw and her riders).
- Summit landing → *TAKE IT ABOARD* → living reveal → true ending → card.
- An old save at the old final goal → the Stormwall ending plays once over the harbour.
- 0 page errors and 0 app console errors in every run.

## Files

- New: `src/data/summit.ts` (rules: eye, eyewall, strikes, the Queen), `src/game/summit.ts` (lightning and the Queen
  in the world), `tests/summit.test.ts`.
- Changed: `src/data/{items,crafting,world,progress,ship}.ts` (content), `src/world/atmosphere.ts` and
  `src/world/sky.ts` (the eye is calm and clear of storm columns), `src/game/game.ts` (endings, Log goals, eyewall gate,
  harpoon target, pages), `src/game/goalHelp.ts` (the Eyewall Chart as a build goal), `src/ui/ui.ts` + `styles.css`
  (ending, plate bar, Wren's Eyewall Chart), `src/state/store.ts` (`stats.playSec`).
