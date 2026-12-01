# Reforged, reopened · Batch 1: the Scrap Trimaran

**Status: approved and live** (PR #100, merged with #99): the art-direction and quality benchmark for the remaining
batches. Direction and plan: `../README.md` (D1–D6 approved).

The Trimaran was a varnished timber sloop with outriggers bolted on. She is now the front two thirds of a yellow
school bus, carried on a floating-dock pontoon, between two aircraft drop tanks on highway guardrail. She sails under
the skin of a roadside pylon sign, and she steers with the bus's own wheel. Like the skiff, she was built in the
established pipeline: MeshCraft `run_script` and the skiff's geometry helpers, custom geometry, every upgrade
modelled in place in one file.

## Refinement pass (after the first visual review)

The concept was approved; the execution needed one focused pass. The model was refined, not rebuilt:

| Review note | What changed |
|---|---|
| **Chase-camera identity**: the open rear was the weakest view of the bus | When the back third was cut off for scrap, the bus's own **rear cap** was kept and bolted back onto the stub. From the chase camera she now ends the way a school bus ends: yellow cap, black rub rails wrapping round, red and amber eight-way lamps, tail lamps, the black bumper, the lettering band. Its **emergency door came off its hinges** (the hinges are still on the frame), so the doorway shows the green benches inside |
| **Container Cabin** was a blue box hiding the bus | On her it is no longer a box: **the bus itself becomes the cabin, made fit to live in**. Furnished: two benches made up as bunks, a camp stove and kettle, a shelf of jars, a lantern that lights the doorway at night. Weatherproofed: corrugated awnings over both window rows, the cap's seam tarred, a stove pipe through the roof. Reinforced: an angle-iron frame round the doorway, braced and bolted down. Gameplay is unchanged (+2 berths). The two extra crew stand in the bus's aisle, seen through the doorway; before this pass they would have stood inside the deck crew |
| **Helm**: should read as a transplanted driver's station | The column keeps its shroud and turn-signal stalk. Just ahead of the wheel, the bus's **instrument pod** stands on two struts facing the seat: speedometer and fuel gauge, warning lamps, rocker switches, and the chrome **door lever**. The pedals are bolted to the deck under the captain's feet, and the driver's mirror is on its stalk. The Dash Compass upgrade sits on the pod. The captain stays visible at the exposed rear helm; the wheel's steering animation and the HUD wheel are unchanged |
| **Stock sail** read as a flag | Before the Canvas Mainsail, the stock rig is now a **whole, smaller sign skin lashed between a scaffold head tube and a conduit boom**, laced to the lamp column at four points, and set lower (just clear of the roof's solar panels). A sheet from the boom's aft end and a tack line from its fore end run down to the roof on every tier. Progression stays clear: lashed skin → the whole sign in a welded frame → a bigger skin and a jib. The skiff's torn corner is unchanged |
| **Too clean and intact** | Wear only where it has a reason: rust holes along the skirt patched with newer yellow sheet and pop rivets; one lower panel off another bus, in primer; the body's rivet seam; dirt run down from two window corners; a bumper corner folded back; the roof's riveted bow seams weathered darker, with a galvanised patch. **Structural joints you can follow:** U-bolts clamp the bus floor onto the guardrail bearers, chains with turnbuckles tie the skirt to the pontoon, plates are welded where the akas cross the keel, and U-bolts hold the akas into the tank saddles |

**Budgets after the pass:** the stock boat is 9,870 triangles with her wheel and rudder (the old Trimaran: 9,974); with
every node, 18,698 (the old: 27,506). The file is 379 KB (budget 400 KB). Detail that doesn't read at gameplay
distance was trimmed to get there: fewer rivets and U-bolts, lower-poly lamps, single-sided awnings.

Matched frames after the pass (iPhone 13 portrait, software GL, same spot, heading and camera as §5):

| Frame | Draw calls: old Trimaran → refined | Triangles: old Trimaran → refined |
|---|---|---|
| As found, chase | 87 → **61** | 437,762 → 438,626 |
| As found, quarter | 123 → **97** | 557,691 → 558,555 |
| As found, helm | 85 → **63** | 508,582 → 509,912 |
| Fully fitted, chase | 105 → **68** | 458,424 → 449,824 |
| Fully fitted, quarter | 143 → **107** | 578,529 → 570,203 |
| Fully fitted, helm | 101 → **70** | 529,188 → 520,848 |

Still 22 to 37 fewer draw calls than the older Trimaran in every frame. As found she now costs about 900 to 1,300
more triangles per frame than the older one (under 0.3% of the frame); fully fitted, 8,000 to 8,600 fewer. Against
the first pass, the close helm camera costs six more draw calls (57 → 63, 64 → 70); the chase and quarter frames, at
most one more.

Boards (`screens/`): `b1r_bare_chase.jpg`, `b1r_full_chase.jpg`, `b1r_bare_quarter.jpg`, `b1r_full_quarter.jpg`
(the old Trimaran, the first pass and the refined build at the same camera) and `b1r_helm.jpg`. Blender review
renders: `creative/3d-reforged/trimaran/previews/refine/`.

Preserved as approved: the school-bus concept and its yellow-and-black identity, the drop tanks, the street-lamp
mast, the silhouette, height and scale, the green benches, the steering animation and HUD wheel, gameplay and
progression, source protection and the fallback.

## 1. What she was, part by part

Each major part is a recognisable object doing a job it can do:

| Part | Donor object | Job | What keeps the identity |
|---|---|---|---|
| Keel | a floating-dock pontoon | floats her; the bus is carried | grey box, red-lead weld seams, the draft marks it was built with, weed at the boot line |
| Floats | two aircraft drop tanks | where the outrigger floats were (x ±4.375) | bare aluminium, cruciform tail fins, a red band, stencils faded to bars |
| Akas | highway guardrail and its I-beam posts | laid **across the bus's old axle lines**, through its wheel arches, onto saddles on the tanks; the posts brace them; two more lengths are the bearers under the floor | the W-beam's three folds, the flared terminal ends, the amber reflectors still bolted on |
| Hull and cabin | the school bus, with its own rear cap bolted back on | shelter; you board through the emergency doorway from the helm | yellow panels, three black rub rails, white roof, the destination sign, eight-way lamps front and rear, crossview mirrors, folding door, the stop arm, green bench seats |
| Mast | a street-lamp column | stepped through the roof to the bus floor | the cobra-head lamp on its arm: her masthead light |
| Sail | a roadside pylon sign's skin (built in code) | sails above the roof, so the roof stays a bus | a motel's red header and an arrow ghosted on it; tall where the skiff's billboard is wide |
| Helm | the bus's steering column, wheel, driver's seat and instrument pod | moved aft onto the pontoon deck; a cable runs to the rudder quadrant | the big flat two-spoke wheel on a steep column, the gauges and door lever, the red vinyl seat |
| Rudder | a cut road-works diamond on a scaffold stock | steers | the orange diamond |

**Repairs, one each:** a blue direction sign riveted in where a window pane was; a tarp rolled under the roof at
the cut end, one corner fallen loose; a riveted patch over a dent in the starboard tank.

**Colour:** school-bus yellow over most of the bus (paint colour 1), black rub rails, bumper and trim (colour 2), a
white roof, aluminium tanks and a grey pontoon. Rust only where water sits: the arch lips and the wings' feet.
Unpainted (As Found), she keeps these colours, and the Customize swatch shows yellow and black.

## 2. Her steering control

Each vessel's steering should come from what she was built from. The Trimaran's comes from the bus:

- **In the game:** the bus's own column, wheel and driver's seat stand on the pontoon deck. The captain sits, both
  hands on the rim at ten to two, and **the wheel turns with her** (`ShipParts.wheel`, spun about its column).
  `src/player/helm.ts` gained a `tilt` for a wheel that lies nearly flat on a steep column. It is unit-tested: the
  hands stay on the rim, in its plane; untilted, the old numbers are unchanged.
- **On the HUD:** the control under the thumb is no longer a ship's wheel. It is the bus's big thin wheel: two
  broad spokes dropped below the hub, a ring of bus yellow round the horn pad, a red spinner knob, and a wrap of grey
  tape where the rim cracked. The fleet's Sea Glass strip at twelve o'clock still marks straight ahead. The frame,
  hit area and turning code are untouched, and the turned states were checked for readability (`screens/b1_hud_wheel.png`).
- **Wide-Blade Rudder** now does what its shop text says: a bigger cut sign on the stock. The ship's-wheel model it
  used to fit is no longer used on her (its file stays, see §7).

## 3. Every upgrade, modelled in place

| Upgrade | On the new Trimaran |
|---|---|
| Canvas Mainsail / Cutter Rig + Jib | the whole pylon-sign skin in a welded tube frame; then a bigger skin and a tarp jib to the windscreen header, above the roof |
| Salvaged Outboard | clamped to the pontoon's transom on a plank pad, to port of the rudder, with a fuel can |
| Twin Diesel Drive | a tug diesel on each drop tank, each with its own stack, shaft and propeller |
| Copper-Banded Hull | copper on the tanks' bellies and the pontoon's waterline, some gone to verdigris |
| Riveted Armour Plating | plate riveted over the lower half of every window, a slotted visor on the windscreen, a grille plate |
| Site Job Box | a contractor's red box strapped to the roof, aft |
| Rope Cargo Nets | net bags of salvage slung under the guardrails |
| Fuel Drum Rack | two drums in an angle-iron cradle and jerry cans, strapped to the starboard tank |
| Dash Compass | a car's dash compass on a bent bracket, on top of the bus's instrument pod |
| Container Cabin | the bus itself made fit to live in: bunks, a stove, a lantern, awnings, a stove pipe, a braced doorway frame (see the refinement pass) |
| Solar Array | four panels of two makes on rails across the roof |
| String Lights & Spotlight | festoon from the lamp arm to the stern; the bus's roof markers and headlamps lit; a spotlight on the front cap |
| Trolling Rods | in holders on the rear guardrail by each tank, and one at the aft rail |
| Salvage Crane, Harpoon, Deck Turbine, Salvage Radar | the fleet's gear kit on her own seats: the crane on a wheel rim on the roof, the harpoon on a rim through the bonnet, the turbine in a collar at the roof's rear corner, the radar on the aft rail's corner |
| Wave Runner, Hot Air Balloon | cradles at the spots they always stowed at: fenders and a painter on the starboard tank, a pallet on two saddles on the port tank |
| Refit: Rigged | tyres hung in the wheel arches (she has wheels again), fenders on the pontoon |
| Refit: Fitted Out | a plough folded from road signs on the bumper, hubcaps, a work lamp on the bonnet |

Every fitting was placed clear of the sails' sweep, the crew's stations and each other. The jib runs from the mast to
the windscreen header, above the roof, and the skin flies from 3.75 m. That is why the radar stands on the aft rail
and not on the roof.

## 4. What did not change

| | How it was kept | Evidence |
|---|---|---|
| Handling, stats, prices, progression, ids, save format | `VESSELS` and `UPGRADES` untouched; no save change | `tests/trimaran.test.ts` pins her stats and cost; all 625 unit tests pass |
| Collisions | her waterline footprint is the one she always had (`halfBeam` = 1.9 × 0.82); the hull length is unchanged | `tests/trimaran.test.ts` |
| Vehicles | the runner and balloon stow at exactly the old spots, now on cradles | `tests/trimaran.test.ts` |
| The other three vessels | the skiff's reforged path was generalised into a per-vessel spec (`ReforgedSpec`), with the skiff's numbers carried over verbatim | **mesh-for-mesh identical to `main`** (`scripts/batch5-boatdiff.mjs`): skiff as found (7 meshes), skiff with every upgrade (94), the same in Harbor Crimson (94: the paint path was generalised too), Brig with every upgrade (93), Ironwake with every upgrade (92): 0 differences. Re-run after the refinement pass (skiff as found and with every upgrade, Brig, Ironwake): 0 differences |
| Fallback | if her file fails to load, the older sloop and its upgrade models stand in, as before | `src/game/game.ts upgradeModelsNeeded` |
| Downloads | her file loads lazily, only for a save that sails her | `VESSEL_MODEL_FILES` |

## 5. Cost

Headless Chromium on SwiftShader (software GL), iPhone 13 portrait, matched frames: same spot, heading, camera and
time in both builds (`scripts/reforged-shots.mjs`, `AT=-40,120,1.2`). Software GL's frame times are not reported:
they are relative only.

| Frame | Draw calls before → after | Triangles before → after |
|---|---|---|
| As found, chase | 87 → **61** | 437,762 → 435,812 |
| As found, quarter | 123 → **97** | 557,691 → 555,741 |
| As found, side | 119 → **94** | 518,180 → 516,504 |
| As found, widest camera | 113 → **90** | 515,172 → 512,906 |
| As found, helm | 85 → **57** | 508,582 → 506,746 |
| Fully fitted, chase | 105 → **68** | 458,424 → 447,358 |
| Fully fitted, quarter | 143 → **106** | 578,529 → 567,463 |
| Fully fitted, side | 137 → **102** | 538,842 → 528,324 |
| Fully fitted, widest camera | 134 → **102** | 536,284 → 525,450 |
| Fully fitted, helm | 101 → **64** | 529,188 → 518,030 |

- **23 to 37 fewer draw calls in every frame.** The older Trimaran was drawn as live scenes: the sloop, its
  outriggers, its scrap dress and each upgrade model, one draw call per material. The new one is baked into the
  boat's batched mesh with everything she has earned. Only the moving parts are their own objects: the wheel, the
  four machines and the sails.
- **Triangles: 2,000 to 11,000 fewer per frame** (first pass). After the refinement pass her file is 9,870
  triangles as found with the wheel and rudder (the older one: 9,974), and 18,698 with every node (the older one with
  its upgrade files: 27,506). The refined frames are measured in the refinement section at the top.
- **Download:** 379 KB, fetched only by a save that sails her (budget 400 KB per model). The older sloop's core
  files still load for everyone, as before, because they are the stand-in (§7).
- **Not measured:** frame rate, GPU time and memory on a real iPhone.

## 6. Source integrity (new)

MeshCraft saves the scene after every `run_script`. During the audit, a review render rewrote the skiff's shipped
`.blend`. It was caught and restored. That can no longer happen silently:

- `creative/SOURCE-INTEGRITY.json` records the SHA-256 of every shipped source: 149 at the time of writing, every
  git-tracked `.blend` under `creative/` and every model in `public/models`. Batch 1 adds the Trimaran's two.
- `tests/source_integrity.test.ts` runs `node scripts/source-integrity.mjs verify` in `npm test`, so CI fails on any
  shipped source that changed without its record being updated on purpose.
- `scripts/source-integrity.mjs guard` wraps every MeshCraft call in `creative/3d-reforged/run.sh` and the concept
  and render runners. A call may write its own asset's `.blend`. Any other shipped source it touches is restored from
  a backup taken just before, and the run fails. Tested by writing to a shipped source under the guard: restored, exit 3.
- `render_views.py` refuses to open anything but a `.render_` scratch copy.

## 7. Nothing retired

The older Trimaran's files stay on disk and in the loader:

- `tb_coastal_sloop`, `tb_sloop_outriggers`, `tb_sloop_scrap` and the eighteen `tb_upg_*` models stay where they
  are, and the older sloop is still the stand-in.
- `creative/3d-sloop/` is untouched.
- Removing them, which would save their download for every player, is a decision for you, not part of this batch.

## 8. For your review: what I still consider weakest

The first review's notes on the Container Cabin and the stock sail are addressed by the refinement pass (top of this
file). What remains:

- **She sits tall.** The bus is carried on the guardrails above the pontoon, so there is a dark band of pontoon and
  bearers under the skirt. It is honest about the load path (the bus is carried, not floating), but her silhouette
  is taller than the older sloop's hull.
- **The drop tanks ride high,** at the old floats' height, because the runner and balloon stow at the old spots.
- **The turning wheel was checked in code, not on camera.** The matched captures pin the boat, so she isn't turning
  in them. Hands on the rim and the wheel's spin direction are unit-tested. The end-to-end script checks the
  captain's hand on the rim (now measured in the rim's own plane).
- **MeshCraft's generic triangle check fails her** (18,698 against a default 8,000 meant for props). She is cheaper
  than the Trimaran she replaces at every measured frame, and her own tests hold her to that.
- **No real-device check yet.** Software-GL numbers only.

## 9. Captures

All from the running game at iPhone 13 portrait (390 × 844 at 2×), in sandboxed `?ship=` previews, at one spot of open
water with matched cameras (`scripts/reforged-shots.mjs`, `AT=-40,120,1.2`). Isolated renders come from the game's own
renderer with the world hidden (`scripts/isolated-shots.mjs`). Boards in `screens/`:

| Board | What it shows |
|---|---|
| `b1_trimaran_bare_before-after.jpg` | as found, before and after: chase, quarter, side, widest camera |
| `b1_trimaran_full_before-after.jpg` | the same, fully fitted |
| `b1_trimaran_fits.jpg` | as found, six early upgrades, fully fitted |
| `b1_trimaran_conditions.jpg` | noon, dusk, night, storm, as found and fully fitted |
| `b1_trimaran_helm.jpg` | the helm before and after, as found and fully fitted |
| `b1_with_the_skiff.jpg` | the skiff and the new Trimaran at the same cameras |
| `b1_isolated.jpg` | in-engine, world hidden: the old Trimaran, the new one, the skiff |
| `b1_blender.jpg` | the Blender review renders, as found and fitted |
| `b1_hud_wheel.png` | the HUD control: the skiff's wheel, and the bus wheel straight and turned both ways |
| `b1r_bare_chase.jpg`, `b1r_full_chase.jpg` | refinement pass: the old Trimaran, the first pass and the refined build, normal chase camera |
| `b1r_bare_quarter.jpg`, `b1r_full_quarter.jpg` | the same, quarter camera |
| `b1r_helm.jpg` | refinement pass: the helm, first pass and refined |

The `b1_` boards above were made from the first pass; the refinement changed the rear, the cabin, the helm, the stock
sail and the wear, so those boards show the first pass in those respects.
