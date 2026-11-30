# Player-facing words: what is left

Companion to `README.md` §3.8. Every player-facing string source was read: items, upgrades, vessels, cosmetics,
milestones, renown, rumours, arcs and dialogue, voice captions (`src/audio/pack.ts`), toasts, buttons, sheets, share
text, `index.html` and the manifest. What Phase 3, Batch 1 already changed or kept on purpose is not repeated here.

**Class A:** pirate or fantasy; must change. **Class B:** age-of-sail romance the visuals no longer support. **Class
C:** authentic nautical or in character; keep. Proposals change display text only. Ids, prices, effects and the save
format stay.

## Must change or should change

| Where | Now | Class | Proposed |
|---|---|---|---|
| `src/game/daily.ts:99` | raiders in the shared Daily Tide result: 🏴‍☠️ | A | 🚤 (they ride jet skis) |
| `src/ship/shipModel.ts:542` | flag **Colors of the Wren**, drawn as a skull and crossbones on black | A | **The Wren's Call Sign**: Old Wren's call sign and a mast-and-waves glyph, tatters kept |
| `src/game/seaEvents.ts:110` | "Legendary Wreck: The Deep One's Hoard" | A | "Legendary Wreck: Still On Patrol" (with the naval drone, README §4.6) |
| `src/game/seaEvents.ts:263` | "You got the hoard out from under it!" | B | "You got the haul out from under it!" |
| `src/game/seaEvents.ts:271` | "The creature hit the hull!" | B | "The drone rammed the hull!" |
| `src/ui/ui.ts:1049` | default reveal button "Aye". Unused today: every call passes its own label | A | "Right" |
| `src/data/items.ts:74` | **Carved Turtle Idol** | B | **Jade Turtle Paperweight**: "Green stone, worn smooth by hands and tides. Held down somebody's paperwork for thirty years. The turtle seems to be smiling." |
| `src/data/items.ts:68` | **Sea Emerald**: "seems to hold a little bit of the ocean inside it" | B | **Pawnshop Emerald**: "Cut, polished and not alive, so it's only worth money. The pawn ticket is still taped to the bag." |
| `src/data/ship.ts:95` | Scrap Trimaran: "A real deck, a keel, and two outrigger floats welded from fuel tanks." Today the floats are timber canoes | B | with the rebuild: "The front of a school bus on a welded pontoon, with two aircraft drop tanks for floats. Built to cross the open swell to the Sunken Reach." |
| `src/data/ship.ts:99` | Salt Brig: "Two masts of square sails…, a hull of Rustfang prize plate…" | B | with the rebuild: **Salt Barge**, "A fuel barge with a tug's wheelhouse bolted on and two motorway signs for sails, for when the diesel runs out. Plate stripped off Rustfang boats, harpoon mounts on both rails. The first thing in the Reach that raiders steer around." |
| `src/data/progress.ts:107` | "Commission the Salt Brig" / "Square sails… from prize steel" | B | rewritten with the hull |
| `src/data/characters.ts:167` | Marlo: "Square sails… I'd have welded the yards better." | B | e.g. "Vik's work. I'd have welded that wheelhouse straighter. Tell him I said so." |
| `src/data/characters.ts:251` | Vik: "That brig's the best thing I ever built…" | B | "That barge's the best thing…" |
| `src/data/ship.ts:113` | upgrade **Canvas Mainsail** (pinned by `tests/vocabulary.test.ts:62`) | B | **Billboard Mainsail**; update the test |
| `src/data/ship.ts:193` | sail **Plain Canvas** (the default) | B | **Blank Billboard** |
| `src/data/ship.ts:194–197` | sails Red Stripe · Sunset Bands · Beachcomber Shells | B | Forecourt Stripe · Sunset Motel · Surf Shop |
| `src/data/ship.ts:191` | paint **Stormbreaker** | B | **Storm-Scoured** |
| `src/data/ship.ts:185` | paint **Seafoam Green** on a teal (green means alive) | B | **Hospital Teal** |
| `src/data/renown.ts:15` | Fitted Out: "…a lantern at the prow." | B | "…a work lamp on the bow." |
| `src/data/items.ts:197` | Hull Patch Kit: "Plank, plastic and pitch." | B | "Plank, plastic and a tin of roofing tar." |
| `src/data/world.ts:155` | "Light up the smugglers' undercut" | B | "Light up the fuel-runners' undercut" |
| `src/data/world.ts:221` | "In a bottle on Turtle Cay" (Turtle Atoll everywhere else) | B | "In a bottle on Turtle Atoll" |
| `src/ui/ui.ts:1468` | Odessa: "Rare pieces come from adventures, darling…" (her data line says "from the sea") | B | "Rare pieces come from the sea, darling…" |
| `src/ui/ui.ts:1064` | title buttons "Set Sail" / "Continue Voyage" | B | "Cast Off" / "Back on the Water" |
| `src/game/game.ts:665` | new-vessel button "Hoist the sails" (the Ironwake runs on engines) | B | "Take her out" |
| `src/game/game.ts:1126` | button "Fair winds" | B | "I'll look" |
| `src/game/game.ts:1689` | "Only a square-on hit at speed cracks planks." | B | "…cracks the hull." |
| `src/data/loot.ts:87` | Navigator's Kit: "Instruments that still find their way home." | B | "A sextant, a lens, a bell and a key: everything in a drowned wheelhouse drawer." |
| `src/ui/mapArt.ts:415` | the chart header prints the island **id** ("SURVEY SHEET MOSSJAW" for Canopy Rise) | B | print the island's name (drawing only; the id stays) |
| `src/data/crew.ts:21` | Lookout icon 🔭; Kai uses binoculars | B | 👀 |
| `creative/3d-characters/scripts/survivors.py:1189` | Mara holds a spyglass (a model prop, not a word) | B | a rangefinder (README §3.6) |

## Kept on purpose (class C)

Sextant, chart, ship's bell, sea-chest ("Open the keeper's sea-chest"), anchor, sailcloth, "skiff" as a generic word,
"captain's cabin", "Rustfang colours", "up the mast", Tomas's "Aye", Lightkeeper's Gold Bar, Driftholm Pennant,
Cutter Rig + Jib, the surnames Keelhart and Farthing, the skull landmark and its map clue. They are real nautical
objects and words, or a character's own voice.

## Clean

`index.html`, the web manifest, rumours, contracts, dock jobs, raiders, narration, every voice caption (no
re-recording needed), milestones, renown titles, settlement and location names, ship-name suggestions.

## Why these got through

`tests/vocabulary.test.ts` checks retired words in only five files (`ui.ts`, `game.ts`, `salvage.ts`,
`narration.ts`, `pack.ts`). `seaEvents.ts` and `daily.ts` were never scanned. Batch 4 of the plan extends the check
to every source of player text.
