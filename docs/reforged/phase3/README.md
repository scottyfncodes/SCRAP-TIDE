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
