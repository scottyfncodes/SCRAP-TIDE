"""Finds patch (Phase 2, Batch 1): the three dig-up containers and the message in a bottle, for tb_finds_kit.

Contracts (src/game/fx.ts chestMesh): s = 1 / 1.1 / 1.5 for small / sea / grand. The body's origin is its ground
centre, front +z, about 1.4s wide, 0.9s deep and 0.8s tall to the lid line. The lid's origin is its hinge at the back
top edge, (0, 0.8s, -0.45s) in the body's frame; the game opens it with lid.rotation.x = -1.9. Inside, a layer of
Sun Gold says "find" when the lid lifts (gold is the colour of interactive things).

Silhouettes, so the three read apart at phone scale:
  small  a red cantilever toolbox: a narrow hip-roofed lid with a long carry handle standing up on it
  sea    a white marine cool box: low, rounded, a blue lid, rope handles sticking out at both ends
  grand  a small floor safe: a dark green block on a broken slab of shop floor, a dial on top, chained to a breeze block
msg_bottle: the letter in the bottle (its glass, msg_bottle_glass, is unchanged): a page torn from a road atlas,
rolled tight with a twist tie, and a blue screw cap where the cork was.
"""
import math, os, sys, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

root, _m = start("tb_finds_patch")
c = palette()
R = random.Random(41)


def lid_frame(s):
    """The hinge in the body's frame (lid parts are built in the body's frame, then the node origin is the hinge)."""
    return (0.0, 0.8 * s, -0.45 * s)


def loot(s, w, d, y):
    """What the light catches when the lid lifts: small gold and amber salvage on a tray."""
    q = [box("loot_bed", c.gold, (0, y, 0), (w, 0.04 * s, d))]
    for k in range(9):
        x, z = R.uniform(-0.42, 0.42) * w, R.uniform(-0.38, 0.38) * d
        if k % 3 == 0:
            q.append(cyl("loot_cell", c.amber, (x, y + 0.06 * s, z), 0.04 * s, 0.12 * s, 6, "z" if k % 2 else "x"))
        elif k % 3 == 1:
            q.append(box("loot_box", c.gold, (x, y + 0.04 * s, z), (0.1 * s, 0.05 * s, 0.07 * s), ry=R.uniform(0, 3)))
        else:
            q.append(cyl("loot_coil", c.gold, (x, y + 0.03 * s, z), 0.05 * s, 0.03 * s, 8))
    return q


# ================================================================== small: a red cantilever toolbox (s = 1)
s = 1.0
W, D, H = 1.36, 0.84, 0.8
q = [box("tb_body", c.toolred, (0, H / 2 + 0.03, 0), (W, H - 0.06, D), bevel=0.02)]
q.append(box("tb_plinth", c.dark, (0, 0.03, 0), (W + 0.02, 0.06, D + 0.02)))
for x in (-0.55, 0.55):                                    # rubber feet
    for z in (-0.32, 0.32):
        q.append(box("tb_foot", c.rubber, (x, 0.015, z), (0.1, 0.03, 0.1)))
for x in (-0.42, 0.42):                                    # the two drawer-latches on the front
    q.append(box("tb_latch", c.chrome, (x, H - 0.1, D / 2 + 0.01), (0.12, 0.14, 0.03), bevel=0.01))
    q.append(box("tb_latch_tab", c.dark, (x, H - 0.17, D / 2 + 0.03), (0.08, 0.05, 0.03)))
q.append(box("tb_drawer", c.toolred, (0, 0.32, D / 2 + 0.006), (W - 0.2, 0.18, 0.02)))     # a drawer front below
q.append(box("tb_drawer_pull", c.chrome, (0, 0.34, D / 2 + 0.025), (0.4, 0.03, 0.02)))
q.append(box("tb_sticker", c.bleach, (0.36, 0.55, D / 2 + 0.008), (0.3, 0.12, 0.01)))     # maker's sticker
q.append(box("tb_sticker_band", c.roadblue, (0.36, 0.55, D / 2 + 0.012), (0.3, 0.03, 0.01)))
q.append(box("tb_dent_rust", c.rust, (-0.6, 0.08, D / 2 + 0.006), (0.16, 0.1, 0.012)))   # a chipped, wet corner
q.append(box("tb_tape", c.dark, (-0.62, 0.5, 0), (0.02, 0.07, D + 0.02)))               # one repair: tape round a split seam
q.append(box("tb_tray", c.steel, (0, H - 0.03, 0), (W - 0.12, 0.06, D - 0.12)))
q += loot(s, W - 0.2, D - 0.2, H + 0.01)
node("chest_small_body", q)
hx, hy, hz = lid_frame(s)
# hip-roofed lid: a trapezoid section along x, hinged at the back edge
LH = 0.22
lq = []
lq.append(sheet("tb_lid_top", c.toolred, lambda u, v: ((u - 0.5) * (W - 0.16), hy + LH, -D / 2 + 0.12 + v * (D - 0.24)), 1, 1, 0.0))
lq.append(sheet("tb_lid_front", c.toolred, lambda u, v: ((u - 0.5) * (W - 0.16 * v), hy + LH * v, D / 2 - 0.12 * v), 1, 1, 0.0))
lq.append(sheet("tb_lid_back", c.toolred, lambda u, v: ((0.5 - u) * (W - 0.16 * v), hy + LH * v, -D / 2 + 0.12 * v), 1, 1, 0.0))
for sx in (-1, 1):
    lq.append(panel("tb_lid_end", c.toolred, [(-D / 2, 0), (D / 2, 0), (D / 2 - 0.12, LH), (-D / 2 + 0.12, LH)],
                    lambda z, y, sx=sx: (sx * (W / 2 - 0.08 * y / LH), hy + y, z), 0.0))
lq.append(box("tb_lid_lip", c.dark, (0, hy + 0.012, 0), (W + 0.02, 0.025, D + 0.02)))
# the carry handle: a chrome bar on two posts, black grip, standing proud so the silhouette says "toolbox"
for x in (-0.3, 0.3):
    lq.append(box("tb_handle_post", c.chrome, (x, hy + LH + 0.07, 0), (0.05, 0.14, 0.06)))
lq.append(rod("tb_handle_bar", c.chrome, (-0.33, hy + LH + 0.15, 0), (0.33, hy + LH + 0.15, 0), 0.025, 6))
lq.append(rod("tb_handle_grip", c.rubber, (-0.2, hy + LH + 0.15, 0), (0.2, hy + LH + 0.15, 0), 0.035, 6))
lq.append(box("tb_hasp", c.chrome, (0, hy + 0.05, D / 2 + 0.015), (0.1, 0.09, 0.02)))
node("chest_small_lid", lq, at=(hx, hy, hz))

# ================================================================== sea: a white marine cool box (s = 1.1)
s = 1.1
W, D, H = 1.5, 0.92, 0.84
q = [box("cb_body", c.bleach, (0, H / 2, 0), (W, H, D), bevel=0.07)]
q.append(box("cb_stripe", c.pool, (0, 0.18, 0), (W + 0.012, 0.05, D + 0.012)))         # the moulded colour band
q.append(box("cb_badge", c.pool, (-0.42, 0.55, D / 2 + 0.005), (0.3, 0.1, 0.01)))
q.append(cyl("cb_drain", c.dark, (0.6, 0.1, D / 2 + 0.01), 0.04, 0.03, 8, "z"))
for sx in (-1, 1):                                         # rope handles through moulded lugs at both ends: they stick out
    q.append(box("cb_lug", c.bleach, (sx * (W / 2 + 0.03), 0.62, 0), (0.08, 0.1, 0.36), bevel=0.02))
    q.append(ring("cb_rope", c.rope, (sx * (W / 2 + 0.11), 0.56, 0), 0.15, 0.025, (1, 0, 0), 10, 4, 180, 360))
q.append(box("cb_liner", c.liner, (0, H - 0.04, 0), (W - 0.16, 0.05, D - 0.16)))
q += loot(s, W - 0.3, D - 0.3, H - 0.01)
# kept by the sea: barnacles low on the front, a strand of weed
for k in range(10):
    x = R.uniform(-0.65, 0.65)
    q.append(sphere("cb_barnacle", c.barnacle, (x, R.uniform(0.04, 0.28), D / 2 + 0.01), R.uniform(0.03, 0.05), 6, 3, scale=(1, 1, 0.5)))
q.append(box("cb_weed", c.algae, (0.3, 0.3, D / 2 + 0.015), (0.05, 0.42, 0.01), rz=0.25))
node("chest_sea_body", q)
hx, hy, hz = 0.0, 0.8 * s, -0.45 * s
# its lid: flat, a raised rim, a slight dome, two black rubber T-latches hanging down the front
lq = [box("cb_lid", c.pool, (0, hy + 0.06, 0.0), (W + 0.02, 0.12, D + 0.02), bevel=0.05)]
lq.append(box("cb_lid_dome", c.pool, (0, hy + 0.13, 0.0), (W - 0.24, 0.04, D - 0.24), bevel=0.02))
lq.append(box("cb_lid_ruler", c.bleach, (0.1, hy + 0.156, 0.18), (0.9, 0.008, 0.06)))     # a fish ruler moulded in the lid
for x in (-0.48, 0.48):
    lq.append(box("cb_latch", c.rubber, (x, hy - 0.02, D / 2 + 0.03), (0.09, 0.2, 0.025)))
    lq.append(box("cb_latch_t", c.rubber, (x, hy + 0.08, D / 2 + 0.03), (0.16, 0.04, 0.03)))
for k in range(5):
    lq.append(sphere("cb_barnacle", c.barnacle, (R.uniform(-0.6, 0.6), hy + 0.16, R.uniform(-0.3, 0.3)), 0.035, 6, 3, scale=(1, 0.5, 1)))
node("chest_sea_lid", lq, at=(hx, hy, hz))

# ================================================================== grand: a floor safe, cut out of a shop floor (s = 1.5)
s = 1.5
W, D, H = 1.9, 1.35, 1.2
q = []
# the slab of floor it was cut out with: broken concrete, a few floor tiles still on, rebar ends
slab_pts = [(-1.25, -0.9), (-0.6, -1.02), (0.4, -0.95), (1.22, -0.82), (1.3, 0.1), (1.15, 0.95), (0.2, 1.02), (-0.9, 0.92), (-1.3, 0.2)]
q.append(panel("fs_slab", c.concrete, slab_pts, lambda x, z: (x, 0.18, z), 0.18))
for (x, z, col) in ((-0.9, 0.62, c.tile), (-0.55, 0.62, c.tile2), (0.7, 0.7, c.tile), (1.0, 0.4, c.tile2), (-1.0, -0.5, c.tile)):
    q.append(box("fs_tile", col, (x, 0.2, z), (0.32, 0.03, 0.32)))
for (x, z, dx) in ((1.25, 0.3, 0.2), (-1.28, -0.2, -0.22), (0.3, -1.0, 0.0)):
    q.append(rod("fs_rebar", c.rust, (x, 0.12, z), (x + dx, 0.2, z + (0.2 if dx == 0 else 0)), 0.014, 4))
q.append(box("fs_body", c.safe, (0, 0.2 + (H - 0.2) / 2, 0), (W, H - 0.2, D), bevel=0.03))
for y in (0.32, H - 0.06):                                 # gold pinstripes, as old safes have
    q.append(box("fs_pin", c.safe_gold, (0, y, D / 2 + 0.006), (W - 0.2, 0.02, 0.01)))
q.append(box("fs_maker", c.safe_gold, (0, 0.7, D / 2 + 0.006), (0.6, 0.1, 0.01)))        # the maker's name, faded gold
for sx in (-1, 1):
    q.append(box("fs_plinth_bolt", c.iron, (sx * 0.8, 0.24, D / 2 + 0.02), (0.08, 0.06, 0.04)))
# chained to a breeze block, so nobody floated off with it
BB = (1.25, 0.37, 0.3)
q.append(box("fs_block", c.concrete, BB, (0.56, 0.38, 0.28)))
for dz in (-0.05, 0.05):
    q.append(box("fs_block_hole", c.opening, (BB[0] + dz * 2.4, BB[1] + 0.191, BB[2]), (0.18, 0.01, 0.16)))
pts = [(W / 2 + 0.02, 0.95, 0.35), (W / 2 + 0.12, 0.75, 0.33), (BB[0], 0.56, 0.3)]
for i in range(9):
    t = i / 8
    p = [pts[0][k] + (pts[2][k] - pts[0][k]) * t for k in range(3)]
    p[1] += 0.08 * math.sin(t * math.pi)
    q.append(ring("fs_chain", c.galv, tuple(p), 0.07, 0.02, (1, 0, 0) if i % 2 else (0, 1, 0), 8, 4))
q.append(box("fs_padlock", c.chrome, (W / 2 + 0.05, 0.95, 0.35), (0.1, 0.15, 0.07)))
q.append(box("fs_inner", c.dark, (0, H - 0.02, 0), (W - 0.2, 0.04, D - 0.2)))
q += loot(s, W - 0.35, D - 0.35, H)
node("chest_grand_body", q)
hx, hy, hz = 0.0, 0.8 * s, -0.45 * s
# its top door, hinged at the back: a thick plate with a combination dial and a T-handle
lq = [box("fs_door", c.safe, (0, hy + 0.06, 0), (W - 0.04, 0.12, D - 0.04), bevel=0.02)]
lq.append(box("fs_door_pin", c.safe_gold, (0, hy + 0.122, 0), (W - 0.3, 0.006, D - 0.3)))
lq.append(box("fs_door_inset", c.safe, (0, hy + 0.125, 0), (W - 0.36, 0.01, D - 0.36)))
DX = (-0.35, hy + 0.15, 0.25)
lq.append(cyl("fs_dial_ring", c.chrome, DX, 0.16, 0.03, 16))
lq.append(cyl("fs_dial", c.rubber, (DX[0], DX[1] + 0.03, DX[2]), 0.12, 0.04, 14))
lq.append(box("fs_dial_mark", c.chrome, (DX[0], DX[1] + 0.055, DX[2] + 0.1), (0.02, 0.01, 0.04)))
HX = (0.4, hy + 0.13, 0.25)
lq.append(cyl("fs_handle_hub", c.chrome, HX, 0.06, 0.06, 8))
lq.append(rod("fs_handle", c.chrome, (HX[0] - 0.2, HX[1] + 0.06, HX[2]), (HX[0] + 0.2, HX[1] + 0.06, HX[2]), 0.03, 6))
for x in (-0.7, 0.7):
    lq.append(cyl("fs_hinge", c.iron, (x, hy + 0.04, -D / 2 + 0.02), 0.04, 0.2, 8, "x"))
node("chest_grand_lid", lq, at=(hx, hy, hz))

# ================================================================== the message in the bottle
# the bottle lies along (sin a, cos a, 0) from (0, 0.2, 0), a = pi / 2.2 (msg_bottle_glass, unchanged)
a = math.pi / 2.2
AX = (math.sin(a), math.cos(a), 0.0)
P0 = (0.0, 0.2, 0.0)
along = lambda t: tuple(P0[k] + AX[k] * t for k in range(3))
q = [lathe("letter", c.paper, along(-0.26), AX, [(0, 0.0), (0.0, 0.11), (0.52, 0.11), (0.52, 0.0)], 8)]
# the road atlas page: a motorway in blue and an A-road in red printed round the roll
q.append(lathe("letter_road", c.roadblue, along(-0.12), AX, [(0, 0.115), (0.05, 0.115)], 8))
q.append(lathe("letter_road", c.roadred, along(0.06), AX, [(0, 0.115), (0.035, 0.115)], 8))
q.append(lathe("letter_road", c.roadblue, along(0.16), AX, [(0, 0.115), (0.03, 0.115)], 8))
q.append(ring("twist_tie", c.buoy, along(0.0), 0.118, 0.014, AX, 8, 3))   # a twist tie round the roll
q.append(lathe("screw_cap", c.pool, along(0.8), AX, [(0, 0.1), (0.1, 0.1), (0.1, 0.0)], 10))
node("msg_bottle", q)

done(args["out"], "Finds patch: toolbox, cool box, floor safe, a road-atlas message", "finds_kit")
