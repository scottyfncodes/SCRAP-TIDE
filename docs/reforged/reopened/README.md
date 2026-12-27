# Reforged, reopened: one universe

*Beautiful water. Broken civilization. Ingenious survivors.*

**Status:** D1–D6 approved as creative direction. **Batch 1 (the Scrap Trimaran) is approved and live**: the art-direction
and quality benchmark for the remaining batches (`batch1/README.md`). **Batch 2 (the Salt Barge) is built** and awaiting
visual review (`batch2/README.md`). **Batch 3 (the Ironwake) and Batch 5's boats shipped 27 December 2026**
(`batch3/README.md`): every vessel the player sails, races, meets or salvages is now a found object.

**Salt Barge approved (2 December 2026)** as the vessel quality benchmark: a standard, not a template (style guide §11).
**B6 closeout backlog:** (1) mute two or three upgrade colours on her fully fitted deck toward her black and red;
(2) more value contrast, or another found colour, on the fore billboard skin so the two gantries read as two from the
quarter. Neither delays production. **Outstanding acceptance requirement for every batch:** a real-device performance
check (software metrics are not mobile validation).

**Sequencing superseded (2 December 2026).** The visual audit (`docs/visual-audit/`) reorders the remaining work
around the Waterworld-meets-Mad-Max North Star (style guide §0, §14–16): Barge review → C0 → C1 → B4 → C2 → W0 → W1
→ B3 → B5 → E1 → C3 → W2 → B6. B3 loses the Ironwake's HUD wheel to B4; B5 gains the wreck-site hull and loses the
rogue wave (to E1) and Mara's rangefinder (to C2). The batch scopes in §7 below otherwise stand.

Phase 3 closed every item on the Reforged roadmap except the three vessel rebuilds, which were retired under the
vessel freeze. That met the roadmap, but not what the roadmap was for. The Patchwork Skiff showed what SCRAP TIDE
looks like when it stops being a pirate game with post-apocalyptic decoration. The test now is whether the whole game
looks like it belongs in the same universe as the skiff.

This document:

- reverses the retirement of the Trimaran, Brig and Ironwake rebuilds;
- audits the running game against the skiff;
- proposes replacement concepts, with blockouts built in the skiff's own Blender pipeline;
- sets out a prioritised plan.

No pirate-leaning asset in this audit is retired without explicit approval. Section 6 lists the decisions I need.

---

## 0. The decision being reversed

| Was (Phase 3 proposal §1, `docs/reforged/README.md` rows 3–5) | Now |
|---|---|
| "All four playable vessels keep their geometry, proportions, upgrades, handling and stats." The Trimaran, Brig and Ironwake rebuilds were **retired**. | **Reinstated.** The vessels' *geometry and proportions* are back in scope. Their *handling, stats, upgrade effects, ids, prices and the save format* stay frozen (§5). |

The rest of the Phase 3 guardrails stand: Waterworld and Mad Max are the references; maritime survival is not
romanticised piracy; authentic nautical words and objects stay where they are true (a sextant, a ship's bell, a chart,
an anchor, sailcloth); nothing is changed on guesswork about performance.

---

## 1. The benchmark, as five questions

Phase 3 judged assets by *is it pirate?* That bar is too low. A brown timber sloop isn't pirate, and it still
doesn't belong next to a pickup truck on a tanker float. Every asset below is held to the five things the skiff does
(`docs/reforged/README.md` §3, style guide §11):

| # | Question | The skiff's answer |
|---|---|---|
| Q1 | **What was it before the flood?** Can a player name it from one look? | a pickup truck, a road tanker's saddle tank, three plastic drums |
| Q2 | **Does the silhouette say *vehicle* or *infrastructure*, not *boat from 1750*?** | a truck on floats under a sign, from every angle including the chase camera |
| Q3 | **Does every found object do a real job?** | the floats hang on scaffold poles through the wheel arches, on the old axle lines |
| Q4 | **Are the colours the ones it was sold in?** About 70 % one found colour, rust only where water sits | chalk-white truck, a teal door off another truck, a red tanker band |
| Q5 | **Is there one visible, purposeful repair?** | a riveted plate on the bonnet, a pallet for a door |

Each asset gets a verdict: **Meets** (keep as is), **Partial** (keep the object, rework part of it) or **Fails**
(rebuild from a found object). Weathering or recolouring a failing asset doesn't change its verdict.

---

## 2. How the audit was done

- **The running game, not the source.** Fresh captures from the current `main` build at iPhone 13 portrait
  (390 × 844 at 2×), in sandboxed `?ship=` previews:
  - all four vessels, as found and fully fitted, from the chase, quarter and widest gameplay cameras
    (`scripts/reforged-shots.mjs`);
  - the title screen, the HUD, the Ship sheet (all four tabs, Customize among them) and the Salvage Log (its first
    five tabs, every item icon), with a fully stocked in-memory save (`ui-shots.mjs`, added to `scripts/` in this PR;
    it walks every sheet, but on software GL I stopped it after these to save time. The other sheets were audited
    through their strings);
  - the two sea events with their own models (rival scavenger, creature). These two runs didn't frame their subject
    on software GL, so those findings are made from the code that builds them (`seaEvents.ts` 320, 342) and are
    worded that way.

  The Phase 3 acceptance boards were captured on the same build that is `main` today, so where they already show
  something (Rustfang and the Toll, the cast line-up, the settlements from the sea, the fleet at dusk and night), I
  cite them rather than repeat them.
- **Every player-facing string.** Item, upgrade, vessel, cosmetic, milestone, renown, rumour, arc, dialogue, caption,
  toast, share text and button. Each one was checked against the guardrails, and I spot-checked the findings in the
  source.
- **How each asset is built** (`src/ship/shipModel.ts`, `src/game/seaEvents.ts`, `src/world/*`,
  `creative/3d-*`). This tells us what a rebuild would touch.

Boards (`screens/`):

| File | What it shows |
|---|---|
| `fleet_today.jpg` | the four vessels today: as found and fully fitted from the chase camera, and at the widest gameplay camera |
| `helm_today.jpg` | the helm control today |
| `icons_audit.jpg` | the Trawler Flag, Telephoto Lens and Turtle Idol icons, as the Salvage Log draws them |
| `concept_fleet_quarter.jpg`, `concept_fleet_side.jpg` | the skiff as built and the three concept blockouts, at one scale |
| `helm_wheels_concept.svg` | the four proposed vehicle wheels for the helm control |

Concept blockouts: `creative/3d-reforged/concepts/` (§4).

---

## 3. Audit

Ranked within each group by how much of a normal session the asset is on screen.

### 3.1 Player vessels

| Asset | On screen | Verdict | What a player sees |
|---|---|---|---|
| **Patchwork Skiff** | the first hours | **Meets** (benchmark) | a truck on floats under a sign |
| **Scrap Trimaran** | from the first crossing to the Sunken Reach until the Brig (vessel 2 of 4) | **Fails** Q1, Q2, Q4 | a varnished timber sloop: planked hull, coachroof, bowsprit, boom and gaff, a cream triangular sail. The scrap dress is bolted onto a yacht. The outriggers are timber canoe floats, though her description says "floats welded from fuel tanks", and a spoked ship's wheel stands in her cockpit. From the chase camera, between two Rustfang Jawboats, she is the one thing in the frame from another world |
| **Salt Brig** | mid-game | **Fails** Q1, Q2, Q3, Q4 | a brown square-rigged two-master: timber yards, courses and topsails, a plank deckhouse, a stern wheel. The single most traditional silhouette in the game. The billboard texture on the sails doesn't survive the silhouette |
| **Ironwake** | endgame | **Partial**: hull Meets, rig Fails | the twin steel hulls, wheelhouse and as-found steel (Phase 3, Batch 5) are on direction. A timber gaff mast and a cream canvas sail stand on top of them, so the silhouette reads "sailing cat" |

The evidence is in `screens/fleet_today.jpg` and `docs/reforged/phase3/screens/batch5_fleet_lineup.jpg`. The skiff
stands out from the other three. It doesn't look like the first of four.

### 3.2 Vessel upgrades, sails, rigging, steering

| Asset | Verdict | Notes |
|---|---|---|
| The four machines (crane, harpoon, turbine, radar), fleet fittings, seats, davits, cradles | **Meets** | `tb_gear_kit`: ladder-and-bicycle crane, drainpipe harpoon, ceiling-fan turbine, drill-spun dish. Fleet-wide by design; a rebuilt vessel supplies new seats |
| The skiff's nineteen upgrades | **Meets** | modelled in place on the truck |
| **Trimaran upgrade set** (`creative/3d-sloop/upgrades`, the `tb_upg_*` models, built in the sloop's frame) | **Partial** | the machines are fine, but they are modelled around a yacht: the cabin, coachroof sockets, cockpit and bowsprit. Most can be re-seated; the cabin, the copper hull bands and the helm can't |
| **Salvaged Helm** (`rudder_ash` on the Trimaran, `tb_upg_wheel_rudder`) | **Fails** Q1 | its own source says it "keeps the classic ship's-wheel silhouette" in copper pipe. It is a ship's wheel |
| **Code-built rigs** (`shipModel.ts` 1195–1290): the Brig's yards, the gaff-and-boom mainsail, timber spars `#4a3a2a` / `#6e4b2a` | **Fails** Q2 | the age-of-sail rig on every vessel except the skiff. Style guide §11.5 already bans it ("no gaffs, yards or booms in timber") |
| **Default sail "Plain Canvas"** on the Trimaran, Brig and Ironwake | **Fails** Q4 | unmarked cream cloth. On the skiff the same cosmetic is a billboard skin with a ghost of its advert |
| **Sail cosmetics** (Red Stripe, Sunset Bands, Beachcomber Shells) | **Partial** | patterns painted on canvas. Blue Tarp Patchwork and Old Billboard already meet the bar |
| **Paint cosmetics** | **Meets**, one name | colours, not shapes. "Seafoam Green" puts *green* on a teal (style §4: green means alive) |

### 3.3 Enemy and NPC vessels

| Asset | On screen | Verdict | Notes |
|---|---|---|---|
| Rustfang Jawboats and the Toll | every Reach trip | **Meets** | saw-blade fang, welded jaw, exhaust stacks |
| Rustfang riders on wave runners | raider zones | **Meets** | |
| **Scavenger boats moored at Driftholm's pier** (`tb_outpost_kit` `scrap_boat`, `environment.ts` 523) | every visit to the home port | **Fails** Q1 | a generic tapered hull in oxide and rust panels with a timber mast: "a boat with scrap on it", which style §11.1 rules out. Repeated along every pier finger |
| **Rival scavenger** (sea event, `seaEvents.ts` 320) | Daily Tide events | **Fails** Q1, Q2 | the same hull, plus a code-built timber pole and a plain red sail |
| Wrecks (tanker, trawler, sunken tower), drowned landmarks | always | **Meets** | modern ships and buildings |

### 3.4 Creatures

| Asset | Verdict | Notes |
|---|---|---|
| **The creature event**: "Legendary Wreck: The Deep One's Hoard", five dark humps and a fin (`seaEvents.ts` 110, 342) | **Fails**: generic fantasy | a sea serpent. Neither reference world has monsters. The danger in this world is what people left behind |

### 3.5 Settlements and environment

| Asset | Verdict | Notes |
|---|---|---|
| Driftholm, Rooftop Hollow, Rig Helios and their signatures | **Meets** | Phase 3, Batch 4; silhouette-tested |
| Landmarks, drowned towers, flotsam, finds, containers | **Meets** | Phase 2 |
| Bathtub lifeboat, trolley lobster pots, the traffic-light harbour lamp | **Meets** | |
| Pier boats | **Fails** | §3.3 |

### 3.6 Characters, clothing and held equipment

| Asset | Verdict | Notes |
|---|---|---|
| The captain, the crew, Driftholm's townsfolk, Rustfang | **Meets** | Phase 3, Batches 2–3: 5.5-head Jury-Rigged cast, salvage helmet in place of the tricorn, life-jacket armour |
| **Mara, the navigator: holds a spyglass** (`survivors.py` 1189, `held="spyglass"`) in a long dark coat | **Partial** | a brass telescope in a navy frock coat reads "ship's officer". The deck trophy was renamed Telephoto Lens in Phase 3; the hand prop wasn't. A rangefinder or a camera with that lens would carry her job |
| Raider glaive | **Meets** | a saw blade on a scaffold pole: "a cutlass is a pirate's" |

### 3.7 Weapons, tools, salvage, collectibles

| Asset | Verdict | Notes |
|---|---|---|
| Harpoon Turret | **Meets** | drainpipe, extinguisher, office chair |
| The Brig's "broadside" (a harpoon on each rail) | **Partial** | the mechanic is fine. The age-of-sail framing goes with the hull (§4.2) |
| Finds and trophies (toolbox caches, telephoto lens, sextant, transistor radio, traffic light, rubber duck) | **Meets** | Phase 2 and Phase 3, Batch 5 |
| **Carved Turtle Idol** | **Fails** (fantasy) | an idol. Proposed: *Jade Turtle Paperweight* |
| **Sea Emerald**: "seems to hold a little bit of the ocean inside it" | **Fails** (fantasy) | proposed: *Pawnshop Emerald*, with its ticket still taped to the bag |
| Ship in a Bottle, Bronze Ship's Bell, Navigator's Sextant | **Meets** (authentic) | real objects people kept. Guardrail: keep |
| **Tattered Trawler Flag** (the Wren's flag, a Salvage Log find and deck trophy) | **Fails** (pirate) | its catalogue icon (`src/ui/icons.ts` `flag`) is a **skull and crossbones** on a black flag, in the same black and cream as the "Colors of the Wren" cosmetic. Proposed: the trawler's house flag, a wren and her call sign, so the find, the trophy and the cosmetic tell one story |
| **Telephoto Lens icon** | **Partial** | drawn as a lens, but in the item's brass and brown it reads as a spyglass at icon size. Recolour it to black barrel and grey rubber rings, as lenses are sold |

### 3.8 UI, icons and terminology

| Asset | On screen | Verdict | Notes |
|---|---|---|---|
| **The helm control** (`src/ui/helmWheel.ts`): an eight-spoke ship's wheel, re-skinned per vessel | **every second of sailing**: the largest single shape in the frame | **Fails** Q1 | rebuilt from salvage in an earlier pass, but deliberately kept "the classic ship's-wheel shape". After the skiff, it is the most-seen object in the game, and it is a pirate icon |
| **"Colors of the Wren"** flag cosmetic (`shipModel.ts` 542) | when equipped (epic unlock) | **Fails** (pirate) | it is drawn as a **skull and crossbones**: a white skull with eye sockets over crossed bones on black, with tattered edges. A Jolly Roger the player can fly |
| **Daily Tide share text** (`daily.ts` 99) | every shared result | **Fails** (pirate) | raiders are shown as 🏴‍☠️. Rustfang rides jet skis |
| **Title screen** | every session | **follows the hulls** | its hero is the player's current vessel at the Driftholm pier. A returning mid- or late-game player's first frame is a gaff or square rig |
| Anchor button glyph, map pin, compass card | always | **Meets** (authentic) | the marked chart was reforged in art pass 3 |
| Title and dialogue buttons: "Set Sail", "Continue Voyage", "Hoist the sails" (on the Ironwake, which runs on engines), "Fair winds", fallback "Aye" | per session | **Partial** | age-of-sail romance. "Cast off" is already the dock button's word |
| Other strings: "prize plate", "smugglers' undercut", "Turtle Cay", "Hoard", "the creature", "cracks planks", "a lantern at the prow", "Stormbreaker", "Plain Canvas", "Canvas Mainsail", the island id printed on its chart ("SURVEY SHEET MOSSJAW") | occasional | **Partial** | full list in `TERMINOLOGY.md` |
| Vessel class words | shop, goals, dialogue | **follows the hulls** | "Salt Brig", "square sails", "yards" (Marlo), "That brig's…" (Vik), "Commission the Salt Brig… prize steel". If the Brig becomes a barge, all five change together |

`TERMINOLOGY.md` has every flagged string with file and line, its class, and a proposed replacement. The test that
guards vocabulary (`tests/vocabulary.test.ts`) only scans five files. That is how 🏴‍☠️, "Hoard" and the creature lines
got through. The plan extends it.

### 3.9 Summary

| Verdict | Count | Assets |
|---|---|---|
| **Fails** | 12 | Trimaran hull · Brig hull and rig · Ironwake rig · code-built gaff/yard rigs · Salvaged Helm wheel · default Plain Canvas sail · pier scavenger boats · rival scavenger · creature · HUD helm wheel · Jolly Roger flag cosmetic · Jolly Roger Trawler Flag icon (plus the share emoji and two fantasy finds, which are text) |
| **Partial** | 8 | Trimaran upgrade set · sail cosmetics · navigator's spyglass and coat · the Brig's broadside framing · Telephoto Lens icon · age-of-sail buttons and strings · "Seafoam Green" · vessel class words |
| **Meets** | the rest | the skiff and her upgrades, the gear kit and fittings, Rustfang, wrecks and landmarks, settlements, finds and trophies, the cast, the chart, the HUD's other instruments |

By screen time, the gap is three things. **The Trimaran, the Brig and the Ironwake's rig are on screen from about
the end of the first hour to the end of the game. The HUD wheel is on screen the whole time.** Everything else is
small by comparison.

---

## 4. Replacement concepts

Every concept starts from one to three recognisable objects from modern civilisation, gives each a job, and keeps
the found colours. The three vessel concepts were blocked out in Blender with the skiff's own helpers
(`creative/3d-reforged/_forge.py`, through MeshCraft `run_script`). They are in each vessel's frame and at true
scale, and rendered with the skiff's review renderer so the four sit side by side.

**They are concepts, not production models:** no upgrades, no seats, no refit stages, no game export. They exist to
judge silhouette, proportion and colour before any production time is spent.

- `screens/concept_fleet_quarter.jpg`: the four at one scale, three-quarter view
- `screens/concept_fleet_side.jpg`: the same, side-on
- `creative/3d-reforged/concepts/previews/<vessel>/`: four views of each

Each concept keeps the vessel's hull length, waterline footprint, mast positions, helm position and stats, so
handling, collisions, crew stations and the captain's helm numbers carry over (§5).

### 4.1 Scrap Trimaran: a school bus on a pontoon keel

| Part | Before the flood | Its job now |
|---|---|---|
| Main hull | **the front two thirds of a school bus**: bonnet, windscreen, the row of windows, black rub rails, a white roof, red and amber warning lamps | cabin and crew shelter. The cut end is open, with two bare body ribs and a tarp, onto an aft deck where the helm stands (helm position unchanged, z −4.3) |
| Keel | a welded steel box pontoon, red-lead at the raked bow | what actually floats her. The bus is carried, not floating: style §11.2 |
| Floats | **two aircraft drop tanks**: bare aluminium teardrops with cruciform tail fins and a red stencil band | sitting exactly where the outrigger floats sit today (x ±4.375, z −0.4) |
| Akas | **two highway guardrails** (W-beam on I-beam posts, amber reflectors still on) | at the old cross-beam stations (z −1.78, 0.98), landing on the keel under the bus floor |
| Mast | **a street-lamp column** stepped through the roof hatch | its lamp head is the masthead light, and it lights at night |
| Sail | **the skin of a tall roadside pylon sign** (a red header, the ghost of an arrow) in a welded tube frame above the roof | tall and narrow where the skiff's is wide. The roof line stays a bus from every angle |
| Mismatch, once | the folding door, the boarding gate | the **stop arm** still swings out on the port side |

**Colour:** school-bus yellow over about 70 % of her. Black rub rails and bumper (paint colour 2), white roof,
aluminium tanks. The yellow is the colour it was sold in, and nothing else in the game uses it at this scale.
**Repair:** a tarp across the cut end. **Upgrades:** the gear kit seats on the roof rack and the aft deck. The
Container Cabin becomes a container section closing the cut end. The Wide-Blade Rudder is a cut road sign on the
pontoon's stern. The steering upgrade becomes the bus's own flat steering wheel on its column, moved aft
(replacing the ship's wheel). Lights go in the bus's own lamp sockets. The Copper-Banded Hull is copper on the
pontoon and the tanks' bellies. Cradles for the runner and balloon hang off the guardrail ends.

### 4.2 Salt Brig: a harbour fuel barge under motorway signs

| Part | Before the flood | Its job now |
|---|---|---|
| Hull | **a harbour bunker barge**: slab black sides, a raked bow, red-oxide deck, tank domes, a manifold with red and yellow valve wheels, a hose reel | cargo deck, and the reason she smells of diesel |
| Wheelhouse | **a tug's wheelhouse and deckhouse**, landed on her stern deck: cream house with an orange band, raked windows, a leaning stack, lifebuoys | crew shelter. The captain stands where they do today (z −4.2), at the tug's **aft control station** behind the house, under a corrugated canopy. Real tugs have one |
| Fenders | **tug tyre fenders** all down both sides and across the bow | the silhouette of a working harbour boat |
| Masts | **two motorway "butterfly" sign structures**: a single column with a truss arm across the top, standing on a crane's **slew ring** | they turn like masts. Masts stay at z 0.8 and 3.36, and the sails trim exactly as the yards do today |
| Upper sails | **the motorway signs themselves**: one green, one blue, white border, lettering faded to bars | rigid sails. From astern you see their bare aluminium backs |
| Lower sails | **billboard skins** hung from a second arm, with red bands and the ghost of an advert | the "courses". The square-rig silhouette survives as a gantry silhouette |
| Mismatch, once | **Rustfang plate** with its red paint, welded in as the bow bulwark | the name's story ("plate stripped off Rustfang boats") now shows in the model |

**Why butterfly structures, not portal gantries:** a portal spanning the deck can't turn, so its sails couldn't trim.
The single-column type is a real motorway structure, turns on one bearing like a mast, and keeps the yard shape.
**Colour:** barge black and red oxide, cream house, orange tug trim; the signs bring green and blue.
**Repair:** the prize-plate bulwark. **Upgrades:** the broadside harpoons go on the barge's own bollards. The cabin
becomes a container on the trunk deck. The engines go in the tug's engine room (the stack smokes when they run).
The fuel drum rack becomes a hose-reel and drum cage on the manifold.

**Name:** a barge is not a brig. I recommend **Salt Barge** (display name only; the id stays `brig`). Decision D2.

### 4.3 Ironwake: industrial steel under a wind-turbine blade

| Part | Before the flood | Its job now |
|---|---|---|
| Hulls | **kept**: her twin steel hulls, as found (galvanised steel, red-lead trim, rust at the waterline) | Phase 3, Batch 5's palette stands |
| Rig | **a wind-turbine blade** stood on its root as a rigid wing sail: white GRP, red tip bands, a band of repair tape | bolted into a cut ring of its own hub, turning on the turbine's own pitch bearing, the way it turned on the tower. No gaff, no boom, no cloth |
| Crossbeams | **military Bailey-bridge panels**, olive drab with yellow pins | her fore and aft crossbeams: trusses you can read, in the colour they were issued in |
| Wheelhouse | **a container crane's operator cab** (raked glazing, floor window, blue band, beacon) on a stub of its trolley frame | the helm stays open on the bridge deck behind it (x 1.3, z −5.3) |

The blade is about 11.5 m against today's 10.2–12.2 m mast, so the silhouette height is kept. It is the tallest, cleanest
single shape in the fleet, which fits the endgame vessel. **Upgrades:** the sail tiers become blade sizes or added
trim tabs (Canvas Mainsail → the blade; Cutter Rig → a second, shorter blade forward, like a jib).

### 4.4 The helm control

An eight-spoke ship's wheel is the biggest shape on the phone screen while sailing. **Proposal: a vehicle steering
wheel per vessel**, from the vehicle each one was built from. The control keeps its frame, hit area, stick, knob and
turning code. The "amidships" mark moves to a strip of tape at 12 o'clock, the way rally wheels mark straight ahead.

| Vessel | Wheel |
|---|---|
| Patchwork Skiff | the pickup's own wheel: thin black rim, three spokes, a horn pad. It is already in her model (the mainsheet is made off round it) |
| Scrap Trimaran | a school bus's big flat two-spoke wheel |
| Salt Barge | a forklift or tug-wheelhouse wheel with a spinner knob, safety yellow |
| Ironwake | a heavy lorry's four-spoke wheel, leather-wrapped, with a CB handset clipped to the hub |

Concept sketches are on the review page. Turn readability is the risk: a spoked ship's wheel shows rotation through
its spokes. Each new wheel keeps two or more spokes plus the 12 o'clock strip, and the change is checked on a phone
before it ships (§5).

### 4.5 NPC vessels

- **Pier scavenger boats.** Three found-object hulls from one generator, so the pier stops repeating one generic
  boat. Each keeps its footprint (`boatRects`):
  - half a minivan on blue drums, with an outboard;
  - a chest freezer punt;
  - a raft of water-filled plastic road barriers (red and white).
- **The rival scavenger.** A delivery van, roof cut away, on two rows of drums under a shop's roll-up awning for a
  sail. A rival in the skiff's own language, so the race reads as "someone like you". **Built:** the Butcher
  (`docs/reforged/scavenger/`), who also takes one pier berth. The other pier hulls are still to do.

### 4.6 The creature: "Still On Patrol"

The creature becomes an **autonomous naval surface drone**: a grey, slab-sided, sensor-masted hull, still running
its last patrol, circling the wreck it was guarding and ramming anything that comes close. The mechanics are
unchanged (it circles the wreck, hits the hull, you get the haul out from under it). The danger is real and the
threat is cold (style §10.1), and it belongs to this world: dangerous technology outlived the people who launched
it. The wreck is renamed from "The Deep One's Hoard" to something like **"Legendary Wreck: Still On Patrol"**.

### 4.7 Cosmetics and words

- **Colors of the Wren** stays as the flag Odessa hands over at that milestone, redrawn without a skull: Old
  Wren's radio call sign on black, a cream mast-and-waves glyph, the tatters kept. Proposed name: **The Wren's Call
  Sign**.
- **Sails as sign skins.** Plain Canvas → **Blank Billboard** (a pale skin with a faint ghost, as on the skiff).
  Red Stripe → **Forecourt Stripe**. Sunset Bands → **Sunset Motel**. Beachcomber Shells → **Surf Shop**.
  Old Billboard and Blue Tarp Patchwork stay.
- **Tattered Trawler Flag**: the icon and trophy become the Wren's house flag (her silhouette and call sign on cream and black), matching the redrawn cosmetic. The Telephoto Lens icon is recoloured black and grey.
- Share emoji 🏴‍☠️ → 🚤. Idol → paperweight, Sea Emerald → Pawnshop Emerald, Mara's spyglass → a rangefinder. The
  remaining strings are in `TERMINOLOGY.md`. Ids, prices, effects and save data don't change.

---

## 5. What does not change, and how each batch proves it

| Constraint | How it is kept | Checked by |
|---|---|---|
| **Gameplay and handling** | stats live in `VESSELS` and `UPGRADES` and aren't touched. Hull length, the waterline footprint (`waterline.halfLen/halfBeam/twin`), mast positions and turn pivots are kept per vessel | `npm test`; `scripts/turn-check.mjs` on all four hulls; the e2e play script |
| **Progression and save compatibility** | every id, price, recipe, requirement and unlock stays. Display names only. No `SAVE_VERSION` bump | `tests/compat.test.ts`, `tests/store.test.ts`; an old save loads into each rebuilt vessel |
| **The captain at the helm** | each concept was placed around today's helm numbers (seat, hips, feet, wheel hub) | `tests/helm.test.ts` and helm captures per vessel |
| **Crew, vehicles, gear** | crew stations, `GEAR_SEATS`, runner and balloon cradles and davits are re-seated on each hull, with an overlap audit in Blender as for the skiff | `tests/reforged.test.ts` style contracts per vessel; `scripts/batch3-shots.mjs` |
| **Mobile usability** | the HUD wheel keeps its frame, hit area and code | `npm run check:hud` (six viewports, touch targets) and a phone check |
| **Performance** | the skiff's rules: static fittings baked into the boat's batch, moving parts separate, ≤ 400 KB per model, triangles comparable to today's vessel. Draw calls and triangles measured before and after at matched frames | reforged-shots perf output; the model budget test |
| **Fallbacks** | if a model fails to load, the code-built hull still stands in | existing loader path |

Every batch: build, measure, captures in-game at iPhone 13 portrait (noon, dusk, night, storm, the widest camera),
before/after boards, CI green, merged, live link.

---

## 6. Decisions for approval

| # | Decision | Recommendation |
|---|---|---|
| D1 | Approve the three vessel concepts as the direction (§4.1–4.3) | approve. Detail is refined in production, with the silhouette kept |
| D2 | Rename **Salt Brig → Salt Barge** (display name and the five lines that describe the rig; id stays `brig`) | approve. Keep "Ironwake Expedition Cat" (a cat is still a catamaran) |
| D3 | Replace the HUD ship's wheel with per-vessel vehicle steering wheels (§4.4) | approve, gated on a phone readability check |
| D4 | The creature becomes the naval drone (§4.6) | approve |
| D5 | Batch order (§7): Trimaran before Brig | approve. The player meets the Trimaran first, and her rebuild sets the template; the Brig is the more extreme silhouette. Either order works |
| D6 | The pier boats and rival scavenger (§4.5) are in scope | approve. They are what the player sees at home port |

---

## 7. Implementation plan, in priority order

Each batch is one pull request through the established pipeline: MeshCraft `run_script` → `three-web-toon` export
→ validate → engine check → `deliver.mjs` (`creative/3d-reforged/run.sh`). Each is built, measured, merged on green
CI and deployed with a live link.

| Batch | Scope | Why this order | Acceptance |
|---|---|---|---|
| **1 · The Scrap Trimaran** | the school-bus hull, pontoon keel, drop tanks, guardrail akas, lamp-column mast and pylon-sign sail. Every Trimaran upgrade re-seated or rebuilt in place (cabin, helm, copper and lights rebuilt); gear seats; runner and balloon cradles; refit stages; As Found as authored; her HUD wheel | the first vessel after the skiff, and the template for the next two | Q1–Q5 met at gameplay distance; the four-vessel line-up reads as one fleet; handling, helm, crew, vehicles and saves unchanged; draw calls ≤ today's; ≤ 400 KB |
| **2 · The Salt Barge** | the barge hull, tug house, aft control station, fenders, butterfly sign masts, sign and billboard sails; broadside harpoons on bollards; upgrades in place; gear seats and davits; her HUD wheel; the five lines that describe the rig | the most traditional silhouette left | as Batch 1, plus the Brig's hand on its wheel fixed in passing (known issue: 8 cm off) |
| **3 · The Ironwake's rig and structure** | turbine-blade wing sail on its pitch bearing (sail tiers as blade sizes or a second, shorter blade), Bailey-panel crossbeams, crane-cab wheelhouse (the Container Cabin variant included); her HUD wheel; the hulls kept | the endgame image, and the vessel players screenshot | as Batch 1; the As Found palette stays exactly as Batch 5 shipped it |
| **4 · The skiff's wheel and words** | the skiff's HUD wheel; the Wren's Call Sign flag, the Trawler Flag icon and trophy, the Telephoto Lens icon; sail cosmetics as sign skins (Blank Billboard as the default on every hull); the share emoji, fantasy finds, buttons and strings in `TERMINOLOGY.md`; `tests/vocabulary.test.ts` extended to every source of player text | cheap, high visibility, and it lands once all four wheels exist | every flagged string resolved or explicitly kept; the vocabulary test covers `src/**` |
| **5 · The other boats and the drone** | three pier hulls from one generator, the rival's delivery van, the naval drone, Mara's rangefinder | what remains on screen after the fleet | footprints and colliders unchanged; frames measured at Driftholm and in each event |
| **6 · Closeout** | the fleet line-up board (four vessels, as found and fully fitted, noon / dusk / night / storm); a full regression pass; a real-device check recorded (Phase 3's were not); the roadmap reconciled | | the acceptance criterion below |

**Acceptance criterion for the initiative:** a player shown any frame of the game, from the title screen to the
endgame, sees one universe: civilisation's objects made to float, work and fight, with no age-of-sail or fantasy
silhouette on screen. It is judged on the four-vessel line-up and a set of matched gameplay frames, not on a finished
roadmap.

**Effort, roughly:**

- Batches 1–3 are each about the size of the skiff slice (hull, every upgrade, seats, review passes).
- Batch 4 is small.
- Batch 5 is medium: three small hulls from one generator, two event props.

---

## 8. Reproduce

```bash
npm run build
VP=phone FITS=bare,full SHOTS=quarter,chase,far node scripts/reforged-shots.mjs dist <out>   # the fleet
node scripts/ui-shots.mjs dist <out>                                                       # every sheet and tab
creative/3d-reforged/concepts/run_concept.sh trimaran                                     # a concept: build + 4 views
```
