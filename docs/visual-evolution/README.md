# Visual evolution pass

The world's biggest surfaces (sky, sea, ground) and everything on the horizon, redrawn inside BEAUTIFUL RUIN
(`docs/art-direction/STYLE-GUIDE.md`). No mechanic, number, save field or control changed.

![Before (top) and after (bottom): the title, noon, squall, sunset, ashore](before-after.jpg)

| Area | Was | Now | Where |
|---|---|---|---|
| Sky | flat gradient, blob clouds, paper grain over the frame | cumulus banks lit live by the sun, wind-combed high cloud, a storm ceiling, a star river; grain gone | `src/world/sky.ts`, `skyTex.ts` |
| Storms | merged toon spheres | towering cells dragging rain, a turning Stormwall with lightning inside it | `src/world/stormClouds.ts` |
| Horizon | boxes | gutted towers, a fallen bridge, rigs, a drowned port and its big wheel, sinking into haze | `src/world/ruins.ts` |
| Sea | muddy bands, white foam blobs | modelled swell, the boat's shadow and reflection, torn lace foam, aerated wake | `src/world/ocean.ts` |
| Ground | grey-brown blotches | wind ripples, shell grit, rock strata, a wet tide line | `groundMat()` in `src/world/materials.ts` |

## Cost

- No new dependency and no download: two textures are generated once at boot (about 0.2 s in Node on the build machine).
- Draw calls and triangles in the noon scene are level with before (522k triangles, was 524k; 87 to 89 calls). Horizon
  geometry is culled to the faces that look at the Reach (`tests/skyWorld.test.ts` holds its budget).
- Storm cloud beyond the fog, seabed detail, the boat's reflection away from the boat and foam tearing where there is no
  foam all exit early.
- In software rendering (SwiftShader) a noon frame takes about 1.3 to 1.5 times as long. Part of that is texture reads,
  which a CPU emulates and a phone does in hardware: with one noise method in both builds, the sea alone measured level
  within the run's noise. **It has not been measured on an iPhone.**
- The lean sea shader (`?opt=ocean`) still derives from the shipped one and is still not the default: that waits on
  `docs/perf/D10.md` §7.
