# Reforged: source for the Beautiful Ruin, Reforged pass

Direction, audit, the makeover plan and before/after captures: `docs/reforged/README.md`.

Every asset here is modelled by a Blender script run through GITCRAFT **MeshCraft** (`run_script`), from custom
geometry: bent tube, pressed panels cut to an outline, lofted skins, turned tanks and drums. No templates.

| File | What it is |
|---|---|
| `_forge.py` | the geometry helpers: `tube` / `fillet` (bent tube frames), `panel` (sheet cut to an outline, wheel arches and all), `sheet` (lofted skin), `lathe` (tanks, drums, cones), `corrugated`, `strap`, `ring`, `bolts`. On top of `creative/3d-sloop/upgrades/_sloopkit.py`, in game coordinates |
| `run.sh` | build → export `three-web-toon` → validate (+ Khronos) → three.js engine check → deliver to `public/models` |
| `deliver.mjs` | the meshopt delivery pass for models the game bakes into a batch (drops normals, 12-bit colour) |
| `render_views.py` | review renders: named variants (which nodes are shown) from several angles, over a waterline. It only opens a scratch copy (`.render_<name>.blend`): MeshCraft saves the scene after `run_script`, so a render pointed at a shipped source would write its camera, sun and materials into it |
| `skiff/` | the Patchwork Skiff |
| `trimaran/` | the Scrap Trimaran, reforged (Reforged, reopened: Batch 1): a school bus on a floating-dock pontoon, aircraft drop tanks on highway guardrail. Its own `README.md`; `render.sh` renders her from a scratch copy |
| `concepts/` | concept blockouts for the Trimaran, Brig and Ironwake (`docs/reforged/reopened/`): not game assets |
| `gear/` | the gear kit: crane, harpoon, turbine and radar as fleet-wide machines |
| `_world.py`, `patch_kit.mjs` | Phase 2 world patches: object-derived palette and node helper; swap rebuilt nodes into a shipped kit by name (`docs/reforged/phase2/README.md`) |
| `finds/`, `fittings/`, `flotsam/`, `debris/`, `coast/` | Phase 2, Batch 1 patches for `tb_finds_kit`, `tb_fittings_kit`, `tb_flotsam_kit`, `tb_debris_kit`, `tb_coast_kit` |
| `waverunner/`, `balloon/` | Phase 2, Batch 2: the Wave Runner and the Hot Air Balloon (live scenes: `SCENE=1`) |
| `landmarks/` | Phase 2, Batch 3: the six landmarks, patched into `tb_landmark_kit` (`JOIN=1`: one primitive per landmark) |
| `gear/` (Batch 4 additions) | Phase 2, Batch 4: the three tiers of machine seats, the fleet fittings and the davits, in the same kit |
| `ironwake/` | the Ironwake, reforged (Reforged, reopened: Batch 3): a wind farm's service catamaran sailing on one of its turbine's blades. `ironwake.sculta`, no Blender |
| `scavenger/` | everybody else's boats, also in Sculta: the Butcher (`butcher_van.sculta`, the rival scavenger's van) and the three moored about the world (`small_craft.sculta`). Why Sculta, and what else was tried: `docs/reforged/scavenger/README.md` |
| `sculta_build.mjs` | builds a `.sculta` source into a game file: a node per `group()`, vertex colours, joined meshes, then `deliver.mjs`. `SCULTA=<binary> node creative/3d-reforged/sculta_build.mjs <source> public/models/<id>.glb` |
| `sextant/` | Phase 3, Batch 5: the Navigator's Sextant trophy, a node `tb_fittings_kit` never had (`NEW=trophy_sextant@trophy_spyglass`: `patch_kit.mjs --new`), added without rebuilding the shipped trophies |

**Source integrity.** Every shipped source (each git-tracked `.blend` under `creative/`, each model in
`public/models`) is recorded by SHA-256 in `creative/SOURCE-INTEGRITY.json`, and `npm test` fails if one changed without
its record being updated (`tests/source_integrity.test.ts`). `run.sh` runs every MeshCraft call under
`scripts/source-integrity.mjs guard`: the call may write the asset's own `.blend`; any other shipped source it touches
is restored from a backup taken just before, and the run fails. After an intentional rebuild, record it:
`node scripts/source-integrity.mjs update <blend> public/models/<id>.glb`.

```bash
npm i --no-save @gltf-transform/core@4.1.1 @gltf-transform/extensions@4.1.1 @gltf-transform/functions@4.1.1 meshoptimizer@0.22.0
creative/3d-reforged/run.sh skiff tb_patchwork_skiff
creative/3d-reforged/run.sh gear tb_gear_kit
PATCH=tb_finds_kit creative/3d-reforged/run.sh finds tb_finds_patch     # a world patch (likewise fittings, flotsam, debris, coast)
SCENE=1 creative/3d-reforged/run.sh waverunner tb_waverunner              # a model the game draws as a live scene (keeps normals)
JOIN=1 PATCH=tb_landmark_kit creative/3d-reforged/run.sh landmarks tb_landmark_patch   # a kit the game only flattens
DRY=1 creative/3d-reforged/run.sh landmarks tb_landmark_patch            # build, export and check; deliver nothing
NEW=trophy_sextant@trophy_spyglass PATCH=tb_fittings_kit creative/3d-reforged/run.sh sextant tb_sextant_patch   # add a new node
```

## The Patchwork Skiff (`skiff/`)

`build_skiff.py` → `source/tb_patchwork_skiff.blend` → `exports/` → `public/models/tb_patchwork_skiff.glb`.

A cut-down pickup on a tanker's saddle tank and three plastic drums. Frame: the dinghy's (`HULLS.dinghy` in
`src/ship/shipModel.ts`): metres, y = 0 at the waterline, bow = +Z, scale 1. The layout block at the top of the script
is mirrored by `REFORGED_SKIFF` in `shipModel.ts`; change them together.

| Node | Fitted when |
|---|---|
| `tb_patchwork_skiff_mesh` | always: the boat as found |
| `skiff_rudder` | always (scaled 1.3× about its pivot with the Ash Rudder) |
| `stage_worked`, `stage_fitted` | refit stages Rigged and Fitted Out |
| `up_engine_outboard`, `up_engine_twin` | the best engine owned |
| `up_hull_copper`, `up_hull_armor`, `up_cargo_crate`, `up_cargo_net`, `up_tank_drums`, `up_compass`, `up_cabin`, `up_solar`, `up_lights`, `up_fishing` | that upgrade is owned |
| `mount_radar`, `mount_turbine`, `mount_crane`, `mount_harpoon` | that upgrade is owned: the welded seat the moving kit part stands on |

Materials are palette roles. Two of them take the paint cosmetic: `GC_Steel_eae0c6_m3` (the truck's own panels, colour 1)
and `GC_Steel_8e9a97_m3` (rail caps, bumpers, the tank's band, colour 2). Unpainted, she keeps the colours she was
found in. `GC_Plastic_*` roles are the five approved sun-faded accents; the game tags them so they fade but never rust.
Amber emissive parts (lamp lenses, festoon bulbs, the working headlight, the lantern) join the game's glow mesh.

| | |
|---|---|
| Triangles | 7,508 as found with her rudder; 15,072 with every node |
| Validation | MeshCraft 13 pass, 1 warn (triangle budget: she is the player's boat and carries nineteen fittings), 0 fail. three@0.170 engine check passes, every primitive has `COLOR_0` |
| Delivered | 362 KB |

`previews/`: review renders, as found and with everything fitted. `tests/reforged.test.ts` holds the file to its
contract (nodes, paint roles, budgets, plastics, no timber hull).

The plank skiff this replaces is still in `creative/3d-skiff/` as history.

## The gear kit (`gear/`)

`build_gear.py` → `source/tb_gear_kit.blend` → `exports/` → `public/models/tb_gear_kit.glb`.

The four upgrades the game moves, as machines any vessel can carry. Each is modelled about **its own mounting flange**
(origin at the foot, y up, +Z forward, true metres, sized for a 4 to 5 m hull). The part the game turns is a separate
node whose origin is its pivot.

| Upgrade | Fixed node | Moving node (pivot) | The game |
|---|---|---|---|
| `salvage_crane` | none | `gear_crane` (its base) | sets `rotation.y`: jib along +Z at rest, slewed while hauling |
| `harpoon_turret` | `gear_harpoon_base` | `gear_harpoon` (the chair's swivel, 0.40 m up) | sets `rotation.y` to aim; fires from this node |
| `deck_turbine` | `gear_turbine` | `gear_turbine_rotor` (the hub, 1.50 m up) | spins `rotation.z` |
| `radar_mast` | `gear_radar` | `gear_radar_scanner` (the drill's chuck, 1.71 m up) | spins `rotation.y` |

To put the kit on a vessel: model a seat for each machine on the vessel's own hull (the skiff's are `mount_crane`,
`mount_harpoon`, `mount_radar`, `mount_turbine`: two wheel rims and two scaffold collars), then add the vessel to
`GEAR_SEATS` in `src/ship/shipModel.ts` with each machine's position, heading and scale. Fixed nodes are baked into
the boat's batch; each moving node is one draw call. The file is lazy: `gearFiles()` asks for it only for a vessel
with seats that owns one of the four.

| | |
|---|---|
| Triangles | 3,684 for all four: crane 1,116, harpoon 1,014, radar 884, turbine 670 |
| Validation | MeshCraft 13 pass, 1 warn (origin not centred: four machines share one origin by design), 0 fail. Khronos 0 errors. three@0.170 engine check passes |
| Delivered | 113 KB |

`previews/`: each machine alone. `tests/reforged.test.ts` checks the nodes, pivots, budgets, colours and who fetches it.
