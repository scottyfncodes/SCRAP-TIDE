# Phase 2: Physical World Reforged

**Status: complete.** Four batches, accepted (PRs #89 finds and flotsam, #90 vehicles, #91 landmarks, #92 fleet
equipment), and a closeout regression pass (the last section). The proposal, approved with refinements: `PROPOSAL.md`.
Audit boards: `audit/`. This file is the build log, one section per batch.

## How a world asset is rebuilt

Most of the world's kits hold dozens of nodes and only a few of them needed work. So instead of re-exporting whole
kits from their original scripts, each batch rebuilds just the nodes it changes:

1. A MeshCraft script in `creative/3d-reforged/<kit>/build_<kit>.py` builds the replacement nodes from custom
   geometry (`_forge.py`, `_world.py`), each about the same origin as the node it replaces.
2. `creative/3d-reforged/patch_kit.mjs` swaps them into the shipped `public/models/tb_<kit>.glb` by name. Every other
   node of the kit is carried over untouched.
3. `PATCH=tb_<kit> creative/3d-reforged/run.sh <kit> tb_<kit>_patch` does the whole chain: build, export, MeshCraft
   validation and Khronos check, the three.js engine check, then the patch.

Each node keeps the contract of the one it replaced: its name, its origin (ground or waterline contact, or a lid's
hinge), roughly its size and footprint, and any `__a` / `__b` parts the game paints in an item's colours.
`tests/world_reforged.test.ts` checks the names, budgets and colours.

Review tools: `tools/asset-sheet.html?file=<kit>&only=<nodes>&tint=#a,#b` (dev server) renders nodes as a contact
sheet; acceptance captures are taken in the running game at iPhone 13 portrait.

## Batch 1: finds and flotsam

| Asset | Was | Now |
|---|---|---|
| Small chest | an iron-bound treasure chest | a **red cantilever toolbox**: hip-roofed lid with a tall carry handle, chrome latches, a drawer, a maker's sticker, tape round a split seam |
| Sea chest (and the drawer finds) | a blue-and-brass treasure chest | a **white marine cool box**: blue lid with a fish ruler moulded in, rubber T-latches, rope handles out at both ends, barnacles low on the front |
| Grand chest | a brass-studded chest with a sun lock | a **floor safe** cut out of a shop floor: dark green enamel with gold pinstripes, a dial and T-handle on its top door, the slab of tiles and rebar it came out with, chained to a breeze block |
| Message in a bottle | parchment, cork, wax | a page torn from a road atlas (a motorway in blue, an A-road in red), a twist tie, a blue screw cap |
| Anchor | an admiralty anchor | a **steel car wheel with four rebar flukes** welded through its rim, on galvanised chain: a grapnel |
| Trophy plinth | a turned timber plinth | a **brake disc**, hub up, its friction face rusted |
| Bell trophy | a ship's bell on a timber yoke | the same trawler's bell, hung from a **ring spanner bent into a gooseneck**, a rope lanyard on the clapper |
| Mask trophy | a sunburst disc with spikes | a **goalie's helmet**: open-backed moulded shell, painted crown stripe and cheek flashes, a wire cage across the face, chin cup and strap, hanging on the taped end of a hockey stick |
| Spyglass / sextant trophy | a brass telescope | a **telephoto camera lens** in a bent-bar cradle: barrel, rubber zoom and focus rings, hood, front glass |
| Barrel raft | a plank deck on brown barrels, an orange sheet | four pallets (one a blue pool pallet) on four blue plastic drums, a cool box, a jerry can, a beach umbrella with one broken rib |
| Bell buoy | a timber lattice on a brown float | a **steel navigation buoy**: faded red, white band, number, the bell in its cage with tappers, solar lamp (it blinks) and radar reflector |
| Hull shard | a planked hull | the stern half of a **fibreglass speedboat**, upside down: white hull, blue boot stripe, registration, torn front, and its outboard still on, leg and propeller in the air |
| Net tangle | net, floats and a plank | a ghost net with its float line of orange trawl floats, a cool-box lid, a sandal and a bottle caught in it |
| Oil drum | a red cask with hoops | a **200 L steel drum** in factory blue: rolling hoops, two bungs, a white stencilled label, a hazard diamond, paint chipped at the top rim, rust only at the foot |
| Debris patch | planks, a ring, a jerry can | a polystyrene slab, plastic bottles, a traffic cone on its side, a life ring, a sandal, a scrap of blue tarp |
| Castaway raft | a plank raft with a sail | an **orange inflatable life raft**: two tubes, grab line, canopy with its arch and doorway, reflective tape, a rag flag on a fishing rod |
| Cache crate | a timber crate on a plank pontoon | a **hard-shell equipment case** strapped to a body board, its orange flag on a car aerial |
| Pier barrel | a wooden cask | a blue 220 L plastic drum |
| Pier cargo crate | a timber crate | a grey plastic bulk bin on moulded feet |

**The approved refinements, and how they were met.**

- *Containers distinguishable by silhouette at phone scale.* Each has one shape nobody else has: the toolbox's
  handle standing up off a hipped lid; the cool box's rope handles sticking out of both ends; the safe's slab, chain
  and breeze block. Their main colours are their own (red, white and blue, dark green), and a test holds that.
- *The hockey mask reads as a sporting relic.* A modern goalie helmet, not a bare face mask: the wire cage, the
  painted design (the Sunburst Mask is orange with rust flashes), the chin cup and the taped stick it hangs on.
- *Steel drums keep industrial markings and manufactured colour.* Factory blue, the white label band with stencilled
  lines, a hazard diamond, bungs; the only rust is at the foot, where it sits in water.

**One deviation from the proposal.** The proposal turned the bell trophy into a hotel desk bell. Both items that use it
are named as ship's bells ("Bronze Ship's Bell", "The Gannet's Bell", the trawler from the Wren story), so the model
stays a ship's bell, the kind a trawler carries, and loses the pirate read from what it hangs on instead: a bent ring
spanner, not a timber yoke. Item names and descriptions are out of scope for this phase.

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch1_*`: before and after, same frames.

| | |
|---|---|
| `batch1_flotsam_before-after.jpg` | flotsam and debris abeam of the skiff, noon (gameplay and widest zoom), dusk, night |
| `batch1_containers_before-after.jpg` | the three containers on Turtle Atoll: closed, lid half open, open (the game's own lid hinge and angle), and at gameplay distance |
| `batch1_trophies.jpg` | bell, goalie mask and lens on the Trimaran's deck, close and at gameplay distance |
| `batch1_pier.jpg` | Driftholm's pier cargo (drums and bulk bins) |
| `batch1_sheet.jpg` | every rebuilt node as a contact sheet |

Checked: lids open about their hinge with no clipping through the bodies; the anchor hangs from its chain at the bow;
trophies stand on the brake disc at the hood and deck positions; the bell buoy's lamp still blinks (its emissive part
is its own glow mesh); nothing floats above or sinks below its waterline when bobbing.

### Cost

| Kit | File before → after | Over the wire (gzip, estimate) | Rebuilt nodes, triangles |
|---|---|---|---|
| finds | 213 → 272 KB | 48 → 65 KB | 3,180 |
| fittings | 77 → 177 KB | 16 → 41 KB | 2,652 |
| flotsam | 91 → 251 KB | 26 → 60 KB | 4,780 |
| debris | 76 → 145 KB | 22 → 37 KB | 2,516 |
| coast | 217 → 242 KB | 55 → 68 KB | 992 |

- Every rebuilt node is under the 3k-triangle kit budget and every file under the 400 KB model budget.
- The kits ship as plain float glTF, as they did: the game flattens their nodes with `part()`, which a quantized node
  would break (`tests/models.test.ts`). To keep them light, the patched meshes carry 16-bit vertex colours and no
  stored normals (the game rebuilds flat normals, as these faces are flat-shaded anyway). Vercel serves `.glb` with
  Brotli, so the real transfer is below the gzip column: about 100 KB more at first load across the five kits.
- Draw calls are unchanged: the game draws each of these through the same `model()` and kit-batching paths.

## Batch 2: vehicles

| Asset | Was | Now |
|---|---|---|
| Wave Runner | a clean teal jet ski | the same jet ski, run hard: an aluminium patch riveted over the port side, the saddle re-covered in tarp, a car battery bungeed to the cowl, a lamp, a milk crate, a silencer; **motocross bars** with the grips where they were, mirrors (one cracked) |
| Fuel Tank upgrade | not shown | a **beer keg** strapped behind the saddle |
| Nitro Boost upgrade | not shown | a **red gas bottle** on the starboard side, its hose to the engine |
| Tow Sled upgrade | a plank sled | **body boards on a trolley chassis**, towed |
| Hot Air Balloon basket | a wicker basket | a **1000 L water tank (IBC)** in its galvanised cage on its pallet: cut down to chest height, open at the top, a doorway cut in the front with a chain across, a crate step and gas bottles inside, rope handholds, the drain valve still on |
| Envelope | two colours | **twelve gores of patchwork**: an orange-and-white parachute, blue tarp, sail canvas and one faded billboard (a red band, a blue block, a sun), with repairs of pink tarp and foil blanket stitched across the gores, rope load tapes down every seam |
| Burner, winch, stowed | generic | a barbecue ring burner on four uprights from the cage corners; a boat-trailer hand winch under the pallet; stowed, the envelope rolled in a tarp on top of the cage |
| Skiff (the loose-mount fix) | the runner and the balloon floated beside the hull | **cradles on each float**: the runner rides in slings on steel arms off the starboard float, the tank on a pallet strapped down on arms off the port float. Each cradle is part of the skiff and shows only when its vehicle is owned (`RF.nodes`) |

**The approved refinements, and how they were met.**

- *Wave Runner modifications mechanically plausible, rider ergonomics kept.* Everything added is bolted, strapped or
  bungeed to a surface that would carry it, nothing sits where the rider's knees or feet go, and the grips are at the
  exact positions they were, so the raider pose (hands on the grips, feet in the wells) is unchanged. Raider runners
  hide the player's add-ons and keep their crew tints (the shell and trim materials are the same).
- *The patchwork envelope is the signature.* The pieces are cut per gore, so it reads as fabric sewn together rather
  than a striped balloon, at gameplay distance and from overhead.
- *The water tank visibly accommodates occupants.* Open top, a doorway and a step; the inside is stained grey with a
  rubber mat on the floor so the opening reads as an opening from above. Checked with a crew figure standing in it:
  waist-deep, as in a real basket.

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch2_*`: before and after, same frames.

| | |
|---|---|
| `batch2_skiff_before-after.jpg` | the skiff with both vehicles owned: from above, starboard and port quarters |
| `batch2_runner_before-after.jpg` | a raider on the runner (side and from behind), the player's runner launched with its keg, bottle and sled |
| `batch2_balloon_before-after.jpg` | the balloon flying: beside, behind, below, and at the game's own camera |
| `batch2_basket.jpg` | the tank with a crew figure standing in it |

Checked: the docked runner and the stowed tank sit in their cradles with no float, hull or crew clipping, and stay
put as the skiff pitches and rolls; LAUNCH and GO UP hide them and RETURN and LAND bring them back; the burner
flame flickers on its own node (the game scales it to flicker; the burner frame no longer stretches with it, a defect
the first build had), and shows under a short tarp skirt (a full-length scoop hid it); the winch shows only with its upgrade.

### Cost

| Model | File before → after | gzip | Triangles |
|---|---|---|---|
| Wave Runner | 45 → 113 KB | 13 → 36 KB | 819 → 2,460 |
| Balloon | 65 → 150 KB | 20 → 49 KB | 1,556 → 3,924 |
| Skiff (with both cradles) | 362 → 379 KB | 132 → 138 KB | 15,072 → 15,632 (budget 16,500) |

The vehicles are drawn as live scenes (`sceneModel`), so they keep their normals (`creative/3d-sloop/compress_models.mjs`)
rather than going through the kit path. The balloon loads only once it is owned; the Wave Runner also loads with the
raider crews, who ride it.

## Batch 3: landmarks

Six things the world used to be, each found a use by the people who came after. The rule for this batch: not
everything is hand-made. The overpass, the canopy, the travel lift and the lighthouse keep their factory
construction; what survivors made is layered on top of it, and kept to one or two clear additions per landmark so
none of them turns into clutter.

| Landmark | Was | Now: what it was | Now: what survivors did with it |
|---|---|---|---|
| Skull Rock (Turtle Atoll) | a giant skull | a water-park mascot's fibreglass head, half buried, its paint peeled back to bone-white gelcoat: hollow eyes, a lost nose, a big chipped grin. The steel post it stood on at the top of the slide tower, a length of the flume lying behind | its cap lies upside down beside it, full of rainwater, a hose run off it |
| Lighthouse (Lantern Rock) | a candy-striped tower | a decommissioned concrete lighthouse: grey shaft, its red bands faded to ghosts, rust running down from the gallery, the original oxide-red cupola | a stadium floodlight bank where the lens was, panes boarded with ply and sheet; a solar panel, a dish, washing on a line and a davit with a bucket on a rope |
| Pillar ring (Canopy Rise) | Greek columns | a petrol-station canopy: steel columns, fascia and stripe, soffit lights, a pump island, the price pylon; half the roof fell onto a snapped column, the pylon leans, a second pump lies on its side | the gutter on the standing half run down a pipe into a bathtub |
| Sun arch (Canopy Rise) | a stone arch with a sun | a slip-road overpass: two concrete piers, the deck with its barriers, the exit sign faded on its side; one end broke and came down to the ground, rebar showing at both breaks | a sheet-metal shack on the deck with a tarp awning and a stovepipe, rebar rungs up a pier |
| Wreck (Gull Shoal) | timber ribs and a cabin | a fibreglass fishing boat heeled over on the shoal: red antifouling and her keel to the sky, propeller and rudder up, the gallows with the bell, the hold open and the net spilling out of it; her wheelhouse sheared off and stands in the sand astern | a scaffold tripod and chain block over the stern, pulling the bronze propeller; a stovepipe and a tarp on the wheelhouse, where someone lives |
| Slipway (Driftholm) | timber ribs under an A-frame | a marina travel lift: the steel portal on four tyres, its engine and cab, a hull hanging in its slings | the hull is being re-plated: new plates in red primer, frames showing where plates are still off, the welding set's bottles on the ramp |

**Contracts kept.** Every landmark keeps its node name, origin and footprint, and the colliders still fall on solid
parts: the canopy's columns stand on the four ring points and the price pylon on the fifth; the overpass piers on
the two pier colliders; the lighthouse's base inside its radius, the lamp room centred where the game's night lamp
burns (17.5 m). Skull Rock still faces the sea and still grins, so "the grinning skull" of the treasure clue reads
from the boat. The wreck's three searches (wheelhouse, bell, hold) stand where they stood.

**One collision change.** The old wreck was open ribs you could walk through. The heeled hull is solid, so it gets a
row of colliders along her length (`environment.ts`, beside the original hull-end colliders, which are unchanged).

**Weathering.** Tide lines and barnacles at the foot of whatever stood in the sea; rust run-off below steel; paint
faded where the sun hits. None of it is a uniform brown: each landmark keeps the colour it was made in.

### Acceptance (in the game, iPhone 13 portrait)

`screens/batch3_<landmark>_before-after.jpg`, one board per landmark, before and after in the same frames: from the
sea at gameplay distance, farther out, at night, and on foot (two angles).

Checked: Skull Rock reads as a grinning skull from the boat by day and night, and is a mascot's head up close;
the lighthouse's lamp room sits where the night lamp burns; the canopy's columns, the pylon and the overpass piers
stand on their colliders; the wreck's searches are where they were and reachable; the travel lift stands clear of
the harbour's crates. Two defects found here and fixed before the PR: the wreck's and the travel lift's hulls were
single-skinned, so from some sides the game culled their faces and you saw into them (they are solid now); and the
first build's fallen canopy roof and overpass span swung up instead of down (they are built from rotated corners now).

### Cost

| | Before | After |
|---|---|---|
| `tb_landmark_kit.glb` | 355 KB (84 KB gzip) | 381 KB (101 KB gzip) |
| Triangles: skull / lighthouse / canopy / overpass / wreck / slipway | 528 / 1,396 / 1,448 / 1,572 / 1,376 / 900 | 1,150 / 1,530 / 936 / 1,328 / 1,688 / 1,392 |
| The six together | 7,220 | 8,024 |

- Each landmark is now one primitive (and one draw call), as the game already merged it into one when it built the
  island: the patch joins each node's parts (`patch_kit.mjs --join`, used only for kits the game flattens) and keeps
  the kit's 8-bit vertex colours.
- The landmarks are static island geometry, drawn once per island, so 800 more triangles across six islands costs
  nothing measurable on a phone.

## Batch 4: fleet equipment

Everything here is built from something a person would recognise, and says what it does: the crane is the skiff's
ladder-and-bicycle crane, the radar a satellite dish spun by a drill, the compass a car's dash compass. The guiding rule
was that somebody built each thing because they needed it, with what they could find.

**The same machines on every boat.** The Trimaran, the Brig and the Ironwake now carry the skiff's gear kit (crane,
harpoon, turbine, radar: Batch 0, `tb_gear_kit`), where they had a generic yellow kit or the Trimaran's own models.
Each machine stands where its old one stood, moves as it did (the crane slews while hauling, the harpoon aims, the
rotor and the scanner spin), and keeps its upgrade's name and effect.

**Progression by ingenuity, not by rust.** What changes from boat to boat is the mount, and with it how well the
thing is made. Each vessel has one tier, a low seat (crane, harpoon) and a mast seat (turbine, radar):

| Tier | Low seat | Mast seat | Reads as |
|---|---|---|---|
| Trimaran: rigged | a steel drum filled with concrete, a brake drum for a flange, ratchet-strapped to deck eyes | a scaffold pole on a ply pad, swivel clamps, three guy ropes | made to work, this week |
| Brig: fitted | a cast-iron dock bollard with a flange welded on and gussets, bolted through a primer-red deck plate | a section of radio-mast lattice on a deck plate, its cable run up one leg | salvaged industrial parts, welded properly |
| Ironwake: engineered | a lorry crane's galvanised slewing pedestal: base flange and its ring of bolts, maker's plate, grease nipple, cable gland | a street-lamp column with its access door, its base bolts and a junction box | maintained equipment, built to last |

The Brig's two broadside harpoons sit on the same bollard seats, fixed abeam (only the bow gun aims, as before).

**Fittings.** The kit also carries the fittings the bigger boats drew as code-built shapes or the generic kit:

| Upgrade | Was | Now |
|---|---|---|
| Lashed Cargo Crate | a timber crate (the Trimaran's file; plain boxes on the others) | a steel site job box, hasps and padlock, a red plastic fish crate on it, strapped down |
| Brass Compass | a brass binnacle | a car's dash ball compass on a bent bracket, its card lit, a scrap of chart bungeed to the post |
| Fuel Drum Rack (Brig, Ironwake) | brown drums in the generic kit's rack | two steel drums on their sides in an angle-iron cradle (factory blue and red, labels on), a plastic drum standing, a rotary hand pump and its hose |
| Helm console (Brig, Ironwake) | the generic kit's console | a car's dashboard and steering column in an angle-iron frame, a ply shelf with a chart, a CB radio and its handset |

**The loose-mount defect on the bigger boats.** Batch 2 gave the skiff cradles; the Brig and the Ironwake still left a
stowed Wave Runner and balloon afloat alongside. They now hang from davits at the rail (two bent scaffold-pipe arms,
a spreader, the falls and slings), hoisted clear of the water: the runner to starboard, the balloon's tank to port.
`src/game/vehicles.ts` moves the two stow spots onto the davits; launching, returning and landing are unchanged.

### Acceptance (in the game, iPhone 13 portrait)

| | |
|---|---|
| `batch4_<vessel>_before-after.jpg` | each vessel with every upgrade: gameplay camera, both quarters, abeam from above, overhead |
| `batch4_details.jpg` | each vessel close, from all four quarters: the mounts, the fittings, nothing clipping |

Checked: every machine stands on its seat and its seat on the deck (no floating flanges, no machine inside a cabin);
the crane, harpoon, turbine and radar move as before; the fittings sit clear of masts, hatches and crew spots; the
vehicles hang on the davits clear of the water and the hull, and launch from there.

### Cost

| | Before | After |
|---|---|---|
| `tb_gear_kit.glb` (lazy: only a boat that uses it fetches it) | 113 KB (40 KB gzip) | 233 KB (77 KB gzip) |
| What a Trimaran owner downloads for these upgrades | six files, 121 KB | the kit, 233 KB |

Measured in the game, each vessel with every upgrade (its whole group: hull, rig, crew, machines, fittings, vehicles):

| Vessel | Triangles before → after | Meshes before → after |
|---|---|---|
| Trimaran | 35,576 → 38,296 (+8%) | 142 → 134 |
| Brig | 18,704 → 26,044 (+39%) | 100 → 98 |
| Ironwake | 21,351 → 26,927 (+26%) | 95 → 95 |

- The rise on the Brig and the Ironwake is the machines: they carried the generic kit's stand-ins (a 128-triangle
  harpoon, a 104-triangle turbine), and now carry the same machines as the skiff (about 3,700 triangles for all four).
  The Brig's two broadside guns add 2,340; they bolt straight to their bollards, without the chair base, to keep that
  down. Both vessels stay below the Trimaran, the heaviest boat in the fleet before this batch.
- No new draw calls: everything static is baked into the vessel's kit batch, and the moving parts were already
  separate objects. The Trimaran draws eight fewer meshes, its six separate upgrade models now baked.
- The machines themselves are unchanged (`tests/reforged.test.ts` still holds them to 4,200 triangles together); the
  seats, fittings and davits have budgets of their own there.
- The six Trimaran files the kit replaces stay on disk as before but are no longer fetched (`tests/lazy_models.test.ts`).

### Outside this batch

The world chart's intermittent pinch shortfall is written up in `docs/known-issues.md`, kept apart from this work.

## Closeout: regression pass

Run on a phone viewport (iPhone 13 emulation) against this build and against `d4abee8` (main before Phase 2), each
vessel with every upgrade owned. Script and numbers are reproducible from the session; the checks:

| Check | Skiff | Trimaran | Brig | Ironwake |
|---|---|---|---|---|
| Upgrade stats (speed, turn, cargo, hull, harpoon, radar, cranePulls, every field) identical to before Phase 2 | yes | yes | yes | yes |
| Crane, harpoon, radar and turbine present as the upgrades' moving parts | yes | yes | yes | yes |
| Radar sweeps, turbine rotor spins | yes | yes | yes | yes |
| Crane swings while hauling and comes back to rest (-90°) | yes | yes | yes | yes |
| Harpoon turns as its own part (the raiders' aim) | yes | yes | yes | yes |
| Runner and balloon stowed and visible: cradles (skiff), outriggers (Trimaran), davits 1.5 to 1.8 m up (Brig, Ironwake) | yes | yes | yes | yes |
| LAUNCH hides the docked runner, RETURN docks it again; GO UP hides the stowed balloon, LAND stows it again | yes | yes | yes | yes |
| Runtime errors | none | none | none | none |

CI's end-to-end script covers the rest of play (salvage, raiders, harpoon, vehicles, the Daily Tide, saves) and passed
on every batch.

### Rendering cost, measured

Median per frame at the gameplay camera (`renderer.info`), before Phase 2 → now:

| Scene | Draw calls | Triangles in view |
|---|---|---|
| Skiff, every upgrade | 98 → 129 | 410,535 → 420,778 |
| Trimaran, every upgrade | 146 → 169 | 419,813 → 432,754 |
| Brig, every upgrade | 111 → 140 | 405,773 → 423,864 |
| Ironwake, every upgrade | 104 → 134 | 406,427 → 422,480 |
| Driftholm harbour (skiff, no upgrades) | 54 → 54 | 375,990 → 380,994 |
| Turtle Atoll (skiff, no upgrades) | 65 → 65 | 379,032 → 383,582 |

**One measured concern: about 30 more draw calls on a boat that owns both vehicles.** The world scenes are unchanged
(the kits batch as they did), and triangles rise by 1 to 4 %. The draw calls come from the two stowed vehicles, which
the game draws as live scenes, one call per material: the docked Wave Runner went from 13 primitives to 33 and the
stowed balloon from 8 to 19 (+31, the skiff's whole rise). It applies only to a save that owns the vehicles. Not
optimised here (the closeout's scope was to measure, not to speculate): if it matters on a target phone, the obvious
lever is to merge each stowed vehicle's static primitives by material, as the kits already are.

Frame time is not reported as a finding: this machine renders WebGL on the CPU (SwiftShader) at about one frame a
second, and the same scene varied by 20 % between runs, so it says nothing about a phone. Draw calls and triangles are
the dependable measures here; a real-device check would settle frame time.

### Also in the closeout

- The world chart's pinch now measures from where it began (`docs/known-issues.md`): a pinch past the max zoom and
  back used to end short. Verified with thirteen phone gestures, and covered by the end-to-end script.
