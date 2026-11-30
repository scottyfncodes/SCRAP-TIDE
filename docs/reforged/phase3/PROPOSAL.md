# Phase 3: People, Places and Words Reforged — proposal

*Approved (direction, batch sequence and D1–D4), with the creative guardrails below. Batches 1 to 3 are built
(`README.md` in this folder); Batch 4 waits for review.*

## Approval record

| Decision | Approved as |
|---|---|
| D1 | **The Ironwake only**: her default palette becomes weathered industrial steel, oxidation and salvaged metal. This is the one approved exception to the vessel asset freeze. The Trimaran and Brig keep their defaults |
| D2 | **Marked charts** replace treasure maps in player-facing language |
| D3 | **The Last Summit** endgame is the headline feature of Phase 4 |
| D4 | **The Rustfang Toll** joins the normal world in Batch 2, without unnecessarily disrupting progression or economic balance |

**Batch 3 technical review (approved):** the revised proportions, costumes, height relationship (`CAST_SCALE`) and
plastic weathering stay; the dockhand keeps his existing outfit; no new NPC models and no portrait changes in this
phase; Bare Driftwood and the sextant trophy stay in Batch 5.

**Creative guardrails (approved with the plan):**

- Waterworld and Mad Max stay the primary aesthetic references.
- Maritime survival is not romanticized piracy: keep the two clearly apart.
- Authentic nautical materials and terminology stay, even where pirate fiction also uses them (sailcloth, driftwood,
  a sea-chest, a ship's bell, a sextant, a chart with an X on it).
- Objects, characters and settlements communicate scarcity, resourcefulness, salvage and adaptation.
- All four playable vessels keep their geometry, proportions, upgrades, handling and stats. The Ironwake's default
  palette is the only exception.


Phase 2 (Physical World Reforged) is accepted and closed out, and the real-device playtest passed. This proposal
plans the next phase of the same makeover. It covers what was planned for after Phase 2, where the game stands now,
the gaps that are left, and a batch plan with acceptance criteria.

**Standing constraints (from the brief):**

- The four vessels are finished: the Patchwork Skiff, Scrap Trimaran, Salt Brig and Ironwake. Their geometry,
  upgrades, machines, mounts, cradles, davits and vehicle behaviour stay as they are. No vessel `.glb` changes in this
  phase.
- The direction is Waterworld / Mad Max maritime scavenger: Beautiful Ruin, Jury-Rigged and Reforged
  (`docs/art-direction/STYLE-GUIDE.md` §10–12). No pirate aesthetic.
- Resolved Phase 2 work stays closed: finds, flotsam, vehicles, landmarks, fleet equipment and the chart pinch.
- No performance work based on guesses. Measure each batch, and act only on a measured problem.

**Sources reviewed:** `docs/reforged/README.md` (overview and makeover table), `docs/reforged/phase2/` (proposal, build
log, closeout, boards), `docs/known-issues.md`, `creative/3d-reforged/README.md` (pipeline), the style guide,
`docs/jury-rigged/`, `docs/phase3/PLAN.md` (Wild Cards), `docs/drowned-world/PRODUCTION-REPORT.md`, `docs/loop-pass/`,
and the code these touch (`src/data/items.ts`, `ship.ts`, `progress.ts`, `src/ship/shipModel.ts`,
`src/state/look.ts`, `src/state/experiments.ts`, `src/ui/ui.ts`). The visual judgements use the Phase 2 acceptance
boards, captured in the game at iPhone 13 portrait. I did not capture new screenshots for this proposal.

---

## 1. Previously planned Phase 3 scope

Two documents in the repo plan a "Phase 3", and they cover different tracks:

| Source | What it planned after Phase 2 |
|---|---|
| **Reforged makeover table** (`docs/reforged/README.md` §2, rows 3–9) and Phase 2 proposal §6 | 3 · Trimaran hull rebuilt as a school bus · 4 · Salt Brig rebuilt as a fuel barge with sign-gantry masts · 5 · Ironwake's gaff rig replaced by a turbine-blade wing sail · 6 · default cosmetics ("Bare Driftwood" stops painting steel brown) · 7 · vocabulary and finds (names and icons only) · 8 · characters (Jury-Rigged cast becomes the default, then crew and townsfolk) · 9 · settlements (one signature structure each). Phase 2 §6 also named sky, ocean, lighting and the HUD as later phases |
| **Design Bible Phase 3: Wild Cards** (`docs/phase3/PLAN.md`) | four gameplay experiments behind `?exp=`: Swamped (cold open), Tide Caves, Letters of Marque, Take Her. Only the sandbox framework exists |

**How each item is treated here:**

| Planned item | Treatment | Why |
|---|---|---|
| Rows 3–5: rebuild the Trimaran, Brig and Ironwake hulls | **Retired** | the brief keeps all four vessels and their geometry |
| Row 6: default cosmetics | **Batch 5, the Ironwake only** (D1 approved) | the one approved exception to the vessel freeze |
| Row 7: vocabulary and finds | **Batch 1** | Phase 2 made this more urgent (§3) |
| Row 8: characters | **Batches 2 and 3** | |
| Row 9: settlements | **Batch 4** | the Lantern Rock lighthouse part was done in Phase 2, Batch 3 |
| Sky, ocean, lighting | **Not in Phase 3** | the reforged audit rated them "already right, and stays", and nothing since contradicts that |
| HUD | **Not in Phase 3** | it had its own pass (`docs/hud-pass/`), and nothing was flagged as off-direction |
| Wild Cards | **Not in Phase 3** | gameplay experiments on a separate track. They stay in their sandbox (§3.2) |

To avoid a name clash with `docs/phase3/PLAN.md`, this phase's documents live in `docs/reforged/phase3/`.

---

## 2. Current implementation state

**Done and accepted (stays):**

- **The fleet.** The skiff is fully reforged as a pickup on floats, with every upgrade modelled in place. All four
  vessels carry the fleet gear kit (crane, harpoon, turbine, radar) on mounts that show progression: rigged, then
  fitted, then engineered. The fittings (job box, dash compass, drum rack, dashboard console) are on every vessel, and
  each vessel has its own vehicle cradles or davits.
- **The world.** Phase 2 rebuilt the finds, the flotsam, the coast props, both vehicles and six landmarks.
- **Already on-direction:** the drowned towers, tanker, rig, the settlement, atoll and outpost kits, sky, ocean,
  weathering shader and HUD.
- **Built but behind `?look=jury`** (`src/state/look.ts`). The 5.6-head Jury-Rigged captain and Rustfang raider (same
  rig and clips, retuned gait), the Jawboat, Driftholm's Signal Stack, the Jury pier props and The Rustfang Toll.
  Normal play still shows the older cast. Its last tricorn was replaced by a salvage helmet in #66, but the
  proportions and costumes are still the old ones.
- **Experiment framework** (`src/state/experiments.ts`): four experiment ids are registered. None has any gameplay
  yet, because no code path calls `store.exp(...)`.

**Measured cost after Phase 2** (closeout, gameplay camera): 129–169 draw calls and about 420–433k triangles with
every upgrade fitted. The one recorded concern is about 30 extra draw calls from stowed vehicles drawn as live scenes.
It only affects saves that own both vehicles, and the real-device playtest passed. It is not acted on here.

---

## 3. Remaining gaps

### 3.1 Visual and direction gaps, ranked by how much of a session they are on screen

| # | Gap | Evidence | On screen |
|---|---|---|---|
| 1 | **The words describe the old objects.** Phase 2 rebuilt the objects, but their names did not change. The milestone "X Marks the Spot" asks you to "dig up your first buried treasure chest", and that chest is now a red toolbox. "Brass Spyglass" is displayed as a telephoto lens. "Brass Compass" is a car dash compass on every vessel. "Lashed Cargo Crate" is a steel job box. "Gold Doubloon" and "Silver Piece-of-Eight" are the two most common valuables | `src/data/items.ts:60,62,109`, `ship.ts:131,139,142,183`, `progress.ts` `m_first_chest`, `ui.ts:1709,1736` | every find card, the shop, the catalog and the map sheet |
| 2 | **The captain.** The player's character is on screen every second of play, and is still the pre-Jury cast. The approved 5.6-head version exists, but only behind a URL flag | `docs/jury-rigged/README.md`, style guide §10 | always |
| 3 | **Rustfang.** The default raiders are the old cast. The Jawboat and the 5.7-head raider are built but sit behind the flag | same | every Reach trip, raider events |
| 4 | **Crew and townsfolk.** Six crew ride on deck, and the townsfolk staff every harbour. The Jury pass never reached them (Jury README, "Not done") | same | on deck all the time, and at every port |
| 5 | **Settlements have no signature.** Rooftop Hollow and Rig Helios read correctly as kit architecture but are generic. Driftholm's built signature, the Signal Stack, is behind the flag | reforged row 9, `places-1/2.jpg` | docking, which happens on every trip |
| 6 | **Default colours on the three bigger vessels.** "Bare Driftwood" tints the Ironwake's steel `TBI_Paint` brown, and the Trimaran and Brig as well. This breaks style guide §11.8 ("unpainted means as found") | `shipModel.ts:664–672, 755–761` | mid and late game, always |

One honest note on the constraint. The strongest pirate silhouette left in the game is the timber hull with canvas gaff
and square sails on the Trimaran and the Brig (see `batch4_sloop`, `batch4_brig`). Keeping those vessels' geometry
means it stays. D1 is the only lever left inside the constraint, and it can only change colour.

### 3.2 Gameplay gaps

| # | Gap | Evidence | Recommendation |
|---|---|---|---|
| G1 | **The game has no ending.** The Captain's Log ends on "Find the Last Summit: *Your chart points beyond the edge of the map. To be continued…*". The legendary Chart of the Last Summit and Wren's arc beat set up a payoff that does not exist | `progress.ts:110`, `items.ts:128`, `arcs.ts:94` | the most meaningful gameplay gap. It is too big to add as a batch here, so it should headline **Phase 4** (D3) |
| G2 | **The Wild Cards are unbuilt.** The framework works, but there are no experiments | `docs/phase3/PLAN.md` | keep them on their own track. Marque must come before Take Her (as that plan says) |
| G3 | **Older backlog items** from the 2025 production report: crew working during salvage, raider escalation (boarding, a bounty board), the diving view, travelling traders | `PRODUCTION-REPORT.md` §8 | not re-audited for this proposal. Some have been partly met since (raiders on runners, sea events). Re-rank them when Phase 4 is planned |

Phase 3 is kept to art direction on purpose. Mixing an endgame build into a visual phase would make both harder to
review through the live link.

---

## 4. Implementation sequence

Each batch is one pull request: built, validated, merged on green CI, with a live link. The order follows how much of a
session each batch is on screen, then its risk. Cheap and safe goes first, then the work that touches the
always-visible captain.

### Batch 1 · Words and icons (vocabulary and finds)

**Built.** The names below were drafts; what shipped, and why each changed or stayed, is in `README.md`.

Text and icons only. Ids, prices, stats, effects, recipes and the save format stay unchanged.

| Today | Proposed (drafts, for your edit) | Why |
|---|---|---|
| Gold Doubloon | **Ferry Token** (brass transit token) | the commonest valuable. It was the reforged plan's "transit token" |
| Silver Piece-of-Eight | **Pre-Flood Silver** (a commemorative coin) | |
| Brass Spyglass | **Telephoto Lens** | the trophy model already is one |
| Brass Compass (upgrade) | **Dash Compass** | what every vessel now carries |
| Lashed Cargo Crate (upgrade) | **Site Job Box** | the same |
| Ash-Wood Rudder (upgrade) | **Oversize Rudder** | must stay true on all four vessels: it is a stop sign on the skiff and timber elsewhere |
| Milestone "X Marks the Spot" / "buried treasure chest" | e.g. **"Dug It Up"** / "dig up your first buried cache" | the containers are a toolbox, a cool box and a safe |
| "Treasure maps" (sheet title, empty state, compass description) | **"Marked charts"** (D2) | art pass 3 already draws them as salvaged survey charts |
| Coin / spyglass icons | redrawn in the existing VectorCraft icon set (`creative/ui-drowned`) | the icon has to match the new name |

**Rule for every rename:** a name has to be true on every vessel and every model that shows it. Names that already work
stay: ship's bells (the bell models are trawler bells), the sextant, pearls, rings and the Lightkeeper's bar. The word
"treasure" can stay in code. Only player-facing strings change.

**Also checked in this batch:** Old Wren's voice lines and captions (`public/audio/vo`, `src/game/narration.ts`) must
not say a renamed word. A grep of narration, characters and the audio pack found no match. The VO scripts in
`creative/audio` get the same check before merge.

### Batch 2 · The captain and Rustfang (graduate the Jury-Rigged cast)

**Built.** What shipped, the guardrail trims and the Toll's balance are in `README.md`.

- Make the Jury captain and Rustfang raider the default look, following the graduation rule in `docs/phase3/PLAN.md`:
  remove the gate, keep the old models as history, and add them to the main e2e run.
- Make the Jawboat the raiders' boat. The raiders' wave runners (helm pass) stay.
- **The Rustfang Toll** is a new place on the default map with patrols. Because it is a small gameplay addition, it
  ships only if you approve it (D4). Otherwise it stays behind `?look=jury`.
- **No vessel changes.** The captain's seat, hips, feet and grip numbers belong to each vessel and do not move. The new
  proportions are fitted through the helm IK (`src/player/helm.ts`) on all four vessels and the Wave Runner.

### Batch 3 · Crew and townsfolk

**Built.** What shipped, and why no portrait changed (no 3D figure is a portrait character), are in `README.md`.

- Run the same proportion pass (`creative/3d-characters/scripts/survivors.py`, `JURY` / `jury_warp`) on the six crew and
  the townsfolk. It keeps the same 22-bone rig, weights and clips.
- Costumes follow faction logic. Driftholm is round, layered and lashed. Rig Helios is industrial: hi-vis, hard hats,
  coveralls cut down. Rooftop Hollow is fishing kit: waders, net floats, a cool-box seat.
- The eight harbour portraits (`docs/portrait-pass/`) are updated wherever a costume changes, so a dialogue portrait
  always matches the figure on the pier.
- Deck positions on all four vessels stay where they are. Crew must fit the existing spots.

### Batch 4 · Settlements: one signature structure each

| Settlement | Signature | What it was |
|---|---|---|
| Driftholm | **Signal Stack** (graduated from the Jury look, plus the Jury pier props) | already built and measured |
| Rooftop Hollow | **rooftop water tanks and a satellite-dish farm**: dishes turned up as rain catchers and drying racks | a drowned apartment block's roof plant |
| Rig Helios | **flare-stack market**: the flare boom becomes a lit market street of stalls on its gantry, and the flare tip is the beacon | the platform's own flare boom |

These are built through the Phase 2 pipeline (`patch_kit.mjs`, `JOIN=1`) as static kit nodes. Dock radii, docking
paths and colliders stay unchanged. Each structure has to read from the sea at the distance the docking camera first
sees it.

### Batch 5 · The Ironwake's default palette (D1, approved)

Colour only, with no geometry changes, and on the Ironwake only. Her default palette becomes weathered industrial
steel, oxidation and salvaged metal; paint bought from Odessa still goes over it. The Trimaran and the Brig keep their
current defaults. The default paint cosmetic's name ("Bare Driftwood") is renamed in this batch, together with the
colour change, so the name and what it shows change at the same time (it was moved here from Batch 1).

---

## 5. Expected impact on the player experience

| Batch | What the player notices |
|---|---|
| 1 | What a find says and what it looks like finally match. Picking up a "Ferry Token" or digging up a toolbox tells the same story as the object on screen. This is the cheapest gain, and it shows on every trip |
| 2 | The biggest visible change in the phase. The character you look at the whole time becomes the approved Jury-Rigged survivor, and raiders get a silhouette you can tell apart at a glance (the Jawboat's jaw) |
| 3 | The boat feels crewed by people from this world. Ports feel populated by distinct communities rather than one cast in different hats |
| 4 | Each port is recognisable from the horizon, which helps you navigate and gives arriving a payoff |
| 5 | Mid and late game vessels stop defaulting to driftwood brown, so they look like steel boats unless you paint them |

---

## 6. Decisions (approved)

| # | Decision | Recommendation |
|---|---|---|
| **D1** | Default colours (colour only) | **Approved for the Ironwake only**: weathered industrial steel, oxidation, salvaged metal |
| **D2** | "Treasure map" becomes "marked chart" in player-facing text | **Approved** (Batch 1) |
| **D3** | The Last Summit endgame (G1) | **Approved as the Phase 4 headline** |
| **D4** | The Rustfang Toll as a default-map location in Batch 2 | **Approved**, without unnecessarily disrupting progression or economic balance |

---

## 7. Technical dependencies

| Batch | Depends on |
|---|---|
| 1 | `items.ts`, `ship.ts`, `progress.ts`, `ui.ts` strings. VectorCraft icons (`creative/ui-drowned`, `src/ui/iconsDrowned.ts`). Tests that pin names (to update), and a check of the VO scripts |
| 2 | `src/state/look.ts` and `src/world/jury.ts` (gate removal). The Jury shader extension becomes the default path: today it compiles "only where needed" (d193401). `src/player/helm.ts` IK on four vessels and the runner. `src/world/raiderRunner.ts`, `src/world/crewBatch.ts`, `tests/jury.test.ts`, `scripts/jury-leak.mjs` |
| 3 | The MeshCraft character script and its rig and clip contract, `crewBatch.ts`, the portraits (`src/ui/portraits.ts`), and every vessel's crew deck spots, read-only |
| 4 | `creative/3d-reforged/patch_kit.mjs`, the settlement kits, `src/world/drowned.ts` and `environment.ts` placement, and the colliders and docks in `src/data/world.ts`, read-only |
| 5 | `buildShip` tint path (`shipModel.ts`). It needs each vessel's authored colour under `TBI_Paint` to be a credible found colour. Check that first, and if it is not, D1 becomes a colour pick |

## 8. Performance risks

These are measured per batch against the Phase 2 closeout numbers. Nothing is optimised in advance.

| Risk | Where | How it is watched |
|---|---|---|
| Skinned draw calls and memory from the larger character GLBs | 2, 3 | `renderer.info` at Driftholm, the Reach raider event and a full deck of crew. The Jury pass already showed one skinned draw per crew group. Measure memory with `jury-leak.mjs` |
| Shader variants when the Jury extension becomes the default path | 2 | count of compiled programs, plus a first-frame hitch check at boot |
| Settlement triangles near docks, where the camera is closest | 4 | each node under the 3k kit budget, each file under 400 KB, and no new draw calls (joined static nodes) |
| The existing +30 draw calls from stowed vehicles | none | known and accepted. Re-measure only if a batch changes vehicle drawing (none should) |
| Real-device frame time | 2, 3 | SwiftShader cannot measure it. **A device check by you is part of acceptance for Batches 2 and 3** (the iPhone checklist in `docs/jury-rigged/IPHONE-CHECKLIST.md`) |

---

## 9. Acceptance criteria

### Every batch

- **Vessels untouched.** No diff to any vessel `.glb`, to `REFORGED_SKIFF`, `GEAR_SEATS`, `HULLS`, upgrade stats,
  prices or effects. `tests/reforged.test.ts` and `tests/world_reforged.test.ts` pass unchanged.
- **Saves.** Existing saves load with no migration. Every id is unchanged.
- **Checks.** `npm test`, the build, the CI e2e script, and the wake and turn checks all pass.
- **Captures.** Matched before/after captures in the game at iPhone 13 portrait (noon, dusk, night), committed under
  `docs/reforged/phase3/screens/`.
- **Cost.** Draw calls and triangles reported against the closeout table. No unexplained increase.
- **Docs.** `docs/reforged/phase3/README.md` build log, and the style guide updated wherever a rule was learned.
- **Live link** posted with each merged PR.

### Per batch

| Batch | Accepted when |
|---|---|
| 1 | No player-facing string says doubloon, piece-of-eight, "X marks", buried treasure chest, brass spyglass, brass compass or bare driftwood. Every renamed upgrade is truthful on all four vessels (checked against `batch4_*` boards). Every renamed item's icon matches its name. No VO line or caption contradicts a new name. A test pins the renamed strings |
| 2 | With no URL flag, a new game and an existing save both show the Jury captain and raider. At the helm on all four vessels, both hands stay on the tiller or wheel and both feet on the deck, with no clipping, at gameplay and close cameras. Raider riders sit correctly on runners. The Jawboat reads as Rustfang at the widest zoom. `?look=jury` is retired or becomes a no-op. The memory leak check passes. Your device check passes |
| 3 | All six crew and the townsfolk use the new proportions on the same rig, and every clip (idle, walk, dig, sit, cheer, attack) plays without skin tearing. Crew stand on their existing deck spots on all four vessels with no clipping into machines or fittings. Each portrait matches its figure. Your device check passes |
| 4 | Each settlement can be named from its silhouette alone at the docking camera's first sighting (blind test on the captures). Docking, dock radii and colliders are unchanged, and the e2e docking steps pass. No new draw calls |
| 5 | Unpainted, the Ironwake reads as weathered industrial steel at gameplay distance (noon, dusk, night). Every bought paint still applies as before. The skiff, Trimaran and Brig are unchanged |

---

## 10. Not in this phase

- Vessel hulls, rigs, upgrade models, the gear kit, mounts, cradles and davits.
- Sky, ocean, lighting, the HUD, and any finished Phase 2 asset.
- The Wild Card experiments and the Last Summit endgame (D3, next phase).
- Performance optimisation without a measured problem, including the stowed-vehicle draw calls.

## Future initiatives (outside Phase 3)

- **Named NPCs and settlement population** (recorded at the Batch 3 review). Give the eight harbour characters (Pip,
  Marlo, Wren, Odessa at Driftholm; Old Sal and Nori at Rooftop Hollow; Foreman Dace and Vik at Rig Helios) figures of
  their own that match their portraits, and give Rooftop Hollow and Rig Helios townsfolk of their own. A separate
  worldbuilding initiative with its own proposal: new character models, download budget and placement, none of it
  started in Phase 3.
