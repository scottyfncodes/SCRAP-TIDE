# Visual modernisation audit (December 2026)

Investigation only: no code, assets, gameplay or infrastructure changed. Batches 3–6 stay paused.

Open `report.html` in a browser (the evidence boards are in `screens/`). In short:

- **The characters are the weakest recurring element.** All 12 come from the 3 November body generator
  (`creative/3d-characters/scripts/survivors.py`), proportion-warped in the Jury-Rigged pass and re-costumed in
  Phase 3, Batches 2–3. They never went through the Reforged standard the boats did. At the default sailing camera
  a crew member is about 20–45 px tall, with a face of about 4–9 px.
- **About 66 % of the game meets the approved standard today, and about 75 % once Batches 3–6 land.** The rest is
  unscheduled: characters, island ground on foot, effects, clouds and the rogue wave.
- **Found in the captures:** the captain clips waist-deep into Driftholm's pier deck, because on foot the height follows
  the terrain only (`src/game/game.ts:3264`). The vessel's HUD wheel is also the walking control ashore, which Batch 4
  does not cover.
- **Recommended order:** approve Batch 2, then C0 (grounding fix), C1 (character direction slice), B4 (amended),
  C2 (crew), B3, C3 (townsfolk), B5 (amended: rogue wave, wreck-site hull), W1 (islands on foot), E1 (effects),
  W2 (sky and small fixes), then B6 (closeout, widened).

Captures: the build from `main` at iPhone 13 portrait, rendered without a GPU, with the camera, clock and boat pinned
in place as in `scripts/batch3-shots.mjs`.
