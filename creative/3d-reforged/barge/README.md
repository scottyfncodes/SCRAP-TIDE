# The Salt Barge, reforged

`build_barge.py` → `source/tb_salt_barge.blend` → `exports/` → `public/models/tb_salt_barge.glb`.

Direction and review: `docs/reforged/reopened/` (Batch 2). Built to the Scrap Trimaran's benchmark (Batch 1) with GITCRAFT
MeshCraft (`run_script`) and the skiff's geometry helpers (`../_forge.py`), from custom geometry: no templates. The id
stays `brig`; she was the Salt Brig.

## What she was

A harbour bunker barge, the kind that fuelled ships alongside, with a scrapped tug's house landed on her stern deck.
Every major part has a job:

| Part | Before the flood | Its job now |
|---|---|---|
| Hull | the barge: slab black sides, raked bow and stern, a red-oxide deck, draft marks, scuppers, a rubbing band | it floats her and carries the rest. Her footprint is the Brig's (half-beam 1.76 at the waterline): collisions are unchanged |
| Cargo deck | six tank domes with their goosenecks, two yellow pipelines on stands with a tee to each dome, the manifold across the deck with its valve wheels and blanked flanges, drip trays, the NO SMOKING plate, the orange hose reel | what makes her read as a fuel barge from the elevated chase camera |
| House | a harbour tug's deckhouse and wheelhouse: cream with an orange band, portholes, a dogged door, lifebuoys, rails round the top, raked wheelhouse windows, its mast with two towing lights, side lights and horn, a black stack with the orange band and company ring | landed on a grillage of I-beams, bolted down through plates with gussets at the corners: you can see how it is fixed to her |
| Helm | the tug's aft control station: its console (gauges, warning lamps, twin throttles, the radio on its hook) and its wheel, six safety-yellow spokes and a red spinner knob, on a shaft out of the console's aft face | moved down onto the deck behind the house, where the captain stands in the open. The steering cable runs aft in a channel to a quadrant on the rudder stock |
| Masts | two motorway "butterfly" sign columns, galvanised, each on a crane's yellow slew ring (bolt circle, base flange, gussets, access hatch, asset tag) | they turn like masts. The truss arms, the motorway signs and the billboard skins are built by the game (`src/ship/shipModel.ts`): only the columns are in this file |
| Fenders | truck tyres on chains down both sides and across the bow, as on the tug | the silhouette of a working harbour boat |
| Bow | plate cut from Rustfang boats, still in their red, welded in as the bow bulwark, with the raiders' tally and a fang on it | the name's story ("plate stripped off Rustfang boats") in the model |
| Rudder | a piece of a green motorway sign on a pipe stock, hung on the transom | bigger with the Wide-Blade Rudder |
| Repairs and wear | a side plate replaced in red primer and welded in (starboard); a riveted patch over a holed plate (port quarter); a wheelhouse pane plated over with a blue parking sign; the company's name painted out and still legible; rust only where water runs (under the scuppers, the portholes, the hawse, on the transom); soot round the stack's foot | all of it with a reason |

Colour: barge black (paint colour 1, `GC_Steel_30353a_m3`), the tug's orange band and trim (paint colour 2,
`GC_Steel_d9733a_m3`), a red-oxide deck, a cream house, crane-yellow pipework and slew rings, galvanised columns.

## Nodes

Frame: the Brig's (`HULLS.brig`): metres, y = 0 at the waterline, bow = +Z, +x = port, scale 1. The layout block at the
top of the script is mirrored by `REFORGED_BARGE` in `src/ship/shipModel.ts` (`tests/barge.test.ts` checks that they
agree).

| Node | Fitted when |
|---|---|
| `tb_salt_barge_mesh` | always: the boat as found (hull, deck, house, console, columns and slew rings, fenders, bow plate) |
| `barge_wheel` | always: the tug's wheel, extracted by the game and turned about its shaft |
| `barge_rudder` | always (scaled 1.3× about its pivot with the Wide-Blade Rudder) |
| `stage_worked`, `stage_fitted` | refit stages Rigged (more tyres, rope pudding fenders round the stern quarters) and Fitted Out (a crash barrier bolted across the bow as a ram, work lamps on the house) |
| `up_engine_outboard`, `up_engine_twin` | the best engine owned: an outboard on a bolted transom bracket; the tug's twin diesels below, shown by two exhaust uptakes up the house, intake mushrooms and louvres |
| `up_hull_copper`, `up_hull_armor` | copper over the boot top and the bow rake's foot; a slotted visor over the wheelhouse front, porthole shutters, a riveted stern apron |
| `up_cargo_crate`, `up_cargo_net`, `up_tank_drums` | a job box chained to the foredeck; net bags hung over the side; a drum cage on the foredeck |
| `up_compass`, `up_cabin`, `up_solar`, `up_lights`, `up_fishing` | a compass in its box on the console; the tug's house made fit to live in (an awning over the port side deck with a camp bed and a lantern, a stove pipe, a water tank, curtains, plants in buckets, a washing line from the mast to the stack, a door mat); two panels on the wheelhouse roof; floodlights on both columns, deck lights, a festoon aft; rods on the stern rail |
| `mount_radar`, `mount_turbine`, `mount_crane`, `mount_harpoon` | the seats for the gear kit's moving machines (`GEAR_SEATS.brig`): a plate on the house top, a pole at the starboard quarter, the barge's own hose crane pedestal, and a pedestal behind the bow plate plus a gun flange on each broadside bitt (the Brig's harpoon mounts on both rails) |
| `mount_balloon`, `mount_runner` | pipe davits that hang the vehicles exactly where they always rode (`src/game/vehicles.ts` stowSpots) |

Every fitting stands clear of the gantries' sweep: each gantry turns as one about its column, with its panels 0.4 m
aft of it, so the house front, the crew's heads, the bow gun and the bunting (dressed from the tug's mast) are all
outside it (`tests/barge.test.ts`).

## Build, check, render

```bash
creative/3d-reforged/run.sh barge tb_salt_barge                # build → export → validate → engine check → deliver
creative/3d-reforged/barge/render.sh                           # review renders, from a scratch copy, under the source guard
node scripts/source-integrity.mjs update creative/3d-reforged/barge/source/tb_salt_barge.blend public/models/tb_salt_barge.glb
```

| | |
|---|---|
| Triangles | 10,366 as found with her wheel and rudder; 15,506 with every node. See `docs/reforged/reopened/batch2/README.md` for her cost in game against the code-built Brig |
| Validation | MeshCraft 13 pass, 1 warn, 0 fail. The warning is its generic triangle budget (8,000), which fits a single prop, not a vessel carrying nineteen fittings. The engine check (three.js) passes on all 101 meshes, with vertex colours everywhere |
| Delivered | 315 KB (budget 400 KB) |

`previews/review/`: review renders, as found and fully fitted.
