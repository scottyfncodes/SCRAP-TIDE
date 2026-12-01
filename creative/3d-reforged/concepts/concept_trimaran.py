"""CONCEPT BLOCKOUT, not a game asset: the Scrap Trimaran reforged (MeshCraft run_script).

What she was: the front two thirds of a school bus, on a welded box-pontoon keel, with two aircraft drop tanks for
floats on highway guardrail akas. The mast is a street-lamp column stepped through the roof hatch (its lamp head is
the masthead light); the sail is the skin of a tall roadside pylon sign, carried above the roof.

Frame: the sloop's (HULLS.sloop): metres, y = 0 at the waterline, bow = +Z, +x = port. The drop tanks sit where the
outrigger floats are today (x = +/-4.375, z = -0.4), and the helm stays aft at z = -4.3. Block level only: shapes,
proportions and found colours, to judge the silhouette. See docs/reforged/reopened/.
"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "3d-sloop", "upgrades"))
sys.path.insert(0, os.path.join(HERE, ".."))
import _sloopkit
from _sloopkit import *
from _forge import *
from engine.procedural.builders import HULLS

_sloopkit.H = HULLS["sloop"]
root, m = start("concept_trimaran")
P = []

yellow = mat("#E2A12C", "steel", 0.6, 0.3)       # school-bus yellow: the found colour over ~70 % of her
black = mat("#2B2E33", "steel", 0.7, 0.3)        # rub rails, bumper, window frames
glass = mat("#34404A", "plain", 0.9)
roofc = mat("#E8E1CF", "steel", 0.6, 0.3)        # the bus's white roof
red = mat("#C2443A", "plastic", 0.6)             # stop arm, warning lamps
amber = mat("#E89A3A", "plastic", 0.6)
steel = mat("#4A4F57", "metal", 0.6, 0.7)        # the pontoon keel
primer = mat("#8C4B3B", "metal", 0.8, 0.3)       # red lead where the keel was welded
alu = mat("#B9BEBD", "metal", 0.4, 0.8)          # drop tanks
galv = mat("#A3AAA6", "metal", 0.5, 0.6)         # guardrail, lamp column
stencil = mat("#C9473A", "plain", 0.7)
cream = mat("#ECE3CC", "cloth", 0.9)             # the sign skin
signred = mat("#B84A3A", "cloth", 0.9)
signblue = mat("#3E6E8E", "cloth", 0.9)
tarp = mat("#5A9FBF", "plastic", 0.7)
vinyl = mat("#7A2A22", "cloth", 0.9)
tyre = mat("#2E3033", "rubber", 0.95)

# ------------------------------------------------------------------ the pontoon keel (welded box, raked bow)
KY0, KY1 = -0.55, 0.28
for z0, z1 in ((-4.9, 3.6),):
    P.append(box("keel", steel, (0, (KY0 + KY1) / 2, (z0 + z1) / 2), (1.7, KY1 - KY0, z1 - z0)))
P.append(panel("keel_bow_l", primer, [(3.6, KY0), (4.9, KY1 - 0.05), (4.9, KY1), (3.6, KY1)], lambda u, v: (0.85, v, u), 0.03))
P.append(panel("keel_bow_r", primer, [(3.6, KY0), (4.9, KY1 - 0.05), (4.9, KY1), (3.6, KY1)], lambda u, v: (-0.85, v, u), 0.03))
P.append(sheet("keel_bow_bottom", primer, lambda u, v: (-0.85 + 1.7 * v, KY0 + (KY1 - 0.05 - KY0) * u, 3.6 + 1.3 * u), 2, 2))
for z in (-3.5, -1.5, 0.5, 2.5):                     # weld seams
    P.append(box("seam", primer, (0, 0.0, z), (1.72, 0.5, 0.04)))

# ------------------------------------------------------------------ the bus
FL, RF = 0.42, 2.78          # floor, roof edge
BW = 1.22                    # half width
ZF, ZW, ZC = 4.85, 3.55, -2.3   # bumper, windscreen, the cut
# body sides and floor
P.append(box("bus_floor", black, (0, FL - 0.04, (ZW + ZC) / 2), (BW * 2, 0.12, ZW - ZC)))
for s in (1, -1):
    x = s * BW
    out = [(ZC, FL), (ZW, FL), (ZW, RF), (ZC, RF)]
    P.append(panel("bus_side", yellow, out, lambda u, v, x=x: (x, v, u), 0.04))
    # windows: a row of dark openings with pillars, the stop arm on the port side
    for k in range(7):
        z0 = ZC + 0.35 + k * 0.82
        if s == -1 and k == 6:
            continue                                   # the door bay, starboard front
        P.append(box("win", glass, (x + s * 0.025, 2.02, z0 + 0.36), (0.02, 0.62, 0.66)))
    for y in (0.72, 1.12, 1.52):                       # black rub rails
        P.append(box("rub", black, (x + s * 0.03, y, (ZW + ZC) / 2), (0.03, 0.07, ZW - ZC)))
    P.append(box("skirt", black, (x + s * 0.02, FL + 0.08, (ZW + ZC) / 2), (0.03, 0.14, ZW - ZC)))
# the folding door, starboard front: the boarding gate
P.append(box("door_frame", black, (-BW - 0.03, 1.45, 3.05), (0.03, 1.95, 0.72)))
for z in (2.88, 3.22):
    P.append(box("door_glass", glass, (-BW - 0.05, 1.55, z), (0.02, 1.55, 0.28)))
# roof: a shallow arc, white
P.append(sheet("roof", roofc, lambda u, v: (BW * (2 * v - 1) * 1.01, RF + 0.2 * math.sin(math.pi * v), ZC + (ZW + 0.02 - ZC) * u), 6, 8))
P.append(box("roof_hatch", glass, (0, RF + 0.22, 0.4), (0.7, 0.06, 0.7)))
# front cap and windscreen
P.append(panel("front_cap", yellow, [(-BW, FL), (BW, FL), (BW, RF), (-BW, RF)], lambda u, v: (u, v, ZW), 0.04))
P.append(box("windscreen", glass, (0, 1.95, ZW + 0.03), (BW * 2 - 0.2, 0.8, 0.02)))
P.append(box("sign_band", black, (0, 2.6, ZW + 0.035), (1.4, 0.18, 0.02)))
for x in (-0.95, -0.65, 0.65, 0.95):
    P.append(cyl("lamp", red if abs(x) > 0.8 else amber, (x, 2.6, ZW + 0.06), 0.09, 0.06, 8, "z"))
# the bonnet (a conventional bus has a nose)
HB = 0.9
P.append(box("bonnet", yellow, (0, 1.05, (ZW + ZF - 0.25) / 2), (1.5, 0.95, ZF - 0.25 - ZW)))
P.append(sheet("bonnet_top", yellow, lambda u, v: (0.75 * (2 * v - 1), 1.52 + 0.08 * math.sin(math.pi * v) - 0.12 * u, ZW + (ZF - 0.25 - ZW) * u), 4, 4))
P.append(box("grille", black, (0, 1.0, ZF - 0.23), (1.1, 0.7, 0.04)))
P.append(box("bumper", black, (0, 0.62, ZF), (2.3, 0.22, 0.14)))
for x in (-0.58, 0.58):
    P.append(cyl("headlamp", roofc, (x, 1.12, ZF - 0.2), 0.1, 0.05, 8, "z"))
# wheel arches along the old axle lines, skirted with black
for z in (ZW + 0.7, -0.9):
    for s in (1, -1):
        P.append(ring("arch", black, (s * (BW + 0.03), FL + 0.05, z), 0.5, 0.05, normal=(1, 0, 0), a0=0, a1=180))
# crossview mirrors on stalks at the front corners
for s in (1, -1):
    P.append(tube("mirror_stalk", black, [(s * 0.8, 1.6, ZF - 0.3), (s * 1.05, 1.9, ZF - 0.05)], 0.02, 5))
    P.append(cyl("mirror", black, (s * 1.08, 1.95, ZF - 0.03), 0.12, 0.05, 8, "z"))
# the stop arm, port side behind the driver's window, swung out
P.append(rod("stop_arm_post", black, (BW + 0.03, 1.75, 2.4), (BW + 0.45, 1.75, 2.4), 0.025))
oct_ = [(0.32 * math.cos(math.radians(22.5 + 45 * k)), 0.32 * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
P.append(panel("stop_arm", red, oct_, lambda u, v: (BW + 0.8 + u, 1.75 + v, 2.4), 0.02))
# the cut: the skin stops, two bare ribs carry on, a tarp hangs where the back was
for z in (ZC - 0.3, ZC - 0.6):
    P.append(tube("rib", black, [(BW, FL, z), (BW, RF, z), (0, RF + 0.2, z), (-BW, RF, z), (-BW, FL, z)], 0.035, 5))
P.append(panel("cut_tarp", tarp, [(-BW, 1.1), (BW, 1.1), (BW, RF), (-BW, RF)], lambda u, v: (u, v, ZC - 0.02), 0.01))

# ------------------------------------------------------------------ the aft deck and helm (helm stays at z -4.3)
P.append(box("aft_deck", galv, (0, KY1 + 0.02, -3.6), (2.3, 0.04, 2.6)))
P.append(box("bus_seat_base", tarp, (-0.33, 0.45, -4.3), (0.45, 0.32, 0.45)))
P.append(box("bus_seat", vinyl, (-0.33, 0.7, -4.3), (0.85, 0.16, 0.42)))
P.append(box("bus_seat_back", vinyl, (-0.33, 1.05, -4.52), (0.85, 0.6, 0.12)))
P.append(rod("tiller", black, (0, 0.7, -4.95), (0, 0.85, -4.0), 0.03))
P.append(panel("rudder", yellow, [(-0.6, 0.6), (0.0, 0.6), (0.0, -0.9), (-0.45, -0.7)], lambda u, v: (0, v, -4.95 + u), 0.03))
for s in (1, -1):
    P.append(tube("rail", galv, [(s * 1.15, KY1, -2.4), (s * 1.15, 0.95, -2.5), (s * 1.15, 0.95, -4.7), (s * 1.15, KY1, -4.8)], 0.025, 5))
for s in (1, -1):
    for z in (-1.0, 1.6):
        P.append(ring("tyre_fender", tyre, (s * (0.88), 0.05, z), 0.26, 0.09, normal=(1, 0, 0)))

# ------------------------------------------------------------------ drop tanks on guardrail akas
TX, TZ, TL, TR = 4.375, -0.4, 6.2, 0.46
for s in (1, -1):
    a = (s * TX, 0.32, TZ - TL / 2)
    prof = [(0, 0), (0.25, 0.14), (0.9, 0.34), (1.8, TR), (3.6, TR), (4.8, 0.36), (5.7, 0.18), (TL, 0)]
    P.append(lathe("drop_tank", alu, a, (0, 0, 1), prof, 14))
    P.append(ring("tank_band", stencil, (s * TX, 0.32, TZ + 1.6), TR + 0.005, 0.03, normal=(0, 0, 1)))
    for k in range(4):                                  # cruciform tail fins
        ang = math.radians(45 + 90 * k)
        dx, dy = math.cos(ang), math.sin(ang)
        P.append(panel("fin", alu, [(0, 0), (0.55, 0), (0.5, 0.42), (0.2, 0.42)],
                       lambda u, v, dx=dx, dy=dy, s=s: (s * TX + dx * (0.16 + v), 0.32 + dy * (0.16 + v), TZ - TL / 2 + 0.35 + u), 0.02))
    P.append(box("pylon", alu, (s * TX, 0.9, TZ), (0.12, 0.3, 1.8)))
    # two highway guardrails across, W-beam on I-beam posts, landing on the keel under the bus floor
    for z in (-1.78, 0.98):
        for yy, d in ((0.9, 0.0), (1.0, 0.04), (1.1, 0.0)):   # the W-beam's three folds
            P.append(box("guardrail", galv, (s * (TX + 0.6) / 2 + s * 0.3, yy, z + d), (TX - 0.3, 0.1, 0.05)))
        P.append(box("gr_post", galv, (s * (BW + 0.25), 0.55, z), (0.12, 0.8, 0.1)))
        P.append(box("gr_post", galv, (s * (TX - 0.2), 0.95, z), (0.12, 0.5, 0.1)))
        P.append(box("gr_reflector", amber, (s * (TX - 0.9), 1.02, z + 0.04), (0.08, 0.05, 0.01)))

# ------------------------------------------------------------------ the rig: a street-lamp column and a pylon-sign skin
MZ = 0.4
P.append(cyl("lamp_column", galv, (0, (FL + 8.9) / 2, MZ), 0.11, 8.9 - FL, 8, r2=0.07))
P.append(tube("lamp_arm", galv, [(0, 8.75, MZ), (0, 9.05, MZ + 0.3), (0, 9.05, MZ + 1.05)], 0.05, 6))
P.append(box("lamp_head", galv, (0, 9.0, MZ + 1.2), (0.32, 0.12, 0.6)))
P.append(box("lamp_lens", amber, (0, 8.93, MZ + 1.2), (0.26, 0.02, 0.5)))
# the sign skin: tall, in a welded tube frame, pivoting on the column above the roof
SY0, SY1, SZ0, SZ1 = 3.55, 8.4, MZ - 2.6, MZ + 0.05
P.append(panel("sign", cream, [(SZ0, SY0), (SZ1, SY0), (SZ1, SY1), (SZ0, SY1)], lambda u, v: (0.04, v, u), 0.02))
P.append(panel("sign_band", signred, [(SZ0, SY1 - 1.2), (SZ1, SY1 - 1.2), (SZ1, SY1), (SZ0, SY1)], lambda u, v: (0.055, v, u), 0.01))
P.append(panel("sign_arrow", signred, [(SZ0 + 0.4, 5.0), (SZ0 + 1.5, 5.0), (SZ0 + 1.5, 4.6), (SZ0 + 2.2, 5.3), (SZ0 + 1.5, 6.0), (SZ0 + 1.5, 5.6), (SZ0 + 0.4, 5.6)], lambda u, v: (0.055, v, u), 0.01))
P.append(panel("sign_patch", signblue, [(SZ0 + 0.3, 3.9), (SZ0 + 1.1, 3.9), (SZ0 + 1.1, 4.5), (SZ0 + 0.3, 4.5)], lambda u, v: (0.06, v, u), 0.01))
P.append(tube("sign_frame", galv, [(0, SY0, SZ1), (0, SY0, SZ0), (0, SY1, SZ0), (0, SY1, SZ1), (0, SY0, SZ1)], 0.04, 6))
for y in (SY0 + 0.1, SY1 - 0.1):
    P.append(ring("parrel", galv, (0, y, MZ), 0.15, 0.025, normal=(0, 1, 0)))

body(P, "concept_trimaran_mesh")
finish(args["out"], "CONCEPT: Scrap Trimaran as a school bus on a pontoon keel", tags=("concept",), nodes=["concept_trimaran_mesh"])
