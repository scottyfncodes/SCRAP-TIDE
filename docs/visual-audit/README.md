# Visual modernisation audit (December 2026)

**Approved (2 December):** the revised direction, roadmap and decisions D7–D11. C0 (the captain on the pier's planks) is built;
C1 and Batches 3–6 wait on the Salt Barge review.

**Revision 2 (2 December):** the audit is accepted. The North Star (Waterworld meets Mad Max) and the new rules for
people, islands and sea events are in the style guide (§0, §14–16). The revised 13-step roadmap, the pipeline
constraints, decisions D7–D11 and the next step (C0) are in `report.html`, under "Revision 2" and "Revised roadmap".

**Built since (27 December):** the whole cast, C1 to C3 in one pass: sixteen people with their own bodies, kit and movement
(`creative/3d-cast/README.md`), in the default game. The C1 preview (`?cast=c1`) is gone; `?cast=` now takes crew names.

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
- **Revised order (Revision 2):** Salt Barge review → C0 grounding → C1 Captain, Tomas, Juno (gate) → B4 wheels,
  walking control and words → C2 crew → W0 Turtle Atoll (gate) → W1 islands → B3 Ironwake → B5 other boats and the
  wreck site → E1 sea events and effects (rogue wave) → C3 townsfolk → W2 sky and polish → B6 closeout.

Captures: the build from `main` at iPhone 13 portrait, rendered without a GPU, with the camera, clock and boat pinned
in place as in `scripts/batch3-shots.mjs`.

## Device performance check (D10)

Software metrics are not mobile validation; a real-device check is an outstanding acceptance requirement for every batch.
It is automated down to one link:

1. On the phone, open **https://scraptide.vercel.app/?dev=perf**.
2. Tap SET SAIL and leave the phone still with the screen on. The tour takes about a minute and a half: every vessel
   at the harbour approach, the widest camera, Driftholm and Turtle Atoll on foot, the raiders, a storm.
3. Tap COPY RESULTS and paste them into the chat, or screenshot the card.

**Baseline recorded (2 December 2026), with its diagnosis and proposed thresholds: `docs/perf/D10.md`.** Acceptance stays
open until the thresholds are agreed and met.

It is a sandbox visit (nothing is saved). The same tour runs headless for draw calls and triangles:
`node scripts/perf-baseline.mjs dist <out>` (or a live URL in place of `dist`).

