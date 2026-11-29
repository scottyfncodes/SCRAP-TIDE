# Phase 2: Physical World Reforged

The proposal, approved with refinements: `PROPOSAL.md`. Audit boards: `audit/`. This file is the build log, one
section per batch.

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
