# The sea no longer jumps when it recentres

**Status: built, awaiting your iPhone playtest.** A separate fix, kept out of the Reforged vessel batches (Batches 3–6
stay paused). Steering, the camera and boat physics are untouched. Code: `src/world/ocean.ts`; tests:
`tests/ocean-lod.test.ts`; check: `scripts/ocean-recentre.mjs`.

## 1. The problem

The sea was one 240 × 240 grid, stretched so that its cells grew from 5.7 m round the camera to 23 m at the horizon.
It followed the camera in 5.7 m steps. Each step moved the stretched outer vertices to points of the sea they had not
sampled before, so the distant waves were resampled and the band below the horizon jumped. At cruising speed it
happened about twice a second. It was not a regression from the steering change (PR #102): main before #102 does the
same.

![Main: a recentre changes the band below the horizon. This fix: nothing changes.](recentre.jpg)

*The game frozen, then only the sea's mesh moved by one recentring step (`node scripts/ocean-recentre.mjs <dist>`).*

## 2. The fix: a world-stable mesh

- **Nested square rings** (geometry clipmaps):
  - spacings of 5.7, 11.4 and 22.7 m;
  - all centred on one origin that follows the camera in 22.7 m steps;
  - every ring's spacing divides that step, so after a recentre every vertex lands exactly where a vertex of its own
    ring already was. The sea is sampled at the same world points whatever the camera does.
- **Geomorphing** (CDLOD) where one ring hands over to the next:
  - the finer ring's in-between vertices slide onto the coarser lattice, driven by the camera's continuous distance;
  - the rings meet without cracks, and a point of the sea passing from one ring to the next blends instead of popping.
- **The water round the boat is unchanged:** the finest ring is the old mesh's own 5.7 m lattice and triangulation,
  out to about 290 m (the old mesh was that fine only within 82 m). Everywhere the fog leaves the sea visible, the new
  mesh is at least as fine as the old one.
- **The waves themselves are unchanged:** their amplitude, animation, shading, the hull cut-out and the wake are the
  same shader code, computed from world position as before (the distant swell is sampled more finely: see §3).
- **Drawn far to near.** The sea is see-through and does not write depth, so that the wake, foam and spray drawn after
  it are not hidden by it. Where waves overlap on screen (a crest in front of the slope behind it, at a low angle), the
  triangle drawn last shows:
  - the old mesh was drawn in rows, so looking one way the hidden far slopes showed through the near ones;
  - the new mesh is drawn far to near, so the nearer face wins on every heading;
  - against a reference rendered with true depth, sea pixels off by more than 3 levels fell from 9.8% to 5.0% in the
    test view (on main, 20.6% in the same view).

- **Not done:** fading the distant waves. The fix removes the cause; nothing is hidden.

## 3. Measurements

Repeated against the merged baseline (main `cd3ebd2`, with the approved steering), in headless Chromium on
SwiftShader (not Safari).

**Recentre alone** (`scripts/ocean-recentre.mjs`: frozen game, the mesh moved one recentring step, the camera exactly
between the two origins). Values are the % of pixels changed by more than 3 and by more than 20 levels (of 255):

| Build | Along x | Along z |
|---|---|---|
| main | 1.83% / 0.12% (max 50) | 3.32% / 0.52% (max 78) |
| this fix | 0 / 0 (max 1) | 0 / 0 (max 1) |

The same picture rendered twice changes nothing in either build, so every changed pixel above is the recentre.

**Deterministic side-by-side** (the harness from the PR #102 investigation: both builds, a seeded game, the same spot,
the same scripted wheel with finger jitter, a phone-like uneven clock):

| Check | Skiff | Salt Barge |
|---|---|---|
| Identity near the boat: the same boat and camera forced into both builds | the same water; the only differences are randomly spawned spray puffs, a cloud edge and the captain's animation, as in main against itself | the same: spray puffs only |
| Identity in the distance (about 150–400 m) | distant swell a little crisper (below) | the same |
| Largest difference in any input to the water (camera, hull, wake) | 1.6 × 10⁻⁸ | 7.8 × 10⁻⁹ |
| Frame time, mean (p95), update + render | main 5.1 ms (9.2), fix 4.7 ms (8.4) | main 3.6 ms (5.5), fix 3.7 ms (5.4) |
| Script errors | none | none |

**The one visible change: distant swell is a little crisper.** Between about 150 m and the haze, the waves are now
sampled every 5.7 m (the finest ring reaches about 290 m) where the old stretched mesh had coarsened to about 12 m by
300 m. With the far-to-near order this makes the distant swell slightly sharper and more like the water near the
boat. The waves, their height and their motion are the same. If you prefer the softer old distance, the finest ring
can be made smaller (one number, `OCEAN_CELLS`) without bringing the jumping back.

**Mesh cost:**

| | Main | This fix |
|---|---|---|
| Vertices | 58,081 | 61,585 (+6%) |
| Vertex shader | the waves | the same, plus a few operations for the geomorph |
| Index | 16-bit | 16-bit |
| One-off build at load | | about 17 ms cold, 5 ms warm (desktop) |

Every frame still draws one mesh in one draw call, and the pixels the sea covers do not change.

## 4. Tests

`tests/ocean-lod.test.ts`:

- it reaches past the fog with about as many vertices as the old mesh, within 16-bit indices;
- it samples at least as finely as the old mesh wherever the fog leaves the sea visible;
- the recentring step is a multiple of every ring's lattice;
- the rings meet without cracks for any camera position;
- **the fix:** crossing a recentre, every sample point of the sea out to 900 m stays where it was (to 1 cm);
- a recentre alone changes nothing;
- it draws far to near;
- the finest ring keeps the old 5.7 m world lattice.

## 5. Not measured

Frame rate on a real iPhone: SwiftShader is a software renderer. The vertex count is 6% higher and the pixel work is
the same, so no change is expected, but your playtest decides it.
