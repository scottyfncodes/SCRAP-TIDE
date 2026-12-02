# The Reforged cast (C1 onward)

People designed, not generated (style guide §14, `docs/visual-audit/`). This folder replaces the old body generator
(`creative/3d-characters/scripts/survivors.py`, kept as history) for every redesigned character.

**Status: C1 blockout.** The Captain, Tomas and Juno, playable in the running game behind `?cast=c1`. The default game
still uses the earlier cast until C1 is approved.

## Who they are

| | Body | Silhouette | Kit, all found and all working | Idle |
|---|---|---|---|---|
| **Captain**, salvage skipper | planted, barrel-chested, feet wide; about 5.5 heads, 1.72 m to the crown | a wide T: the sailcloth sun hat over a life vest worn as armour | life vest (cone orange), tow-rope coil, handheld VHF, deck boots, the red scarf, goggles on the hat band | scans the horizon, a hand up to shade the eyes |
| **Tomas**, old trawlerman (Rooftop Hollow) | stooped, long arms, big hands, bow legs | a bent question mark under a sou'wester | faded oilskin smock over chest waders, a cord of orange trawl floats, a heavy gaff with a float tied on as a marker | leans on the gaff, checks a line, scratches his beard |
| **Juno**, mechanic (Driftholm) | lean and wiry, long legs, shoulders forward | tall: a welding mask flipped up above her head, a car battery on her back | coveralls tied off at the waist over a white vest, jumper cables over the shoulder, gauntlets, a wrench as long as her forearm | wipes the wrench, spins it, glances up |

Each cheers in their own way: the captain punches one fist up, Tomas lifts his gaff, Juno shakes the wrench.

## How a person is built (`scripts/cast.py`)

- **Their own skeleton.** `skeleton(P)` places the 22 Mixamo-named bones from that person's body numbers (hip height,
  torso, neck, head, shoulder width, arm segments, stance, foot, stoop). The names and hierarchy are fixed, because the
  game depends on them: the procedural gait retunes itself from the rest pose, the helm IK reads the bind pose, the
  shovel hangs on `mixamorigRightHand`, and clips retarget by bone name.
- **Their own construction.** Each person has a design function and a wear function. Shared code is limited to the
  rig, skinning, clip helpers, a cut-plate head and hands (the portraits' language: flat planes, a brow plate, a nose
  wedge, single dark eyes), and the colour bake.
- **Their own movement.** Each has an authored Idle and Cheer. Walk, Run, Interact and Attack come from MeshCraft's
  clip library. Hip translations scale with each person's hip height.
- **One material, one draw.** Colours are baked into COLOR_0 and the sun-faded accents (§5a) are tagged as plastic at
  load. The game's toon ramp, weathering, form shading and hero rim apply as to every character.

Stages: **blockout** (massing, proportion, silhouette, colour blocking, idles; rigid parts with short joint blends),
then **production** (the same skeleton and clips, refined geometry and weights) once the blockout is reviewed.

## Reproduce

```bash
~/.gitcraft/runtime/scripts/install-3d.sh          # once per machine: Blender 5.2 + MeshCraft (a few minutes)
npm i --no-save @gltf-transform/core@4.1.0 @gltf-transform/functions@4.1.0 @gltf-transform/extensions@4.1.0
creative/3d-cast/scripts/build.sh captain          # or tomas, juno; a second argument picks the stage
npm run build && npx vite preview                  # then open /?cast=c1 (with ?ship=… to pick a vessel)
```

`build.sh` runs MeshCraft `run_script` (`cast.py`), exports with the `three-web-toon` profile, applies the mobile pass
(`creative/3d-characters/scripts/optimize_char_cheer.mjs`: smooth normals kept, 8-bit colour, resampled keys,
quantised), validates the file that ships, and copies it to `public/models/tb_c1_<person>.glb`. Logs are in
`<person>/logs/`. The build is deterministic.

## Budgets

| | Captain | Tomas | Juno | Limit |
|---|---|---|---|---|
| Triangles (blockout) | 1,268 | 1,064 | 1,134 | ≤ 7,000 |
| File | 153 KB | 137 KB | 138 KB | ≤ 400 KB |
| Draw calls | 1 | 1 | 1 | 1 |
| Joints | 22 | 22 | 22 | 22 |

Height to the crown: 1.72 m (captain), about 1.62 m stooped (Tomas), 1.72 m (Juno; 1.94 m to the top of the flipped
mask). They are authored at their true size and drawn at scale 1 (`trueScale` in `src/world/assets.ts`).
