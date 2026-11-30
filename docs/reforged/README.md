# Beautiful Ruin, Reforged

*Beautiful water. Broken civilization. Ingenious survivors.*

SCRAP TIDE is a post-apocalyptic maritime survival adventure, and it still looked like a pirate game wherever a boat
was on screen. This pass audits what is left of the pirate vocabulary, proposes the makeover in priority order, and
builds the first piece of it to the new standard: the starter vessel, with every upgrade she can carry.

Beautiful Ruin and Jury-Rigged (`docs/art-direction/STYLE-GUIDE.md`) stay the direction. Nothing about how the game
plays, saves or progresses changes here.

## 1. Audit of the running game

Captured from the game itself (`scripts/reforged-shots.mjs`, iPhone 13 viewport), not read off the source. Ranked by
how much of a normal session each one is on screen.

| # | Remnant | Where it shows | Why it reads "pirate" |
|---|---|---|---|
| 1 | **Patchwork Skiff** (starter boat) | every session, centre of the screen from the first second | a clinker rowing boat of timber strakes with a triangular sail on a pole. The scrap dress (bumper ram, drums, corrugated patches) sits on a hull that is a boat from 1750 |
| 2 | **Salt Brig** | mid-game, the vessel before the Ironwake | a brown, square-rigged two-master with yards, courses and topsails: the single most traditional silhouette in the game |
| 3 | **Scrap Trimaran** | most of the Sunken Reach | a varnished timber sloop (planked hull, coachroof cabin, bowsprit, boom) with floats bolted on. Its upgrades are good; the boat under them is a yacht |
| 4 | **Default paint and sails** | every vessel until the player buys cosmetics | "Bare Driftwood" is two browns, "Plain Canvas" is unmarked cream cloth. Whatever the model, the default boat is brown wood under a canvas sail |
| 5 | **Sail plans** | skiff tiers 1–2, the brig, the Ironwake | gaff mainsail with boom and gaff, jib, square sails on yards: correct historic rigs, in timber |
| 6 | **Generic upgrade kit on the small hulls** | skiff and brig with upgrades | parts scaled to 62 % and placed by formula: half a shipping container standing in a rowing boat, a lattice radar mast beside the captain's ear. They read as a pile, not as a machine |
| 7 | **Ironwake** | endgame | the most industrial vessel already (steel hulls, wheelhouse). Its remaining tells are the brown default paint and a gaff sail |
| 8 | **Words and finds** | shop lists, the catalog, dig sites | "Brass Compass", "Ash-Wood Rudder", "Canvas Mainsail", doubloons, a brass spyglass, a parrot, buried chests and treasure maps |
| 9 | **Characters** | captain, crew, townsfolk | the default cast was already moved off tricorns and cutlasses (#66); the 5.5-head Jury-Rigged cast existed only behind `?look=jury` (graduated in Phase 3, Batches 2 to 4; the flag is retired) |
| 10 | **Settlements and world** | Driftholm, Rooftop Hollow, Rig Helios | already improvised industrial architecture. The outlier is the striped stone lighthouse on Lantern Rock, which is simply an old lighthouse |

What is already right, and stays: the ocean, the sky and day cycle, the weathering shader, the settlements' shanty
construction, the drowned towers, the HUD's scavenger's kit, the Rustfang jawboats.

## 2. The makeover, in priority order

One rule for every vessel: **start from what it was before the flood.** A hull is never "a boat with scrap on it". It
is a recognisable thing from the drowned world that someone made float.

| Priority | Piece | Proposal | Status |
|---|---|---|---|
| 1 | **Patchwork Skiff** | a cut-down pickup truck on a road tanker's saddle tank and three plastic drums, under a billboard in its frame | **built in this pass** (section 3) |
| 2 | **Skiff upgrades** | every upgrade modelled in place on the truck, with its own mounting | **built in this pass** |
| 2a | **The four machines that move** (crane, harpoon, turbine, radar) | rebuilt from recognisable salvage as a fleet-wide gear kit; each vessel supplies the seats | **built in this pass** (section 3) |
| 3 | **Scrap Trimaran** | the front two thirds of a school bus as the main hull (windows, the folding door as the boarding gate, the stop arm still on its side), on a welded pontoon keel, with two aircraft drop tanks for floats. The existing MeshCraft upgrade set keeps its sockets | **reinstated** (Reforged, reopened: `reopened/README.md` §4.1, concept blockout built; awaiting approval) |
| 4 | **Salt Brig** | a harbour fuel barge with a tug's wheelhouse aft. Her two "masts" are a pair of motorway sign gantries, and the square sails are the signs' own billboard skins. Rustfang prize plate becomes her bulwarks. The square-rig silhouette survives as a gantry silhouette | **reinstated** (`reopened/README.md` §4.2, a fuel barge under motorway butterfly sign masts; awaiting approval) |
| 5 | **Ironwake** | keep the twin steel hulls; replace the gaff rig with a wind-turbine blade as a rigid wing sail, and give her her own default colours | default colours done (Phase 3, Batch 5: bare steel when unpainted); the wing sail **reinstated** (`reopened/README.md` §4.3; awaiting approval) |
| 6 | **Default cosmetics** | rename "Bare Driftwood" and stop it painting steel brown: unpainted means *as found* on every reforged hull (done for the skiff). Default sails carry a ghost of the billboard they were cut from (done for the skiff) | done: Phase 3, Batch 5 ("As Found": the skiff and the Ironwake as found; the Trimaran and the Brig, timber hulls, keep driftwood). Default sails unchanged beyond the skiff |
| 7 | **Vocabulary and finds** | "Brass Compass" → dash compass, "Ash-Wood Rudder" → road-sign rudder; doubloons, spyglass and parrot reinterpreted as modern relics (transit tokens, a camera lens, a dashboard toy). Names and icons only: ids, prices and effects stay | done: Phase 3, Batch 1 |
| 8 | **Characters** | graduate the Jury-Rigged cast from `?look=jury` to the default look, then extend the proportion pass to crew and townsfolk (same rigs and clips) | done: Phase 3, Batches 2 and 3 |
| 9 | **Settlements** | one signature structure each, on the Signal Stack model: Rooftop Hollow's rooftop water tanks and satellite farm, Rig Helios's flare stack market. Rebuild Lantern Rock's lighthouse as a lit water tower or radio mast | done: Phase 3, Batch 4 (`phase3/README.md`); the lighthouse was Phase 2, Batch 3 |

The broader rollout waits for review of the slice below.

**Phase 2, Physical World Reforged: complete.** The world's objects, vehicles, landmarks and fleet equipment were
rebuilt in four batches (PRs #89 to #92), accepted, and closed out with a regression pass (`docs/reforged/phase2/`).
**Phase 3, People, Places and Words Reforged: complete** (`docs/reforged/phase3/`): vocabulary (row 7), characters
(row 8), settlements (row 9) and the default cosmetics (row 6) in five batches (PRs #94 to #98). The hull rebuilds
(rows 3 to 5) were retired: Phase 3 kept the four vessels as built, with the Ironwake's default colours the one
approved exception.

**Reforged, reopened** (`reopened/`): the retirement of rows 3 to 5 is reversed. The test is no longer the roadmap
but whether the whole game looks like it belongs with the Patchwork Skiff. The audit of the running game, concept
blockouts for the three vessels and a prioritised plan are there, awaiting approval.

## 3. The vertical slice: the Patchwork Skiff

`public/models/tb_patchwork_skiff.glb`, built by `creative/3d-reforged/skiff/build_skiff.py` (GITCRAFT MeshCraft,
Blender scripting, custom geometry: no templates).

### What she was

A small pickup, left on the last dry stretch of the harbour road. Each part has a reason:

| Part | Before the flood | Why it is there, and how it is held on |
|---|---|---|
| Body | a work pickup, chalked white | the bed is a cockpit with a tailgate for a transom; the cab is shelter. The roof was cut off behind the windscreen header so a mast could stand in the cab |
| Port float | a road tanker's saddle tank | it was already a sealed steel cylinder. Nose cone folded from galvanised sheet. Its hazard placard and the haulier's colour band are still on it |
| Starboard float | three plastic drums and a traffic cone | no second tank to be had. Drums in ratchet straps, a keeper rail outboard, the cone lashed on as a nose fairing |
| Float poles | scaffold tube | they cross the hull **on the old axle lines and pass through the wheel arches**: the floats hang exactly where the wheels were |
| Bonnet | off a different truck (sea-glass paint) | the original rusted through. Held shut with a ratchet strap, patched with a riveted plate |
| Port door | off a third truck (dusty teal) | never repainted |
| Starboard door | a shipping pallet | there was no fourth truck. Rope hinges, a rope latch |
| Helm seat | the truck's own seat | unbolted from the cab and fixed to a plastic crate in the bed, at the tiller |
| Steering wheel | the truck's | it steers nothing now. The mainsheet is made off round it |
| Mast step | a wheel rim on the cab floor | with a plate and U-bolt on the windscreen header as the partner |
| Rudder | half a stop sign on a scaffold stock | hung on the tailgate |
| Sail | a billboard skin | hemmed and eyeleted as billboards are, tarp patches zip-tied over the tears, a ghost of the advert still on it |

Wood is on her only where a survivor would have had it to hand: the pallet door, a plank pad under the outboard, one
fishing rod. A test keeps it under 6 % of her surface.

### Silhouette

The sail no longer starts at the gunwale. It is a rectangular panel carried **above the cab**, pivoting on the mast like
a billboard on its post, so the hull underneath reads as a vehicle from every angle, including the chase camera. At
phone gameplay distance the read is: a truck, on floats, under a sign.

### Every upgrade, fitted in place

All of these are nodes of the same model, built where they belong, and baked into the boat when earned.

| Upgrade | On the reforged skiff |
|---|---|
| Canvas Mainsail | the whole billboard panel in a welded tube frame, with rope parrels to the mast |
| Cutter Rig + Jib | a bigger panel and a tarp jib set to the bull bar |
| Salvaged Outboard | clamped to the tailgate on a plank pad, to port of the rudder, fuel line to a can in the bed |
| Twin Diesel Drive | two tug blocks on a cradle over the step bumper, with truck exhaust stacks |
| Copper-Banded Hull | copper sheet round the flanks and bellies of both floats, some of it gone to verdigris |
| Riveted Armour Plating | plate over the door and bed, a warning triangle over the pallet door, a slotted visor on the windscreen |
| Lashed Cargo Crate | a contractor's job box in the bed with a fish crate strapped on top |
| Rope Cargo Nets | salvage bundles in net bags slung over both bed rails |
| Fuel Drum Rack | four jerry cans in angle-iron cradles on the front wings |
| Ash-Wood Rudder | the sign rudder grows by 30 % |
| Brass Compass | a gimballed ball compass on the dash |
| Salvage Radar | a satellite dish spun by a cordless drill, in a gusseted collar at the port tailgate corner |
| Salvage Crane & Winch | a ladder jib and a bicycle winch, slewing on a wheel rim bolted to the bed and the starboard wheel tub |
| Harpoon Turret | a drainpipe gun on an office chair's swivel, on a wheel rim bolted through the bonnet |
| Solar Array | four cracked panels of two makes laid across the cab frame: they are the roof, until there is one |
| Deck Wind Turbine | a ceiling fan on a surveyor's pole, in a collar at the starboard tailgate corner |
| Container Cabin | the cab gets its roof back: corrugated sheet on the roll bar and header, a back wall cut from a container door with a washing-machine porthole, a tarp side, and the tomato plant on the dash (the only living green on her) |
| String Lights & Spotlight | a lamp bar on the header, festoon bulbs back to the tailgate, and **the truck's one good headlight works again** |
| Trolling Rods | in pipe holders welded to the bed rails |

Refit stages are part of the model too. *Rigged*: tyre fenders hung in the wheel arches, so she has wheels again.
*Fitted Out*: hubcaps on them, a plough folded from two road signs, a storm lantern on the bull bar. The trophy slot is
now her hood ornament.

### The four machines that move

The crane, harpoon, turbine and radar were the last shared parts on her: a hazard-yellow box crane, a lattice mast
with a white bar, generic and louder than anything modelled for the boat. They are rebuilt in
`creative/3d-reforged/gear/build_gear.py` (`public/models/tb_gear_kit.glb`). Each is one or two things everybody
knows, doing a job they were never made for, in the colours they were sold in.

| Machine | What it was | How it works | What moves |
|---|---|---|---|
| **Salvage Crane & Winch** | an aluminium extension ladder, a bicycle, a milk crate of breeze blocks | the ladder is the jib, slung from a scaffold pole by two wire stays. The bicycle is the winch: its crank and chain turn the cable drum, its frame triangle braces the pole, and its back wheel is the sheave at the jib head. The crate of blocks hangs under the ladder's tail as the counterweight | the whole crane slews on its wheel rim |
| **Harpoon Turret** | a drainpipe, a fire extinguisher, a crutch, an extension-cord reel, an office chair | the pipe is the barrel (two lengths, joined with a coupling), the extinguisher is the air, the crutch is the shoulder stock, the cord reel carries the line. It turns on the chair's star base and gas strut. The harpoon is rebar with a head cut from a road sign | the gun, on the chair's swivel |
| **Deck Wind Turbine** | a ceiling fan, a surveyor's ranging pole, a one-way sign | the fan faces the wind and its motor is the generator. One blade is a slice of blue plastic drum, another is splinted with tape. The arrow sign is the tail vane. The pull chain is still on it | the rotor |
| **Salvage Radar** | a satellite dish, a cordless drill, a paint tin, a TV aerial, a CRT monitor | the drill is hose-clamped to the head of the aerial's pole, chuck up, and spins the dish; the paint tin on the other end of the arm balances it. The monitor is strapped on below, facing aft, and glows at night | the dish and the tin (the old radar did not turn on this boat) |

**Fleet-wide, by design.** I looked at how the existing equipment is built before deciding. The Trimaran has its own
set, modelled at fixed positions in the sloop's frame, so nothing else can use it. The other three vessels shared one
generic kit, scaled per vessel (62 % on the skiff) and placed by formula. Neither is a component. The gear kit is: each
machine is modelled about its own mounting flange, in true metres, with the part the game turns as a separate node
whose origin is its pivot. A vessel adopts it by supplying a seat for each machine: a modelled mount on its own hull,
and a position, heading and scale in `GEAR_SEATS` (`src/ship/shipModel.ts`). The skiff is the only vessel with seats
today; the others keep what they have until their own passes. The file loads only for a boat that has a seat and owns
one of the four.

### Before and after

`screens/`. Same position, heading, camera, time of day and viewport in both builds.

| | |
|---|---|
| `skiff_stock_before-after.jpg` | stock (as found): side, bow quarter, chase camera |
| `skiff_partial_before-after.jpg` | partially upgraded: six early upgrades, the crane among them |
| `skiff_full_before-after.jpg` | fully upgraded: every boat upgrade |
| `skiff_close.jpg` | the new boat close up at the three stages |
| `skiff_machines.jpg` | the four machines on her |
| `skiff_light.jpg` | dusk, night with everything fitted, and a squall (the squall frame predates the new machines) |
| `skiff_gameplay-scale.jpg` | zoomed out to the widest gameplay camera (predates the new machines) |
| `fleet_audit.jpg` | the other three vessels today (the audit) |

Blender review renders are in `creative/3d-reforged/skiff/previews/` and `creative/3d-reforged/gear/previews/`.

### Review

Two refinement passes after the first build, each from looking at renders and then at the game:

1. **Colour.** The first build had an oxide door over an oxide tank, with rust-red arch lips drawn round both arches:
   the port side was one orange mass with dark outlines. The door became dusty teal, the arch lips took the body
   colour with rust only at their feet (where water sits), and the copper upgrade gained verdigris so it shows against
   the tank.
2. **In the water.** The floats were too slight and mostly submerged at rest: fattened by 10 % and raised. The Fitted
   Out plough hid the grille and bull bar: lowered. The game cuts the sea away inside a hull's footprint, which showed
   the sea floor through the wheel arches of a twin-float boat: she now carries her own shadowed water between the
   floats. The kit radar was scaled down so it stops competing with the cab.

A third pass replaced the four machines (above), which were the weakest part of the fitted boat.

What I still consider weakest:

- The mast is the existing scaffold-pole fitting, stretched. It is plain next to the rest.
- The body panels are flat-sided. They read well at gameplay scale; close up they would take a pressed swage line or
  two.
- The jib pivots with the mainsail, as every jib in the game does. On this boat its tack should stay on the bull bar.
- With everything fitted she is busy astern: radar, turbine, rods and festoon posts share the tailgate. It reads as a
  loaded working boat at gameplay distance, and no upgrade overlaps another, but it is the densest part of the model.

### What the slice taught (for the next vessels)

These are in the style guide as rules (`docs/art-direction/STYLE-GUIDE.md` §11). The reasoning:

1. **Two or three known objects per machine, no more.** A ladder and a bicycle make a crane you understand in one
   look. Five objects make a pile. The old kit failed the other way: zero known objects, so nothing to recognise.
2. **Give every object a job it could do.** The bicycle is not decoration on a winch; it *is* the winch. If you can
   remove an object and the machine still works, it should not be there.
3. **Keep the colour it was sold in.** Extinguishers are red, ranging poles are red and white, ladders are bare
   aluminium, drills are blue. That is where the colour in a salvage world comes from, and it is why nothing here had
   to be made rusty to look old. Rust is kept for where water sits.
4. **One repair per machine, visible.** A taped blade, a patched dish, a coupling in the barrel. One is a story;
   several are noise.
5. **Build for the silhouette the camera sees.** Thin things (aerial elements, ladder rungs, poles) were thickened
   by a quarter after the first in-game look. A big simple shape at the top of each machine (wheel, fan, dish, arrow
   sign) is what carries it at gameplay distance.
6. **Seats belong to the vessel, machines belong to the fleet.** The wheel rim and the scaffold collar are the two
   seats so far. A new vessel models its own seats and reuses the machines.
7. **Hold a found colour over most of the hull.** About 70 % chalk white on the skiff is what lets one teal door, one
   sea-glass bonnet and a pallet read as choices.
8. **The game cuts the sea out under a hull.** Any vessel on separate floats needs its own shadowed water between
   them, or the sea floor shows through.
9. **Bake static fittings, keep moving parts separate.** Everything static joins the boat's batch; only what turns is
   its own draw call. The fitted boat is cheaper to draw than the old one with far more on her.

## 4. Cost

Headless Chromium on SwiftShader (software GL), iPhone 13 viewport, matched frames. Frame times from software GL are
relative only and are not reported as performance.

| Frame (same upgrades in both builds) | Draw calls before → after | Triangles before → after |
|---|---|---|
| Stock, chase camera | 72 → **57** | 322,342 → 321,678 |
| Stock, side | 76 → **61** | 352,714 → 352,050 |
| Six upgrades, chase camera | 77 → **60** | 324,306 → 325,270 |
| Six upgrades, side | 82 → **65** | 354,826 → 355,790 |
| Everything fitted, chase camera | 82 → **65** | 328,462 → 332,744 |
| Everything fitted, side | 88 → **70** | 359,254 → 363,264 |

- The old skiff was drawn as a live scene, one draw call per material. The new one is baked into the boat's batched
  mesh with everything fitted to it: **15 to 18 fewer draw calls in every frame**. Fully fitted she draws 1.1 to 1.3 %
  more triangles than before (about 4,000 in a frame of 330,000 to 390,000); stock, slightly fewer.
- The boat as found is 7,508 triangles with her rudder (the plank skiff was 8,394). Every upgrade, mount and refit
  stage together add 7,564. The four machines are 3,684 (the kit parts they replace were 984).
- Downloads: the skiff is 362 KB (was 196 KB), one file for the hull and her fittings, under the 400 KB per-model
  budget the tests enforce. The gear kit is 113 KB and is fetched only by a skiff that owns one of the four machines.

### Checks

- `npm test`: 536 pass, including `tests/reforged.test.ts` (the skiff's and the gear kit's contracts and budgets).
- **CI on the pull request passed** on the first commit of this pass (9a53058): unit tests, build, the end-to-end
  gameplay script (`tests/e2e/play.cjs`), the wake visual check and the turn check.
- **The local end-to-end failures were not regressions.** On this machine's software GL the script is unreliable: the
  unchanged `main` build timed out at its winch step in two runs of three, and one run of this branch reported nine
  failures. The same script on the same commit passed every check on the CI runner (the script exits non-zero on any
  failed check, and the step succeeded). The nine were this machine, not the change.
- The second commit (the four machines) is verified the same way: CI's result on the pull request is the one to read.

**Not measured:** frame rate, GPU time and memory on a real iPhone.

## 5. What did not change

- Mechanics, stats, prices, progression, the save format and every id. Saves load as before.
- The helm: the captain's seat, hips, feet, tiller pivot and grip are the old numbers. The truck was built round them.
- The hull's length. Its collision footprint is 27 cm wider per side, because the floats are (`waterline.halfBeam`):
  hazards are tested against what you can see.
- The other three vessels, the characters, settlements and props.
- If the model fails to load, the code-built dinghy still stands in, as before.

Text that described the old boat was brought up to date: the skiff's description, and one line of Marlo's.

## 6. Reproduce

```bash
creative/3d-reforged/run.sh skiff tb_patchwork_skiff     # build, export, validate, engine check, deliver
npm run build
node scripts/reforged-shots.mjs dist <out>               # SHIPS=, FITS=bare,mid,full, SHOTS=, VP= narrow a run
npm test                                                 # tests/reforged.test.ts holds the model to its contract
```

`?ship=skiff` previews her without touching a save; add `&upgrades=<ids>` to fit upgrades.

Rollback: revert the PR. The old model's source is untouched in `creative/3d-skiff/`.
