# SCRAP TIDE: brand and art direction

**Beautiful water. Broken civilization. Built from scraps.**

Creative direction: **BEAUTIFUL RUIN**. Waterworld meets Mad Max: a breathtaking ocean, a drowned civilization, and
machinery rebuilt from whatever survived. Breathtaking from a distance; weathered, ingenious and lived-in up close.

Personality: resourceful, rugged, adventurous, slightly irreverent, unmistakably maritime.

## Palette

| Token | Hex | Role |
|---|---|---|
| Abyss Blue | `#10384A` | Deep water, HUD plates, night sky, panel headers, loading screen |
| Sea Glass | `#168D9C` | Shallows and crest glow, "ready / good" states, progress, the tide in the wordmark |
| Bleached Sand | `#D7B87B` | Journal pages, horizon haze, letter faces, rag pennants |
| Oxide Rust | `#A04D30` | Labels, warnings that aren't emergencies, sunsets (not the wordmark: its shadow is the deep abyss plate) |
| Sun Gold | `#E5C65E` | Primary actions, waypoint, compass, the wordmark's tide-stain, golden-hour sunlight, Legendary. The only gold: `SUN_GOLD` in code, `--sun-gold` in CSS |
| Living green | `#57E05F` | Plants and only plants (unchanged from the Waterworld pass) |

World assets may also use five **sun-faded plastic accents** (approved Nov 2026) on small salvage, within a ~10 %
budget per frame: Pool Blue `#5A9FBF`, Cone Orange `#D9733A`, Buoy Red `#C2443A`, Laundry Pink `#D69A94`, Bleach White
`#EDE6D6`. Never green, never Sun Gold. See `docs/art-direction/STYLE-GUIDE.md` §5a.

They are a foundation, not a cage: derived tints (bleached bone `#ECE0C2`, abyss near-black `#081C26`) round them out.
In code: `src/ui/brand.ts` (`PALETTE`) and the `:root` tokens in `src/ui/styles.css`.

## Wordmark

`creative/branding/wordmark_scrap-tide_v1.svg` (self-contained), PNGs beside it (transparent, and on Abyss Blue). In
the game it is `wordmarkSVG()` in `src/ui/brand.ts`, used on the loading screen and the title screen; the SVG file is
that function's output: regenerate it (and its PNGs) whenever the function changes.

The lettering is Saira Stencil One converted to outlines (`src/ui/wordmarkPath.ts`, made by
`scripts/wordmark-outline.py`), not live text. Live SVG text needed a `textLength` stretch to fit, which Safari does
not reliably apply: on iPhone the letters came out at their natural width, about 17% wider, first as brown slabs
beside the face, then cut off at the S and the E. Outlines render identically everywhere.

Stencil lettering of a salvage crate with the tide risen over its foot: above a hand-drawn waterline the letters are
Bleached Sand, below it Sea Glass, and a Sun Gold tide-stain runs along the line, over a deep Abyss (`#081C26`) drop
shadow (no rust: a brown shadow read as stray slabs beside the letters). The
waterline is a colour change, not a cut, so it reads as plain "SCRAP TIDE" at phone-loading-screen size.
No pirate fonts, skulls or heavy distressing.

The app icon (patchwork sail, `public/icons/`) is unchanged; it already fits the palette.

## World

Design language: **Jury-Rigged** (STYLE-GUIDE §10) under the Beautiful Ruin direction: exaggerated, functional
silhouettes, ~5.5-head people, factions that read by construction, and humour from how survivors repurposed things.
The normal game since Phase 3 (`docs/reforged/phase3/`); proof of concept in `docs/jury-rigged/`.

World art (characters, buildings, props, vessels) follows **stylized, not cartoon-outlined**: no universal
outline; form from geometry, material, colour and light. See `docs/art-direction/STYLE-GUIDE.md` and
`src/world/style.ts`.

- **Vessels start from what they were** (STYLE-GUIDE §11, `docs/reforged/`): a hull is a found object made to float,
  flotation is visible, sails are billboards in their frames, upgrades are modelled on the vessel. The starter skiff is
  the first: a pickup on a tanker's fuel tank and three drums.
- **Sky**: clear abyss-blue zenith over a warm, sun-bleached horizon haze by day; Sun Gold mornings and afternoons,
  Oxide Rust sunsets, deep Abyss Blue nights (`src/world/atmosphere.ts`). Storms stay cold blue-grey.
- **Ocean**: sandy shallows, a luminous Sea Glass shelf, Abyss Blue open water, ink-blue deep; Sea Glass subsurface
  light through crests; silt, oil slicks and salt-scum foam keep it weathered up close (`src/world/ocean.ts`).
- **Boats**: the player's vessel wears the voyage. *Journey bunting* (`src/ship/bunting.ts`) runs from the masthead to
  both stern quarters: one rag pennant per two discoveries (2 on a new skiff, up to 18), festoon bulbs once she is
  refitted. Existing refit stages, upgrade models, trophies and paint still apply.

## Interface: a scavenger's navigation kit

HUD instruments are survivor-built equipment: riveted, scratched steel plates with a bracket of worn Sea Glass paint (no yellow-and-black hazard stripes anywhere),
squared corners and stencilled labels; the objective is a sun-bleached painted tag with an oxide edge (not parchment);
the radar sits in a bolted bezel. Primary actions are stamped Sun Gold plates; panels are bleached-sand journal pages
under a steel header strip. Stencil for names, condensed grotesk for labels, mono for readouts.

The helm keeps the classic ship's-wheel shape (rim, spokes, grip handles) but every wheel is built from salvage: pipe,
copper, bolted aluminium or riveted steel, with taped, rope-whipped or rubber grips and a bleached-bone top grip with a Sea Glass band, and a
knurled steel thumb cap instead of a brass boss. Never timber-and-brass, Jolly Roger, colonial costume or treasure-map
parchment. See `docs/art-pass/`.

## Naming

SCRAP TIDE is the name on every player-facing surface (title, loading, browser title, PWA manifest, metadata, README).
Kept on purpose: the `tidebreakers.*` localStorage keys (existing saves), model node names inside the GLBs, and
the in-world *Tidebreaker* renown title and *Tidebreaker Colours* flag (lore for crews who pierce the Stormwall, not
the game's name). Older reports in `docs/` and `creative/` keep the former name as history.

## Before / after

`docs/brand/screens/`: title, loading, Driftholm departure, and the day cycle (noon, dusk, night, plus the Salt Brig),
iPhone 13 viewport in headless Chromium (SwiftShader), not a real device.
