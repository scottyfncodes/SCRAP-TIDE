# Reforged, reopened · Batch 2: the Salt Barge

**Status: built, awaiting visual review.** Batch 1 (the Scrap Trimaran) is the benchmark this batch was built to.
Batches 3–6 are paused, each pending its own review. Direction and plan: `../README.md` (D1–D6 approved; D2 renamed
her).

The Salt Brig was a timber hull under two masts of square cloth: the most traditional silhouette left in the fleet.
She is now a **harbour bunker barge**, with a scrapped **harbour tug's house** landed on her stern deck and two
**motorway "butterfly" sign gantries** for masts, each turning on a crane's slew ring. The captain stands in the open
at the tug's **aft control station**. Like the skiff and the Trimaran, she was built in the established pipeline:
MeshCraft `run_script` and the skiff's geometry helpers, custom geometry, every upgrade modelled in place in one file
(`creative/3d-reforged/barge/`). Her id stays `brig`.

## 1. What she was, part by part

Scrap built into a boat, not a boat decorated with scrap. Each part is a recognisable object with a job:

| Part | Before the flood | Its job now |
|---|---|---|
| Hull | a harbour bunker barge: slab black sides, raked bow and stern, red-oxide deck, draft marks, scuppers | floats her and carries the rest; her footprint is the Brig's |
| Cargo deck | tank domes and goosenecks, yellow pipelines with a tee to each dome, the manifold and its valve wheels, the NO SMOKING plate, the hose reel and its hose crane | reads as a fuel barge from the elevated chase camera |
| House | a harbour tug's deckhouse and wheelhouse: cream, the orange band, portholes, lifebuoys, raked windows, the mast with its towing lights, the black stack | landed on a bolted I-beam grillage: you can see how it is fixed to her |
| Helm | the tug's aft control station: console, gauges, twin throttles, the radio, its six-spoke wheel with a spinner knob | the captain stands at it in the open; a cable runs aft to the rudder quadrant |
| Masts | two motorway sign columns, each on a crane's yellow slew ring | they turn like masts; the whole structure turns as one |
| Sails | the motorway signs themselves (green "11 · DOCKS · Port Wharf ↑", blue "SOUTH · ← Coast Rd"), rigid, faces aft; billboard skins under them on a second arm | athwartships at rest, like a yard: the sign faces the chase camera |
| Fenders | truck tyres on chains, down both sides and across the bow | the tug's working silhouette |
| Bow | Rustfang hull plate, still red, raider tally and fang, welded in as the bulwark | "plate stripped off Rustfang boats", in the model |
| Rudder | a piece of a green motorway sign on a pipe stock | bigger with the Wide-Blade Rudder |
| Repairs and wear | a side plate replaced in primer and welded in; a riveted patch; a wheelhouse pane plated with a blue parking sign; the company's name painted out; rust only where water runs; soot round the stack | each with a reason; no uniform rust |

**Colour:** barge black (paint colour 1) and the tug's orange band (paint colour 2) as found, a red-oxide deck, a
cream house, crane-yellow pipework, galvanised columns, the signs' green and blue.

## 2. Her rig, tier by tier

The game swings every sail about its own origin, from a fore-and-aft rest. A sign gantry sits athwartships, so each
gantry's sails carry a rest offset (`userData.rest`, read by `src/game/game.ts`; zero, and so unchanged, for every
other sail). Each gantry is one rigid assembly (truss arm, hangers, the sign, its lamps, the second arm) plus its skin
as a sail of its own, turning by the same angle about the same column. The motorway sign never billows; the skins fill
a little (`userData.billow`, a framed vinyl skin), away from the column.

| Sail tier | Main gantry (z 0.8) | Fore gantry (z 3.36) |
|---|---|---|
| Stock | the green motorway sign, a small billboard skin lashed under it to a conduit boom | the blue motorway sign |
| Canvas Mainsail | the skin in a welded tube frame on a second arm | a skin in a frame under its sign |
| Cutter Rig + Jib | bigger skins on both | and a tarp jib from the fore column's head to the stem |

**Clearances** (tested in `tests/barge.test.ts`):

- **Panels and skins:** both gantries' panels hang 0.4 m aft of their column and turn by the same angle, so they stay
  parallel. At the hardest trim, swing and luffing flog together, the signs are still 0.88 m apart, and the skins
  0.5 m apart even fully filled. (On the old Brig the two masts' sails were coplanar when running downwind.) Every
  skin's foot clears the crew's heads on deck.
- **The house, the bow and the flag:** the main gantry's panels stop 0.4 m short of the tug's house; its arm, 9 m up
  and above everything aft, stops 0.2 m short. The fore sweep stops inside the bow. The flag flies clear above the main
  arm.
- **Bunting and jib:** the bunting is dressed from the tug's mast, outside both sweeps. The jib's foot clears the bow
  gun.

## 3. Her steering control

| | |
|---|---|
| In the game | the captain **stands** at the tug's console, both hands on its wheel, which turns with her about its shaft. The station uses the Ironwake's reach, so the hand is **on the rim: 0.000 m** in the running game (the Brig's known issue was 0.076 m; `scripts/vessel-probe.mjs`) |
| On the HUD | the tug's wheel replaces the ten-spoke aluminium one: a black rubber rim with moulded grips, six safety-yellow spokes, a yellow hub, a red spinner knob at eight o'clock (where it is on her model's wheel), the fleet's amidships strip at twelve. Same frame, hit area and code |

## 4. Every upgrade, modelled in place

See `creative/3d-reforged/barge/README.md` for the node list. The ones that change her most:

- **Container Cabin**, read the way Batch 1 settled it: an improvement to the boat's own house, not a box on her. The
  tug's house is made fit to live in: an awning over the port side deck with a camp bed and a lantern, a stove pipe, a
  water tank, curtains, plants in buckets, a washing line from the mast to the stack. +2 berths, unchanged.
- **Twin Diesel Drive:** the tug's own engines, shown by two exhaust uptakes up the house, intake mushrooms and louvres.
- **The gear kit's machines:**
  - the crane on her own hose crane's pedestal;
  - the radar on the house top;
  - the turbine on a pole at the starboard quarter;
  - the bow harpoon on a pedestal behind the Rustfang plate, and **the broadside guns on her own bitts' flanges**.
- **Deck Lights:** light the motorway signs' own lamps again, with floodlights on the columns, deck lights and a
  festoon aft.
- **The vehicles:** they hang from pipe davits of her own, exactly where they always rode.

## 5. What did not change

| | How it was kept | Evidence |
|---|---|---|
| Handling, stats, prices, progression, ids, save format | `VESSELS` and `UPGRADES` untouched apart from her name and description; the id stays `brig`; no save change | `tests/barge.test.ts`, `tests/brig.test.ts`, `tests/compat.test.ts` |
| Collisions | her waterline footprint is the Brig's (half-beam 2.15 × 0.82); her slab sides stay within 8 cm of it | `tests/barge.test.ts` |
| Vehicles | the runner and the balloon hang at exactly the old spots, now from her own davits | `tests/barge.test.ts` |
| The other three vessels | the reforged spec now takes either a skin or gantries; the skiff's and the Trimaran's numbers are unchanged | **mesh-for-mesh identical to `main`** (`scripts/batch5-boatdiff.mjs`): skiff as found (7 meshes), with every upgrade (94), the same in Harbor Crimson (94); Trimaran as found (7) and with every upgrade (94); Ironwake with every upgrade (92): 0 differences |
| Fallback | if her file fails to load, the code-built Brig stands in, as it always did | `if (brig && !rf)` in `src/ship/shipModel.ts` |
| Downloads | her file loads lazily, only for a save that sails her | `VESSEL_MODEL_FILES` |

## 6. Cost

Headless Chromium on SwiftShader (software GL), iPhone 13 portrait, matched frames: same spot, heading, camera and
time in both builds (`scripts/reforged-shots.mjs`, `AT=-40,120,1.2`). Software GL's frame times are relative only.

| Frame | Draw calls before → after | Triangles before → after |
|---|---|---|
| As found, chase | 68 → **64** | 434,738 → 439,918 |
| As found, quarter | 106 → **101** | 555,209 → 560,115 |
| As found, side | 103 → **99** | 515,782 → 520,962 |
| As found, widest camera | 97 → **94** | 511,832 → 517,286 |
| As found, helm | 66 → **62** | 506,316 → 511,496 |
| Six upgrades, chase | 70 → **70** | 438,294 → 442,354 |
| Six upgrades, quarter | 109 → **109** | 558,667 → 562,727 |
| Six upgrades, side | 105 → **105** | 519,338 → 523,398 |
| Six upgrades, widest camera | 103 → **103** | 516,112 → 520,172 |
| Six upgrades, helm | 69 → **68** | 510,146 → 513,932 |
| Fully fitted, chase | 73 → **75** | 447,836 → 449,360 |
| Fully fitted, quarter | 112 → **114** | 568,209 → 569,733 |
| Fully fitted, side | 108 → **109** | 528,880 → 530,130 |
| Fully fitted, widest camera | 107 → **109** | 525,928 → 527,452 |
| Fully fitted, helm | 72 → **74** | 519,688 → 521,212 |

- **Draw calls: 4 fewer to 2 more.** As found she is cheaper: her hull, house and fittings are one batched mesh. Fully
  fitted she has up to two more, because each gantry's sign face, its lamps' glow and its skin are objects of their own
  (they turn with the trim).
- **Triangles: 1,200 to 5,500 more per frame, at most 1.1% of the frame.** The code-built Brig was very cheap: 5,826
  triangles of her own as found, 18,924 fully fitted (in the running game, `scripts/vessel-probe.mjs`). The barge's
  file is 15,506 triangles with every node, 10,366 as found with her wheel and rudder (her tests hold her under 11,000 and 17,000).
- **Download:** 315 KB, fetched only by a save that sails her (budget 400 KB per model).
- **Not measured:** frame rate, GPU time and memory on a real iPhone.

## 7. Words

Display name **Salt Barge** (D2), and the five lines that described a square-rigged brig. They are her description,
the Captain's Log goal and its hint, and Marlo's and Vik's dock lines. Ids, prices and saves are unchanged. The
progression sim matches the new goal text.

## 8. For your review: what I still consider weakest

- **From dead astern the fore gantry hides behind the main one.** The chase camera sees the green sign and the main
  skin; the blue sign shows as soon as she trims off the wind, and from every other camera.
- **From the bow, the signs show their backs:** bare aluminium with its stiffeners, which is what a motorway sign's
  back is. The faces were turned aft on purpose, to the camera players use most.
- **Her cost per boat is higher than the code-built Brig's** (above), though each frame stays within 1.1% and her draw
  calls go down as found.
- **The turning wheel was checked in code and by the hand's measured distance from the rim, not on camera:** the
  matched captures pin the boat, so she isn't turning in them.
- **No real-device check yet** for this batch.

## 9. Captures

All from the running game at iPhone 13 portrait (390 × 844 at 2×), in sandboxed `?ship=` previews, at one spot of open
water with matched cameras (`scripts/reforged-shots.mjs`, `AT=-40,120,1.2`). Isolated renders come from the game's own
renderer with the world hidden (`scripts/isolated-shots.mjs`). Boards in `screens/` (`scripts/reopened-b2-compose.py`):

| Board | What it shows |
|---|---|
| `b2_barge_bare_before-after.jpg` | as found, before and after: chase, quarter, side, widest camera |
| `b2_barge_full_before-after.jpg` | the same, fully fitted |
| `b2_barge_fits.jpg` | as found, six early upgrades, fully fitted: the rig's progression |
| `b2_barge_conditions.jpg` | noon, dusk, night, storm, as found and fully fitted |
| `b2_barge_helm.jpg` | the helm before and after, as found and fully fitted |
| `b2_fleet.jpg` | the skiff, the Trimaran and the barge at the same cameras |
| `b2_isolated.jpg` | in-engine, world hidden: the Brig and the barge |
| `b2_blender.jpg` | the Blender review renders, as found and fitted |
