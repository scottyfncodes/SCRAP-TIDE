# The $10 pass · Phase 5: the store kit

A screenshot set for store pages at phone and desktop sizes, and a script that records a short gameplay video. Both
come from the built game: every image is the real game and its real UI, from a seeded voyage, with nothing painted on.

## The screenshots (`store-kit/screenshots/`)

| # | Scene | What it sells |
|---|---|---|
| 01 | Title over Driftholm | the look, the name, "The world drowned. You didn't." |
| 02 | The Drift | sailing: a beam reach out of the harbour, wake, the drowned skyline |
| 03 | The winch | the salvage mini-game at the Hull of the Meridian Star |
| 04 | A legendary haul | the reveal card, loot sorted by tier |
| 05 | Raiders | Rustfang wave runners closing on the Ironwake; HARPOON RAIDER |
| 06 | The Iron Queen | the boss lining up a charge: her red lane, the boss bar |
| 07 | The Last Summit | the calm eye and the island at the end of the voyage |
| 08 | The Salvage Log | 44 of 55 found, sets and honours |
| 09 | The Daily Tide | the end-of-run card with score, streak and share text (the real link) |

- **Phone:** 1290×2796 (430×932 at 3×), the 6.9" App Store size; Google Play takes it as is. The renderer is drawn at
  the full 3× for these (the game caps itself at 2× for frame rate), so nothing is upscaled.
- **Desktop:** 1920×1080.
- JPEG at quality 92, ≈0.2–0.8 MB each (both stores accept JPEG).

Re-shoot any time from a build (about 25 minutes on a software renderer, a few on a GPU):

```
npm run build && npx vite preview --port 4173 &
node scripts/store-shots.mjs http://localhost:4173/ store-kit/screenshots          # all nine, both sizes
node scripts/store-shots.mjs http://localhost:4173/ store-kit/screenshots 06_the   # one scene
```

## The gameplay video (`scripts/store-capture.mjs`)

```
node scripts/store-capture.mjs http://localhost:4173/ store-kit/video phone     # 886×1920, App Store preview size
node scripts/store-capture.mjs http://localhost:4173/ store-kit/video desktop   # 1920×1080
```

**`store-kit/video/scrap-tide-phone.mp4`** is the phone cut (31.5 s, 886×1920, 30 fps, H.264, ≈13 MB);
`store-kit/video/contact-sheet.jpg` shows one frame from each cut. The desktop cut is one command away (above); it was
not rendered here to keep the repository small.

About 30 s in seven cuts (title, the Drift, the winch, a legendary haul, raiders, the Iron Queen's charge, the Last Summit),
joined with 0.3 s fades. The page runs on Playwright's fake clock and the script advances it 1/30 s per frame, so the
video is an even 30 fps however slow the machine is (a software renderer takes a long time; a GPU machine is quick).
Needs ffmpeg. There is no audio, because a headless browser has none. Add the game's music in an editor if a store
wants sound.

## How the scenes are made (`scripts/store-scenes.mjs`)

Each scene is a version-9 save written to localStorage before the game loads (the full edition, so the demo gate never
shows), then a few seconds of game time and sometimes one call into the game's own code:

- the winch and the haul card open through the game's UI (`openWinch`, `revealChest`) with the real site's name and
  blurb;
- the raiders are the game's own sea event (`events.trigger('raiders')`), shot as the first runner closes;
- the Iron Queen scene runs until she is lining up a charge, then turns the camera off her line;
- the Daily Tide card is a real run banked through the game's own scoring and share text. The build is served under
  `https://scraptide.vercel.app` inside the browser (every request answered by the local build) so the share link reads
  as it will for players.

The Salvage Log is marked as read so only the two latest finds carry NEW; milestone cards a seeded voyage earns on its
first frames are closed before the shot.

## Found while shooting (not changed)

- **The follow camera dips into the crests in the Stormwall's heavy seas.** Inside the storm band (the eyewall
  included) the camera can sit inside a wave or a storm-cloud column, and the hull's water mask shows when a crest lifts
  the boat clear. This came before the $10 pass: Phase 1 only calmed the eye. It is why the store set shows raiders, not
  the eyewall. Worth a camera fix (keep the camera above the local crest) in a later pass; art direction is locked, so
  it was not touched here.

## Checks

- The scripts are tooling only: no game code changed in this phase.
- Every scene ran with 0 page errors and 0 console errors (the script exits non-zero on any).
- Unit tests and the build are unchanged by this phase (see the PR).
