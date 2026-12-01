"""CONCEPT BLOCKOUT, not a game asset: the Salt Brig reforged (MeshCraft run_script).

What she was: a harbour fuel (bunker) barge, with a tug's wheelhouse landed on her stern deck and the tug's aft
control station behind it, where the captain stands today. Her two "masts" are motorway "butterfly" sign structures:
a single column with a truss arm across the top, slewing on a crane's slew ring, so the square-rig silhouette and the
way the sails trim both survive. The upper sails are the motorway signs themselves; the lower ones are billboard
skins hung from a second arm. Plate cut from Rustfang boats patches her bow bulwark.

Frame: HULLS.brig (L 12, half-beam 2.15): metres, y = 0 at the waterline, bow = +Z, +x = port. Masts at z 0.8 and
3.36 as today; the helm wheel at z -4.2. Block level only. See docs/reforged/reopened/.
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
root, m = start("concept_brig")
P = []

hullblk = mat("#30353A", "steel", 0.7, 0.3)      # barge black: the found colour of the hull
boot = mat("#8C3B32", "steel", 0.8, 0.3)         # boot-top red at the waterline
deckc = mat("#8C4B3B", "metal", 0.85, 0.3)       # red-oxide non-slip deck
creamc = mat("#E6DCC2", "steel", 0.6, 0.3)       # tank domes, the house
orange = mat("#D9733A", "plastic", 0.6)          # tug trim, lifebuoys
yellowp = mat("#E5B23A", "steel", 0.6, 0.3)      # pipework and valve wheels
redv = mat("#C2443A", "plastic", 0.6)
glass = mat("#34404A", "plain", 0.9)
galv = mat("#A3AAA6", "metal", 0.5, 0.6)
mgreen = mat("#2F6B4F", "cloth", 0.8)            # motorway sign green
mblue = mat("#2F5E8E", "cloth", 0.8)             # motorway sign blue
white = mat("#ECE7DA", "cloth", 0.8)
bill = mat("#E8DCC0", "cloth", 0.9)
billred = mat("#B84A3A", "cloth", 0.9)
billteal = mat("#4F7F80", "cloth", 0.9)
tyre = mat("#2E3033", "rubber", 0.95)
oxide = mat("#A24B21", "metal", 0.85, 0.3)
buoyred = mat("#C2443A", "steel", 0.7, 0.3)      # Rustfang paint still on the prize plate

L2, HB, DK = 6.0, 2.15, 1.0      # half length, half beam, deck height
# ------------------------------------------------------------------ the barge: a box with a raked bow and a knuckled stern
def hx(z):
    return HB if z < 4.2 else HB - 0.25 * (z - 4.2) / 1.8
hull_out = [(-L2, -0.75), (4.3, -0.75), (L2, 0.5), (L2, DK + 0.05), (-L2, DK + 0.05), (-L2, -0.3)]
for s in (1, -1):
    P.append(panel("side", hullblk, hull_out, lambda u, v, s=s: (s * hx(u), v, u), 0.05))
    P.append(panel("boot", boot, [(-L2, -0.05), (4.4, -0.05), (4.65, 0.12), (-L2, 0.12)], lambda u, v, s=s: (s * (hx(u) + 0.03), v, u), 0.02))
    P.append(box("rubbing_band", galv, (s * (HB + 0.05), DK - 0.15, -0.3), (0.08, 0.12, 2 * L2 - 1.6)))
P.append(sheet("bow_rake", hullblk, lambda u, v: ((2 * v - 1) * (HB - 0.25), -0.75 + (0.5 + 0.75) * u + (DK + 0.05 - 0.5) * max(0, u - 0.999), 4.3 + 1.7 * u), 2, 2))
P.append(box("bow_face", hullblk, (0, (0.5 + DK) / 2 + 0.02, L2), ((HB - 0.25) * 2, DK - 0.45, 0.05)))
P.append(box("transom", hullblk, (0, (DK - 0.3) / 2 - 0.2, -L2), (HB * 2, DK + 0.3, 0.05)))
P.append(box("deck", deckc, (0, DK, 0), (HB * 2, 0.06, 2 * L2)))
# bulwark rail all round, with Rustfang prize plate patching the bow
for s in (1, -1):
    P.append(tube("rail", galv, [(s * (HB - 0.05), DK, -L2 + 0.1), (s * (HB - 0.05), DK + 0.55, -L2 + 0.3), (s * (HB - 0.05), DK + 0.55, 3.6)], 0.03, 5))
    for k, z in enumerate((3.9, 4.6, 5.25)):
        jag = [(z - 0.35, DK), (z + 0.35, DK), (z + 0.35, DK + 0.62), (z + 0.15, DK + 0.75), (z, DK + 0.6), (z - 0.2, DK + 0.8), (z - 0.35, DK + 0.6)]
        P.append(panel("prize_plate", buoyred if k != 1 else oxide, jag, lambda u, v, s=s: (s * (hx(u) - 0.02), v, u), 0.03))
# tug-style tyre fenders all down both sides and across the bow
for s in (1, -1):
    for z in (-4.6, -2.8, -1.0, 0.8, 2.6):
        P.append(ring("tyre", tyre, (s * (HB + 0.14), DK - 0.45, z), 0.32, 0.12, normal=(1, 0, 0)))
        P.append(rod("tyre_chain", galv, (s * (HB + 0.1), DK - 0.15, z), (s * (HB - 0.05), DK + 0.05, z), 0.015))
for x in (-0.9, 0.0, 0.9):
    P.append(ring("bow_tyre", tyre, (x, 0.55, L2 + 0.12), 0.34, 0.13, normal=(0, 0, 1)))

# ------------------------------------------------------------------ the cargo deck: tank domes, the manifold, a hose reel
for z in (-1.4, 0.0 + 1.9, 2.95):
    for x in (-1.1, 1.1):
        P.append(cyl("dome", creamc, (x, DK + 0.15, z), 0.36, 0.3, 10))
        P.append(cyl("dome_lid", galv, (x, DK + 0.33, z), 0.24, 0.06, 10))
P.append(box("manifold", yellowp, (0, DK + 0.45, -0.55), (3.4, 0.14, 0.14)))
for x in (-1.3, -0.45, 0.45, 1.3):
    P.append(rod("riser", yellowp, (x, DK, -0.55), (x, DK + 0.45, -0.55), 0.06))
    P.append(ring("valve", redv if x < 0 else yellowp, (x, DK + 0.72, -0.55), 0.16, 0.025, normal=(0, 1, 0)))
    P.append(rod("stem", galv, (x, DK + 0.45, -0.55), (x, DK + 0.72, -0.55), 0.02))
P.append(cyl("hose_reel", orange, (1.45, DK + 0.6, -1.35), 0.5, 0.55, 12, "x"))
P.append(cyl("hose", tyre, (1.45, DK + 0.6, -1.35), 0.42, 0.5, 12, "x"))

# ------------------------------------------------------------------ the tug's wheelhouse, and the aft control station
HZ0, HZ1 = -3.75, -1.95
P.append(box("deckhouse", creamc, (0, DK + 0.75, (HZ0 + HZ1) / 2), (2.6, 1.5, HZ1 - HZ0)))
P.append(box("house_band", orange, (0, DK + 1.42, (HZ0 + HZ1) / 2), (2.64, 0.16, HZ1 - HZ0 + 0.04)))
WY0, WY1 = DK + 1.5, DK + 2.75
P.append(box("wheelhouse", creamc, (0, (WY0 + WY1) / 2, -3.0), (2.1, WY1 - WY0, 1.5)))
for s in (1, -1):
    P.append(box("wh_win_side", glass, (s * 1.06, WY0 + 0.75, -3.0), (0.02, 0.6, 1.2)))
P.append(box("wh_win_front", glass, (0, WY0 + 0.78, -2.24), (1.85, 0.62, 0.02), rx=-0.18))
P.append(box("wh_win_aft", glass, (0, WY0 + 0.75, -3.76), (1.6, 0.55, 0.02)))
P.append(box("wh_roof", orange, (0, WY1 + 0.04, -3.0), (2.5, 0.08, 1.9)))
P.append(box("searchlight", galv, (0.6, WY1 + 0.25, -2.6), (0.3, 0.3, 0.4)))
P.append(cyl("whistle_mast", galv, (-0.6, WY1 + 0.8, -3.2), 0.05, 1.5, 6))
for s in (1, -1):
    P.append(ring("lifebuoy", orange, (s * 1.31, DK + 0.85, -2.85), 0.25, 0.06, normal=(1, 0, 0)))
# exhaust stack, tug-style, leaning aft
P.append(cyl("stack", hullblk, (-0.75, WY0 + 0.7, -3.55), 0.2, 2.4, 8))
P.append(cyl("stack_band", orange, (-0.75, WY0 + 1.6, -3.55), 0.21, 0.25, 8))
# the aft control station: pedestal, wheel (the helm stays at z -4.2), a canopy of corrugated sheet off the house
P.append(box("pedestal", galv, (0, DK + 0.42, -4.2), (0.35, 0.84, 0.25)))
P.append(ring("helm_wheel", tyre, (0, DK + 0.95, -4.2), 0.45, 0.04, normal=(0, 0, 1)))
P.append(corrugated("canopy", galv, (-1.2, WY0 + 0.05, -3.75), (1, 0, 0), (0, -0.12, -1), 2.4, 1.3))
for s in (1, -1):
    P.append(rod("canopy_post", galv, (s * 1.1, DK, -4.95), (s * 1.1, WY0 - 0.1, -4.95), 0.035))

# ------------------------------------------------------------------ two motorway butterfly sign structures as masts
def butterfly(z, scale, top_mat, top_ghost):
    q = []
    H = 9.0 * scale
    q.append(ring("slew_ring", yellowp, (0, DK + 0.12, z), 0.45, 0.07, normal=(0, 1, 0)))
    q.append(cyl("slew_base", galv, (0, DK + 0.12, z), 0.42, 0.18, 12))
    q.append(cyl("column", galv, (0, DK + H / 2, z), 0.17, H, 10))
    W = 2.5 * scale
    ty = DK + H - 0.35
    # the truss arm: two chords and a zig-zag web
    for y in (ty, ty + 0.55):
        q.append(rod("chord", galv, (-W, y, z), (W, y, z), 0.05))
    for k in range(10):
        x0, x1 = -W + 2 * W * k / 10, -W + 2 * W * (k + 1) / 10
        a, b = (ty, ty + 0.55) if k % 2 == 0 else (ty + 0.55, ty)
        q.append(rod("web", galv, (x0, a, z), (x1, b, z), 0.03))
    q.append(rod("end_post", galv, (-W, ty, z), (-W, ty + 0.55, z), 0.04))
    q.append(rod("end_post", galv, (W, ty, z), (W, ty + 0.55, z), 0.04))
    # the motorway sign: rigid, white-bordered, hung under the arm
    sw, sy0, sy1 = W * 0.92, ty - 2.5 * scale, ty - 0.08
    q.append(panel("msign", white, [(-sw, sy0), (sw, sy0), (sw, sy1), (-sw, sy1)], lambda u, v: (u, v, z + 0.22), 0.03))
    q.append(panel("msign_face", top_mat, [(-sw + 0.1, sy0 + 0.1), (sw - 0.1, sy0 + 0.1), (sw - 0.1, sy1 - 0.1), (-sw + 0.1, sy1 - 0.1)], lambda u, v: (u, v, z + 0.24), 0.01))
    for (u0, v0, u1, v1) in top_ghost:                 # the lettering, faded to bars
        q.append(panel("msign_text", white, [(u0 * sw, sy0 + v0 * (sy1 - sy0)), (u1 * sw, sy0 + v0 * (sy1 - sy0)), (u1 * sw, sy0 + v1 * (sy1 - sy0)), (u0 * sw, sy0 + v1 * (sy1 - sy0))], lambda u, v: (u, v, z + 0.255), 0.005))
    # a second arm, and a billboard skin lashed under it
    by1 = sy0 - 0.35
    by0 = DK + 2.3 * scale
    bw = W * 0.82
    q.append(rod("lower_arm", galv, (-bw - 0.15, by1 + 0.08, z + 0.2), (bw + 0.15, by1 + 0.08, z + 0.2), 0.05))
    q.append(panel("billboard", bill, [(-bw, by0), (bw, by0), (bw, by1), (-bw, by1)], lambda u, v: (u, v, z + 0.26), 0.02))
    q.append(panel("bb_band", billred, [(-bw, by1 - 0.7 * scale), (bw, by1 - 0.7 * scale), (bw, by1), (-bw, by1)], lambda u, v: (u, v, z + 0.28), 0.01))
    q.append(panel("bb_ghost", billteal, [(-bw + 0.4, by0 + 0.5), (0.2, by0 + 0.5), (0.2, by0 + 1.3 * scale), (-bw + 0.4, by0 + 1.3 * scale)], lambda u, v: (u, v, z + 0.28), 0.01))
    for x in (-bw, bw):
        q.append(rod("sheet_line", galv, (x, by0, z + 0.26), (x * 0.6, DK + 0.5, z - 0.4), 0.012))
    return q


P += butterfly(0.8, 1.0, mgreen, [(-0.85, 0.62, 0.3, 0.8), (-0.85, 0.3, 0.55, 0.48), (0.5, 0.55, 0.85, 0.85)])
P += butterfly(3.36, 0.82, mblue, [(-0.8, 0.55, 0.6, 0.78), (-0.8, 0.22, 0.2, 0.42)])

body(P, "concept_brig_mesh")
finish(args["out"], "CONCEPT: Salt Brig as a fuel barge under motorway sign masts", tags=("concept",), nodes=["concept_brig_mesh"])
