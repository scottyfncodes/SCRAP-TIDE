"""Flotsam patch (Phase 2, Batch 1): what drifts in open water, for tb_flotsam_kit.

Contracts (src/world/drowned.ts, src/game/game.ts): origin at the waterline, front +z, about the size of the node it
replaces (the game scales them 0.85 to 1.25 and bobs them); bell_buoy keeps an emissive lamp, which the game blinks.

  barrel_raft  four blue plastic drums under four pallets (one of them a blue pool pallet), a cool box, a jerry can,
               shaded by a beach umbrella with one broken rib
  bell_buoy    a steel navigation buoy, sun-faded red with its white band and number, the bell hung in its cage, a
               solar lamp and a radar reflector on top
  hull_shard   the stern half of a fibreglass speedboat floating upside down: white hull, blue boot stripe, its
               registration still on the side, the front torn off, and its outboard still on the transom, leg and
               propeller up in the air
  net_tangle   a ghost net with its float line of orange trawl floats, a cool-box lid, a sandal and a bottle caught in it
"""
import math, os, sys, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

root, _m = start("tb_flotsam_patch")
c = palette()
R = random.Random(7)
chep = mat("#3F6FA8", "wood", 0.8)                          # a pool pallet's blue paint


def pallet(x, z, w, d, col, rot=0.0, y=0.12):
    """A pallet: top deck boards across, three bearers below, blocks between (w along x, d along z)."""
    q = []
    n = 5
    for k in range(n):
        zz = z - d / 2 + 0.07 + k * (d - 0.14) / (n - 1)
        q.append(box("pl_board", col, (x, y + 0.11, zz), (w, 0.022, 0.12), ry=rot))
    for k in (-1, 0, 1):
        xx = x + k * (w / 2 - 0.06)
        q.append(box("pl_bearer", col, (xx, y + 0.075, z), (0.1, 0.05, d), ry=rot))
        for kz in (-1, 0, 1):
            q.append(box("pl_block", c.pallet_dk if col is not chep else chep, (xx, y + 0.025, z + kz * (d / 2 - 0.07)), (0.1, 0.05, 0.1), ry=rot))
    return q


# ================================================================== barrel_raft
q = []
for (x, z) in ((-0.62, -0.5), (0.62, -0.5), (-0.62, 0.5), (0.62, 0.5)):
    q.append(lathe("br_drum", c.pool, (x, -0.06, z - 0.45), (0, 0, 1),
                   [(0, 0.0), (0.0, 0.26), (0.03, 0.29), (0.3, 0.29), (0.32, 0.3), (0.58, 0.3), (0.6, 0.29), (0.87, 0.29), (0.9, 0.26), (0.9, 0.0)], 10))
    q.append(cyl("br_bung", c.bleach, (x + 0.12, 0.1, z + 0.45), 0.04, 0.03, 6, "z"))
for i, (x, z) in enumerate(((-0.6, -0.5), (0.6, -0.5), (-0.6, 0.5), (0.6, 0.5))):
    q += pallet(x, z, 1.18, 0.98, chep if i == 1 else c.pallet, y=0.2)
for (x, z) in ((-1.15, 0.0), (1.15, 0.0)):                 # lashings round the drums
    q.append(strap("br_strap", c.web, [(x, 0.33, z - 0.9), (x, 0.1, z - 0.9), (x * 0.6, -0.36, z - 0.9)], 0.04, 0.008, across=(0, 0, 1)))
q.append(box("br_coolbox", c.bleach, (-0.45, 0.6, -0.4), (0.7, 0.42, 0.42), bevel=0.04))
q.append(box("br_coolbox_lid", c.pool, (-0.45, 0.83, -0.4), (0.72, 0.06, 0.44), bevel=0.02))
q.append(box("br_jerry", c.buoy, (0.55, 0.57, 0.55), (0.18, 0.36, 0.3), bevel=0.02, ry=0.4))
q.append(ring("br_rope", c.rope, (0.5, 0.42, -0.55), 0.18, 0.04, (0, 1, 0), 10, 4))
# the umbrella: a pole lashed to a pallet, eight panels, one rib broken so its panel hangs
q.append(rod("br_pole", c.alu, (0.15, 0.4, 0.15), (0.05, 2.12, 0.05), 0.025, 6))
q.append(cyl("br_hub", c.dark, (0.05, 2.1, 0.05), 0.05, 0.08, 6))
for k in range(8):
    a0, a1 = k * 45, k * 45 + 45
    drop = 0.5 if k == 5 else 0.0
    q.append(lathe("br_canopy", c.cone if k % 2 == 0 else c.bleach, (0.05, 2.18, 0.05), (0, -1, 0),
                   [(0, 0.0), (0.0, 0.05), (0.35 + drop, 1.05 - drop * 0.6)], 3, arc=(a0, a1)))
q.append(box("br_umbrella_lash", c.rope, (0.14, 0.55, 0.14), (0.08, 0.15, 0.08)))
node("barrel_raft", q)

# ================================================================== bell_buoy: a steel navigation buoy
q = [lathe("bb_float", c.buoyred, (0, -0.42, 0), (0, 1, 0), [(0, 0.0), (0.0, 0.6), (0.12, 0.86), (0.62, 0.9), (0.72, 0.86), (0.76, 0.0)], 14)]
q.append(lathe("bb_band", c.bleach, (0, 0.05, 0), (0, 1, 0), [(0, 0.905), (0.2, 0.905)], 14))
q.append(lathe("bb_tide", c.algae, (0, -0.1, 0), (0, 1, 0), [(0, 0.903), (0.12, 0.903)], 14))      # weed at the waterline
q.append(box("bb_number", c.dark, (0, 0.15, 0.905), (0.22, 0.12, 0.01)))
q.append(box("bb_number2", c.dark, (0.3, 0.15, 0.86), (0.12, 0.12, 0.01), ry=0.35))
# the cage: three legs of angle up to a ring, a mid ring, the bell inside
legs = [(0.62 * math.cos(a), 0.62 * math.sin(a)) for a in (math.pi / 2, math.pi / 2 + 2.094, math.pi / 2 + 4.189)]
for (x, z) in legs:
    q.append(rod("bb_leg", c.buoyred, (x, 0.34, z), (x * 0.3, 2.25, z * 0.3), 0.04, 5))
q.append(ring("bb_ring", c.buoyred, (0, 2.25, 0), 0.2, 0.03, (0, 1, 0), 10, 4))
q.append(ring("bb_ring_mid", c.buoyred, (0, 1.3, 0), 0.46, 0.025, (0, 1, 0), 12, 4))
q.append(lathe("bb_bell", c.bronze, (0, 1.05, 0), (0, 1, 0), [(0, 0.0), (0.0, 0.2), (0.05, 0.19), (0.18, 0.14), (0.32, 0.1), (0.36, 0.0)], 10))
q.append(rod("bb_bell_hang", c.iron, (0, 1.4, 0), (0, 2.25, 0), 0.02, 4))
for (x, z) in legs:                                        # the tappers that swing in the swell
    q.append(rod("bb_tapper", c.iron, (x * 0.55, 1.3, z * 0.55), (x * 0.4, 1.0, z * 0.4), 0.015, 4))
# on top: a solar lamp (it blinks), its little panel, a radar reflector
q.append(cyl("bb_lamp_base", c.dark, (0, 2.32, 0), 0.1, 0.1, 8))
q.append(box("bb_panel", c.lens, (0.18, 2.36, 0), (0.18, 0.02, 0.18), rz=0.4))
for k in range(3):
    a = k * 1.047
    q.append(box("bb_reflector", c.galv, (0, 2.78, 0), (0.3, 0.3, 0.01), ry=a))
q.append(rod("bb_reflector_post", c.galv, (0, 2.42, 0), (0, 2.62, 0), 0.015, 4))
q.append(cyl("bb_lamp", c.glow, (0, 2.45, 0), 0.07, 0.12, 8))
node("bell_buoy", q)

# ================================================================== hull_shard: half a speedboat, upside down
Z0, Z1 = -1.85, 2.5


def hull(u, v):
    """u 0..1 transom to the torn edge, v -1..1 across: an inverted deep-vee (keel up), chines at the waterline."""
    z = Z0 + (Z1 - Z0) * u
    half = 0.98 - 0.08 * u * u
    x = half * v
    keel = 1.02 - 0.06 * u
    y = 0.04 + (keel - 0.04) * (1 - abs(v)) ** 1.25
    return (x, y, z)


q = [sheet("hs_hull", c.bleach, hull, 8, 8, 0.0)]
for sgn in (-1, 1):                                        # chine flats, the blue boot stripe, a lifting strake
    q.append(sheet("hs_boot", c.roadblue, lambda u, v, s=sgn: (s * (0.99 - 0.08 * u * u), 0.02 + 0.26 * v, Z0 + (Z1 - Z0) * u), 6, 1, 0.0))
    q.append(tube("hs_strake", c.bleach, [hull(u, sgn * 0.55) for u in (0.0, 0.4, 0.8, 0.98)], 0.018, 4))
    q.append(box("hs_reg", c.dark, (sgn * 0.99 * 0.98, 0.32, -0.9), (0.02, 0.12, 0.7)))   # registration letters
q.append(tube("hs_keel_guard", c.galv, [hull(u, 0.0) for u in (0.0, 0.5, 0.97)], 0.025, 4))
q.append(panel("hs_transom", c.bleach, [(-0.98, 0.04), (0.98, 0.04), (0.0, 1.02)], lambda x, y: (x, y, Z0 - 0.01), 0.04))
q.append(box("hs_bracket", c.steel, (0.0, 0.62, Z0 - 0.08), (0.45, 0.2, 0.12)))
# the outboard is still bolted on, upside down: cowl hanging into the water, leg and propeller up in the air
OB = (0.0, 0.62, Z0 - 0.22)
q.append(box("hs_ob_clamp", c.iron, OB, (0.22, 0.2, 0.12)))
q.append(box("hs_ob_cowl", c.bleach, (OB[0], OB[1] - 0.32, OB[2] - 0.2), (0.4, 0.42, 0.55), bevel=0.06))
q.append(box("hs_ob_cowl_band", c.roadred, (OB[0], OB[1] - 0.22, OB[2] - 0.2), (0.405, 0.08, 0.555)))
q.append(box("hs_ob_leg", c.steel, (OB[0], OB[1] + 0.45, OB[2] - 0.08), (0.12, 0.8, 0.18), bevel=0.02))
q.append(box("hs_ob_plate", c.steel, (OB[0], OB[1] + 0.8, OB[2] - 0.1), (0.28, 0.02, 0.32)))
q.append(lathe("hs_ob_gearcase", c.steel, (OB[0], OB[1] + 0.95, OB[2] + 0.12), (0, 0, -1), [(0, 0), (0.05, 0.07), (0.32, 0.07), (0.38, 0.03), (0.39, 0)], 6))
for k in range(3):
    a = k * 2.094
    q.append(box("hs_ob_blade", c.galv, (OB[0] + 0.09 * math.cos(a), OB[1] + 0.95 + 0.09 * math.sin(a), OB[2] - 0.3), (0.06, 0.16, 0.02), rz=a))
q.append(box("hs_drain", c.opening, (0.32, 0.18, Z0 - 0.04), (0.08, 0.06, 0.02)))
# the torn front: jagged fibreglass edges
for k in range(7):
    v = -0.9 + k * 0.3
    p = hull(1.0, v)
    q.append(slab("hs_torn", c.bleach, [(p[0] - 0.14, p[1], Z1 - 0.02), (p[0] + 0.14, p[1], Z1 - 0.02), (p[0] + R.uniform(-0.05, 0.05), p[1] - 0.02, Z1 + R.uniform(0.12, 0.38)), (p[0] - 0.1, p[1], Z1 + 0.05)], 0.03))
for k in range(12):                                        # barnacles and weed along the waterline
    sgn = -1 if k % 2 else 1
    q.append(sphere("hs_barnacle", c.barnacle, (sgn * 0.97, 0.05, R.uniform(-1.6, 2.2)), R.uniform(0.04, 0.07), 6, 3, scale=(0.5, 1, 1)))
q.append(box("hs_weed", c.algae, (0.98, 0.07, 0.6), (0.02, 0.08, 1.4)))
node("hull_shard", q)

# ================================================================== net_tangle: a ghost net and what it caught
def netpt(u, v):
    x = -1.8 + 4.1 * u
    z = -1.8 + 3.45 * v
    return (x, 0.06 * math.sin(u * 7) * math.cos(v * 5), z)


q = [sheet("nt_net", c.net, netpt, 8, 6, 0.0)]
for k in range(0, 9):                                      # the mesh lines, so it reads as net, not a mat
    u = k / 8
    q.append(tube("nt_mesh", c.dark, [netpt(u, v / 4) for v in range(5)], 0.012, 3))
    q.append(tube("nt_mesh", c.dark, [netpt(v / 4, u) for v in range(5)], 0.012, 3))
float_line = [(-1.7, 0.1, 1.5), (-0.6, 0.1, 1.7), (0.6, 0.1, 1.2), (1.6, 0.1, 1.5), (2.3, 0.1, 0.6)]
q.append(tube("nt_float_line", c.rope, fillet(float_line, 0.4, 2), 0.02, 4))
for k in range(8):
    t = k / 7
    i = min(3, int(t * 4))
    f = t * 4 - i
    p = [float_line[i][j] + (float_line[i + 1][j] - float_line[i][j]) * f for j in range(3)]
    q.append(sphere("nt_float", c.cone, (p[0], 0.12, p[2]), 0.11, 8, 5))
q.append(box("nt_lid", c.pool, (-0.7, 0.08, -0.6), (0.72, 0.05, 0.44), ry=0.6, bevel=0.02))
q.append(box("nt_lid_rim", c.bleach, (-0.7, 0.1, -0.6), (0.6, 0.02, 0.32), ry=0.6))
q.append(box("nt_sandal", c.pink, (0.9, 0.09, -0.9), (0.12, 0.03, 0.28), ry=-0.3, bevel=0.01))
q.append(lathe("nt_bottle", c.pool, (1.2, 0.1, 0.1), (0.95, 0.0, 0.3), [(0, 0.0), (0.0, 0.07), (0.22, 0.07), (0.3, 0.03), (0.34, 0.03), (0.34, 0.0)], 8))
q.append(cyl("nt_bottle_cap", c.bleach, (1.52, 0.1, 0.2), 0.035, 0.03, 6, "x"))
node("net_tangle", q)

done(args["out"], "Flotsam patch: pallet raft, steel bell buoy, speedboat half, ghost net", "flotsam_kit")
