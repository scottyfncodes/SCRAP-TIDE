"""Coast patch (Phase 2, Batch 1): Driftholm's pier cargo, for tb_coast_kit.

Contracts (src/world/environment.ts): origin at the foot, front +z; barrel about 1.14 wide and 1.33 tall, cargo_crate a
1 m cube. Both are form-shaded in the game (style.ts FORM_SHADED), so they keep simple closed volumes.

  barrel       a blue 220 L plastic drum: moulded ribs, a carrying rim, two screw bungs, a faded label
  cargo_crate  a grey plastic bulk bin on its own moulded feet: ribbed walls, hand holes, a lid, a stencilled number
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

root, _m = start("tb_coast_patch")
c = palette()

# ================================================================== barrel: a 220 L plastic drum
r = 0.53
q = [lathe("pd_body", c.pool, (0, 0, 0), (0, 1, 0),
           [(0, 0.0), (0.0, r - 0.04), (0.04, r), (0.38, r), (0.42, r + 0.03), (0.46, r), (0.84, r), (0.88, r + 0.03), (0.92, r),
            (1.24, r), (1.29, r - 0.03), (1.31, r - 0.02), (1.33, r - 0.06), (1.33, 0.0)], 14)]
q.append(lathe("pd_label", c.bleach, (0, 0.55, 0), (0, 1, 0), [(0, r + 0.004), (0.22, r + 0.004)], 14, arc=(-70, 40)))
q.append(lathe("pd_label_line", c.dark, (0, 0.66, 0), (0, 1, 0), [(0, r + 0.007), (0.03, r + 0.007)], 14, arc=(-60, 20)))
for (x, z, rr) in ((0.28, 0.1, 0.07), (-0.3, -0.05, 0.05)):
    q.append(cyl("pd_bung", c.pool, (x, 1.345, z), rr, 0.03, 8))
    q.append(cyl("pd_bung_cap", c.bleach, (x, 1.365, z), rr * 0.7, 0.02, 8))
q.append(lathe("pd_stain", c.algae, (0, 0, 0), (0, 1, 0), [(0, r + 0.004), (0.08, r + 0.004)], 14))
node("barrel", q)

# ================================================================== cargo_crate: a plastic bulk bin
W = 1.0
q = [box("bb_body", c.grey, (0, 0.55, 0), (W - 0.04, 0.82, W - 0.04), bevel=0.02)]
for s in (-1, 1):                                          # vertical ribs on all four walls
    for k in range(5):
        t = -0.36 + k * 0.18
        q.append(box("bb_rib", c.grey, (t, 0.55, s * (W / 2 - 0.01)), (0.04, 0.78, 0.04)))
        q.append(box("bb_rib", c.grey, (s * (W / 2 - 0.01), 0.55, t), (0.04, 0.78, 0.04)))
    q.append(box("bb_hand", c.opening, (0, 0.82, s * (W / 2 + 0.01)), (0.22, 0.06, 0.02)))
    q.append(box("bb_hand", c.opening, (s * (W / 2 + 0.01), 0.82, 0), (0.02, 0.06, 0.22)))
for x in (-0.38, 0.0, 0.38):                               # its moulded feet (forks go between them)
    q.append(box("bb_foot", c.grey, (x, 0.07, 0), (0.16, 0.14, W - 0.04)))
q.append(box("bb_lid", c.grey, (0, 0.98, 0), (W, 0.05, W), bevel=0.01))
q.append(box("bb_lid_rib", c.grey, (0, 1.0, 0), (W - 0.12, 0.02, 0.06)))
q.append(box("bb_lid_rib", c.grey, (0, 1.0, 0), (0.06, 0.02, W - 0.12)))
q.append(box("bb_stencil", c.bleach, (0.12, 0.6, W / 2 + 0.012), (0.36, 0.14, 0.01)))
q.append(box("bb_stencil_no", c.dark, (0.12, 0.6, W / 2 + 0.016), (0.24, 0.07, 0.01)))
node("cargo_crate", q)

done(args["out"], "Coast patch: plastic drum, bulk bin", "coast_kit")
