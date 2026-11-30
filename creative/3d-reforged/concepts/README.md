# Concept blockouts: Reforged, reopened

**These are concept blockouts, not game assets.** Nothing here is exported to `public/models`, and the game never
loads them. They exist to judge silhouette, proportion and found colour before production starts. The direction,
audit and plan are in `docs/reforged/reopened/README.md`.

They are built the same way as the Patchwork Skiff: MeshCraft `run_script` and the skiff's own geometry helpers
(`../_forge.py` on `creative/3d-sloop/upgrades/_sloopkit.py`). Each one is placed in its vessel's game frame (metres,
y = 0 at the waterline, bow +Z, +x port) at true scale, and keeps that vessel's hull length, float or hull
stations, mast stations and helm position. That way, a production build can start from the blockout's layout.

| File | Concept |
|---|---|
| `concept_trimaran.py` | the Scrap Trimaran: a school bus on a box-pontoon keel, aircraft drop tanks on guardrail akas, a street-lamp mast and a pylon-sign sail |
| `concept_brig.py` | the Salt Brig: a fuel barge with a tug's wheelhouse and aft control station, tyre fenders, and two motorway butterfly sign structures for masts |
| `concept_ironwake.py` | the Ironwake: her steel hulls kept, a wind-turbine blade as a wing sail on its pitch bearing, Bailey-bridge crossbeams, a crane-cab wheelhouse |
| `run_concept.sh` | build one and render four review views into `previews/<name>/` |
| `compose_lineup.py` | the one-scale fleet boards in `docs/reforged/reopened/screens/` from `previews/lineup_*` |

```bash
creative/3d-reforged/concepts/run_concept.sh trimaran                 # build + quarter, side, stern, front
RENDER=0 creative/3d-reforged/concepts/run_concept.sh brig            # build only
DIST=34 VIEWS='{"target":[0,4.5,0]}' creative/3d-reforged/concepts/run_concept.sh ironwake
python3 creative/3d-reforged/concepts/compose_lineup.py
```

The line-up renders (`previews/lineup_*`) use `../render_views.py` with `ortho: true, ortho_scale: 19, target
[0, 7.2, 0]` for every vessel, so the four share one scale. The skiff is rendered from
a scratch copy of `../skiff/source/tb_patchwork_skiff.blend`: MeshCraft saves the scene after `run_script`, so never point a render at a shipped source. Her billboard sail is drawn by the game, so it doesn't appear in her
render.

Not in a blockout: upgrades, seats, refit stages, paint roles, vertex-colour wear and triangle budgets. These are
for production.
