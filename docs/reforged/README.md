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
| 9 | **Characters** | captain, crew, townsfolk | the default cast was already moved off tricorns and cutlasses (#66); the 5.5-head Jury-Rigged cast exists only behind `?look=jury` |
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
| 3 | **Scrap Trimaran** | the front two thirds of a school bus as the main hull (windows, the folding door as the boarding gate, the stop arm still on its side), on a welded pontoon keel, with two aircraft drop tanks for floats. The existing MeshCraft upgrade set keeps its sockets | proposed |
| 4 | **Salt Brig** | a harbour fuel barge with a tug's wheelhouse aft. Her two "masts" are a pair of motorway sign gantries, and the square sails are the signs' own billboard skins. Rustfang prize plate becomes her bulwarks. The square-rig silhouette survives as a gantry silhouette | proposed |
| 5 | **Ironwake** | keep the twin steel hulls; replace the gaff rig with a wind-turbine blade as a rigid wing sail, and give her her own default colours | proposed |
| 6 | **Default cosmetics** | rename "Bare Driftwood" and stop it painting steel brown: unpainted means *as found* on every reforged hull (done for the skiff). Default sails carry a ghost of the billboard they were cut from (done for the skiff) | started |
| 7 | **Vocabulary and finds** | "Brass Compass" → dash compass, "Ash-Wood Rudder" → road-sign rudder; doubloons, spyglass and parrot reinterpreted as modern relics (transit tokens, a camera lens, a dashboard toy). Names and icons only: ids, prices and effects stay | proposed |
| 8 | **Characters** | graduate the Jury-Rigged cast from `?look=jury` to the default look, then extend the proportion pass to crew and townsfolk (same rigs and clips) | proposed |
| 9 | **Settlements** | one signature structure each, on the Signal Stack model: Rooftop Hollow's rooftop water tanks and satellite farm, Rig Helios's flare stack market. Rebuild Lantern Rock's lighthouse as a lit water tower or radio mast | proposed |

The broader rollout waits for review of the slice below.

## 3. The vertical slice: the Patchwork Skiff

`public/models/tb_patchwork_skiff.glb`, built by `creative/3d-reforged/skiff/build_skiff.py` (GITCRAFT MeshCraft,
Blender scripting, custom geometry: no templates).

### What she was

A small pickup, left on the last dry stretch of the harbour road. Each part has a reason:

| Part | Before the flood | Why it is there, and how it is held on |
|---|---|---|
| Body | a work pickup, chalked white | the bed is a cockpit with a tailgate for a transom; the cab is shelter. The roof was cut off behind the windscreen header so a mast could stand in the cab |
| Starboard float | a road tanker's saddle tank | it was already a sealed steel cylinder. Nose cone folded from galvanised sheet. Its hazard placard and the haulier's colour band are still on it |
| Port float | three plastic drums and a traffic cone | no second tank to be had. Drums in ratchet straps, a keeper rail outboard, the cone lashed on as a nose fairing |
| Float poles | scaffold tube | they cross the hull **on the old axle lines and pass through the wheel arches**: the floats hang exactly where the wheels were |
| Bonnet | off a different truck (sea-glass paint) | the original rusted through. Held shut with a ratchet strap, patched with a riveted plate |
| Starboard door | off a third truck (dusty teal) | never repainted |
| Port door | a shipping pallet | there was no fourth truck. Rope hinges, a rope latch |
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
| Salvaged Outboard | clamped to the tailgate on a plank pad, to starboard of the rudder, fuel line to a can in the bed |
| Twin Diesel Drive | two tug blocks on a cradle over the step bumper, with truck exhaust stacks |
| Copper-Banded Hull | copper sheet round the flanks and bellies of both floats, some of it gone to verdigris |
| Riveted Armour Plating | plate over the door and bed, a warning triangle over the pallet door, a slotted visor on the windscreen |
| Lashed Cargo Crate | a contractor's job box in the bed with a fish crate strapped on top |
| Rope Cargo Nets | salvage bundles in net bags slung over both bed rails |
| Fuel Drum Rack | four jerry cans in angle-iron cradles on the front wings |
| Ash-Wood Rudder | the sign rudder grows by 30 % |
| Brass Compass | a gimballed ball compass on the dash |
| Salvage Radar | on a gusseted collar at the starboard tailgate corner |
| Salvage Crane & Winch | on a wheel rim bolted to the bed and the port wheel tub |
| Harpoon Turret | on a wheel rim bolted through the bonnet |
| Solar Array | four cracked panels of two makes laid across the cab frame: they are the roof, until there is one |
| Deck Wind Turbine | on a collar at the port tailgate corner |
| Container Cabin | the cab gets its roof back: corrugated sheet on the roll bar and header, a back wall cut from a container door with a washing-machine porthole, a tarp side, and the tomato plant on the dash (the only living green on her) |
| String Lights & Spotlight | a lamp bar on the header, festoon bulbs back to the tailgate, and **the truck's one good headlight works again** |
| Trolling Rods | in pipe holders welded to the bed rails |

Refit stages are part of the model too. *Rigged*: tyre fenders hung in the wheel arches, so she has wheels again.
*Fitted Out*: hubcaps on them, a plough folded from two road signs, a storm lantern on the bull bar. The trophy slot is
now her hood ornament.

The crane, harpoon, turbine and radar themselves are still the shared kit models (they move, and the game drives
them); what is new is that each stands on a seat welded to the truck.

### Before and after

`screens/`. Same position, heading, camera, time of day and viewport in both builds.

| | |
|---|---|
| `skiff_bare_before-after.jpg` | as found: side, bow quarter, chase camera |
| `skiff_fitted_before-after.jpg` | a few early upgrades, and everything fitted |
| `skiff_close.jpg` | the new boat close up at three stages of fit |
| `skiff_light.jpg` | dusk, night (lights on) and a full squall |
| `skiff_gameplay-scale.jpg` | zoomed out to the widest gameplay camera |
| `fleet_audit.jpg` | the other three vessels today (the audit) |

Blender review renders are in `creative/3d-reforged/skiff/previews/`.

### Review

Two refinement passes after the first build, each from looking at renders and then at the game:

1. **Colour.** The first build had an oxide door over an oxide tank, with rust-red arch lips drawn round both arches:
   the starboard side was one orange mass with dark outlines. The door became dusty teal, the arch lips took the body
   colour with rust only at their feet (where water sits), and the copper upgrade gained verdigris so it shows against
   the tank.
2. **In the water.** The floats were too slight and mostly submerged at rest: fattened by 10 % and raised. The Fitted
   Out plough hid the grille and bull bar: lowered. The game cuts the sea away inside a hull's footprint, which showed
   the sea floor through the wheel arches of a twin-float boat: she now carries her own shadowed water between the
   floats. The kit radar was scaled down so it stops competing with the cab.

What I still consider weakest:

- The crane, harpoon, turbine and radar are the old shared kit. Their yellow and white are louder than anything
  modelled for her. They need their own reforged versions (and the same for the other vessels).
- The mast is the existing scaffold-pole fitting, stretched. It is plain next to the rest.
- The body panels are flat-sided. They read well at gameplay scale; close up they would take a pressed swage line or
  two.
- The jib pivots with the mainsail, as every jib in the game does. On this boat its tack should stay on the bull bar.

## 4. Cost

Headless Chromium on SwiftShader (software GL), iPhone 13 viewport, matched frames. Frame times from software GL are
relative only and are not reported as performance.

| Frame (same upgrades in both builds) | Draw calls before → after | Triangles before → after |
|---|---|---|
| As found, chase camera | 72 → **58** | 322,342 → 321,706 |
| As found, side | 76 → **61** | 352,714 → 352,050 |
| Five upgrades, chase camera | 76 → **60** | 324,010 → 324,262 |
| Everything fitted, chase camera | 82 → **65** | 328,462 → 330,044 |
| Everything fitted, side | 88 → **71** | 359,254 → 360,836 |

- The old skiff was drawn as a live scene, one draw call per material. The new one is baked into the boat's batched
  mesh with everything fitted to it: **14 to 17 fewer draw calls in every frame**, for at most 0.5 % more triangles.
- The boat as found is 7,508 triangles with her rudder (the plank skiff was 8,394). Every upgrade, mount and refit
  stage together add 7,564.
- Download: 362 KB (was 196 KB). It is one file for the hull and all nineteen fittings; it stays under the 400 KB
  per-model budget the tests enforce.
- Checks: `npm test` (530 pass), `npm run check:visual` and `npm run check:turn` pass.
- **`tests/e2e/play.cjs` is not verified here.** On this machine's software GL it is unreliable: the unchanged `main`
  build timed out at its winch step in two runs of three (the third was only read as far as its first twelve checks,
  all passing). The new build timed out at the same step once; in its other run it went on to 46 passes and 9
  failures (plant finds on foot, docking and banking, dock jobs, the Daily Tide, the Wave Runner) before the script
  itself errored. I have no complete `main` run to set those nine against, so I cannot say whether they are this
  change or this machine. CI runs the script on the pull request; that result decides it.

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
