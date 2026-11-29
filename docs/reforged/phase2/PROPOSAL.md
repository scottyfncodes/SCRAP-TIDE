# Phase 2: Physical World Reforged — art-direction proposal

*For approval. Nothing here is built yet.*

The reforged Patchwork Skiff and the gear kit are the reference (`docs/reforged/README.md`, STYLE-GUIDE §11). This
phase carries the same rules out into the world: the Wave Runner, the balloon, equipment and upgrades, floating
salvage, structures and landmarks.

## 1. What I looked at

Every world model file rendered as a contact sheet (`tools/asset-sheet.html`, dev only), and twelve places captured in
the running game at phone gameplay scale. Boards in `audit/`:

| | |
|---|---|
| `replace-or-refine.jpg` | everything proposed below for replacement or refinement |
| `retain-structures.jpg` | the settlement, atoll, outpost and landmark kits |
| `places-1.jpg`, `places-2.jpg` | Driftholm, flotsam, the Sunken Tower, Turtle Atoll, Lantern Rock, Gullstep / Rooftop Hollow, Rig Helios, the Rustfang Graveyard, Old Meridian, the Stripping Yard, Canopy Rise |
| `vehicles.jpg` | the Wave Runner and the balloon, stowed and in use |

## 2. The finding

The world is in better shape than the boats were. The drowned towers, the tanker, the port crane, Rig Helios, the
containers and all three settlement kits already read as the remains of a modern civilisation, built over by
survivors. **They stay.** The pirate vocabulary has retreated into a small number of objects, but those are the ones
the player handles most: the finds they dig up, the flotsam they pick over, the trophies on deck, the two vehicles,
and four landmarks on the first islands.

Second problem, smaller: many small props are made of **timber** where the modern equivalent is plastic or steel
(a hooped cask for an oil drum, plank rafts, a timber bell buoy, a wooden tub for a balloon basket). Timber is
salvage in this world, not the default material.

## 3. Retain, refine, replace

### Retain (no work)

| Asset | Why it already works |
|---|---|
| Drowned towers (brick, glass, spire, stump), tanker, trawler, port crane, Rig Helios, shipping containers | literally the drowned world. Colours are their own |
| Settlement kit, atoll kit, outpost kit (container homes, sheet-metal palisade, water tower, watchtower, propeller, rain catcher, net tower, salvage barge, sinking platform) | already survivor architecture from containers, pallets and sheet |
| Flora kit | living green; untouched by rule |
| Coast scatter (rocks, dead palms, scrub, driftwood, bollard, pier, fence, lamp) | neutral terrain dressing |
| Raider skiff, Jawboats | faction work, belongs to the character phase |
| Patchwork Skiff and the gear kit | the reference |
| `spring`, `dig_mound`, `hut`, the buoy, the paddle (already a road-sign blade) | fine as they are |

### Refine (keep the object and its job, change what it is made of)

| Asset | Today | Reforged |
|---|---|---|
| **Lighthouse** (Lantern Rock) | candy-striped red and white tower, red cap | keep a lighthouse (the items and Wren's lines talk about the keeper), but the decommissioned concrete kind: grey shaft, the stripes faded to ghosts, the lamp room re-glazed with a stadium floodlight, a satellite dish and a solar panel bolted on, laundry on the gallery |
| **Barrel raft** (flotsam) | plank deck on barrels, orange sheet | two shipping pallets on blue drums and a cool box, shaded by a beach umbrella with a broken rib |
| **Bell buoy** | timber lattice tower on a brown float | a steel navigation buoy, faded red, the bell in a steel cage, its solar lamp still on top |
| **Hull shard** | planked hull in blue and olive | the stern half of a fibreglass speedboat, upside down, registration letters on the side |
| **Net tangle** | net with floats and a plank | ghost net with trawl floats, a cool-box lid and a sandal, no plank |
| **Oil drum** (debris) | a cask with hoops | a 200 L steel drum: rolling rings, two bungs, a faded label band |
| **Debris patch** | planks and a life ring | polystyrene, plastic bottles, a traffic cone, a life ring |
| **Coast barrel and crate** | wooden cask, timber crate | a plastic drum, a plastic bottle crate |
| **Message in a bottle** | parchment scroll and cork | the same bottle, but the message is a page from a road atlas, rolled in a bread bag with a twist tie |

### Replace (the pirate vocabulary)

Each keeps its node names, size, pivot (lids open the same way) and gameplay. Only what it was before the flood
changes.

| Asset | Today | Reforged | What it was |
|---|---|---|---|
| **Small chest** | iron-bound treasure chest, coins | a red cantilever toolbox, trays fanned open | a mechanic's toolbox |
| **Sea chest** | blue-and-brass treasure chest | a white marine cool box with a blue lid and a rope handle, barnacled | a fishing cool box |
| **Grand chest** | brass-studded chest with a sun emblem | a small steel floor safe with a dial and a hinge door, chained to a breeze block | a shop's safe |
| **Anchor** | admiralty anchor | a truck wheel rim with rebar flukes welded through it, on a chain | the skiff's own wheel-rim motif |
| **Trophies** | ship's bell, tribal mask, spyglass | a hotel desk bell, a hockey goalie's mask, a camera lens | what a scavenger would mount |
| **Skull Rock** (Turtle Atoll) | a giant skull | a giant fibreglass mascot head from a drowned water park, half buried, its grin chipped (the treasure-map clue "the grinning skull" still reads) | a theme-park mascot |
| **Pillar ring** | Greek columns | the four steel columns of a drowned petrol-station canopy, a corner of the roof still on, the price sign leaning | a petrol station |
| **Sun arch** | stone arch with a sun emblem | a concrete motorway overpass span, a green exit sign faded to grey, rebar showing where it broke | a motorway |
| **Wreck** (landmark) | timber ship's ribs and a cabin | a capsized fibreglass fishing boat, wheelhouse in the sand | a fishing boat |
| **Slipway** | timber ribs under an A-frame | a marina travel lift: a steel portal frame on four wheels, its slings still holding a hull section | a boatyard hoist |
| **Castaway raft** | plank raft with a sail | an orange inflatable life raft with its canopy and a flag on a fishing rod | a ship's life raft |
| **Cache crate** | timber crate on a plank pontoon | a hard-shell equipment case on a body board, a flag on a car aerial | an equipment case |

### The vehicles

| | Today | Reforged |
|---|---|---|
| **Wave Runner** | a clean generic jet ski, a cardboard-box sled | still a jet ski (it is one), but survivor-kept: motorbike ape-hanger bars, a car battery under a bungee, mismatched side panels, a milk-crate seat box. Upgrades show: the Long-Range Tank is a beer keg strapped behind the seat, the Tow Sled is two body boards on a shopping-trolley base, the Nitro Boost is a red gas bottle with a hose. Rider seat and hand positions are unchanged, so the Rustfang riders still fit |
| **Balloon** | striped fairground envelope, a wooden tub basket | an envelope stitched from parachute panels, tarp and one billboard; the basket is a 1000 L water tank in its galvanised cage, cut open on one side; the burner is a barbecue burner fed by two gas bottles; the winch is a boat-trailer hand winch. Stowed, it is the cage with the envelope rolled in a tarp |

### Equipment and upgrades on the other vessels

The gear kit (crane, harpoon, turbine, radar) was built to be fleet-wide. Today the Trimaran carries its own yellow
crane and lattice radar, and the Brig and Ironwake carry the old generic kit (the yellow box crane, the lattice
mast). **Proposal: give all three vessels seats for the gear kit** (a modelled mount on their own deck and an entry
in `GEAR_SEATS`, scaled to the hull), so every boat carries the same four machines. Their hulls are not touched.

The Trimaran's two remaining pirate-era static upgrades, the **Brass Compass** binnacle and the timber **Cargo
Crates**, get the skiff's treatment: a dash ball compass on a bracket, a job box with a fish crate. The other static
upgrades on the Brig and Ironwake (the generic kit's crate, drum rack, nav console) are refined in place rather than
replaced: a plastic bottle crate, the drums as steel and plastic drums, a console built round a car dashboard.

## 4. The rules for this phase

Unchanged from STYLE-GUIDE §11, plus three specific to the world:

1. **Two or three known objects per asset, each doing a job.** A life raft is a life raft; a travel lift is a travel
   lift. The joke is the second life, so the first must stay legible.
2. **Colour comes from the object.** Toolbox red, cool-box white and blue, parachute orange, faded exit-sign green
   (sun-bleached to grey-green, never living green). No made-up rust to signal age; rust where water sits.
3. **Timber is salvage, not the default.** Pallets, a plank, a broom handle. Anything that would be plastic or steel
   in 2020 is plastic or steel.
4. **Footprints stay put.** Collisions come from each model's waterline outline (`src/world/hazards.ts`), so a
   replacement keeps roughly the outline of what it replaces, and the same node names and origins.
5. **Landmarks still read as landmarks from the sea.** A skull was readable at 150 m; the mascot head must be too.

## 5. Implementation sequence

Ordered by how much of a normal session each batch is on screen. Each batch is one pull request, built in MeshCraft
from scripts (as the skiff was), validated the same way, and merged when CI is green, with a live link.

| Batch | Contents | Why this order |
|---|---|---|
| **1. Finds and flotsam** | the three chests, the message bottle, anchor, trophies; barrel raft, bell buoy, hull shard, net tangle, oil drum, debris patch, castaway raft, cache crate; coast barrel and crate | the objects the player touches every trip; small, cheap, highest pirate density |
| **2. Vehicles** | Wave Runner (and its three upgrades), balloon (envelope, basket, burner, winch, stowed) | on screen whenever they are used; the runner is also the raiders' ride |
| **3. Landmarks** | Skull Rock → mascot head, Lighthouse refit, pillar ring, sun arch, wreck, slipway | seen from far away on the first islands; larger models, footprints to keep |
| **4. Fleet equipment** | gear-kit seats on the Trimaran, Brig and Ironwake; the Trimaran's compass and crates; the generic kit's crate, drums and console | brings every vessel's machinery to the skiff's standard without touching hulls |

Every batch:

- before/after contact sheets and matched in-game captures at phone scale (noon, dusk, night);
- the same node names, origins and pivots (a test per file, as `tests/reforged.test.ts` does for the skiff);
- budgets: each file under the 400 KB test budget, kit nodes under 3k triangles, no new draw calls (they bake into the
  same batches);
- `npm test`, build, the CI end-to-end script, wake and turn checks;
- docs and asset history updated.

## 6. Not in this phase

Sky, ocean, lighting and the HUD (the next phases). Vessel hulls (the Trimaran, Brig and Ironwake bodies), characters,
item names and descriptions, and the settlements' structure. One thing I noticed and left alone: with the Wave Runner
and balloon owned, the skiff carries them floating free a metre off each side (the generic stow spots); it reads oddly and is
worth a small fix in Batch 2.
