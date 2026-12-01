# Steering: about 20% less sensitive, smoother

**Status: built, awaiting your playtest.** A fleet-wide helm change, kept separate from the Reforged vessel batches
(Batches 3–6 stay paused until it is approved). Code: `src/game/steering.ts`, called from `updateSail` in
`src/game/game.ts`.

## 1. Where the sensitivity came from

The wheel is a direction control: the knob's angle, relative to the camera, is the heading she should take. Before
this change:

```ts
turnRate = st.turn * (0.45 + 0.55 * min(1, speed / (topSpeed * 0.5)))   // her turn rate (vessel × rudder × speed)
heading += clamp(diff, -turnRate * dt, turnRate * dt)                     // straight at it, at full rate
```

Three candidates were measured (`scripts/steer-probe.mjs`, all four vessels, with and without the Wide-Blade Rudder,
driving the real `Game.update`):

| Candidate | Finding | Verdict |
|---|---|---|
| **Input response** | the heading chased the wheel's target with an effectively infinite gain. Held over, the follow camera (0.9/s) keeps the target moving, so a wheel held θ off the bow turned her at **0.90·θ rad/s, on every vessel and fit**. Near the wheel's centre the knob's angle also swings a lot for a small thumb movement (the throttle engages at 9 px) | **the main source**: this is the gain a captain feels in every correction, and it was the same on all four boats |
| **Angular acceleration** | none: she went from straight to her full turn rate in one frame, and stopped dead the frame she arrived | **a source of twitchiness**, and why the helm had no sense of weight |
| **Maximum turn rate** | 0.85–1.15 rad/s at speed, ×1.45 with the Wide-Blade Rudder; it only limits hard turns | **not a source** of the everyday sensitivity, and it is what makes each vessel handle differently: **left alone** |

## 2. The change

- **A finite pull toward the wheel's heading.** She turns at `3.6 × heading error` per second, up to her own turn rate.
  It is solved implicitly (counting her own turn this frame), so a phone's uneven frame times do not make the turn rate
  wobble: the follow camera moves first each frame, and an explicit pull turned its longer steps on longer frames into a
  wobble (CI's turn check measured it on the first version of this change; `tests/steering.test.ts` now holds it).
  With the camera's 0.9/s follow, a held wheel now settles into 3.6 / (3.6 + 0.9) = **80% of the old turn rate for the
  same wheel**. The reduction comes from the helm's dynamics, not from scaling the stick, so at a standstill the wheel
  still points her exactly where it says: she eases into the last few degrees instead of stopping dead.
- **Her weight on the helm.** The turn builds up to her rate over a short spin-up, and eases off three times as fast,
  so letting go stops her within a degree or two:

  | Vessel | Spin-up |
  |---|---|
  | Patchwork Skiff | 0.10 s |
  | Scrap Trimaran | 0.13 s |
  | Salt Barge | 0.16 s |
  | Ironwake | 0.20 s |

  The acceleration scales with her own turn rate, so the Wide-Blade Rudder speeds up the build-up as well as the turn.
- **Unchanged:**
  - every vessel's turn rate, the low-speed factor and the rudder's ×1.45;
  - speeds, the wind, the camera, the HUD wheel and its input;
  - saves (the yaw rate is not saved; it is zeroed at spawn, restore and the dock).

## 3. Before and after

Steady 60 Hz, under engine at cruising speed (`node scripts/steer-probe.mjs <dist>`). **Gain** is the steady yaw rate per
radian of wheel held; **onset** is how far she has turned 0.25 s and 0.5 s after a 30° touch of the wheel; **hard** is
her first second of hard rudder; **drift** is how far she keeps turning after the wheel is let go mid-turn; **swing** is
the seconds to swing 90° from a standstill.

| Vessel | Fit | Gain | Onset 0.25 s | Onset 0.5 s | Hard, 1 s | Drift | Swing 90° |
|---|---|---|---|---|---|---|---|
| Skiff | stock | 0.90 → **0.72** | 16.5° → 13.7° | 32.9° → 25.1° | 65.9° → 63.1° | 0° → 0.6° | 1.60 → 1.62 s |
| Skiff | rudder | 0.90 → **0.72** | 23.9° → 15.8° | 38.6° → 26.3° | 95.5° → 91.6° | 0° → 0.3° | 1.18 → 1.20 s |
| Trimaran | stock | 0.90 → **0.72** | 13.6° → 10.5° | 27.2° → 23.0° | 54.4° → 51.3° | 0° → 0.8° | 1.92 → 1.95 s |
| Trimaran | rudder | 0.90 → **0.72** | 19.7° → 14.3° | 37.5° → 25.4° | 78.9° → 74.4° | 0° → 0.8° | 1.40 → 1.45 s |
| Salt Barge | stock | 0.90 → **0.72** | 12.9° → 9.2° | 25.8° → 21.7° | 51.6° → 47.9° | 0° → 1.0° | 2.02 → 2.07 s |
| Salt Barge | rudder | 0.90 → **0.72** | 18.7° → 13.0° | 37.1° → 24.7° | 74.8° → 69.4° | 0° → 1.5° | 1.48 → 1.53 s |
| Ironwake | stock | 0.90 → **0.72** | 12.2° → 7.7° | 24.4° → 19.9° | 48.7° → 44.2° | 0° → 1.3° | 2.13 → 2.20 s |
| Ironwake | rudder | 0.90 → **0.72** | 17.7° → 11.2° | 35.3° → 23.7° | 70.6° → 64.1° | 0° → 1.9° | 1.55 → 1.62 s |

- **Sensitivity: 20% lower** in every held turn and correction, on every vessel (0.90 → 0.72). A small correction now
  turns her 15–33% less in its first half-second, so the wheel no longer twitches the bow.
- **Maneuverability kept:**
  - Every vessel still reaches her own full turn rate (unchanged). Her first second of hard rudder is 4% (skiff) to
    9% (Ironwake) shorter: that is the spin-up, and it grows with her weight.
  - The Wide-Blade Rudder still adds 45% to it, on every vessel.
  - The order is unchanged: skiff, Trimaran, barge, Ironwake.
- **No sluggishness:** swinging 90° from a standstill takes 0.02–0.07 s longer.
- **No input lag:** she starts turning in the first frame; the spin-up is 0.1–0.2 s.
- **No drift:** letting go stops her within 0.3–1.9°, and then she holds her heading.

`tests/steering.test.ts` holds these properties for every vessel:

- the 80% gain against the old model, with the camera's follow simulated;
- no first-frame snap;
- the turn-rate caps reached and never exceeded, and the rudder's effect;
- pointing from a standstill without overshoot;
- drift under 5°;
- the same turn, and as steady a turn rate, on an uneven phone clock as at a steady 60 Hz.

CI's turn check (`scripts/turn-check.mjs`) runs all four vessels on 60 Hz, 120 Hz and uneven clocks.

## 4. Not measured

How it feels on a real phone. These numbers are the helm's dynamics; your playtest decides whether 20% is the right
amount. The tuning is three numbers, in one place (`src/game/steering.ts`).
