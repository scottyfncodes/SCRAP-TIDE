"""Sextant patch (Phase 3, Batch 5): the Navigator's Sextant trophy, a new node for tb_fittings_kit.

Until now the sextant item stood on deck as the telephoto lens (trophy_spyglass). This is its own trophy, built
alone so the shipped trophies stay byte for byte as they are (patch_kit.mjs --new).

Contract (src/ship/shipModel.ts trophyGeometry, the same as every trophy):
  trophy_sextant      the fixed parts, kept in their own colours; origin at the plinth's foot, like trophy_spyglass
  trophy_sextant__a   the brass (frame, graduated limb, index arm): the item's first colour
  trophy_sextant__b   the coloured shades: the item's second colour
  It stands on trophy_base (the brake disc, top at y = 0.14) inside the plinth's 0.24 m radius.

What it is: a navigator's brass sextant standing upright in a galvanised cradle, the way one is kept on a chart
table: the 60-degree frame with its two lattice rings, the graduated limb, the index arm with its clamp and
micrometer drum, the index mirror at the pivot, the horizon mirror, the shades, the telescope and the wooden handle
behind. A real one is about 0.3 m across; this one is a little larger, as every trophy is, so it reads on deck.
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

root, _m = start("tb_sextant_patch")
c = palette()
c.wood = mat("#5A3A22", "wood", 0.7)        # the handle: dark varnished hardwood
c.mirror = mat("#B9C6CC", "metal", 0.15, 0.9)

TOP = 0.14                                    # the plinth's top (trophy_base)
P = (0.0, 0.62)                               # the index arm's pivot, top of the frame
R = 0.34                                      # the limb's radius
A0, A1 = 237.0, 303.0                         # the limb's span (degrees about the pivot; 270 is straight down)
Z = 0.0                                       # the frame's plane; its front faces +z
pt = lambda a, r, z=Z: (P[0] + r * math.cos(math.radians(a)), P[1] + r * math.sin(math.radians(a)), z)
xy = lambda u, v: (u, v, Z - 0.006)

# ================================================================== the brass: frame, limb, index arm (__a)
a = []
# the graduated limb: an annular sector cut from plate
outline = arc(P[0], P[1], R + 0.022, A0 - 1.5, A1 + 1.5, 10) + arc(P[0], P[1], R - 0.034, A1 + 1.5, A0 - 1.5, 10)
a.append(plate("sx_limb", c.tint, outline, xy, 0.012))
# the two side bars from the pivot to the limb's ends, and the cross bar
for ang in (A0, A1):
    e = pt(ang, R - 0.03)
    a.append(rod("sx_bar", c.tint, (P[0], P[1], Z), e, 0.012, 5))
l, r = pt(A0, 0.17), pt(A1, 0.17)
a.append(rod("sx_cross", c.tint, l, r, 0.01, 5))
# the lattice rings in the frame (the classic sextant's cast frame)
for f in (0.31, 0.58):
    a.append(ring("sx_lattice", c.tint, pt(270, R * f), 0.045 if f < 0.5 else 0.055, 0.008, (0, 0, 1), 10, 3))
# the index arm, swung a little off zero, with its clamp and micrometer drum on the limb
IA = 279.0
tip = pt(IA, R + 0.012)
a.append(plate("sx_index", c.tint, [(P[0] - 0.012, P[1]), (P[0] + 0.012, P[1]), (tip[0] + 0.016, tip[1]), (tip[0] - 0.016, tip[1])],
               lambda u, v: (u, v, Z + 0.008), 0.01))
cl = pt(IA, R - 0.005, Z + 0.02)
a.append(box("sx_clamp", c.tint, cl, (0.05, 0.035, 0.026)))
a.append(cyl("sx_drum", c.tint, (cl[0] + 0.03, cl[1] - 0.02, Z + 0.03), 0.024, 0.018, 8, axis="z"))
a.append(cyl("sx_pivot", c.tint, (P[0], P[1], Z + 0.012), 0.022, 0.02, 8, axis="z"))
node("trophy_sextant__a", a)

# ================================================================== the shades (__b): coloured glass on hinges
b = []
for k in range(3):   # index shades, between the index mirror and the horizon mirror
    b.append(box("sx_shade_i", c.tint, (-0.045 - 0.006 * k, 0.53 - 0.03 * k, Z + 0.03 + 0.008 * k), (0.045, 0.035, 0.005), rz=0.2 + 0.25 * k))
for k in range(2):   # horizon shades, beside the horizon mirror
    b.append(box("sx_shade_h", c.tint, (-0.15, 0.43 - 0.03 * k, Z + 0.03 + 0.008 * k), (0.035, 0.028, 0.005), rz=-0.3 - 0.3 * k))
node("trophy_sextant__b", b)

# ================================================================== fixed parts, in their own colours
q = []
# graduations on the limb's face
for k in range(7):
    ang = A0 + 3 + (A1 - A0 - 6) * k / 6
    tk = pt(ang, R + 0.004, Z + 0.008)
    q.append(box("sx_tick", c.dark, tk, (0.005, 0.024 if k % 3 == 0 else 0.015, 0.003), rz=-math.radians(ang - 270)))
# the index mirror at the pivot, square to the frame, on the arm
q.append(box("sx_index_frame", c.galv, (P[0], P[1] + 0.035, Z + 0.035), (0.012, 0.085, 0.065)))
q.append(box("sx_index_mirror", c.mirror, (P[0] + 0.007, P[1] + 0.035, Z + 0.035), (0.003, 0.072, 0.052)))
# the horizon mirror on the left bar: half silvered, half clear
hm = (-0.085, 0.47, Z + 0.035)
q.append(box("sx_horizon_frame", c.galv, hm, (0.012, 0.06, 0.055)))
q.append(box("sx_horizon_mirror", c.mirror, (hm[0] + 0.007, hm[1], hm[2] - 0.012), (0.003, 0.05, 0.022)))
q.append(box("sx_horizon_clear", c.lens, (hm[0] + 0.007, hm[1], hm[2] + 0.012), (0.003, 0.05, 0.022)))
# the telescope, level, looking at the horizon mirror from the right bar
q.append(lathe("sx_scope", c.dark, (0.215, 0.47, Z + 0.045), (-1, 0, 0), [(0, 0.016), (0.03, 0.016), (0.035, 0.021), (0.16, 0.021), (0.17, 0.024), (0.19, 0.024)], 8))
q.append(box("sx_scope_ring", c.galv, (0.09, 0.47, Z + 0.025), (0.02, 0.04, 0.03)))
# the handle behind the frame
q.append(rod("sx_handle", c.wood, (0.06, 0.52, Z - 0.065), (0.06, 0.36, Z - 0.065), 0.018, 6))
for y in (0.52, 0.36):
    q.append(rod("sx_handle_post", c.galv, (0.06, y, Z - 0.006), (0.06, y, Z - 0.06), 0.007, 5))
# the cradle: a post from the plinth and a fork that holds the limb
q.append(rod("sx_post", c.galv, (0, TOP, 0), (0, 0.235, 0), 0.016, 6))
for sx in (-1, 1):
    q.append(tube("sx_fork", c.galv, [(0, 0.225, 0), (sx * 0.07, 0.24, 0), (sx * 0.095, 0.285, 0)], 0.008, 5))
    q.append(box("sx_fork_cup", c.rubber, (sx * 0.095, 0.29, 0), (0.02, 0.016, 0.03)))
q.append(cyl("sx_post_foot", c.galv, (0, TOP + 0.008, 0), 0.04, 0.016, 8))
node("trophy_sextant", q)

done(args["out"], "Sextant patch: a navigator's brass sextant in a cradle", "fittings_kit")
