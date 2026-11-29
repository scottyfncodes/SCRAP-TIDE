"""Fittings patch (Phase 2, Batch 1): the anchor, the trophy plinth and three trophies, for tb_fittings_kit.

Contracts (src/ship/shipModel.ts):
  anchor            hangs from its ring; origin at the shank's centre, about 0.6 m of shank, chain above
  trophy_base       the plinth every trophy stands on, origin at its foot (trophyGeometry merges it under the piece)
  trophy_<x>        the fixed parts, kept in their own colours; trophy_<x>__a / __b take the item's two colours
                    (items.ts `colors`, applied by tintedPart); all three share the plinth's origin

What they are now:
  anchor     a steel car wheel with four bent rebar flukes welded through its rim: a grapnel, on galvanised chain
  plinth     a brake disc, hub up
  bell       a trawler's bell (the items are a ship's bell and the Gannet's bell) hung from a ring spanner bent into a
             gooseneck, a rope lanyard on the clapper. Bell and clapper take the item's colours
  mask       a hockey goalie's helmet: the moulded shell in the item's first colour, a painted design in its second
             (goalies paint their masks), a wire cage across the face, chin cup and straps, and the end of a taped
             stick it hangs on. The cage and the stick make it sport, not horror
  spyglass   a telephoto camera lens in a cradle: barrel in the first colour, the rubber focus and zoom rings in the
             second, a lens hood and the front glass in their own colours (also used for the sextant item)
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

root, _m = start("tb_fittings_patch")
c = palette()

# ================================================================== anchor: a wheel-rim grapnel
q = [rod("an_shank", c.steel, (0, -0.33, 0), (0, 0.3, 0), 0.04, 6)]
q.append(cyl("an_collar", c.iron, (0, -0.22, 0), 0.06, 0.06, 8))
# the wheel: a steel rim on its side, the spokes of its centre disc, the hub on the shank
RIM = -0.33
q.append(lathe("an_rim", c.galv, (0, RIM - 0.05, 0), (0, 1, 0), [(0, 0.2), (0.0, 0.22), (0.02, 0.2), (0.08, 0.2), (0.1, 0.22), (0.1, 0.2)], 12))
q.append(cyl("an_disc", c.iron, (0, RIM, 0), 0.15, 0.02, 10))
for k in range(5):
    a = k * math.tau / 5 + 0.3
    q.append(cyl("an_lughole", c.opening, (0.09 * math.cos(a), RIM + 0.012, 0.09 * math.sin(a)), 0.02, 0.006, 6))
# four rebar flukes welded through the rim, bent up and out: the grapnel
for k in range(4):
    a = k * math.tau / 4 + math.pi / 4
    ca, sa = math.cos(a), math.sin(a)
    pts = [(0.12 * ca, RIM - 0.02, 0.12 * sa), (0.26 * ca, RIM - 0.04, 0.26 * sa), (0.34 * ca, RIM + 0.06, 0.34 * sa), (0.33 * ca, RIM + 0.2, 0.33 * sa)]
    q.append(tube("an_fluke", c.rust, fillet(pts, 0.05, 2), 0.022, 5, r_end=0.012))
    q.append(box("an_weld", c.iron, (0.21 * ca, RIM - 0.01, 0.21 * sa), (0.05, 0.04, 0.05)))
# shackle and chain at the top
q.append(ring("an_shackle", c.galv, (0, 0.36, 0), 0.06, 0.016, (0, 0, 1), 10, 4))
for k in range(4):
    q.append(ring("an_chain", c.galv, (0, 0.47 + k * 0.085, 0), 0.045, 0.014, (0, 0, 1) if k % 2 else (1, 0, 0), 8, 4))
node("anchor", q)

# ================================================================== trophy plinth: a brake disc
q = [cyl("bd_disc", c.steel, (0, 0.025, 0), 0.24, 0.05, 18)]
q.append(cyl("bd_vent", c.dark, (0, 0.025, 0), 0.242, 0.012, 18))
q.append(cyl("bd_face", c.rust, (0, 0.051, 0), 0.23, 0.004, 18))          # the friction face, rusted (it sat in water)
q.append(cyl("bd_face_clean", c.galv, (0, 0.053, 0), 0.165, 0.004, 16))
q.append(cyl("bd_hat", c.iron, (0, 0.095, 0), 0.13, 0.09, 14))
for k in range(5):
    a = k * math.tau / 5
    q.append(cyl("bd_stud", c.chrome, (0.085 * math.cos(a), 0.15, 0.085 * math.sin(a)), 0.015, 0.03, 6))
q.append(cyl("bd_bore", c.opening, (0, 0.141, 0), 0.04, 0.004, 8))
node("trophy_base", q)
TOP = 0.14

# ================================================================== bell: a trawler's bell on a bent spanner
q = [tube("bl_spanner", c.chrome, fillet([(0.17, TOP, 0.0), (0.17, 0.66, 0.0), (0.12, 0.7, 0.0), (0.0, 0.7, 0.0)], 0.06, 2), 0.022, 4, spin=math.pi / 4)]
q.append(ring("bl_spanner_ring", c.chrome, (0.17, TOP + 0.04, 0.0), 0.04, 0.014, (0, 0, 1), 8, 3))
q.append(box("bl_weld", c.iron, (0.17, TOP + 0.01, 0.0), (0.07, 0.03, 0.07)))
q.append(ring("bl_shackle", c.galv, (0, 0.66, 0), 0.035, 0.01, (1, 0, 0), 8, 3))
node("trophy_bell", q)
node("trophy_bell__a", [lathe("bl_bell", c.tint, (0, 0.24, 0), (0, 1, 0),
                              [(0, 0.0), (0.0, 0.2), (0.03, 0.19), (0.12, 0.15), (0.26, 0.12), (0.34, 0.1), (0.37, 0.05), (0.38, 0.0)], 14),
                        cyl("bl_crown", c.tint, (0, 0.63, 0), 0.04, 0.04, 8)])
node("trophy_bell__b", [sphere("bl_clapper", c.tint, (0, 0.27, 0), 0.04, 6, 4), rod("bl_clapper_rod", c.tint, (0, 0.27, 0), (0, 0.5, 0), 0.01, 4),
                        tube("bl_lanyard", c.tint, [(0, 0.25, 0), (0.03, 0.17, 0.02), (0.02, 0.1, 0.05)], 0.012, 4)])

# ================================================================== mask: a goalie's helmet on the end of a stick
MC = (0.0, 0.42, 0.03)
# the stick it hangs on: shaft down behind, taped blade lying on the plinth
q = [tube("gm_shaft", c.pallet, [(0.02, TOP + 0.02, -0.16), (0.0, 0.62, -0.08)], 0.02, 4, spin=math.pi / 4)]
q.append(box("gm_blade", c.pallet, (0.1, TOP + 0.02, -0.17), (0.24, 0.03, 0.06), ry=0.2))
q.append(box("gm_blade_tape", c.rubber, (0.13, TOP + 0.025, -0.165), (0.12, 0.035, 0.065), ry=0.2))
q.append(rod("gm_grip_tape", c.rubber, (0.0, 0.56, -0.09), (0.0, 0.64, -0.07), 0.024, 4))
# the cage across the face, chin cup, straps
for y in (0.33, 0.39, 0.45):
    q.append(tube("gm_cage_h", c.galv, [(-0.12, y, 0.1), (0.0, y, 0.17), (0.12, y, 0.1)], 0.008, 4))
for x in (-0.08, -0.03, 0.03, 0.08):
    q.append(tube("gm_cage_v", c.galv, [(x, 0.3, 0.12 + 0.05 * (1 - abs(x) / 0.12)), (x, 0.48, 0.12 + 0.05 * (1 - abs(x) / 0.12))], 0.008, 4))
q.append(box("gm_chin", c.rubber, (0, 0.28, 0.13), (0.1, 0.05, 0.05), bevel=0.01))
q.append(box("gm_strap", c.rubber, (0, 0.47, -0.08), (0.27, 0.03, 0.02)))
q.append(box("gm_eyes", c.opening, (0, 0.45, 0.125), (0.17, 0.05, 0.012)))
q.append(box("gm_vents", c.opening, (0, 0.56, 0.1), (0.07, 0.012, 0.03)))
node("trophy_mask", q)
# the shell: an open-backed oval face moulding (taller than wide), in the item's first colour
shell = lathe("gm_shell", c.tint, (0, 0.26, 0.0), (0, 1, 0),
              [(0, 0.0), (0.0, 0.1), (0.06, 0.135), (0.16, 0.15), (0.25, 0.14), (0.31, 0.1), (0.34, 0.05), (0.35, 0.0)], 12, arc=(-190, 10))   # the open back faces -z
squash(shell, (0, 0.4, 0.0), 1.0, 1.0, 0.8)
node("trophy_mask__a", [shell] + [box("gm_ear", c.tint, (sx * 0.15, 0.42, -0.02), (0.035, 0.12, 0.1), bevel=0.01) for sx in (-1, 1)])
# its painted design in the second colour: a stripe over the crown and two flashes on the cheeks
node("trophy_mask__b", [box("gm_paint_crown", c.tint, (0, 0.58, 0.04), (0.05, 0.012, 0.14), rx=-0.5),
                        box("gm_paint_cheek", c.tint, (-0.1, 0.36, 0.085), (0.05, 0.1, 0.012), rz=0.4, ry=-0.6),
                        box("gm_paint_cheek", c.tint, (0.1, 0.36, 0.085), (0.05, 0.1, 0.012), rz=-0.4, ry=0.6)])

# ================================================================== spyglass: a telephoto lens in a cradle
AX = (math.cos(0.15), math.sin(0.15), 0.0)                 # lying along x, tipped up a little
O = (-0.2, 0.29, 0.0)
at = lambda t: tuple(O[k] + AX[k] * t for k in range(3))
q = [lathe("tl_mount", c.chrome, at(-0.02), AX, [(0, 0.075), (0.04, 0.08)], 10)]
q.append(lathe("tl_hood", c.dark, at(0.35), AX, [(0, 0.105), (0.11, 0.13)], 10))
q.append(lathe("tl_glass", c.lens, at(0.36), AX, [(0, 0.0), (0.0, 0.095), (0.004, 0.095), (0.004, 0.0)], 10))
q.append(lathe("tl_glint", c.chrome, at(0.366), AX, [(0, 0.0), (0.0, 0.03), (0.002, 0.025), (0.002, 0.0)], 6))
for x in (-0.08, 0.1):                                     # a V-cradle bent from flat bar
    q.append(tube("tl_cradle", c.galv, [(x, TOP, -0.07), (x, 0.2 + x * 0.15, -0.06), (x, 0.2 + x * 0.15, 0.06), (x, TOP, 0.07)], 0.01, 4))
node("trophy_spyglass", q)
node("trophy_spyglass__a", [lathe("tl_barrel", c.tint, at(0.02), AX, [(0, 0.085), (0.1, 0.085), (0.11, 0.1), (0.34, 0.1), (0.35, 0.105)], 10)])
node("trophy_spyglass__b", [lathe("tl_zoom", c.tint, at(0.13), AX, [(0, 0.106), (0.08, 0.106)], 10),
                            lathe("tl_focus", c.tint, at(0.27), AX, [(0, 0.11), (0.05, 0.11)], 10)])

done(args["out"], "Fittings patch: wheel-rim grapnel, brake-disc plinth, bell, goalie mask, telephoto lens", "fittings_kit")
