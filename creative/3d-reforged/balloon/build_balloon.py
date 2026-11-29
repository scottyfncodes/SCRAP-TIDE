"""Hot Air Balloon, reforged (Phase 2, Batch 2): a patchwork envelope over a water tank (MeshCraft run_script).

The envelope is the signature: twelve gores stitched from whatever would hold hot air, cut into panels across the
gores so the pieces read as pieces. Parachute nylon in orange and white, blue tarp, a pink tarp, sail canvas, and one
big billboard panel on the side the boat sees, its advert faded to a sun, a stripe and a block of colour. Load tapes
of rope run down every seam to the mouth, and the crown ring holds them at the top.

The basket is a 1000 L water tank (an IBC) in its galvanised cage, standing on its pallet: the top cut off at chest
height and a doorway cut in the front with a chain across, so a person can climb in and stand in it. Two gas bottles
and a coil of line inside, rope handholds on the rails, the drain valve still on the front.

The burner is a barbecue ring burner on four uprights from the cage's corners, its regulator and hose down to the
bottles. The winch is a boat-trailer hand winch bolted under the pallet, its strap down to a hook. Stowed, the
envelope is rolled in a tarp and lashed across the top of the cage.

Contracts (src/game/vehicles.ts): origin at the basket floor's centre, +z forward; nodes balloon_basket (static),
balloon_burner (pivot (0, 2.1, 0)), balloon_flame
(pivot (0, 2.22, 0), emissive; the game flickers it by its y scale), balloon_envelope (pivot (0, 2.65, 0)), balloon_winch (pivot
(0, -0.16, 0)), balloon_stowed (pivot (0, 0.95, 0)). The envelope keeps its size: about 6.8 m across, its top at 10 m.
"""
import math, os, sys, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

root, m = start("tb_balloon")
c = palette()
R = random.Random(5)
canvas = mat("#D8CBA8", "cloth", 0.9)
silver = mat("#B9BDB8", "cloth", 0.8)            # a foil blanket
gas_blue = mat("#3D6FA8", "steel", 0.5, 0.32)
gas_red = mat("#B8453A", "steel", 0.5, 0.31)
nylon_or = mat("#D9733A", "cloth", 0.8)
nylon_wh = mat("#EDE6D6", "cloth", 0.8)
tarp = mat("#5A9FBF", "cloth", 0.85)
tarp_pk = mat("#D69A94", "cloth", 0.85)
bb_paper = mat("#E3D7BB", "cloth", 0.85)
bb_red = mat("#B5524A", "cloth", 0.85)
bb_blue = mat("#4E7BA6", "cloth", 0.85)
bb_sun = mat("#D9A43A", "cloth", 0.85)

# ================================================================== the basket: an IBC water tank in its cage
TW, TD, TH = 1.12, 0.94, 1.02         # tank: width (x), depth (z), cut-down height
q = []
# the pallet it stands on
q.append(box("ibc_pallet", c.dark, (0, -0.07, 0), (TW + 0.08, 0.14, TD + 0.08)))
for x in (-0.45, 0.0, 0.45):
    q.append(box("ibc_pallet_slot", c.opening, (x, -0.08, TD / 2 + 0.042), (0.2, 0.08, 0.01)))
# the tank: translucent white walls, open top, a doorway cut in the front
WALL = 0.03
q.append(box("ibc_floor", c.bleach, (0, 0.015, 0), (TW, 0.03, TD)))
q.append(box("ibc_wall_back", c.bleach, (0, TH / 2, -TD / 2 + WALL / 2), (TW, TH, WALL)))
for s in (-1, 1):
    q.append(box("ibc_wall_side", c.bleach, (s * (TW / 2 - WALL / 2), TH / 2, 0), (WALL, TH, TD)))
DOOR = 0.52
for s in (-1, 1):                      # the front, either side of the doorway
    w = (TW - DOOR) / 2
    q.append(box("ibc_wall_front", c.bleach, (s * (DOOR / 2 + w / 2), TH / 2, TD / 2 - WALL / 2), (w, TH, WALL)))
q.append(box("ibc_door_sill", c.bleach, (0, 0.13, TD / 2 - WALL / 2), (DOOR, 0.26, WALL)))
# the inside: years of tank water and weather have stained it grey, and the floor is a scrap of rubber matting, so
# from above the open top reads as an opening, not a lid
inner = mat("#8F8A7D", "plain", 0.95)
I = WALL + 0.004
q.append(box("ibc_mat", c.rubber, (0, 0.034, 0), (TW - 2 * I, 0.008, TD - 2 * I)))
q.append(box("ibc_in_back", inner, (0, TH / 2, -TD / 2 + I), (TW - 2 * I, TH - 0.01, 0.006)))
for s in (-1, 1):
    q.append(box("ibc_in_side", inner, (s * (TW / 2 - I), TH / 2, 0), (0.006, TH - 0.01, TD - 2 * I)))
    w = (TW - DOOR) / 2 - I
    q.append(box("ibc_in_front", inner, (s * (DOOR / 2 + w / 2), TH / 2, TD / 2 - I), (w, TH - 0.01, 0.006)))
# the sawn top, taped: a rim along the cut (four strips; the top itself is open)
q.append(box("ibc_cut_edge", c.galv, (0, TH, -TD / 2 + WALL / 2), (TW + 0.01, 0.012, WALL + 0.01)))
for s in (-1, 1):
    q.append(box("ibc_cut_edge", c.galv, (s * (TW / 2 - WALL / 2), TH, 0), (WALL + 0.01, 0.012, TD + 0.01)))
    q.append(box("ibc_cut_edge", c.galv, (s * (DOOR / 2 + (TW - DOOR) / 4), TH, TD / 2 - WALL / 2), ((TW - DOOR) / 2 + 0.01, 0.012, WALL + 0.01)))
q.append(box("ibc_fill_line", c.liner, (0, 0.6, -TD / 2 + 0.005), (TW - 0.1, 0.02, 0.01)))  # the water line it once held
# the galvanised cage: rails and uprights in a grid round the tank (the doorway left clear)
for y in (0.0, 0.34, 0.68, TH):
    for s in (-1, 1):
        if not (s > 0 and 0.1 < y < TH - 0.01):   # the front rails stop at the doorway (added below)
            q.append(rod("cage_rail_x", c.galv, (-TW / 2 - 0.03, y, s * (TD / 2 + 0.03)), (TW / 2 + 0.03, y, s * (TD / 2 + 0.03)), 0.016, 4))
        q.append(rod("cage_rail_z", c.galv, (s * (TW / 2 + 0.03), y, -TD / 2 - 0.03), (s * (TW / 2 + 0.03), y, TD / 2 + 0.03), 0.016, 4))
for s in (-1, 1):
    for k in range(4):
        z = -TD / 2 - 0.03 + k * (TD + 0.06) / 3
        q.append(rod("cage_up_side", c.galv, (s * (TW / 2 + 0.03), 0, z), (s * (TW / 2 + 0.03), TH, z), 0.014, 4))
    for k in range(4):
        x = -TW / 2 - 0.03 + k * (TW + 0.06) / 3
        q.append(rod("cage_up_back", c.galv, (x, 0, -TD / 2 - 0.03), (x, TH, -TD / 2 - 0.03), 0.014, 4))
    q.append(rod("cage_up_door", c.galv, (s * (DOOR / 2 + 0.02), 0, TD / 2 + 0.03), (s * (DOOR / 2 + 0.02), TH, TD / 2 + 0.03), 0.016, 4))
    q.append(rod("cage_front_rail", c.galv, (s * (DOOR / 2 + 0.02), 0.34, TD / 2 + 0.03), (s * (TW / 2 + 0.03), 0.34, TD / 2 + 0.03), 0.016, 4))
    q.append(rod("cage_front_rail", c.galv, (s * (DOOR / 2 + 0.02), 0.68, TD / 2 + 0.03), (s * (TW / 2 + 0.03), 0.68, TD / 2 + 0.03), 0.016, 4))
for k in range(5):                    # the chain across the doorway
    t = k / 4
    q.append(ring("door_chain", c.galv, (-DOOR / 2 + t * DOOR, 0.72 - 0.06 * math.sin(t * math.pi), TD / 2 + 0.05), 0.04, 0.01, (1, 0, 0) if k % 2 else (0, 1, 0), 6, 3))
# the drain valve, a rope handhold on each side rail, the sandbags (ballast), what is inside
q.append(cyl("ibc_valve", c.grey, (0.38, 0.1, TD / 2 + 0.05), 0.06, 0.08, 8, "z"))
q.append(box("ibc_valve_lever", c.buoy, (0.38, 0.17, TD / 2 + 0.08), (0.12, 0.03, 0.03)))
for s in (-1, 1):
    q.append(ring("handhold", c.rope, (s * (TW / 2 + 0.05), TH - 0.08, 0), 0.1, 0.02, (1, 0, 0), 8, 3, 180, 360))
    q.append(box("sandbag", canvas, (s * (TW / 2 + 0.1), 0.5, -0.25), (0.12, 0.24, 0.16), bevel=0.03))
q.append(lathe("bottle_blue", gas_blue, (-0.36, 0.03, -0.25), (0, 1, 0), [(0, 0.0), (0.0, 0.13), (0.5, 0.13), (0.56, 0.08), (0.6, 0.03), (0.6, 0.0)], 8))
q.append(lathe("bottle_red", gas_red, (-0.08, 0.03, -0.3), (0, 1, 0), [(0, 0.0), (0.0, 0.11), (0.42, 0.11), (0.48, 0.06), (0.52, 0.03), (0.52, 0.0)], 8))
q.append(box("crate_step", c.buoy, (0.3, 0.15, -0.15), (0.36, 0.26, 0.3)))
q.append(ring("line_coil", c.rope, (0.3, 0.32, -0.15), 0.1, 0.03, (0, 1, 0), 8, 3))
# the rigging lands on the cage's four corners: shackles there
for sx in (-1, 1):
    for sz in (-1, 1):
        q.append(ring("rig_shackle", c.iron, (sx * (TW / 2 + 0.03), TH + 0.03, sz * (TD / 2 + 0.03)), 0.035, 0.01, (1, 0, 0), 6, 3))
body(q, "balloon_basket")

# ================================================================== the burner: a barbecue ring burner on four uprights
TOP = 2.1
CORN = [(sx * (TW / 2 + 0.03), TH, sz * (TD / 2 + 0.03)) for sx in (-1, 1) for sz in (-1, 1)]
bq = [box("bn_frame", c.iron, (0, TOP, 0), (0.62, 0.04, 0.62))]
for (x, y, z) in CORN:
    bq.append(rod("bn_upright", c.galv, (x, y, z), (x * 0.5, TOP, z * 0.6), 0.018, 4))
bq.append(ring("bn_ring", c.steel, (0, TOP + 0.08, 0), 0.16, 0.025, (0, 1, 0), 12, 4))
bq.append(cyl("bn_regulator", c.chrome, (0.22, TOP + 0.03, 0.0), 0.04, 0.06, 6))
bq.append(tube("bn_hose", c.rubber, [(0.22, TOP, 0.0), (0.3, 1.6, -0.1), (-0.3, 0.9, -0.28), (-0.36, 0.66, -0.25)], 0.014, 4))
node("balloon_burner", bq, at=(0, TOP, 0))
# the flame is its own node, about its base: the game flickers it by its y scale, and the burner frame must not
# stretch with it
node("balloon_flame", [cyl("bn_flame", c.glow, (0, TOP + 0.32, 0), 0.13, 0.4, 8, r2=0.03)], at=(0, TOP + 0.12, 0))

# ================================================================== the envelope: the patchwork
H0, NV, NG, RR = TOP + 0.55, 12, 12, 3.4
prof = []
for i in range(NV + 1):
    t = i / NV
    y = H0 + t * 7.4
    r = 0.6 + (RR - 0.6) * math.sin(min(1, t * 1.35) * math.pi / 2) if t < 0.74 else RR * math.cos((t - 0.74) / 0.26 * math.pi / 2) ** 0.7 + 0.001
    prof.append((r, y))
# panel layout, by gore so it reads from far off: four gores of a parachute (orange and white, as parachutes are),
# three of blue tarp, three of one billboard (its faded advert in big blocks), two of canvas; then the repairs, pieces
# of other fabric stitched over across the gores
GORE = ["billboard", "billboard", "billboard", nylon_or, nylon_wh, nylon_or, nylon_wh, tarp, tarp, canvas, tarp, canvas]
REPAIRS = {(4, 3): tarp_pk, (5, 3): tarp_pk, (8, 6): silver, (9, 6): silver, (10, 2): nylon_or, (11, 8): tarp_pk, (7, 9): canvas}


def panel_of(g, b):
    """The fabric of gore g, band b (bands 0 = mouth .. NV-1 = crown)."""
    if (g, b) in REPAIRS:
        return REPAIRS[(g, b)]
    if b >= NV - 2:
        return nylon_or if g % 2 else nylon_wh         # the crown: the parachute's own vent panels
    f = GORE[g]
    if f == "billboard":
        # the advert, sun-faded: a red band across, a blue block, a big yellow sun on paper
        if b in (2, 3):
            return bb_red
        if g == 0 and b in (6, 7, 8):
            return bb_blue
        if g in (1, 2) and b in (5, 6, 7):
            return bb_sun
        return bb_paper
    return f


env = []
for g in range(NG):
    a0, a1 = g * math.tau / NG, (g + 1) * math.tau / NG
    for b in range(NV):
        f = panel_of(g, b)
        verts, faces = [], []
        for (r, y), k in ((prof[b], 0), (prof[b + 1], 1)):
            for a in (a0, (a0 + a1) / 2, a1):
                rr = r * (1.035 if a != a0 and a != a1 else 1.0)
                verts.append(g2b(math.sin(a) * rr, y, math.cos(a) * rr))
        faces = [(0, 3, 4, 1), (1, 4, 5, 2)]
        env.append(outward(mesh_obj(f"env_{g}_{b}", verts, faces, f), 0))
# load tapes: rope down every seam, the crown ring, the mouth ring, and lines from the mouth to the cage corners
for g in range(NG):
    a = g * math.tau / NG
    env.append(tube("env_tape", c.rope, [(math.sin(a) * r * 1.004, y, math.cos(a) * r * 1.004) for (r, y) in prof[:-1]], 0.022, 3))
env.append(ring("env_crown", c.iron, (0, prof[-2][1] + 0.1, 0), 0.55, 0.05, (0, 1, 0), 12, 4))
env.append(ring("env_mouth", c.iron, (0, H0, 0), 0.6, 0.04, (0, 1, 0), 16, 4))
# the scoop: a skirt of tarp below the mouth, a stitched-on number patch
env.append(lathe("env_skirt", tarp, (0, H0 - 0.2, 0), (0, 1, 0), [(0, 0.66), (0.2, 0.6)], 12))   # short: the flame shows under it
for (x, _y, z) in CORN:
    env.append(rod("env_line", c.rope, (x * 0.75, H0 - 0.2, z * 0.85), (x, TH + 0.04, z), 0.012, 3))
node("balloon_envelope", env, at=(0, H0, 0))

# ================================================================== the winch: a boat-trailer hand winch under the pallet
w = [box("wn_body", c.galv, (0, -0.22, 0.0), (0.16, 0.14, 0.2))]
w.append(cyl("wn_drum", c.steel, (0, -0.24, 0.0), 0.07, 0.18, 8, "x"))
w.append(cyl("wn_strap_reel", c.cone, (0, -0.24, 0.0), 0.09, 0.08, 8, "x"))
w.append(tube("wn_crank", c.chrome, [(0.11, -0.24, 0.0), (0.13, -0.24, 0.0), (0.13, -0.38, 0.06), (0.2, -0.38, 0.06)], 0.012, 4))
w.append(cyl("wn_knob", c.rubber, (0.21, -0.38, 0.06), 0.02, 0.06, 6, "x"))
w.append(rod("wn_cable", c.steel, (0, -0.3, 0.0), (0, -2.2, 0.0), 0.015, 5))
w.append(box("wn_hook_block", c.cone, (0, -2.28, 0), (0.18, 0.18, 0.1), bevel=0.02))
w.append(ring("wn_hook", c.steel, (0, -2.44, 0), 0.08, 0.02, (1, 0, 0), 8, 4, -40, 220))
node("balloon_winch", w, at=(0, -0.16, 0))

# ================================================================== stowed: rolled in a tarp, lashed across the cage top
s = [lathe("st_roll", tarp, (-0.66, 1.2, 0.0), (1, 0, 0), [(0, 0.0), (0.0, 0.26), (0.04, 0.3), (1.28, 0.3), (1.32, 0.26), (1.32, 0.0)], 12)]
s.append(lathe("st_roll_end", nylon_or, (0.6, 1.2, 0.0), (1, 0, 0), [(0, 0.22), (0.12, 0.2)], 10))
s.append(lathe("st_roll_end", canvas, (-0.72, 1.2, 0.0), (1, 0, 0), [(0, 0.2), (0.08, 0.18)], 10))
for x in (-0.36, 0.0, 0.36):
    s.append(ring("st_lash", c.rope, (x, 1.2, 0.0), 0.31, 0.02, (1, 0, 0), 10, 3))
s.append(box("st_burner", c.iron, (0.2, 1.08, -0.3), (0.3, 0.1, 0.3)))
node("balloon_stowed", s, at=(0, 0.95, 0))

finish(args["out"], "Vehicle: Hot Air Balloon, reforged", tags=("vehicle",), nodes=["balloon_basket"])
