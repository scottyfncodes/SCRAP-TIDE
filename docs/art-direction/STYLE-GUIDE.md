# SCRAP TIDE world-art style guide

**Stylized, not cartoon-outlined.**

SCRAP TIDE is a handcrafted, low-poly maritime world: tactile, weathered, charming and coherent. Personality comes from
**geometry, materials, silhouettes, colour and light**, not from ink lines. This guide covers characters,
buildings, props, vessels and environment assets. The HUD and controls have their own brand rules
(`docs/brand/SCRAP-TIDE-brand.md`).

The renderer reads its numbers from **`src/world/style.ts`**. Change a value there and every asset follows. Don't
change it at a call site.

## 0. North Star: Waterworld meets Mad Max (approved Dec 2026)

This is the governing philosophy for **everything on screen**: people, places, vessels, effects and interface, not
only the boats. SCRAP TIDE is a post-apocalyptic maritime civilisation defined by:

- salvaged materials and repurposed technology;
- mechanical ingenuity and improvised engineering;
- weathered, sun-bleached surfaces and industrial grit;
- occupational identity: you can tell what someone does, or did, by looking;
- resourcefulness, distinctive personalities, and the remnants of a drowned civilisation.

Stylisation is encouraged. Generic low-poly assets, whimsical pirates, cartoon caricatures and conventional
survival-game kit are not. **The Reforged Scrap Trimaran is the quality benchmark** (`docs/reforged/reopened/batch1/`).

**The creative test, for every asset: does this belong in a world where Waterworld meets Mad Max?** The specific
questions are §11 (vessels), §14 (people), §15 (islands) and §16 (sea events and effects). An asset is judged at
gameplay distance on a phone, in noon, dusk, night and storm, not in a close-up render.

---

## 1. How the look is built (what is actually on screen)

| Layer | Where | What it does |
|---|---|---|
| Vertex colours | the GLB kits (`public/models`, MeshCraft `three-web-toon` profile) and `props.ts` | Base colour per face, with MeshCraft's per-face light/dark bake. No textures. |
| Light ramp | `LIGHT_RAMP` → `toonGradient()` in `materials.ts` | How sunlight falls across faces. Soft and lifted: flat-shaded faces still read as facets, but no face turns into a dark band. |
| Wear | `WEAR` → `weather()` in `materials.ts` | World-space grime, rust streaks, the tide line (algae below, salt crust above) and sun-bleached tops. Matte, never black. |
| Broken paint | `BREAK` → `WX_BREAK` in `materials.ts` | Paint that has come off, with an edge to it: rust under painted metal, grey boards under painted timber, spalled concrete, rust running down from it, most near the water. **The player's boat gets all of it** (she keeps her colour, not a clean coat). Never on skin, cloth or the ground. If the world looks too clean, this is the knob; more grime only makes it dim. |
| Form shading | `FORM_SHADE` / `CHARACTER_FORM` → `formShade()` in `assets.ts` | Ambient occlusion baked into the vertex colours at load: contact shadow at the base, darker under overhangs, a lift on top faces, and black openings raised to a deep navy. Zero runtime cost. |
| Hero light | `hero.ts` | The player's boat, crew and captain: a sun-coloured rim on sunward edges and a soft falloff on shadow-side edges. |
| Outline | `OUTLINE` → `heroize(root, width)`, `inkWorld(root)` | **Off**, for heroes and for the world. A last resort, opt-in, thin and sea-toned (see §7). |
| Atmosphere | `atmosphere.ts`, `sky.ts`, `ocean.ts` | Warm directional sun, hemisphere ambient, distance haze (fog), water reflections, day/dusk/night/storm grades. |

### Where the old "bold line" look came from (audit, Nov 2026)

There was no screen-space outline shader. The heavy-outline read had three sources:

1. **An inverted-hull ink outline** (`hero.ts`, `#0e2233`, 2.2–3.5 cm on hulls, 1.2 cm on people) on the player's
   boat, every crew member and the captain. It traced every mast, rope, gunwale, crate and limb, which is what made
   them look like stickers. PR #56 then extended the same line to every settlement, structure and the harbour
   ("world ink"). **Both are now off** (`OUTLINE.* = 0`).
2. **A hard 4-band light ramp** with its shadow step at 23 % of the sun. Every terminator on every building and prop
   became a dark contour band. **Now** a 6-step linear ramp starting at 31 % (`LIGHT_RAMP`).
3. **Near-black colours at edges:** the tide-line algae stain was almost black (0.09, 0.12, 0.09), so a dark line ran
   along the waterline of everything. Kit windows and trims are `TBD_Navy #06182e` / `TBW_Navy`, which render
   pure black. **Now** the algae is a dark sea-green, and form-shaded pieces lift near-black colours to
   `WORLD_PALETTE.opening` (`#34404a`).

---

## 2. Characters

**§14 governs character design from December 2026.** The rendering rules below still apply.

- Proportions, build and silhouette are designed per person (§14). Up to about 7k triangles, one material, one draw,
  ≤ 400 KB, the 22-bone Mixamo-named rig, vertex colours only.
- **No outlines** on bodies, clothing, faces or accessories. Readability comes from:
  - a value step between coat, skin, hat and gear (at least one clearly light area near the face);
  - `CHARACTER_FORM` shading: boots grounded, head and shoulders a little lighter;
  - the hero rim light on the sunward side for the captain and crew.
- Faces: minimal and expressive. Brows, a nose plane, beard or scarf mass. No drawn-on line work.
- Weathering at `weather(…, 0.45)`: lived-in, not filthy. Keep faces clean enough to read.
- To shade a new character, add its GLB name to `FORM_SHADED_CHARACTERS`.

## 3. Buildings and architecture

- Improvised, salvaged, maritime. Use asymmetry, stacked volumes, patched panels and visible practical construction
  (stilts, braces, ladders, tarps, cables).
- Define form with **overlapping geometry, material contrast and ambient shading** instead of dark lines on roofs,
  walls, windows or beams.
- Openings (windows, doors, hatches) are deep shadow-navy, not black. Lit windows use an emissive material, so they go
  to the glow mesh and shine at night.
- Every building piece should look like it was assembled from things the flood left behind: containers, hull plate,
  pallets, signage, corrugated sheet.
- Budget: ≤ 3k triangles per kit node. Kit pieces are merged per settlement (one toon + one glow draw call per town),
  so keep separate materials to a dozen or fewer per node.
- Add the node to `FORM_SHADED` in `style.ts` so it gets contact shadow and under-eave occlusion. Procedural
  dwellings from `shanty.ts` get this automatically (each house shaded as one unit by `Shanty.take()`).

## 4. Props and environment

Crates, barrels, ropes, nets, machinery, docks, debris, vegetation, navigation gear:

- **Silhouette first.** At phone size, a prop should be recognisable from its outline alone.
- Simplify moderately. A barrel has hoops, a crate has battens, and that is enough. Avoid micro-detail that turns into
  noise at 390 px wide.
- Surface variation and wear come from `weather()`. Don't paint grime into the vertex colours as well.
- **Wear has an edge and a cause.** A soft tint reads as dirty light; a flake with an edge reads as forty years afloat.

  ![Before on top, after below: the boat, Driftholm, the Sunken Tower](paint-that-breaks.jpg)
- Give objects personality through construction: a lamp welded from pipe, a bollard from a cable reel.
- Living plants are the one saturated green (`#57E05F` family). Nothing else uses that hue.

## 5. Materials and colour

Matte, tactile, lightly weathered. No gloss, no plastic, no harsh black borders, no oversaturation.

| Token (`WORLD_PALETTE`) | Hex | Use |
|---|---|---|
| dustyTeal | `#4f7f80` | painted steel, containers, hull paint |
| mutedTurquoise | `#6fa3a0` | oxidised copper, accent panels |
| warmSand | `#cdb48a` | timber, decks, sailcloth |
| fadedCream | `#e3d7bb` | canvas, signboards, bone |
| rustyOrange | `#b0603a` | rust, hazard paint gone soft |
| weatheredCoral | `#c27a62` | tarps, flags, buoys |
| desatNavy | `#2e4250` | trims, deep shadow, ironwork |
| agedBrass | `#a88a4f` | fittings, compass, lamps (unlit) |
| oxidisedMetal | `#6f7f76` | machinery, chain, pipe |
| goldAccent | `#e5c65e` | **interactive things only**: waypoint, glow pickups, the dock lamp |
| opening | `#34404a` | windows, hatches, doorways |

`weather()` already grades every surface toward a warm grey-sienna base (about 38 % desaturation), so author colours
can be slightly richer than they should look in game. The exceptions are pure primaries (`TBD_Tarp #2f6fb0`,
`TBD_Red #c8352a`, `TBD_Hazard #f2b825`), which are still loud after grading. New assets should pick from the table.

### 5a. Sun-faded plastic accents (Jury-Rigged, approved Nov 2026)

The one exception to "no new saturated hues". Five accents for **small, hand-sized salvage**: floats, jugs, crates,
trolley handles, sail patches, bunting, signage. Tokens: `PLASTIC_ACCENTS` in `src/world/style.ts`.

| Token | Hex | Use |
|---|---|---|
| poolBlue | `#5a9fbf` | tarps, water tanks' caps, crates, bunting |
| coneOrange | `#d9733a` | life vests, windsocks, marker floats, Rig Helios |
| buoyRed | `#c2443a` | floats, barrier arms, Rustfang's cowlings and rags |
| laundryPink | `#d69a94` | cloth, bunting, Rooftop Hollow |
| bleachWhite | `#ede6d6` | jugs, tanks, enamel (baths), satellite dishes, sign faces |

Rules:

- **Budget:** at most ~10 % of the visible frame (`ACCENT_BUDGET`). Large surfaces stay in §5. Measured by the
  accent-mask pass in `scripts/jury-shots.mjs`.
- **Never green** (living things only) and **never Sun Gold** (interactive things only). `tests/jury.test.ts` checks
  every accent's hue and chroma against both bands.
- **Tag it as plastic.** Geometry painted with an accent carries the `accent` vertex attribute (the `Kit` builder in
  `src/world/jury.ts` does this; Jury-Rigged characters are tagged at load). The weathering shader then treats it as
  plastic (`PLASTIC` in `style.ts`): it keeps 84 % of its authored saturation instead of 62 %, takes about half the
  grime and **never rusts** (plastic doesn't). Untagged geometry is graded exactly as before.

## 6. Lighting and atmosphere

- Warm directional sun, soft ambient shadows (hemisphere light plus the lifted ramp), gentle haze with distance.
- Subtle water reflections. Foreground/background separation comes from fog and value, not lines.
- Every asset must read at noon, dusk, night and in a storm. Check all four (see §9).

## 7. Outline policy

**Do not introduce a universal outline shader or a thick black edge treatment.** This applies to all new world assets.

In order of preference, separate a form from its background with:

1. **Silhouette:** a distinct shape.
2. **Material and colour contrast:** a value step of at least ~15 % luminance against what is usually behind it
   (sea, sand, sky).
3. **Light and ambient occlusion:** the rim light, `formShade`, and the ramp.
4. **Geometry and depth:** overlap, layering, fog falloff.
5. **A selective, subtle line, as a last resort.** Only via `OUTLINE` in `style.ts`, never thicker than
   `OUTLINE.maxWidth` (1.2 cm), in `OUTLINE.ink` (a deep sea tone, never black), and only on the specific object that
   fails 1–4. Record why in the commit.

Lines baked into textures or vertex colours (dark stripes painted along edges) count as outlines too.

## 8. Detail hierarchy (≈ 70 % simplicity, 30 % intentional detail)

Spend detail on: **the player's vessel and crew, the captain, interactive structures (shops, docks, salvage), landmarks
and points of interest.** Keep secondary scenery (background houses, distant towers, scattered rocks) simpler and
quieter in value, so the phone screen reads in one glance. A good test: blur the screenshot. The interactive things
should still be the clearest shapes.

## 9. Checklist for a new asset

1. Model in MeshCraft (`three-web-toon` profile: vertex colours, metres, Y-up, +Z front). Name materials by palette
   role.
2. Colours from §5. No pure black (linear luminance < 0.07 gets lifted, but author it right). No new saturated hues.
3. No outline geometry, no dark edge stripes.
4. Triangle budget (§3) and draw-call rule (merge into the kit, glow parts emissive).
5. Add the node to `FORM_SHADED` (or the character to `FORM_SHADED_CHARACTERS`) in `src/world/style.ts`.
6. Check it in game at **phone gameplay scale** (iPhone 13 portrait), at noon, dusk, night and in a storm. The
   capture poses used for this pass (harbour, boat close, on foot by the shops, dusk) are in
   `docs/art-direction/README.md`.
7. `npm test` (the style test enforces the outline policy and ramp), `npm run build`, `npm run check:visual`.

---

## 10. Jury-Rigged: the design language (approved Nov 2026)

*The apocalypse is real. The absurdity is how humanity adapted.*

Beautiful Ruin stays the art direction. **Jury-Rigged** is its design language for characters, factions,
settlements, vessels and environmental storytelling. Everything in §1–9 still applies (no outlines, matte toon,
weathering, the palette). Proof of concept: The Rustfang Toll (`docs/jury-rigged/`; the normal game since Phase 3).

1. **Danger is real; adaptation is funny.** Threats keep cold values and serious shapes. The humour lives in what
   people built, wore and repurposed, never at the threat's expense.
2. **Exaggerate the useful part.** The winch drum, the outboard, the hat against the sun, the tool in a fist.
3. **Mechanically plausible.** Every contraption shows its load path: bolts, lashings, braces, counterweights.
4. **Stack, lean, overhang.** Nothing level or symmetric; things grow upward and outward, a few degrees off true.
5. **Recognise the object before the flood.** A traffic light, a clawfoot bath, a car-park barrier, a supermarket
   trolley, a satellite dish. The joke is the second life, so the first life must stay legible: keep the defining
   feature (the claw feet, the red trolley handle, the striped boom, the octagonal sign).

**Characters (superseded by §14 from December 2026; kept as the record of Phase 3): ~5.5 heads.** Stylised adults, not chibi: adult faces, stubble, scars. Heads ~1.15×, hands ~1.4×,
boots ~1.3×, legs ~0.74×. One signature silhouette piece per person, taken from their job. Built by the proportion
pass in `creative/3d-characters/scripts/survivors.py` (`JURY`, `jury_warp`) on the same 22-bone rig, so the clips
and the procedural gait (`retune()` in `src/player/gait.ts`) carry over.

**Factions read by construction, not colour.** Fill a faction's things with black and you should still know whose
they are.

| | Driftholm | Rustfang |
|---|---|---|
| Logic | lashed together, and proud of it | take it, weld teeth on it |
| Joins | rope, guy lines, lashings, pontoon drums | welds, bolts, plate on plate |
| Shapes | round and stacked: tanks, tubs, dishes, wide hats | wedges and spikes: saw blades, rams, exhaust stacks |
| Posture | upright, leaning back on its ropes | forward-leaning, asymmetric |
| Colour lead | Sea Glass, bleached sand, pool-blue and pink bunting | buoy red, oxide, oily navy |

**Environmental humour** comes from a survivor's reason, never from a gag for its own sake: a bath is a lifeboat
because it floats; trolleys are lobster pots because they are cages; a traffic light is the harbour lamp, its green
lens long since swapped for bottle glass (green means alive here).

---

## 11. Reforged: vessels start from what they were (Nov 2026)

*Beautiful water. Broken civilization. Ingenious survivors.* The rules below come from the first reforged vessel, the
Patchwork Skiff (`docs/reforged/README.md`), and apply to every vessel and large structure from here on.

1. **A hull is a found object, not a boat with scrap on it.** Start from one recognisable thing from the drowned world
   (a pickup, a bus, a fuel barge, a tank) and make it float. Timber ship construction (strakes, a stem, a keel, a
   transom) is no longer a starting point.
2. **Flotation is visible and separate.** Tanks, drums, pontoons: the thing that floats and the thing that is carried
   read as two things, joined by a frame whose load path you can follow.
3. **Put new parts where the old ones were.** Floats on the axle lines, a mast step in a wheel rim, lamps in the lamp
   sockets. The joke and the engineering are the same decision.
4. **Mismatch on purpose, once or twice.** One panel off another vehicle, one door that is not a door. Keep about 70 %
   of the surface in a single found colour so the mismatches read.
5. **Sails are signs.** A billboard skin in a tube frame, hemmed and eyeleted, with a ghost of what it advertised.
   Carry it above the hull so the hull's silhouette stays a vehicle. No gaffs, yards or booms in timber.
6. **Upgrades are modelled on the vessel**, each with its own mounting (a collar, a rim, a cradle, a strap), as nodes
   of the vessel's file, and baked into her batch when earned. A shared kit part is acceptable only for a part the
   game moves, and then it stands on a modelled seat.
7. **Wood is salvage.** A pallet, a plank pad, a rod. Under about 5 % of a vessel.
8. **Unpainted means as found.** The default paint cosmetic leaves a reforged hull in its authored colours; bought
   paint goes over the panels that carry the paint roles.
9. **Machines are two or three known objects, each doing a real job.** A ladder and a bicycle are a crane; a ceiling
   fan on a surveyor's pole is a turbine. If an object can be removed and the machine still works, remove it.
10. **Salvage keeps the colour it was sold in.** Extinguisher red, ranging-pole red and white, bare aluminium, tool
    blue. Use those instead of rust to show age; keep rust for where water sits. One visible repair per machine.
11. **Seats belong to the vessel, machines belong to the fleet.** Moving equipment comes from the gear kit
    (`creative/3d-reforged/gear`, `GEAR` and `GEAR_SEATS` in `src/ship/shipModel.ts`): modelled about its own mounting
    flange, with the moving part a separate node at its pivot. Each vessel models its own seats (a wheel rim, a
    scaffold collar) and places the machines on them.
12. **Design for the gameplay camera.** One big simple shape at the top of each machine carries its read; thin members
    are modelled about a quarter thicker than life. Check at the widest zoom on a phone viewport.
13. **A vessel on separate floats carries its own shadowed water** between them (the sea is cut away under a hull).

**The benchmark is a standard, not a template (approved Dec 2026).** The Salt Barge (`docs/reforged/reopened/batch2/`) is
the benchmark for craftsmanship, silhouette, believable salvage construction, functional storytelling, upgrade
integration and performance efficiency. It is not a look to copy. Every vessel has its own identity, construction logic,
history and personality: different solutions to survival in the same world.

## 12. The world, reforged (Phase 2, Nov 2026)

The vessel rules (§11) apply to everything that floats, stands or is found. From the Phase 2 build
(`docs/reforged/phase2/`):

1. **Salvaged, not randomly assembled.** Every improvised part suggests its practical purpose: the chain is what
   stops a safe floating away, the flag on a car aerial is what lets a cache be seen from 200 m.
2. **Timber is salvage, not the default.** Pallets, a plank pad, a hockey stick. Anything that would be plastic or
   steel in 2020 is plastic or steel.
3. **Keep the factory colour and its markings.** A drum keeps its blue, its label band and its hazard diamond; a
   toolbox keeps its red and its maker's sticker. Rust only where water sits.
4. **Distinct by silhouette before colour.** Things the player must tell apart (the three containers) each get one
   shape the others do not have.
5. **Plastic is a role, not a colour.** The `plastic` material role is kept for the five approved accents (§5a);
   muted plastics (a grey bin, an olive case) are plain object colours.
6. **Footprints and origins stay put.** A rebuilt node keeps its name, origin, rough size, waterline outline and any
   `__a` / `__b` tint parts, so gameplay, collisions and item colours are unchanged.

## 13. Settlements: one signature each (Phase 3, Batch 4, Nov 2026)

From the settlement signatures (`docs/reforged/phase3/README.md`, `src/world/settlements.ts`):

1. **One signature per port, named by its silhouette.** Fill the port with black from the usual approach: you should
   still know which it is. Driftholm is a tall thin mast over a low town, Rooftop Hollow a block wearing a canopy of
   discs, Rig Helios a platform with a thick arm of boxes climbing to a flame.
2. **40 px is the floor, not the goal.** A signature that only just clears 40 px at first sighting is visible, not
   recognisable. Size it for the approach, and check it there (`scripts/batch4-shots.mjs`).
3. **Put the mass where the approach looks.** A signature hidden behind its host structure from the usual bearing
   does not count. Check the bearing players actually arrive on, and move the weight to the part that clears.
4. **Show the second job, not the first.** A repurposed object must not still look like its old use. Dishes are
   face-up basins with a downpipe from the centre, trays stacked on a pole, a parasol hung upside down: never a dish on
   a mount pointed at the sky.
5. **Inhabited, not purpose-built.** People move into infrastructure and work around its structure: stairs laid on a
   truss, stalls slung on chains where they fit, a crane basket as a shop. No market furniture the old world never
   made, and the host's load path stays readable.
6. **Light the job.** At night each light is somewhere work happens: a counter, a bench, a ladder head, the water where
   boats tie up. Caged work lamps and a floodlight, not strings of bulbs for show (the Signal Stack's bunting is the
   one festive exception, and it is Driftholm's).
7. **Free to draw.** A signature merges into its settlement's existing batch (no new draw calls) within the kit budget
   (≤ 3,000 lit and ≤ 1,100 glowing triangles), above the waterline so docks and colliders are untouched.

## 14. People: survivors built from what they wear and carry (approved Dec 2026)

From the visual audit (`docs/visual-audit/`). The boats had more personality than the people sailing them: the cast was
one anatomical body generator, proportion-warped and re-costumed, judged by close-up renders. From C1 onward every person
is **designed**, not generated, and judged at gameplay distance. Think maritime survivors, scavengers, mechanics and
nomads.

The questions every character must answer (the people's version of §11):

| # | Question | Fails if |
|---|---|---|
| P1 | **What do they do?** Can a player name the job from one look at the default sailing camera (about 20–45 px tall)? | the job lives in a thin prop or a face detail |
| P2 | **Is the silhouette theirs alone?** Fill every figure with black: can you still tell them apart, front and back? | two people share an outline, or the outline is a plain column |
| P3 | **Is their kit found, and does it work?** Two or three recognisable pre-flood objects, each doing a job (a trawl-float cord, a welding mask, a car battery on a strap) | costume pieces are generic (a coat, a belt) or ornamental |
| P4 | **Is the colour blocked?** About 70 % in one found colour, one sun-faded accent, and a clearly light area at the face or shoulders against dark decks | navy or brown on navy or brown decks |
| P5 | **Is there a body, posture and idle of their own?** Build, stance and weight differ person to person; the idle says something about them | the same body and idle with a different hat |
| P6 | **Is it the person in their portrait?** The cut-plate portraits are the approved character art: the figure is recognisably the same person, in the same language (flat planes, bold brow, nose and beard masses, eyes as single dark shapes) | the 2D and 3D casts look like two different games |

Construction rules:

1. **Designed per person.** Each person has their own design and proportions (`creative/3d-cast/scripts/`). Shared code is
   limited to the rig (22 Mixamo-named bones, plus up to three `dangle_*` bones for what hangs off that person), skinning
   and clip helpers. The old generator (`creative/3d-characters/scripts/survivors.py`)
   is history, not a starting point.
2. **Detail where it reads.** Spend triangles on the silhouette (headgear, kit, hands, boots), not on anatomy that is
   4–30 px on screen. Props about a quarter thicker than life, as with the gear kit (§11.12).
3. **Layered, improvised clothing as geometry.** Patches, straps, panels from other garments and a sun-bleached
   shoulder are construction, authored in the vertex colours like a vessel's panels. Grime, salt and rust stay in
   `weather()` (§4).
4. **Stylised adults.** About 5 heads, build varying by person: thick working limbs, broad hands, a planted stance.
   Not chibi, not caricature, not realism.
5. **Movement is characterisation.** Every person has their own clips, posed for their body and their kit: nobody borrows
   anybody's. Crew: Idle, Work (their job), Brace, Cheer, Interact. Townsfolk: Idle, Interact. Poses are held, overlapped and
   arrive a beat apart (hips, chest, head, hands), never a loop that breathes in place.
6. **They live in the world, not in the clip.** Over the clip, `src/player/life.ts` keeps the feet planted (a foot stays
   where it was put until the body has moved off it, then steps), the body nearer upright than the deck, the eyes on
   whoever matters, and coats, scarves, cables and lanterns swinging. It is laid over the pose and taken off again, so it
   works with any clip. Nobody swivels on the spot, slides to a stop or moves in step with their neighbour. The captain keeps the procedural gait (`gait.ts retune()`) and helm IK, which read their numbers from the new
   rest pose.
7. **Budgets.** One skinned draw, at most 7,000 triangles, 400 KB and 25 bones a person. No two front outlines share more
   than 76 % (`tests/cast.test.ts`; the cast before this averaged 79 %). Otherwise as §2. Measured at matched frames on every vessel, and at Driftholm on foot.

8. **The people of the Drift** (approved Dec 2026) are the exception to rules 1 and 5. The traders, the strangers met at
   sea, the Butcher, Rustfang's helmsman and the Iron Queen begin as OpenGame characters and are recut into this language when
   the game is built (`scripts/drift/cast.mjs`: flat plates, our palette, salvaged kit, eyes and brows as single shapes). They
   answer P1 to P6 like anybody else. Moves may come from the same library, but nobody shares an Idle at the same pace with
   somebody they are seen beside. Their files may be shipped in the game and never committed or passed on (the licence). The crew,
   the captain, the shopkeepers and the folk of Driftholm stay designed: a database character is never a replacement for one.
   They wear what the rest of the cast wears: planes as broad (about 3,600 triangles), bilge to the shin and a salt line above
   it, shoulders the sun has had, head and hands a little large, and at least one patch sewn on from something else
   (`cast.mjs` `sewn`). Nobody out here is spotless.
   See any of them beside who played the part before at `?audition=1`.

## 15. Islands: the drowned world tells its story (approved Dec 2026)

The islands are the last high ground of a drowned civilisation. They should be as legible as the vessels. Terrain colour
and more scatter are necessary, never sufficient.

| # | Question |
|---|---|
| I1 | **What was here before the flood?** A car park, a petrol station, a holiday camp, a quarry: one idea per island, readable from the shore |
| I2 | **What happened after?** Evidence of people who came, camped, scavenged and left: a cold fire ring, a stripped car, a lean-to, a tally on a sign |
| I3 | **Is each composition intentional?** Small vignettes, each telling one story and leading the eye somewhere (a path, a dig, a view), never props sprinkled at random |
| I4 | **Is it half-buried?** Pre-flood objects sit *in* the island (sunk to the axles, sand drifted up one side, a sign leaning out of a dune), not on top of it |
| I5 | **Does it reward exploring without misleading?** The quest landmarks, the chart clues, caches, the bottle and dig spots stay the clearest shapes (§8 blur test); no vignette competes with a clue |

Materials: rusted machinery, washed-up industrial debris, weathered signage, driftwood, nets and ropes, remnants of
infrastructure, vegetation clusters where water collects. Living green stays the plants' alone (§4).

Budget: compositions merge into the island's existing static batch (one lit, one glow and one sway draw per island,
`environment.ts`), so they cost triangles, not draw calls. Each island's budget is measured on foot and from the sea.
Colliders never block a dig spot, cache, find or the path to them, and a test holds that clearance.

The two hills the voyage climbs to must be the most striking land in the game (`src/world/highGround.ts`, terraces in
`data/world.ts`):

- **Canopy Rise is a hanging garden.** Three steps held up by walls of planks, tin and van sides, the low beds salted dead
  and the high ones gone wild over the walls, a great lamplit stair facing home, and the last tree over all of it with old
  sails rigged to keep the spray off.
- **The Last Summit is a mountaintop with a chairlift.** Broken ledges and a tor; the only green ground in the world; the
  wild tree; and the lift that brought people up for the view, going down its cable into the sea.

Every way up stays open to walk (`tests/highGround.test.ts`).

## 16. Sea events and effects (approved Dec 2026)

Effects are part of the world, not decoration on top of it.

1. **Nature is enormous and dangerous.** A rogue wave is a sculpted, moving crest with turbulent water, foam and spray,
   at a scale that dwarfs the vessel. Never a flat slab. It reads its colours from the approved ocean's palette, so it
   belongs to the same sea; it never deforms or replaces the ocean itself.
2. **Every action shows its mechanism.** A harpoon is a visible bolt and line; a ram is an impact (splinters, sparks,
   spray) where the hulls meet; a dig throws the material it is digging.
3. **Effects are found too.** Smoke is diesel-black from an exhaust or pale from a stove; fire is a flare stack or a drum
   stove, not a fantasy flame.
4. **Cheap by construction.** Flipbooks on the existing billboard shader (`flipfx.ts`) and the shared particle pools.
   No new effect adds a per-frame draw call it does not need.
