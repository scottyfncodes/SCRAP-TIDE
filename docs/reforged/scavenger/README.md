# The Butcher: a scavenger vessel, and two asset tools tried on it

A butcher's delivery van, roof cut away, on two rows of oil drums, sailing under the butcher's own awning. She is the
**rival scavenger** you race to a wreck, and she is moored at Driftholm's pier between races. She replaces the generic
`scrap_boat` in those two places, which the vessel audit had failed (`docs/reforged/reopened/README.md` §2, §4.5, D6).

![Before and after: the pier berth, and the rival at sea](before-after.jpg)

See her racing: `/?ship=skiff&event=rival`, two seconds after casting off (a sandboxed preview: no save is touched).

| | |
|---|---|
| Source | `creative/3d-reforged/scavenger/butcher_van.sculta` (geometry), `build.mjs` (paint, join, deliver) |
| Model | `public/models/tb_butcher_van.glb`: 6,028 triangles, 25.7 KB, one lit mesh and one glowing headlight |
| Game | `src/world/rivalBoat.ts` (the boat, and a dockhand holding the tiller), one berth in `src/world/environment.ts` |
| Tests | `tests/scavenger.test.ts` |

## The tools

Both were built from source and run offline, outside this repository. Nothing of either is vendored, installed or
loaded by the game.

| | Sculta | MapSynth |
|---|---|---|
| Version | 0.5.1, commit `6b63c23` | commit `8b407c5` |
| Licence | GPL-3.0-or-later | MPL-2.0 |
| What it is | solid modelling from a text file | procedural PBR texture maps, and a material library |
| **Verdict** | **used, for this model** | **not used** |

### Sculta: worth it for hard-surface objects

- The whole vessel is one short parametric file. It evaluates in about 0.04 s, with every part checked watertight, so
  each change was looked at from four sides seconds later, with no Blender start-up.
- Edits are diffs. The rotted sills, the welded plate and the lettering were each a few lines.
- Not covered: rigs, cloth, organic shapes and sockets. Those stay with MeshCraft and Blender.
- Its built-in 3D text cost 840 triangles for one word. The sign is cut from plain bars instead, for less than half that,
  and reads better at phone size.
- Its export has one node per part. The game wants one mesh, so `build.mjs` joins them. That script is specific to
  this model. It is not a pipeline.

### MapSynth: nothing here for it to improve

The game draws vertex colours under a toon ramp, with no texture maps and no UVs, so MapSynth's main output cannot be
used without replacing the renderer. What can be used is its material library and ray tracer, evaluated at each vertex.
That was tried, in the game, at matched cameras:

| Variant | Triangles | File | What it looked like |
|---|---|---|---|
| Flat palette, no MapSynth | 5,768 | 24.6 KB | the control |
| Sky-visibility shading only | 5,768 | 97 KB | no difference I could see, even up close |
| Materials and shading | 8,924 | 124 KB | same van, but the red awning faded to brown and lost its read |
| Best case: strong shading, light canvas fade, no rust | 10,514 | 139 KB | slightly deeper cab and hold up close, nothing at play distance |

(Measured before the final wear pass, which added 260 triangles.) The game's weather shader already lays grime, rust and
bleach per pixel, and finer than vertices can carry. So she ships with the flat palette, and her wear is geometry: rot
climbing the sills, a riveted oxide plate, a bare hub. The experiment was removed.

**Worth another look only if** the game ever gains textured materials.

## Against the best vessel we have

The benchmark is the Salt Barge.

![The Butcher beside the Salt Barge, same sea and light](barge.jpg)

| | Salt Barge | The Butcher | Old rival |
|---|---|---|---|
| Reads as a found object | yes: bunker barge, tug house, sign gantries | yes: van, shop sign, awning | no |
| Triangles | 9,838 | 6,028 | about 310, with its sail |
| File | 315 KB | 25.7 KB | part of a kit |
| Moving parts, upgrade mounts | wheel, rudder, gear mounts | none | none |

She matches the barge on silhouette, idea and first read, and is stronger at a distance, because the sign and stripes
carry. The barge is still the richer model close up: more fittings, finer layering, working parts. That is right for a
boat the player lives on. The Butcher is not a player vessel and has no upgrade mounts.

She must not be taken for Rustfang (oxide, navy and buoy red). Her found colours are muted teal and shop cream.

## Mobile cost

Built game, 390 × 844 at 2×, same camera before and after:

| | Before | After |
|---|---|---|
| Driftholm pier, one frame | 41 draws, 379,736 triangles | 42 draws, 385,480 triangles (+1.5%) |
| The rival at sea, on her own | 3 draws, 310 triangles | 3 draws, 11,902 triangles (5,874 of them the dockhand, already loaded for the pier) |
| World models downloaded at start | 4,392 KB | 4,418 KB (+0.6%) |

Filling the view with her, shadows included, adds 5 draws and 23,768 triangles to a 616,832-triangle frame. Showing and
hiding her in that held frame made no measurable difference on the software renderer used here (307 against 313 ms, both
noise). **Not checked: a real phone.** This machine has no GPU.

The rest of the light: astern, dusk, night, storm.

![Astern, dusk, night, storm](light.jpg)

## Licences

- **Sculta (GPL-3.0-or-later).** The licence covers the program. A model it evaluates is the work of whoever wrote the
  model file, unless the program copies part of itself into the output. This file uses only primitives and
  operations: no bundled font, part library or macro from Sculta. Compatible with shipping the GLB.
- **MapSynth (MPL-2.0).** Nothing derived from it ships.
- The game gains no dependency. The model is recorded as project-owned in `public/models/LICENSE.assets.json`.

This is an engineering reading of the licences, not legal advice.
