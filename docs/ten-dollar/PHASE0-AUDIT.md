# The $10 bar · Phase 0 audit (main @ fa9a25b)

Read-only. The live build (https://scraptide.vercel.app) was played with Playwright at 393×852 (iPhone UA, touch), the
code was read, and the economy was estimated from the repository's own seeded campaign simulation. Nothing in the game
was changed for this audit. Raw run: [`phase0/live-audit.json`](phase0/live-audit.json); screens in [`phase0/`](phase0/).

## Measured on the live build

| Check | Result | Evidence class |
|---|---|---|
| Load event | 1.4 s | measured (4× CPU throttle, 60 ms latency, 9 Mbps) |
| Title screen interactive (Set Sail tappable) | **11.0 s** | measured, same profile; software WebGL (SwiftShader) inflates this |
| Bytes on the wire to the title (Content-Length) | ≈1.07 MB | measured |
| Console | **0 app errors, 0 app warnings.** Only SwiftShader driver notices (`GPU stall due to ReadPixels`, readback warnings) | measured |
| Frame rate, throttled profile in this container | 4.4 fps docked, 4.5 fps sailing | measured, **not meaningful**: SwiftShader software GL renders a few fps whatever the game does |
| Frame rate on a phone | 59 fps at Driftholm and Turtle Atoll; about 30 fps on the Salt Barge, in storms and with raiders near | recorded on an iPhone in `docs/perf/D10.md` (the repository's device runs, not re-run here) |

There is no GPU here, so the container cannot give a phone frame rate. Every later phase compares main and the branch
on the same profile (CPU time per frame, draw calls, triangles) and reports any change; device numbers stay in D10.

## Content counts (from the data files)

| Thing | Count | Notes |
|---|---|---|
| Zones | **3** | The Drift, the Sunken Reach, the Stormwall (with one destination inside: the Meridian Spire) |
| Vessels | **4** | Patchwork Skiff, Scrap Trimaran, Salt Barge, Ironwake (the README still says 3) |
| Upgrades | **25** in 15 slots | 19 boat parts + 4 Wave Runner + 2 balloon |
| Cosmetics | 19 | 8 paints, 6 sails, 5 flags |
| Sea events | **5** | rogue wave, surfacing wreck, rival scavenger, creature, raider riders; plus storm cells and the trip squall |
| Discovery Catalog | **47** entries in 7 categories | treasure 8, artifact 4, history 7, ocean 6, wreck 7, curiosity 5, living 10 (the README says 36) |
| Salvage sites | 11 | 3 Drift, 7 Reach, 1 Stormwall |
| Milestones · contracts · story beats · rumours · recipes · crew | 11 · 17 · 36 · 8 · 6 · 6 | |
| Captain's Log | 10 goals + a terminal "to be continued" | |

**Wave Runner: exists. Hot Air Balloon: exists** (`src/game/vehicles.ts`, loop pass Phase 4). Neither is optional work.

## Time to finish the Captain's Log (estimate)

Source: `docs/playcraft-evidence/simulations/campaign.json`, 9 seeded runs of the real store, shop and loot code buying
every vessel and upgrade in Log order. Per run: 32–57 hauls, 66–109 caches, 89–116 flotsam, 204–280 actions, 0.8–1.4 h of
salvage respawn waits. The sim does not fight raiders or sail to the Spire, and it predates the trip squall.

| Part | Estimate |
|---|---|
| Hauls (≈44 × ~75 s: approach, winch, cards) | ~55 min |
| Caches and flotsam (≈186 × ~15 s) | ~45 min |
| Docking, selling, refits (≈45 trips × ~50 s) | ~37 min |
| Respawn waits not covered by other play (half of ≈60 min) | ~30 min |
| First Voyage, story voyages (Helios, Meridian, Graveyard raiders, the Stormwall crossing), cards and dialogue | ~50 min |
| **Total** | **≈3.6 h (range 3–4 h)** |

A $10 game is usually expected to give 5+ hours to a first completion. This is short by 1.5 hours or more.

## What happens after the Stormwall

Sailing within 140 m of the Meridian Spire sets `reached_spire`. You get a region banner, the "Through the Wall"
milestone (400 g and the Stormbreaker paint) and a Captain's Log card whose next goal is **"Find the Last Summit · Your
chart points beyond the edge of the map. To be continued…"** with **0 reward and no way to complete it.** Three crew beats
can still fire (Kai's "Land, Captain", Mara's and Wren's "He made it"). There is no ending scene, no credits and no
postgame. It is a dead end that ends on "to be continued".

## Time to first haul and first purchase (new save)

The loop pass put the Sunken Tower (88 m east of the pier) first. The bot (perfect play) recorded a first haul at
33–37 s and a first purchase at 62 s game time (`docs/loop-pass/AUDIT.md`). A person reading the welcome card and
Wren's first radio lines: **first haul ≈1–1.5 min, first purchase ≈2.5–3.5 min** (estimated from those distances, the
skiff's 6.5 m/s and the winch length). That is good.

## Onboarding

Clear. Welcome card → "Drag the wheel", a First Voyage strip (1/9 "Cast off from Driftholm") with a hint line, Old
Wren on the radio with captions, a gold waypoint with a distance, and one glowing contextual button. Screens:
`phase0/2_start.jpg`, `phase0/3_helm.jpg`.

## Cosmetic-only things and dead ends

- **Dead end:** the last Captain's Log goal, above.
- **No save safety beyond the device:** a single `localStorage` key plus a backup slot. Safari can clear website data
  after 7 days unused (outside a Home Screen install), and there is no export.
- **Nothing to unlock and no demo:** the whole game is free; there is no unlock screen or purchase hook.
- **No store assets:** no screenshot set or capture script.
- String Lights (cosmetic-only in the first audit) now do something: night trips run at the normal squall clock.

## Scores against a $10 game (1–5)

| Area | Score | Why |
|---|---|---|
| Art, audio, presentation | 5 | A coherent, authored look; a voiced radio guide; adaptive music |
| Core loop and game feel | 4 | Trips, the winch, harpoons, the squall clock, vehicles |
| Progression and economy | 4 | 4 vessels, 25 upgrades, every one with a visible model, seeded and balanced |
| Onboarding | 4 | Fast first haul, one clear prompt at a time |
| Performance | 3 | 59 fps in calm water on a phone, about 30 fps in the heaviest scenes (D10) |
| Load | 4 | ≈1.07 MB to the title; 11 s on a throttled software-GL profile |
| Retention | 3 | A seeded Daily Tide with streak and share text, 11 milestones, but no achievements |
| **Length** | **2** | ≈3.6 h to the end of the Log |
| **Save safety** | **2** | One device, no export or import, no backup prompt |
| **Ending and postgame** | **1** | "To be continued…" with no reward and nothing to do |
| **Demo funnel** | **1** | Nothing exists |
| **Store readiness** | **1** | No screenshot set, no capture script |

**The five weakest:** ending and postgame (1), demo funnel (1), store readiness (1), length (2), save safety (2).

## How the phases adapt to what exists

1. **Endgame:** an ending at the Spire when the chart comes up, then a postgame chapter in the same world, built on the
   existing systems: a calm eye inside the Stormwall around the Last Summit (new land, the first real land in the
   game), a lightning eyewall (the sky's own strike), three new salvage sites with new Catalog finds, the Rustfang
   flagship as a boss (a Jawboat built at Iron Queen scale, fought with the existing harpoon ring), and a true ending.
   The Log grows by 6 goals. Wren's Eyewall Chart is the gold sink that gates it.
2. **Save safety:** export/import codes beside the existing backup slot and migration; prompts at the milestones.
3. **Retention:** the Daily Tide, its streak and its share text already exist. This phase adds sharing
   (Web Share or the clipboard) and achievements tied to the Catalog.
4. **Demo:** The Drift is free. The Trimaran and the open swell sit behind an unlock screen with a placeholder
   purchase hook. Saves that are already past the Drift keep everything.
5. **Store kit:** a screenshot set (1290×2796 and 1920×1080) and a frame-stepped gameplay capture script.
