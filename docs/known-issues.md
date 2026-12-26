# Known issues

Problems seen and understood but not yet fixed, each kept out of the work it turned up in. Resolved entries stay
below, marked, with what was found.

## Phase 3 closeout: open items (not fixed, by decision)

Recorded at the Phase 3 closeout (`docs/reforged/phase3/README.md`). None is a defect in the shipped game; each is
left as it is on purpose, and none widens Phase 3's scope.

- **Physical device checks for Batches 2 to 5: unverified.** The proposal made an iPhone check
  (`docs/jury-rigged/IPHONE-CHECKLIST.md`) part of acceptance for Batches 2 and 3, and the cost of Batches 4 and 5 was
  only measured in software GL. No device result for any of the four batches is recorded in the repository, so all
  four stay **unverified** until one is. Software-GL measurements (draw calls, triangles, shader programs, heap) are
  in each batch's section of the build log; they are not frame rates.
- ~~**The Salt Brig's steering hand sits about 8 cm off the wheel rim**~~ **Fixed** in Reforged, reopened, Batch 2: the
  Salt Barge's captain stands to the tug's wheel at the Ironwake's reach, and the hand measures 0.000 m off the rim in
  the running game (it was 0.076 m; `scripts/vessel-probe.mjs`). The code-built Brig, now only a stand-in while her file
  loads, keeps its old numbers.
- **At first sighting (320 m) no settlement signature is 40 px tall** (24 to 31 px, the Signal Stack included); each
  clears 40 px from about 180 to 220 m on the approach. Accepted as the long-distance expectation; the signatures are
  not to be enlarged for it.
- **The Rustfang Toll adds 2 to 7 draw calls and 6 to 7 % triangles within about 280 m of it** (Batch 2), and stowed
  vehicles drawn as live scenes add about 30 draw calls for saves that own both (Phase 2). Both measured and accepted;
  not optimised without a measured problem on a device.
- **Rooftop Hollow and Rig Helios have no townsfolk figures**, and no portrait character has a figure of their own.
  Named NPCs and settlement population are a separate future worldbuilding initiative.

## ~~The captain sinks into Driftholm's pier deck on foot~~

**Status: fixed in C0.** The pier and its fingers are walkable decks (`src/world/decks.ts`). The captain boards them from the
beach at the pier root, stands on the planks (1.41 m) and steps round what stands on them; the edges hold. Off the
pier, walking is exactly as before (`tests/decks.test.ts`, and an end-to-end walk in `tests/e2e/play.cjs`). Before/after:
`docs/visual-audit/screens/c0_pier_before-after.jpg`. What was seen: On foot, the captain's height follows the terrain only
(`src/game/game.ts`, the `captain.root.position.set(f.x, Math.max(h, -0.75) - 0.02, f.z)` line in the on-foot update),
never the pier or raft decks above it. The walk limit only blocks water deeper than 0.7 m, so the shallows under the
pier root are walkable, and there the deck boards cut the captain off at the waist while the townsfolk stand on the deck
(`docs/visual-audit/screens/pier_clip.jpg`). Seen in a pinned capture at the pier root; a walk there from the beach in
a playthrough is the first check of the fix.

## On foot, the walking control is the vessel's steering wheel

**Status: fixed in the finishing pass.** Ashore the wheel gives way to a walking pad (`walkPadSVG` in
`src/ui/helmWheel.ts`, `setAfoot` in `src/ui/ui.ts`) in the same place under the thumb. What was seen: the HUD stick was
one control built from `wheelSVG`, so the captain walked with the vessel's wheel; on the skiff an eight-spoke ship's wheel.

## World chart: a pinch can zoom less than the fingers moved

**Status: fixed (Phase 2 closeout). The one CI shortfall that raised it is not explained; see below.**

**Seen.** CI on PR #90 (`checks`, run 46223096415, first attempt): the end-to-end step "pinch-to-zoom: two fingers
zoom the world chart about their midpoint (40 → 160 px = 4×)" got 3.145× instead of 4×. The re-run of the same commit
passed, and main had passed the same check. PR #90 did not touch the map.

**What was wrong.** `src/ui/mapView.ts` zoomed step by step: on every `pointermove` it multiplied the zoom by the ratio
of the fingers' spread now to their spread at the previous move. The ratios multiply out to the whole gesture's ratio
only while no step is clamped. A pinch that spreads past the chart's max zoom is clamped at the max on the way out,
so on the way back the ratios are applied to the clamped value and the gesture ends short of where the fingers end.
Measured on a phone viewport (iPhone 13 emulation, real touch events): 40 → 330 → 160 px ended at 3.88× instead of 4×.

**The fix.** The pinch is measured from where it began: when the second finger lands, the view and the fingers'
spread and midpoint are recorded, and every move sets `zoom = start zoom × spread / start spread` about the start
midpoint, then follows the midpoint as it travels. Nothing accumulates, so a clamp on the way out cannot follow the
gesture back, and the in-between moves do not matter: only where the fingers are now.

**Verified** on the phone viewport (iPhone 13 emulation, CDP touch events), on the fix and on the old code:

| Gesture | Old | Fixed |
|---|---|---|
| 40 → 160 px in six moves: 4× | pass | pass |
| the same with only the final move delivered: 4× | pass | pass |
| a quick pinch in 40 small moves (40 → 120 px): 3× | pass | pass |
| spread far out: stops at the max zoom (8×) | pass | pass |
| pinch far in: stops at the whole chart (1×) | pass | pass |
| past the max and back (40 → 330 → 160 px): 4× | **fail (3.88×)** | pass |
| a pinch while the hand travels: 2×, and the chart follows the midpoint | pass | pass |
| one finger pans; zoom unchanged | pass | pass |
| a second finger landing mid-drag: no jump, then it pinches from there | pass | pass |
| one finger lifting mid-pinch: no jump, the other finger pans on | pass | pass |
| chart gestures never zoom the game or the page | pass | pass |

The end-to-end script now includes the past-the-max case (`tests/e2e/play.cjs`).

**Correction to the first write-up.** This entry first blamed moves lost on a busy main thread. That was wrong:
step-by-step ratios multiply out exactly whichever in-between moves arrive (the table shows the old code passing with
only the final move). The CI pinch went steadily from 40 to 160 px and never reached the max, so the clamp above does
not explain the 3.145× either.

**Still open (low).** The likeliest remaining explanation is timing at the start of the gesture: if the second
finger's `pointerdown` is handled after the first finger has already moved, the pinch starts from that later spread
(about 50 px would give 3.2×). On a phone that is simply where the fingers were when the second one registered. It has
not been reproduced. If the end-to-end check fails this way again, look at the start of the gesture, not the moves.
