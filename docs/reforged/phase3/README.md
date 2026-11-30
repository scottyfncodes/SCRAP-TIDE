# Phase 3: People, Places and Words Reforged

Proposal, approval record and guardrails: `PROPOSAL.md`. This file is the build log, one section per batch.

## Batch 1: words and icons

Phase 2 rebuilt the things the player handles, but their names still described the old ones: the "buried treasure
chest" is a red toolbox, the "Brass Spyglass" on deck is a camera lens, the "Brass Compass" is a car's dash compass on
every boat. This batch makes the words on screen describe the world that is on screen.

**What it touches:** names, descriptions and on-screen text, plus four item icons. **What it doesn't:** every id, price,
value, stack size, rarity, effect, recipe, drop table, model and the save format. Saves load unchanged.

### How the audit was done

Every player-facing string source was read: items, upgrades, vessels, cosmetics, play-effect lines, milestones, the
first voyage, the Captain's Log, renown titles, sets, chart fragments and clues, rumours, character arcs, the
settlement and shipwright screens, the Maps & Charts sheet, the cache reveal, toasts and the help card, and Old Wren's
voice lines and captions. Each string was checked against two questions:

1. Is it romanticized piracy rather than maritime survival? (Doubloons, pieces of eight, "X marks the spot", buried
   treasure chests, a parrot.)
2. Does it still describe what the player now sees? (Phase 2 rebuilt the models; several descriptions still described
   the old ones.)

Authentic nautical words stay, per the guardrails, even where pirate fiction also uses them.

### Changed

| Where | Was | Now | Why |
|---|---|---|---|
| Item | Gold Doubloon | **Bullion Coin**: *"One ounce of gold, still sealed in its plastic capsule. Somebody bought these for the end of the world. It came."* | the commonest valuable, and the purest pirate word in the game. A prepper's coin is the same gold with a story about this world |
| Item | Silver Piece-of-Eight | **Cut Silver Dollar**: *"Cut into wedges for making change at the rig market."* | keeps the joke (cut for change) and makes it an adaptation of scarcity rather than Spanish treasure |
| Item | Brass Spyglass | **Telephoto Lens**: *"The front glass is cracked, so everything looks like two of itself."* | the deck trophy has been a camera lens since Phase 2 |
| Item | Sunburst Mask (description) | *"A goalie's mask, hand-painted with a sunburst and signed inside by the whole team. They played on ice. Ice."* | the trophy is a goalie's mask; "hammered gold … not made for a human face" described the old idol. The name was still true and stays |
| Item | Unsent Letter | "…the island is lovely, the **jet skis** are not." | was "the parrot" |
| Upgrade | Brass Compass | **Dash Compass**, a car's dash compass on a bent bracket | what every vessel carries since Phase 2, Batch 4 |
| Upgrade | Ash-Wood Rudder | **Wide-Blade Rudder**, *"cut from whatever was flattest (a road sign does nicely)"* | true on all four vessels: a stop sign on the skiff, steel on the Ironwake |
| Upgrade descriptions | crane "hydraulic boom", radar "lattice mast", harpoon "pneumatic harpoon", cargo "a sturdy crate", fuel "four lashed drums", runner "cradle over the port float", keg "a welded tank", sled "a plank sled", balloon "a drum for a basket … starboard float", winch "a drum winch" | each now says what the machine is built from: a ladder and a bicycle, a dish spun by a drill, a drainpipe gun on an extinguisher and an office chair, a site job box, drums and jerry cans in a rack, a beer keg, body boards on a trolley base, a cut-down water tank, a boat-trailer winch | the shop described the old generic kit; several were wrong about where things are stowed |
| Upgrade | Canvas Mainsail (description) | "a proper sail on a proper yard" → "a proper mainsail, cut from the biggest cloth or billboard skin going" | no vessel has a yard for it; the name stays |
| Play effect | "Needle to your treasure X" | "Needle to the X on your chart" | D2 |
| Milestone | **X Marks the Spot**: "Dig up your first buried treasure chest." | **Dug It Up**: "Dig up your first buried cache." | the catchphrase, and the containers are a toolbox, a cool box and a safe |
| Milestones | "Recover 3 different Shipwreck items" · "Catalog 3 Ancient Artifacts" | "Catalog 3 different Salvage Recovery finds" · "Catalog 3 Relics of the Before" | now name the Salvage Log tabs they count, so the player can find them |
| Renown | "dig up a buried chest" | "dig up a buried cache" | |
| Maps & Charts | "Treasure maps and the known world" · "No treasure maps yet" · "Treasure recovered." · "…DIG at the X on treasure maps" | "Marked charts and the known world" · "No marked charts yet" · "Cache recovered." · "…DIG at the X on marked charts" | D2. The chart art was already a salvaged survey sheet |
| Compass hint | "Your Brass Compass will point the way." | the upgrade's own name, read from the data | it can't drift from the shop name again |
| Dig reveal | "A GRAND TREASURE!" · "Buried treasure!" | "A GRAND CACHE!" · "Buried cache!" | |
| Hold and cargo notes, stats | "Treasure chests and story finds always come aboard" · "chests opened" | "Dug-up caches and story finds…" · "caches dug up" | |

**Icons.** Four item icons were redrawn in the game's own SVG icon set (`src/ui/icons.ts`) to match their names: the
bullion coin in its square capsule, the cut dollar with its wedge beside it, a telephoto lens (barrel, rubber rings,
hood, cracked glass), and the goalie's mask with its sunburst paint and wire cage. Each still works as an undiscovered
silhouette. The lens keeps its icon key and colours: the deck trophy chooses its model by that key and is painted in
those colours, and models are out of scope here.

### Kept on purpose

| Term | Why it stays |
|---|---|
| Gold (the currency), Valuables | gold is real and scarce; nothing about it is pirate-specific |
| Sea-chest (the Lantern Rock keeper's), Bronze Ship's Bell, The Gannet's Bell, Navigator's Sextant, Ship in a Bottle | authentic maritime objects that belong to keepers and trawlermen |
| Driftwood, Sailcloth Scrap, Iron Nails, Canvas Mainsail, Cutter Rig + Jib, Copper-Banded Hull, Rope Cargo Nets | real materials and rigs; timber is salvage in this world, not banned |
| Lashed Cargo Crate | still accurate (strapped down, a fish crate on top); its description now names the job box |
| Charts, chart fragments, the X on a chart, "Read the scrap, find the X, dig" | a hand-drawn mark on a survey sheet is how anyone marks a spot; Wren's recorded line ("the landmarks on that map are real") still matches |
| Redfinch's Sun Hoard, the grinning-skull clue | story names; the mascot head was built in Phase 2 to keep reading as a grinning skull from the boat |
| Gilded Hunter, Wreck Raider, Captain's Log, shipwright | not pirate; nautical or scavenger words |

No voice line or caption used a retired word, so no recorded audio needed changing.

### Moved, and noticed

- **The default paint's name ("Bare Driftwood")** was in the Batch 1 draft. It moves to Batch 5 with the Ironwake's new
  palette (D1), so its name changes at the same time as what it shows.
- **Noticed, not changed (models are out of scope):** the Navigator's Sextant trophy uses the same deck model as the
  lens, so on deck it shows as a camera lens. That was the case before this batch too. It is a one-line mapping plus a
  small model, and fits Batch 5 or a later model pass.

### Tests

`tests/vocabulary.test.ts`: no player-facing data string, and no on-screen string in the UI, game loop, salvage,
narration or voice pack, uses a retired phrase. The renamed things keep their ids, prices, effects, icon keys and
milestone rewards. The authentic nautical names are pinned so a later pass can't strip them by accident.
`tests/data.test.ts` knows the two new icon keys.

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch1_*`: the same screens from the build before and after.

| | |
|---|---|
| `batch1_icons_before-after.jpg` | the four redrawn icons, with their silhouettes, names and descriptions |
| `batch1_screens_before-after.jpg` | the Salvage Log (Valuables, Milestones, Sets), the shipwright, Maps & Charts and the cache reveal |

## Batch 2: the captain and Rustfang

The Jury-Rigged captain and raiders, built as a proof of concept behind `?look=jury` (`docs/jury-rigged/`), are the
normal game. Rustfang gets a place on the home waters: the Toll on the harbour approach. Nothing about the four vessels,
their upgrades, stats, prices or the save format changed.

### What changed

| | Was | Now |
|---|---|---|
| The captain | the 7.3-head survivor in a duster and salvage helmet | the **Jury-Rigged captain** (5.6 heads): a sun hat cut from a sail with goggles on the band, a life jacket worn as armour, a rope-wrapped forearm, the same face, scar and red scarf. The retuned walk comes with them (`gait.ts retune()`) |
| Rustfang riders (wave runners) | the old raider: a spiked pauldron each side, a leaf-spring machete | the **Jury-Rigged raider**, astride the same runners (the helm poser seats them) |
| The raider's kit | (on the look visit) a saw blade bolted on one shoulder, spiked bolts on the other, two exhaust pipes standing up off the back | **a cut tyre on the left shoulder, the red road-sign plate on the right, a jerrycan strapped high on the back**: fuel for the runners, and what the Toll takes. Respirator, goggles, red mohawk and the car-bonnet chest plate stay. The weapon is still a saw blade on a scaffold pole: a tool that cuts nets and lines |
| The runner's dress | three rebar spikes on the bow and eight blades welded along the flanks | **a push bar** off the bow (scaffold tube on two posts, a strip of tyre along it), for shouldering a hull aside. The aerial, the rag and the lamp stay |
| The Jawboat | (on the look visit) five teeth under the jaw, four hot-rod exhausts | the jaw is a raked cutwater over the saw blade, with no teeth; **one exhaust**. The road-sign shields, tyre fenders, klaxons, cage outrigger and the rack of other crews' nameplates stay |
| The Toll's barrier | (on the look visit) fourteen saw teeth welded along the boom | **number plates and nameplates from boats that paid**, wired under the boom; **the fuel it collects**, drums and jerrycans under a tarp on the east raft |
| The Rustfang Toll | only on a `?look=jury` visit | **in the normal world** on the harbour approach: two Jawboats, the barrier, the booth with its STOP sign. It is on the world chart from the start |

`?look=jury` now adds only Driftholm's Signal Stack and the pier's bathtub lifeboat and trolley pots, which belong to
Batch 4 (settlements). The earlier `tb_captain.glb` and `tb_raider.glb` stay on disk as history and are no longer
fetched; the character download is the same size within 1 KB (664 KB for the pair, was 663 KB).

### The Toll and the game's balance (D4)

Approved "without unnecessarily disrupting progression or economic balance". How that is met:

- **It sleeps until the captain has crossed Rustfang.** Until the `met_raiders` flag (set the first time Reach raiders
  give chase, which needs the Scrap Trimaran), the two Jawboats hold station alongside the barrier's rafts and never
  give chase. A new captain in the skiff sails past them on the first voyage and is not touched. The first time the
  captain comes within 64 m, a toast (never a modal) says what it is: *"The Rustfang Toll: their barrier on the
  harbour approach. They let Driftholm boats by. For now."*
- **Awake, it is a checkpoint, not a hunting ground.** Its ring is 24 m (40 m on the look visit), so the crews give
  chase only to a boat that comes through the barrier lane, and patrol tightly round the gate. The ring stays clear of
  the Sunken Tower (the first salvage site; its rim is 30 m from the Toll's centre) and of Driftholm's dock. A test
  holds both margins.
- **The economy is untouched.** The Toll is not one of the data `RAIDER_ZONES`, which is what raises wreck tiers near
  raiders (`wrecks.ts`), so loot near home is exactly as before. Rams and cargo snatches use the same rules as every
  raider zone.
- **Saves.** One new entry in the existing flags list (`seen_toll`, for the one-time toast). No migration; old saves
  load as they did.

### Kept on purpose

- **The saw blade on a pole** and **the Jawboat's saw-blade cutwater.** Each is one recognisable tool doing a job, and
  the cutwater is the Jawboat's silhouette at phone distance. The guardrail is about excess and ornament, so the
  spikes, the bolted-on blade, the exhaust stacks and the barrier teeth went.
- **Bare Driftwood and the Navigator's Sextant trophy model** stay deferred to Batch 5, as instructed.

### Validation

- `npm test`: 563 pass. New: `tests/batch2.test.ts` (the default cast files; the raider built without spikes, the
  shoulder blade or exhausts; the Toll crewed by Jawboats and asleep until `met_raiders`; not a data raider zone; its
  ring clear of the Sunken Tower and Driftholm; the Jawboat still one draw ≤ 2,700 triangles; the gate without teeth).
  `tests/models.test.ts` checks the Jury pair's clips.
- **The raider model** rebuilt through the character pipeline (`creative/3d-characters/scripts/rebuild.sh jury_raider`,
  MeshCraft, Blender): 6,388 triangles, 22 joints, Idle and Attack, validation 0 fails (one warn: origin not centred,
  as every character). Review renders in `creative/3d-characters/jury_raider/previews/`.
- **CI on the PR**: unit tests, build, the end-to-end gameplay script, the wake and turn checks. The end-to-end script
  gained three checks: the Toll is on the approach with two Jawboats holding station before `met_raiders`, even with
  a boat inside the barrier; after `met_raiders`, a boat through the lane is chased; every Jawboat carries its crew of
  two (with every runner still carrying its rider).
- **The helm on all four vessels**, measured in the game (`scripts/batch2-shots.mjs`): the steering hand's distance from
  the tiller or wheel rim, and the feet.

| Vessel | Stance | Hand off the helm, before → after | Feet apart, before → after |
|---|---|---|---|
| Patchwork Skiff | seated at the tiller | 0.000 → 0.000 m | 0.50 → 0.49 m |
| Scrap Trimaran | seated at the tiller | 0.009 → 0.012 m | 0.28 → 0.27 m |
| Salt Brig | standing at the wheel | 0.082 → 0.078 m | 0.32 → 0.30 m |
| Ironwake | standing at the wheel | 0.000 → 0.000 m | 0.32 → 0.30 m |

The Brig's hand sits about 8 cm off the wheel rim with either captain: it was so before this batch (the wheel sits a
little beyond a natural reach from the Brig's helm spot) and the new captain is slightly closer. It reads as a hand on
the wheel at gameplay distance. Fixing it means moving the Brig's helm numbers, which the vessel freeze rules out; noted
for a vessel pass if one is ever approved.

### Cost (measured, iPhone 13 viewport, software GL: draw calls and triangles only)

| Frame | Draw calls before → after | Triangles before → after |
|---|---|---|
| Skiff at the helm, near Driftholm (Toll in range) | 97 → 99 | 544k → 583k |
| The Toll from the sea | 96 → 102 | 464k → 494k |
| Driftholm, on foot | 115 → 120 | 483k → 513k |
| A Rustfang rider alongside, the Reach | 133 → 133 | 331k → 331k |
| Reach raiders | 133 → 132 | 344k → 344k |

- In the Reach nothing changed: the new rider costs what the old one did.
- Within about 280 m of the Toll (which includes Driftholm), its two Jawboats, their four crew and the gate add 2 to 7
  draw calls and about 30 to 38k triangles (6 to 7 %). Each Jawboat's crew is one skinned draw (`crewBatch.ts`), as the
  look visit measured. This is the cost of the Toll existing; nothing was optimised in advance. The real-device check
  the proposal asks for (frame time near Driftholm with the Toll in view) is the open item for your device.

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch2_*`: the build before and after, same frames.

| | |
|---|---|
| `batch2_helm_before-after.jpg` | the captain at the helm of all four vessels |
| `batch2_toll_before-after.jpg` | the harbour approach: the Toll from the sea at noon and dusk, and the captain on foot at Driftholm |
| `batch2_toll_detail.jpg` | the Toll close: barrier, booth and STOP sign, the two Jawboats with their crews |
| `batch2_raiders_before-after.jpg` | a Rustfang rider alongside the Trimaran, Reach raiders at noon and dusk, the Ironwake at dusk |
| `batch2_rider_detail_before-after.jpg` | the rider close: jerrycan, road-sign plate and respirator, the push bar's runner |
| `batch2_raider_model_before-after.jpg` | the raider model: the look visit's (saw blade, spikes, exhausts), then the rebuilt one from the front and back |

## Batch 3: crew and townsfolk

The six crew and Driftholm's townsfolk join the captain and the raiders in the 5.5-head cast, on the same rig and
clips, dressed by where they come from. Nothing about the vessels, the deck spots, upgrades, stats, prices, saves or the
Batch 2 assets changed.

### What changed

| Who | Home | Proportions | Kit |
|---|---|---|---|
| Juno, mechanic | Driftholm | 5.5 heads (female frame) | unchanged: goggles, apron, a tyre on the shoulder, the wrench |
| Tomas, fisher | Rooftop Hollow | 5.5 heads, a slight stoop | **a cord of orange trawl floats** across the chest and **dark rubber waders** in place of the road-sign pauldron: fishing kit, not armour |
| Kai, lookout | castaway | 5.5 heads, slight build | unchanged: the hazard-orange tarp poncho, goggles, binoculars |
| Mara, navigator | Rig Helios | 5.5 heads (female frame) | **the rig's white hard hat** (ridged, short peak, a red company sticker) in place of the headwrap; the long coat, glasses and spyglass stay |
| Bram, salvager | castaway | 5.5 heads, the broadest shoulders on deck | **the spiked bolts come off** his shoulder plate; the tyre, rope coil and grapple stay |
| Ines, defender | Rig Helios | 5.5 heads (female frame) | **a cone-orange hi-vis rig vest** (the Helios accent, STYLE-GUIDE §5a) in place of the car-bonnet chest plate; **the spiked bolts come off**; the red road-sign plate, the tyre and the harpoon stay |
| The trader, the elder, the dockhand | Driftholm | 5.5 heads (the elder stoops) | unchanged: Driftholm already dresses round, layered and lashed |

- **Same rig.** The proportion pass is the one approved for the captain (`survivors.py`, `JURY` / `jury_warp`): each
  figure starts from the captain's profile, with the bones changed only where the person differs. Same 22 joints,
  weights and clips; the clip translations scale with the new hip height.
- **Same height relative to the captain.** The new models stand about 15 % shorter. In the game they are drawn at
  `CAST_SCALE` (1.08, `src/world/assets.ts`), which keeps the captain (at 1.16) about 10 % taller than the crew, as
  before. Everyone is about 8 % shorter than before, together: the change the captain had in Batch 2. A test holds that
  the captain stands tallest on deck.
- **Accent colours fade, never rust**, as on the captain: the cast's floats, vests and stickers are tagged as plastic.

### Deviations from the proposal

- **No 3D figure is a portrait character, so no portrait changed.** The proposal assumed the dialogue portraits had
  figures on the pier. They do not: Driftholm's four shopkeepers and four dockside folk rotate through three generic
  townsfolk (trader, elder, dockhand), and Rooftop Hollow and Rig Helios have no figures at all. None of those three
  changed costume, so every portrait already matches what it showed before. Giving Pip, Marlo, Wren and Odessa their
  own figures (and the Hollow and Helios their townsfolk) would be new characters: a scope decision for you, not part
  of this batch.
- **Faction costume lands on the crew.** With no townsfolk at the Hollow or Helios, the Hollow and Helios kit goes on the
  crew who come from there (`crew.ts`): Tomas, Mara and Ines.
- **One change considered and dropped:** a life jacket for the dockhand. With the captain, Ines and Kai already in
  orange, a fourth orange torso flattened the cast; he stays as he was.

### Validation

- `npm test`: 575 pass. New: `tests/batch3.test.ts`: every crew and townsfolk asset has a 5.5-head profile, no one wears
  spiked bolts, the Hollow and Helios kit is where the proposal put it, each model keeps 22 joints and its Idle,
  stands 1.4 to 1.6 m in the bind pose, stays inside the 420 KB file budget, and at `CAST_SCALE` is shorter than the
  captain at 1.16. `tests/models.test.ts` still checks every clip by name.
- **The nine models** rebuilt through the character pipeline (`creative/3d-characters/scripts/rebuild.sh <asset>`,
  MeshCraft, Blender): 5,302 to 6,290 triangles each, validation 0 fails (two warn that the origin is not centred, as
  the captain does). The rebuild is deterministic: run twice, byte-identical files.
- **On deck, all four vessels** (`scripts/batch3-shots.mjs`): every crew member stands on their existing spot, nobody
  inside a cabin, a machine or a rail; the Cheer clip plays with arms raised and no skin tearing (`batch3_cheer_detail`).
- **CI on the PR**: unit tests, build, the end-to-end gameplay script, the wake and turn checks.

### Cost (measured, iPhone 13 viewport, software GL: draw calls and triangles)

| Frame | Draw calls before → after | Triangles before → after |
|---|---|---|
| Skiff, one crew | 102 → 101 | 554k → 553k |
| Trimaran, two crew | 128 → 126 | 561k → 561k |
| Brig, three crew | 112 → 111 | 564k → 564k |
| Ironwake, four crew, cheering | 101 → 100 | 569k → 569k |
| Driftholm pier, eight townsfolk | 100 → 100 | 597k → 597k |

No change: the new models are the same one draw each and within a few hundred triangles of the old. Download: the nine
files are 2,552 KB, was 2,536 KB (+0.6 %).

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch3_*`: the build before and after, same frames.

| | |
|---|---|
| `batch3_cast_lineup_before-after.jpg`, `batch3_cast_lineup_back.jpg` | the nine models, before (top) and after (bottom; drawn 15 % larger so the costumes compare at the same height) |
| `batch3_decks_before-after.jpg` | crew on deck on all four vessels |
| `batch3_cheer-and-townsfolk_before-after.jpg` | the Ironwake's crew cheering, the Brig from the other side, Driftholm's pier and dockside |
| `batch3_cheer_detail.jpg` | the cheer close: Mara's hard hat, Ines's vest and harpoon, arms up |
| `batch3_trader_detail.jpg` | a Driftholm trader close, before and after |
| `batch3_dusk_before-after.jpg` | the same at dusk |

## Batch 4: settlements, one signature each

Every port can now be named from the sea by one structure built from what was already there. Driftholm's **Signal
Stack** and the pier's bathtub lifeboat and trolley pots leave `?look=jury` unchanged and where they were approved.
**Rooftop Hollow** wears a canopy of salvaged satellite dishes doing every job but receiving. **Rig Helios** has moved
into its own flare boom. `?look=jury` is retired. Nothing about the vessels, docks, dock radii, colliders, upgrades,
stats, prices, saves or the Batch 2 and 3 assets changed.

### What changed

| Port | Signature | What it does there | Night |
|---|---|---|---|
| Driftholm | **the Signal Stack** (unchanged: containers, a white tank, a scaffold lattice leaning 3° on its guys, a dish crow's nest, the re-glazed traffic light, the windsock), the **bathtub lifeboat** on its pipe davit and the **trolley lobster pots** | built for the Jury-Rigged look (`docs/jury-rigged/`), now in the normal world at the same coordinates | the traffic light and the Stack's festoon bulbs, as approved |
| Rooftop Hollow | **the dish farm** on the apartment block's roof (`dishFarm`, `src/world/settlements.ts`): four big dishes turned **face-up on masts as rain catchers**, standing water in their bowls, a drainpipe dropping from each one's centre into **two roof tanks on a scaffold stand** (a white plastic one and a patched galvanised one); three smaller dishes **stacked on a pole as drying trays**, split fish laid out in them and strung from the pole to the parapet; one dish **hung upside down as a parasol** over the gutting bench; a hose from the tanks over the parapet and down the face to the pontoon | the biggest catcher (12 m across, off a drowned teleport station) is the highest on purpose: the higher the dish, the more head the water has into the tanks. None points at the sky at a dish's old angle, and every one shows its new job from the water (a bowl on a stalk, a stack of trays, an umbrella) | a caged work lamp under the parasol over the lamplit bench, a hand lamp where the ladder from the pontoon reaches the parapet |
| Rig Helios | **the flare-boom market** (`flareMarket`): the boom's bare strut becomes the bottom chord of a scaffold-tube box truss, **scaffold boards laid up its back as a stair street** from the lower deck to the flare, a rope handrail each side. Stalls hang wherever they fit: **a 20 ft container slung on four chains** under the outer bays, its doors swung open as the shop front; **a white site cabin** slung under the last bays; **half a container on a chain-hung landing**; **a tarp lean-to** selling tyres and jerrycans; **a crane's man-basket** as a cook's stall with a drum stove; a landing out over the water hung with floats; a **bucket on a rope** to the boats below | it is the platform's own boom, still carrying its flare: the stalls are slung from the structure (chains, slings, plank landings), not built as a market. The rig's flame at the tip is the port's beacon, with a windshield of cut drum halves round its foot | a work lamp over each counter, the container's lit interior, the cabin's window, a floodlight under the first bay on the water where boats tie up, and the flare |

- **`?look=jury` is retired.** `src/state/look.ts` is gone; nothing reads the parameter, so an old link opens the normal
  game on the real save. The measurement hooks moved behind a developer flag, **`?dev=measure`** (`src/state/dev.ts`):
  `window.__probe`, the Signal Stack's `env.probe` and the signatures' `drowned.probe`, plus the accent-mask shader in
  every material. A measurement visit is a sandbox (never saved) and is linked from nowhere. It is a URL flag rather
  than a development-build-only switch because the measurement has to run on the production build. The `jury-*`
  scripts now open `?dev=measure`.
- **The Signal Stack is unchanged**: same code, same coordinates (beach at x = 12, the lifeboat at the pier end + 14 m,
  the pots at + 23 m), the same 2,552 + 960 glowing triangles and 2,384 for the pier props, now pinned by a test.
- **Built from the code that built the Signal Stack**, in its kit (`Kit`, `src/world/jury.ts`), and merged into each
  port's existing static batch. Above the waterline only (a roof, a boom), so it adds no colliders and no hazards.

### Deviation from the proposal

- **Procedural kit geometry, not a Blender patch.** The proposal said the signatures would go through the Phase 2
  pipeline (`patch_kit.mjs`, `JOIN=1`) as static kit nodes. They are built in code instead, exactly as the Signal
  Stack was: each lives in the port's existing batch, so there is no file, no download (+3 KB gzipped of code), and
  the budget the proposal set for those nodes is held by a test (≤ 3,000 lit and ≤ 1,100 glowing triangles each).
- **One existing piece was merged, to keep "no new draw calls".** The Hollow had no lit windows (its shanty's windows
  are lit at random and none came up), so its work lamps made the Hollow's first glow mesh: one more draw. The roof's
  water module (`mod_water`), static and drawn as its own model (one draw per material), is now merged into the same
  batch, like every other static piece of a settlement. Same node, same place, no collider either way (it is on the
  roof). Net: no change in draw calls (measured below).
- **A pre-existing bug fixed at Helios.** The rig's flare "flicker" scaled its glow mesh, which is the flame and the lit
  windows merged and placed about the rig's origin 35 m away: the flame swung up to ~2 m off its tip and the windows
  swam. Invisible against a bare strut, obvious once a windshield sits round the tip. The flicker is now a brightness
  flicker on its own copy of the glow material: nothing moves, same shader.

### The approach bearings

There is no separate docking camera: the player approaches every port on the sailing camera. The captures use that
camera on the bearing players actually arrive on, at 320 m (first sighting), 160 m (the approach) and 70 m (dock
range). Driftholm from its harbour mouth; Rooftop Hollow from Driftholm's side (60°: the direct line from Driftholm
crosses an island, and a southern line crosses a sandbar); Rig Helios from Rooftop Hollow.

Two things the captures showed and the build changed in response:

- **Face-up dishes vanish edge-on from sea level.** The first build's dishes read as thin lines from a boat. They are
  now deeper, bigger and tilted 0.1 to 0.3 rad, so each bowl shows its depth from every side.
- **Helios's boom points west, away from the usual approach.** From Driftholm and the Hollow, the platform hides the
  boom's lower half. The weight of the market (the container, the cabin, the man-basket) was moved to the outer half,
  which clears the platform from every bearing but due east.

### The silhouette test

`screens/batch4_silhouettes_blind.jpg` is the blind test: each port in solid black from the approach camera (no colour,
light, fog or signage; sea, sky and boat hidden), in a shuffled order, with the key under the sheet.

- **Every port could already be told apart by its host structure**: a wide low town, a tower block, an oil platform.
  What the signatures change is the read. Rooftop Hollow becomes **a block wearing a broad canopy of discs** (before: a
  block with a turbine), and Rig Helios gains **a thick arm of boxes climbing to the flare** (before: a bare strut).
  Driftholm's Stack is the one vertical over a flat town.
- **Silhouette area** from the approach (160 m): Rooftop Hollow +8.8 %, Rig Helios +5.3 %, Driftholm +2.2 %; at first
  sighting (320 m) +9.6 %, +8.5 % and +2.1 %.

**Each signature's own size on screen** (iPhone 13 portrait, 390 × 664 CSS px, projected from the structure's own
points on a `?dev=measure` visit; the Hollow's roof plant above the roof line, the Helios market above 10 m):

| Signature | First sighting, 320 m | Approach, 160 m | Clears 40 px tall from |
|---|---|---|---|
| Signal Stack (Driftholm) | 31 px tall | 55 px tall | about 220 m |
| Dish farm (Rooftop Hollow) | 24 px tall × 36 px wide | 45 px tall × 69 px wide | about 180 m |
| Flare-boom market (Rig Helios) | 26 px tall × 18 px wide | 46 px tall × 33 px wide | about 180 m |

The 40 px threshold is treated as a floor, not the target. All three clear it on the approach, where the boards show
each one reading as its port; none of them does at 320 m. At that range the whole port is what reads (Driftholm
38 px tall and 235 wide, the Hollow 73 px, Helios 89 px). Making a signature 40 px tall at 320 m would mean building it
about 1.7 times its present size, past anything its host could plausibly carry. The approved Signal Stack is in the same
place: 31 px at 320 m, 55 px at 160 m, 157 px at the harbour frame it was approved at.

### Validation

- `npm test`: 588 pass. New: `tests/batch4.test.ts` (the look module gone and nothing reading the parameter;
  `parseDev`; the hooks only on a measurement visit, which is a sandbox; the Signal Stack and pier props built with no
  flag at their approved coordinates, their triangle counts pinned; both signatures within ≤ 3,000 lit and ≤ 1,100
  glowing triangles, vertex-coloured and lit at night; merged into the existing batches, with no new meshes,
  colliders or hazards; plastic only from the five approved accents; the dish farm on its roof, the market clear of
  the sea; the settlements, docks, dock radii, the rig and the tower where they were). `tests/jury.test.ts` lost its
  `?look=jury` test (the batch 4 test replaces it).
- **Triangles**: the dish farm 2,947 lit + 140 glowing, the flare-boom market 2,988 + 392.
- **CI on the PR**: unit tests, build, the end-to-end gameplay script (docking at Driftholm's pier and at Rig Helios
  included), the wake and turn checks.

### Cost (measured, iPhone 13 viewport, software GL)

Same frames on the build before and after: the sailing camera on each port's approach, noon.

| Frame | Draw calls before → after | Triangles before → after |
|---|---|---|
| Driftholm, 160 m | 68 → 68 | 440.9k → 446.8k |
| Driftholm, 70 m | 60 → 60 | 384.6k → 390.5k |
| Rooftop Hollow, 160 m | 75 → 75 | 460.1k → 463.2k |
| Rooftop Hollow, 70 m | 65 → 66 | 457.8k → 461.1k |
| Rig Helios, 160 m | 55 → 54 | 217.3k → 220.4k |
| Rig Helios, 70 m | 50 → 51 | 216.5k → 219.9k |

(`scripts/batch4-perf.mjs`: medians of two rounds per build, the builds alternated.)

- **No new draw calls.** Every mesh the world builds, counted at boot: **471 → 471**. A per-frame count moves by ±1 in
  either direction from run to run, because the gulls fly in and out of frame; a draw-by-draw diff of the Hollow's
  approach frame (both builds, same pinned frame) shows the only structural change is the Hollow's batch: the roof
  water module's draws gone, the batch's new glow mesh's in, the same number (the frame draws each of them twice).
- **Triangles: +5.9k near Driftholm** (the Signal Stack and the pier props), **+3.1k at the Hollow, +3.4k at Helios**:
  1 to 2 % of those frames.
- **Shader programs: 47 → 47** over the full capture run. No new material: the signatures use the accent material the
  harbour already compiles, and the rig's flicker is a copy of the glow material (same program).
- **Frame time** (software rasteriser at DPR 1: a relative check on one machine, never a device frame rate): within one
  16.7 ms frame step at every port in both directions (for example the Hollow at 160 m, median 333.3 → 333.3 ms; Helios
  at 70 m, 216.6 → 233.3 ms; Driftholm at 160 m, 366.6 → 366.7 ms).
- **JS heap 117.3 → 117.3 MB. Boot** 1.6 → 1.6 s in the capture run (1.1 to 1.6 s from run to run here).
- **Download:** no model files; the game code is +9 KB (+3 KB gzipped).
- **Real-device frame time** is not measurable in software GL. The proposal asked for a device check on Batches 2 and 3,
  not this batch; with no new draw calls, no new shaders and +1 to 2 % triangles, nothing here suggests one is needed.

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch4_*`: the build before and after, same frames (`scripts/batch4-shots.mjs`, `scripts/batch4-compose.mjs`).

| | |
|---|---|
| `batch4_silhouettes_blind.jpg` | the blind test: the three ports in solid black from 320 m and 160 m, before and after, shuffled, key underneath |
| `batch4_details.jpg` | the Hollow's roof and Helios's boom close, in the game's light, at noon and night |
| `batch4_hollow_before-after.jpg`, `batch4_helios_before-after.jpg`, `batch4_driftholm_before-after.jpg` | each port from first sighting (320 m), the approach (160 m) and dock range (70 m), noon and night |
| `batch4_dusk_before-after.jpg` | the three ports on the approach at dusk |

### Not in this batch

- **Named NPCs and settlement population** stay a separate future worldbuilding initiative: the Hollow and Helios still
  have no townsfolk figures.
- **Batch 5** (the Ironwake's default palette, the "Bare Driftwood" rename, the Sextant trophy model) has not started.


## Batch 5: the Ironwake as found, and the Navigator's Sextant

Unpainted, the Ironwake now looks like what she is: an industrial steel boat nobody has painted since she was
salvaged. The default paint is renamed **As Found** so its name says what it shows, and the Navigator's Sextant stands
on deck as a sextant instead of the camera lens it borrowed. Nothing about the vessels' geometry, upgrades, stats,
prices, the save format or the other three vessels' colours changed.

### What changed

| | Was | Now |
|---|---|---|
| The Ironwake, unpainted (D1) | "Bare Driftwood" tinted her steel panels driftwood brown and her trim a darker brown (her own authored colours under the paint were a dusty khaki and sand, not steel either) | **pale weathered galvanised steel** on the hull panels, **red-lead oxide primer** on the trim (rubbing strakes, gunwale, wheelhouse rim), and **a restrained, irregular line of rust at the waterline**: a band up to about 0.3 m above the water whose top edge wavers by up to 0.1 m along her length. Her gunmetal machinery, steel fittings and dark boot-top keep their own colours, so hull, machinery and lower hull stay three values apart |
| The default paint's name | Bare Driftwood | **As Found**. The id (`paint_driftwood`) is unchanged, so every save keeps it owned and equipped. It is true on all four vessels: the skiff keeps her found colours, the Trimaran and the Brig are timber hulls in driftwood, the Ironwake is bare steel |
| The Customize swatch | always the two driftwood browns | what the boat will wear: the skiff's cream and grey, driftwood on the Trimaran and Brig, galvanised and primer on the Ironwake. Bought paints are unchanged |
| The loading stand-in | the Ironwake's code-built hull, shown for a moment while her file loads, in driftwood | the same steel colours as the model (one vessel-aware lookup, `paintColors` in `src/data/ship.ts`, feeds both) |
| The Navigator's Sextant on deck (D2) | the telephoto lens trophy (`trophy_spyglass`), shared with the Telephoto Lens item | **its own trophy, `trophy_sextant`**: a navigator's brass sextant upright in a galvanised cradle on the same brake-disc plinth. The 60° frame with its two lattice rings, the graduated limb, the index arm with its clamp and micrometer drum, the index and horizon mirrors, coloured shades, the telescope and a wooden handle. The brass takes the item's first colour and the shades its second, as every trophy's tint parts do |

- **Bought paints are untouched.** Every paint other than As Found is the same pair of colours on every vessel,
  the Ironwake included, and goes on exactly where it did (a test holds this for every paint and vessel).
- **The skiff, the Trimaran and the Brig** render as they did: their colour path is unchanged.
- **The rust line** is a new option of the existing tint (`tintModel`, `src/world/assets.ts`): a band in the model's
  own metres with a ragged top edge. The Ironwake ships quantized (her vertices are normalised under scaled nodes),
  so the band reads face heights in model space; sail stripes, the existing proportional bands, behave as before
  (tested).

### The sextant, built

`creative/3d-reforged/sextant/build_sextant.py` → MeshCraft (Blender 5.2.3, installed for this batch) → `run.sh` →
`patch_kit.mjs` into `public/models/tb_fittings_kit.glb`.

- **Added, not rebuilt.** The fittings patch would rebuild every trophy, so the sextant is its own patch, delivered
  with a new opt-in option, `patch_kit.mjs --new=trophy_sextant@trophy_spyglass`: a node the kit never had. Any
  other unknown name is still an error. The kit's 23 existing nodes are identical before and after (geometry,
  colours and indices hashed per node).
- **Footprint and attachment.** Origin at the plinth's foot like every trophy, standing on `trophy_base` (top at
  0.14 m), inside the plinth's 0.24 m radius (x −0.21 to 0.22, z −0.08 to 0.07), 0.70 m tall (the bell is 0.70 m).
  It goes on the same trophy spots at the same scale and is merged into the deck's batch like every trophy.
- **Budget.** 804 triangles (the lens was 280, the bell 432, the mask 504; the kit's per-node limit is 3,000).
  MeshCraft validation 14 pass, 0 warn, 0 fail; the three.js engine check passes with vertex colour on every mesh.
  The kit file is 181.8 → 217.6 KB (budget 400 KB).

### Validation

- `npm test`: 603 pass. New: `tests/batch5.test.ts` (As Found keeps the id and stays the new-game default; no
  player-facing "Bare Driftwood"; the Ironwake's default is steel and the other three keep theirs; every bought paint
  identical on every vessel; the swatch matches the boat on each vessel; the boat and its stand-in share one lookup;
  the galvanised hull at least 1.8 times the luminance of her steel fittings and 5 times her gunmetal, all three
  colours muted; a metre band reads model space on a quantized-style mesh, its ragged edge wavers but stays under
  0.55 m, and a proportional sail band behaves as before; the sextant's three nodes in the kit, every shipped trophy
  still there, under 1,000 triangles, the kit under 400 KB).
- **The other vessels and the bought paints, exactly** (`scripts/batch5-boatdiff.mjs`): screenshots cannot prove a
  boat unchanged (the water moves), so every mesh of the built boat is hashed (positions and vertex colours) on the
  build before and after. A few fittings re-randomise their parts on every rebuild; those are found by rebuilding
  once more on the same build and left out.

| Boat | Meshes compared | Differ |
|---|---|---|
| Patchwork Skiff, default | 7 | 0 |
| Scrap Trimaran, default | 34 | 0 |
| Salt Brig, default | 7 | 0 |
| Ironwake, Harbor Crimson | 5 | 0 |
| Ironwake, Honest Rust | 5 | 0 |
| Ironwake, default | 5 | **1** (her hull batch: the intended change) |

- **CI on the PR**: unit tests, build, the end-to-end gameplay script, the wake and turn checks (which sail every
  vessel).

### Cost (measured, iPhone 13 viewport, software GL)

The same frames on the build before and after (`scripts/batch5-shots.mjs`): each vessel at the gameplay camera, noon.

| Frame | Draw calls before → after | Triangles before → after |
|---|---|---|
| Patchwork Skiff | 101 → 101 | 553.6k → 553.6k |
| Scrap Trimaran | 127 → 127 | 555.4k → 555.4k |
| Salt Brig | 106 → 109 | 552.3k → 552.6k |
| Ironwake, unpainted | 98 → 100 | 551.6k → 551.9k |
| Ironwake, Harbor Crimson | 100 → 99 | 551.9k → 551.9k |
| The sextant on the Ironwake's deck | 50 → 51 | 444.7k → 445.3k |

- **No new draw calls.** The tint recolours the Ironwake's own meshes and the sextant is merged into the deck like
  every trophy. Frame-to-frame counts move by 1 to 3 either way from gulls and drifting finds: the Salt Brig, which
  this batch does not touch, moves the most.
- **Shader programs 43 → 43** in every frame.
- **Triangles:** +524 for each sextant on deck (804, was the lens's 280); nothing else.
- **Memory:** the waterline band keeps one more cached copy of the Ironwake's paint meshes (about 1,800 triangles),
  built when she is rebuilt, as any paint change already does.
- **Download:** the fittings kit 181.8 → 217.6 KB; the game code +0.4 KB gzipped.

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch5_*`: the build before and after, same frames (`scripts/batch5-shots.mjs`, `scripts/batch5-compose.mjs`).

| | |
|---|---|
| `batch5_fleet_lineup.jpg` | the four vessels in the default paint at the gameplay camera: before at noon, after at noon, dusk and night |
| `batch5_ironwake_before-after.jpg` | the Ironwake in the default paint at noon, dusk and night, and in Harbor Crimson and Honest Rust (unchanged) |
| `batch5_sextant_before-after.jpg` | the Navigator's Sextant on each vessel's first trophy spot: the lens it was, the sextant by day and night |

## Phase 3 closeout

Phase 3 (People, Places and Words Reforged) is complete: five batches, each built, measured, merged on green CI and
deployed.

| Batch | What it did | PR |
|---|---|---|
| 1 | words and icons: the names describe the reforged objects | #94 |
| 2 | the Jury-Rigged captain and Rustfang by default; the Rustfang Toll in the world | #95 |
| 3 | the crew and Driftholm's townsfolk in the 5.5-head cast | #96 |
| 4 | one signature per settlement; `?look=jury` retired | #97 |
| 5 | the Ironwake as found; As Found; the Navigator's Sextant | this PR |

- **Roadmap reconciled.** `docs/reforged/README.md`: vocabulary, characters, settlements and the default cosmetics are
  done; the Trimaran, Brig and Ironwake hull rebuilds are retired (Phase 3 kept the four vessels as built, with the
  Ironwake's default colours the one approved exception). The proposal's header records all five batches built.
- **Physical device checks for Batches 2 to 5: unverified.** No device result for any of them is recorded in the
  repository, so none is claimed. Batches 2 and 3 named a device check (`docs/jury-rigged/IPHONE-CHECKLIST.md`) as
  part of acceptance; Batches 4 and 5 were measured in software GL only. The last recorded device pass is the Phase 2
  playtest. Each batch's software-GL numbers are in its section above; they are not frame rates.
- **Known issues, recorded without widening scope** (`docs/known-issues.md`, "Phase 3 closeout"): the Brig's hand
  about 8 cm off its wheel (vessel freeze: untouched), the signatures under 40 px at 320 m (accepted), the Toll's and
  the stowed vehicles' measured cost (accepted), and no townsfolk at the Hollow or Helios (named NPCs and settlement
  population are a separate initiative).
- **Not in Phase 3, and untouched:** the Brig helm, named NPCs, settlement population, the Wild Card experiments
  (`docs/phase3/PLAN.md`) and the Last Summit endgame (D3, the Phase 4 headline).
