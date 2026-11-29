"""Debris patch (Phase 2, Batch 1): floating wreckage, castaways and caches, for tb_debris_kit.

Contracts (src/world/drowned.ts, src/game/game.ts): origin at the waterline, front +z, about the size of the node it
replaces; the castaway raft and the cache are spotted from 90 m or more, so each keeps a tall bright marker.

  oil_drum       a 200 L steel drum as it left the factory: blue, two rolling hoops, two bungs, a stencilled band and
                 a hazard diamond; the paint chipped to steel at the top rim, rust only at the bottom, where water sits
  debris_patch   what a drowned car park floats off: a polystyrene slab, plastic bottles, a traffic cone on its side,
                 a life ring, a sandal and a scrap of blue tarp
  castaway_raft  an inflatable life raft: two orange tubes, a canopy with its arch and a doorway, reflective tape,
                 a grab line, and a flag on a fishing rod so the rescue can be seen from far off
  cache_crate    a hard-shell equipment case strapped to a body board, its flag on a car aerial
"""
import math, os, sys, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

root, _m = start("tb_debris_patch")
c = palette()
R = random.Random(11)

# ================================================================== oil_drum (stands on its bottom, 0.88 m)
DR = 0.29
q = [lathe("od_body", c.drumblue, (0, 0.0, 0), (0, 1, 0),
           [(0, 0.0), (0.0, DR - 0.01), (0.02, DR + 0.01), (0.04, DR), (0.28, DR), (0.29, DR + 0.018), (0.31, DR + 0.018), (0.32, DR),
            (0.57, DR), (0.58, DR + 0.018), (0.6, DR + 0.018), (0.61, DR), (0.84, DR), (0.86, DR + 0.01), (0.88, DR - 0.01), (0.88, 0.0)], 14)]
q.append(lathe("od_rust_foot", c.rust, (0, 0.0, 0), (0, 1, 0), [(0, DR + 0.012), (0.05, DR + 0.004)], 14))
q.append(lathe("od_chipped_rim", c.steel, (0, 0.85, 0), (0, 1, 0), [(0, DR + 0.012), (0.03, DR + 0.012)], 14, arc=(20, 140)))
q.append(lathe("od_label", c.bleach, (0, 0.38, 0), (0, 1, 0), [(0, DR + 0.004), (0.16, DR + 0.004)], 14, arc=(-60, 60)))
for k in range(3):                                         # the stencilled lines on the label
    q.append(lathe("od_stencil", c.dark, (0, 0.42 + k * 0.035, 0), (0, 1, 0), [(0, DR + 0.007), (0.014, DR + 0.007)], 14, arc=(-45, 30 - k * 15)))
a = math.radians(-100)                                     # a hazard diamond on the other side
dx, dz = math.cos(a) * (DR + 0.006), -math.sin(a) * (DR + 0.006)
q.append(box("od_diamond", c.cone, (dx, 0.47, dz), (0.13, 0.13, 0.01), rz=math.pi / 4, ry=-a + math.pi / 2))
q.append(box("od_diamond_mark", c.bleach, (dx * 1.01, 0.47, dz * 1.01), (0.06, 0.06, 0.012), rz=math.pi / 4, ry=-a + math.pi / 2))
q.append(cyl("od_bung", c.steel, (0.15, 0.885, 0.05), 0.045, 0.02, 8))
q.append(cyl("od_bung_small", c.steel, (-0.16, 0.885, -0.06), 0.025, 0.02, 6))
q.append(lathe("od_lid_seam", c.iron, (0, 0.875, 0), (0, 1, 0), [(0, 0.23), (0.006, 0.23)], 14))
node("oil_drum", q)

# ================================================================== debris_patch (lies flat at the waterline)
q = [box("dp_eps", c.bleach, (-0.6, 0.02, -0.9), (1.1, 0.16, 0.7), ry=0.35, bevel=0.02)]
q.append(box("dp_eps_break", c.bleach, (-1.1, 0.0, -0.4), (0.4, 0.14, 0.35), ry=0.9))
q.append(sheet("dp_tarp", c.pool, lambda u, v: (0.2 + 1.2 * u, 0.02 + 0.04 * math.sin(u * 6 + v * 3), -1.9 + 1.1 * v + 0.2 * u), 4, 3, 0.0))
for (x, z, r, col) in ((0.6, 0.4, 0.4, c.pool), (0.9, -0.1, 1.9, c.bleach), (-0.3, 0.8, 2.6, c.pool), (1.2, 0.9, 0.9, c.bleach)):
    d = (math.cos(r), 0.0, math.sin(r))
    q.append(lathe("dp_bottle", col, (x, 0.04, z), d, [(0, 0.0), (0.0, 0.06), (0.2, 0.06), (0.27, 0.025), (0.31, 0.025), (0.31, 0.0)], 8))
# a traffic cone on its side
CD = (0.8, 0.12, -0.6)
q.append(lathe("dp_cone", c.cone, CD, (-0.9, 0.0, 0.43), [(0, 0.2), (0.16, 0.16)], 8))
q.append(lathe("dp_cone_band", c.bleach, (CD[0] - 0.144, CD[1], CD[2] + 0.069), (-0.9, 0.0, 0.43), [(0, 0.16), (0.12, 0.13)], 8))
q.append(lathe("dp_cone_tip", c.cone, (CD[0] - 0.25, CD[1], CD[2] + 0.12), (-0.9, 0.0, 0.43), [(0, 0.13), (0.3, 0.05), (0.33, 0.0)], 8))
q.append(box("dp_cone_foot", c.rubber, (CD[0] + 0.03, CD[1], CD[2] - 0.015), (0.05, 0.42, 0.42), ry=-0.45))
# a life ring in four quarters, orange and white
for k in range(4):
    q.append(ring("dp_lifering", c.cone if k % 2 == 0 else c.bleach, (-0.5, 0.06, 0.7), 0.3, 0.08, (0, 1, 0), 4, 5, k * 90, k * 90 + 90))
q.append(box("dp_sandal", c.pink, (0.2, 0.04, 1.05), (0.12, 0.03, 0.28), ry=0.8, bevel=0.01))
node("debris_patch", q)

# ================================================================== castaway_raft: an inflatable life raft
RC = (0.0, 0.0, 0.15)
q = [cyl("lr_floor", c.dark, (RC[0], 0.12, RC[2]), 1.0, 0.04, 12)]
for y in (0.24, 0.52):
    q.append(ring("lr_tube", c.cone, (RC[0], y, RC[2]), 0.98, 0.15, (0, 1, 0), 14, 6))
for k in range(14):                                        # the grab line, looped round the outside
    a0 = k * math.tau / 14
    p0 = (RC[0] + 1.14 * math.cos(a0), 0.4, RC[2] + 1.14 * math.sin(a0))
    a1 = (k + 1) * math.tau / 14
    p1 = (RC[0] + 1.14 * math.cos(a1), 0.4, RC[2] + 1.14 * math.sin(a1))
    q.append(rod("lr_grabline", c.rope, p0, ((p0[0] + p1[0]) / 2, 0.32, (p0[2] + p1[2]) / 2), 0.015, 3))
    q.append(rod("lr_grabline", c.rope, ((p0[0] + p1[0]) / 2, 0.32, (p0[2] + p1[2]) / 2), p1, 0.015, 3))
# the canopy: a dome over the back two thirds, held up by an inflated arch, a doorway at the front
q.append(lathe("lr_canopy", c.cone, (RC[0], 0.6, RC[2]), (0, 1, 0), [(0, 0.82), (0.3, 0.74), (0.6, 0.52), (0.82, 0.26), (0.9, 0.0)], 12, arc=(-50, 230)))   # open at the front (+z)
q.append(ring("lr_arch", c.buoy, (RC[0], 0.6, RC[2] + 0.5), 0.66, 0.08, (0, 0, 1), 12, 5, -90, 90))
q.append(panel("lr_door", c.opening, [(-0.3, 0.0), (0.3, 0.0), (0.22, 0.45), (-0.22, 0.45)], lambda x, y: (RC[0] + x, 0.62 + y, RC[2] + 0.2 - 0.1 * y), 0.0))
for k in range(4):                                         # reflective tape on the canopy
    a = math.radians(-20 + k * 60)
    q.append(box("lr_tape", c.bleach, (RC[0] + 0.58 * math.cos(a), 1.12, RC[2] - 0.58 * math.sin(a)), (0.25, 0.06, 0.02), ry=a + math.pi / 2, rx=0.5))
q.append(box("lr_label", c.bleach, (RC[0] + 0.9, 0.4, RC[2] + 0.5), (0.02, 0.12, 0.25), ry=-0.5))
q.append(cyl("lr_rain_catcher", c.dark, (RC[0], 1.52, RC[2]), 0.12, 0.08, 8))
# the flag: a rag on a fishing rod lashed to the arch, high enough to see from far off
q.append(tube("lr_rod", c.dark, [(0.55, 0.6, RC[2] - 0.5), (0.58, 1.6, RC[2] - 0.55), (0.62, 2.45, RC[2] - 0.6)], 0.018, 4, r_end=0.008))
q.append(cyl("lr_reel", c.chrome, (0.6, 0.85, RC[2] - 0.5), 0.05, 0.05, 6, "x"))
q.append(sheet("lr_flag", c.buoy, lambda u, v: (0.62 + 0.55 * u, 2.43 - 0.36 * v - 0.08 * u, RC[2] - 0.6 + 0.05 * math.sin(u * 5)), 3, 1, 0.0))
node("castaway_raft", q)

# ================================================================== cache_crate: a case strapped to a body board
q = [box("cc_board", c.pool, (0.0, 0.02, 0.0), (0.58, 0.06, 1.15), bevel=0.02)]
q.append(box("cc_board_stripe", c.bleach, (0.0, 0.055, 0.0), (0.1, 0.01, 1.12)))
q.append(box("cc_board_nose", c.pool, (0.0, 0.04, 0.6), (0.5, 0.05, 0.08), rx=-0.4))
q.append(box("cc_case", c.olive, (0.0, 0.25, -0.05), (0.52, 0.34, 0.74), bevel=0.03))
q.append(box("cc_case_seam", c.dark, (0.0, 0.33, -0.05), (0.54, 0.02, 0.76)))
for z in (-0.25, 0.15):
    q.append(box("cc_latch", c.cone, (0.27, 0.32, z), (0.03, 0.1, 0.12)))
q.append(box("cc_handle", c.dark, (-0.28, 0.27, -0.05), (0.03, 0.05, 0.28)))
for z in (-0.2, 0.15):                                     # ratchet straps round case and board
    q.append(strap("cc_strap", c.cone, [(-0.3, -0.01, z), (-0.28, 0.44, z), (0.28, 0.44, z), (0.3, -0.01, z)], 0.05, 0.008, across=(0, 0, 1)))
q.append(box("cc_sticker", c.bleach, (0.0, 0.42, -0.25), (0.22, 0.01, 0.14)))
# the flag on a car aerial, screwed into the case
q.append(cyl("cc_aerial_base", c.chrome, (-0.15, 0.44, 0.22), 0.03, 0.04, 6))
q.append(tube("cc_aerial", c.chrome, [(-0.15, 0.44, 0.22), (-0.14, 1.4, 0.2), (-0.12, 2.18, 0.18)], 0.008, 4, r_end=0.004))
q.append(sheet("cc_flag", c.cone, lambda u, v: (-0.12 + 0.5 * u, 2.15 - 0.3 * v - 0.06 * u, 0.18 + 0.04 * math.sin(u * 5)), 3, 1, 0.0))
node("cache_crate", q)

done(args["out"], "Debris patch: steel drum, car-park litter, life raft, equipment case", "debris_kit")
