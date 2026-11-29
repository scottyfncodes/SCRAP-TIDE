# Known issues

Problems seen and understood but not yet fixed, each kept out of the work it turned up in.

## World chart: a pinch can zoom less than the fingers moved (intermittent)

**Seen.** CI on PR #90 (`checks`, run 46223096415, first attempt): the end-to-end step "pinch-to-zoom: two fingers
zoom the world chart about their midpoint (40 → 160 px = 4×)" got 3.145× instead of 4×. The re-run of the same commit
passed, and main had passed the same check. PR #90 did not touch the map.

**Cause (from reading the code, not yet reproduced on a device).** `src/ui/mapView.ts` zooms incrementally: on every
`pointermove` it multiplies the zoom by the ratio of the fingers' current spread to their spread at the previous
move (`this.pinch = now` each time). The product only reaches the full ratio if every move is applied. A move lost on
a loaded main thread, or a pointer whose final move arrives after the other finger's `pointerup` (it then falls into
the one-finger pan branch), leaves the zoom short of where the fingers ended.

**Who it can affect.** Players on a slow phone pinching the chart quickly: the chart may stop short of the zoom the
pinch implied. It is never stuck or wrong in direction, and a second pinch corrects it.

**Proposed fix (small, separate PR).** Zoom from the gesture's start instead of step by step: record the spread,
midpoint and view at the moment the second finger lands, and on every move set
`zoom = startZoom × spread / startSpread` about the start midpoint (then follow the midpoint for the pan). Dropped
intermediate moves then cost nothing, and the final position always gives the right zoom.
