# The Scrap Trimaran, reforged

`build_trimaran.py` → `source/tb_scrap_trimaran.blend` → `exports/` → `public/models/tb_scrap_trimaran.glb`.

Direction and review: `docs/reforged/reopened/` (Batch 1). Built with GITCRAFT MeshCraft (`run_script`) and the skiff's
geometry helpers (`../_forge.py`), from custom geometry: no templates.

## What she was

The front two thirds of a yellow school bus. Every major part has a job:

| Part | Before the flood | Its job now |
|---|---|---|
| Keel | a steel box pontoon from a drowned floating dock: raked bow, draft marks, red-lead weld seams | it floats her; the bus is carried |
| Floats | two aircraft drop tanks, bare aluminium, with cruciform tail fins and a red band | where the old outrigger floats were (x ±4.375). The starboard one has a dented, riveted patch |
| Akas | highway guardrail (W-beam) with its I-beam posts and flared terminal ends | laid across the keel **on the bus's old axle lines**, through the wheel arches, onto saddles on the tanks. The posts are the diagonal braces. Two more lengths run fore and aft as bearers under the bus floor |
| Hull and cabin | the bus: yellow panels, three black rub rails, white roof, two-pane windscreen, destination sign, eight-way lamps, crossview mirrors, folding door, stop arm; its own rear cap bolted back onto the stub | shelter, with two rows of green bench seats still inside; the emergency door is off its hinges, and its doorway opens onto the aft deck |
| Mast | a street-lamp column, stepped through the roof to the bus floor | its lamp head is the masthead light (it glows at night) |
| Sail | the skin of a tall roadside pylon sign (built in code: `src/ship/shipModel.ts`) | carried above the roof, so the roof line stays a bus |
| Helm | the bus's own steering column, big flat wheel, instrument pod (gauges, switches, the door lever), pedals and driver's seat, moved aft onto the pontoon deck | a wire-rope cable runs from the column foot through two sheaves to a quadrant on the rudder stock. The game turns the wheel |
| Rudder | a cut road-works diamond on a scaffold stock | bigger with the Wide-Blade Rudder |
| Repairs and wear | a blue direction sign riveted in where a window was; rust holes patched with newer yellow sheet; a primer panel off another bus; a folded bumper corner; the roof's weathered bow seams and a galvanised patch | U-bolts, chains and turnbuckles, welded plates: every joint between bus, pontoon, guardrail and tanks can be followed |

Colour: school-bus yellow over most of the bus (paint colour 1, `GC_Steel_e2a12c_m3`), black rub rails, bumper and
trim (paint colour 2, `GC_Steel_2b2e33_m3`), a white roof, aluminium tanks, a grey pontoon. Rust only where water
sits: the arch lips and the wing feet.

## Nodes

Frame: the sloop's (`HULLS.sloop`): metres, y = 0 at the waterline, bow = +Z, +x = port, scale 1. The layout block at
the top of the script is mirrored by `REFORGED_TRIMARAN` in `src/ship/shipModel.ts` (`tests/trimaran.test.ts` checks
that they agree).

| Node | Fitted when |
|---|---|
| `tb_scrap_trimaran_mesh` | always: the boat as found (keel, tanks, akas, bus, helm column and seat, mast, stays) |
| `trimaran_wheel` | always: the steering wheel, extracted by the game and turned about its column |
| `trimaran_rudder` | always (scaled 1.3× about its pivot with the Wide-Blade Rudder) |
| `stage_worked`, `stage_fitted` | refit stages Rigged (tyres in the wheel arches, keel fenders) and Fitted Out (a sign plough, hubcaps, a work lamp) |
| `up_engine_outboard`, `up_engine_twin` | the best engine owned: an outboard on the transom; a tug diesel on each tank, with its own stack and shaft |
| `up_hull_copper`, `up_hull_armor` | copper on the tanks' bellies and the keel; riveted plate over the windows, a slotted visor, a grille plate |
| `up_cargo_crate`, `up_cargo_net`, `up_tank_drums` | a job box on the roof; net bags under the guardrails; drums and jerry cans on the starboard tank |
| `up_compass`, `up_cabin`, `up_solar`, `up_lights`, `up_fishing` | a dash compass by the wheel; the bus made fit to live in (bunks, stove, lantern, awnings, stove pipe, a braced doorway frame); four panels on the roof; festoon, lit markers, headlamps and a spotlight; rods on the rear guardrail |
| `mount_radar`, `mount_turbine`, `mount_crane`, `mount_harpoon` | the seats for the gear kit's moving machines (`GEAR_SEATS.sloop`) |
| `mount_balloon`, `mount_runner` | the vehicles' cradles: a pallet on the port tank, fenders and a painter on the starboard one |

Every fitting was placed clear of the sails' sweep: the jib (Cutter Rig) runs from the mast to the windscreen header,
above the roof, and the skin from 3.75 m up.

## Build, check, render

```bash
creative/3d-reforged/run.sh trimaran tb_scrap_trimaran          # build → export → validate → engine check → deliver
creative/3d-reforged/trimaran/render.sh                          # review renders, from a scratch copy, under the source guard
node scripts/source-integrity.mjs update creative/3d-reforged/trimaran/source/tb_scrap_trimaran.blend public/models/tb_scrap_trimaran.glb
```

| | |
|---|---|
| Triangles | 9,870 as found with her wheel and rudder (the older Trimaran: 9,974); 18,698 with every node (the older one with its upgrade files: 27,506) |
| Validation | MeshCraft 13 pass, 1 fail, 0 warn. The fail is its generic triangle budget (8,000), which fits a single prop, not a vessel carrying nineteen fittings. The engine check (three.js) passes on all 106 meshes, with vertex colours everywhere |
| Delivered | 379 KB (budget 400 KB) |

`previews/`: review renders, as found and fully fitted.
