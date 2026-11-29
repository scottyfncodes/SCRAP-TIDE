"""Patchwork Skiff, reforged (MeshCraft run_script): the starter boat as a post-flood survival machine.

WHAT IT WAS: a small pickup truck, left on the last dry stretch of the harbour road. The roof was cut off for the
mast, the engine and axles sold, and the body bolted across two floats where the wheels used to be:
- port float: a red-oxide road-tanker saddle tank with a nose cone folded from sheet;
- starboard float: three blue plastic drums in a strap cage, with a traffic cone for a nose.
The scaffold poles that carry the floats pass through the wheel arches, on the old axle lines. The bonnet came off a
different truck (sea-glass paint), the port door off a third (dusty teal), and the starboard door is a shipping pallet on
rope hinges. The truck's own seat is bolted to a plastic crate in the bed, at the tiller. The steering wheel stays:
the mainsheet is made off round it.

Frame: the dinghy's (HULLS.dinghy in src/ship/shipModel.ts): metres, y = 0 at the waterline, bow = game +Z, scale 1.
The helm (captain's root at y 0.43, z -1.3; tiller pivot at the stern) is where it always was.

Nodes: `tb_patchwork_skiff_mesh` is the boat as found. Every other node is something the game fits when it is
earned, modelled in place so it belongs to the boat: `skiff_rudder`, `up_*` (one per upgrade), `mount_*` (the welded
seat for a moving kit part), `stage_*` (refit dress). See README.md beside this file.
"""
import math, os, sys, json, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "3d-sloop", "upgrades"))
sys.path.insert(0, os.path.join(HERE, ".."))
import _sloopkit
from _sloopkit import *
from _forge import *
from engine.procedural.builders import HULLS

_sloopkit.H = HULLS["dinghy"]
rnd = random.Random(2077)
root, m = start("tb_patchwork_skiff")

# ------------------------------------------------------------------ layout (game metres)
FLOOR = 0.43                       # cab and bed floor = the old helm height, so the captain sits where they always did
SILL, RAIL, BELT = 0.40, 0.88, 1.02
BW, NW = 0.72, 0.63                # body half-width: cab/bed, nose
Z_NOSE, Z_COWL, Z_CAB, Z_TAIL = 2.04, 1.05, -0.06, -2.02
HEAD = 1.64                        # windscreen header / roll bar
PX, PY, PR = 0.86, 0.06, 0.31      # floats: centreline offset, axis height, radius
AXLE_F, AXLE_R = 1.55, -1.22       # the old axle lines: where the float poles cross
ARCH = 0.36
MAST_Z = 0.75


def half(z):
    return BW if z <= Z_COWL else BW + (NW - BW) * (z - Z_COWL) / (Z_NOSE - Z_COWL)


def shoulder(z):
    t = max(0.0, (z - Z_COWL) / (Z_NOSE - Z_COWL))
    return BELT - 0.02 - 0.13 * t * t


def bonnet_y(x, z):
    w = half(z)
    return shoulder(z) + 0.055 * (1 - min(1.0, abs(x) / w) ** 2)


# ------------------------------------------------------------------ materials (palette roles; names matter in game)
cream = mat("#EAE0C6", "steel", 0.6, 0.3)       # GC_Steel_ddd3bc_m3: chalked work-truck white  <- paint colour 1
trimc = mat("#8E9A97", "steel", 0.6, 0.31)     # GC_Steel_8e9a97_m3: rail caps, bumpers, bands  <- paint colour 2
seaglass = mat("#6FA3A0", "steel", 0.6, 0.3)   # the bonnet off another truck (never repainted)
primer = mat("#4F7F80", "steel", 0.8, 0.3)     # the port door, off a teal truck
tankred = mat("#B25A3C", "metal", 0.75, 0.4)   # the saddle tank
rust = mat("#A24B21", "metal", 0.85, 0.3)
scab = mat("#8A4526", "metal", 0.9, 0.2)       # deep rust at arch lips and sills
galv = mat("#9AA3A0", "metal", 0.5, 0.6)       # scaffold tube, galvanised sheet
steel = mat("#6F7F76", "metal", 0.55, 0.6)     # oxidised bare steel, machinery
iron = mat("#4A4F57", "metal", 0.6, 0.7)
deck = mat("#87908A", "metal", 0.7, 0.4)       # the bed floor
dark = mat("#3E4A52", "plain", 0.8)            # dash, rubber mat, grille
opening = mat("#34404A", "plain", 0.9)
tyre = mat("#2E3033", "rubber", 0.95)
rope = mat("#C9A46B", "cloth", 0.9)
web = mat("#D8C7A0", "cloth", 0.9)             # sun-bleached webbing
honey = mat("#C99A5B", "wood", 0.8)
drift = mat("#9A948A", "wood", 0.9)
vinyl = mat("#7A2A22", "cloth", 0.9)
foam = mat("#E9D8A6", "cloth", 0.95)
copper = mat("#D08A4A", "metal", 0.5, 0.8)
copper2 = mat("#6FA3A0", "metal", 0.6, 0.81)    # verdigris: copper that has been to sea
brass = mat("#A88A4F", "metal", 0.4, 0.8)
cells = mat("#27425C", "plain", 0.3, 0.4)
cells2 = mat("#34506A", "plain", 0.3, 0.41)
lens = mat("#E6E0CC", "plain", 0.3)
# sun-faded plastic accents (docs/art-direction/STYLE-GUIDE.md 5a): small salvage only
pool = mat("#5A9FBF", "plastic", 0.6)
cone = mat("#D9733A", "plastic", 0.6)
buoy = mat("#C2443A", "plastic", 0.6)
pink = mat("#D69A94", "plastic", 0.7)
bleach = mat("#EDE6D6", "plastic", 0.6)
living = mat("#57E05F", "plain", 0.8)          # living green: the tomato plant, and nothing else
glow = m.glow                                  # amber, emissive: joins the game's glow mesh and shines at night

P = []          # the boat as found
N = {}          # named nodes: name -> parts


def node(name):
    return N.setdefault(name, [])


def side_at(s):
    return lambda z, y: (s * half(z), y, z)


# ================================================================== FLOATS
# port: a road tanker's saddle tank, weld seams and all, with a nose cone folded from galvanised sheet
TZ0, TZ1 = -1.88, 1.66
P.append(lathe("tank", tankred, (PX, PY, TZ0), (0, 0, 1), [(0, 0), (0.0, 0.14), (0.05, 0.25), (0.14, PR), (TZ1 - TZ0, PR)], 12))
P.append(lathe("tank_nose", galv, (PX, PY, TZ1 - 0.03), (0, 0, 1), [(0, PR + 0.012), (0.5, 0.07), (0.6, 0.0)], 6, phase=math.pi / 6))
for z in (AXLE_R, 0.15, AXLE_F):                       # saddle clamps under the float poles
    P.append(ring("tank_clamp", galv, (PX, PY, z), PR + 0.008, 0.016, (0, 0, 1), 14, 4))
for z in (-0.55, 0.85):                                # weld seams
    P.append(ring("tank_seam", scab, (PX, PY, z), PR + 0.002, 0.009, (0, 0, 1), 12, 3))
P.append(lathe("tank_band", trimc, (PX, PY, -0.32), (0, 0, 1), [(0, PR + 0.004), (0.24, PR + 0.004)], 12))   # the haulier's colour band
P.append(cyl("tank_filler", steel, (PX + 0.05, PY + PR + 0.03, -0.9), 0.065, 0.09, 8))
P.append(cyl("tank_cap", buoy, (PX + 0.05, PY + PR + 0.085, -0.9), 0.078, 0.03, 8))
# the hazard placard, still riveted to its outer flank
c = math.radians(52)
px, py = PX + (PR + 0.012) * math.sin(c), PY + (PR + 0.012) * math.cos(c)
d = 0.11
P.append(slab("placard", bleach, [(px + d * math.cos(c), py - d * math.sin(c), 0.62), (px, py, 0.62 + d * 1.25), (px - d * math.cos(c), py + d * math.sin(c), 0.62), (px, py, 0.62 - d * 1.25)], 0.01))
P.append(slab("placard_mark", buoy, [(px + 0.5 * d * math.cos(c), py - 0.5 * d * math.sin(c), 0.62), (px, py, 0.62 + d * 0.62), (px - 0.5 * d * math.cos(c), py + 0.5 * d * math.sin(c), 0.62), (px, py, 0.62 - d * 0.62)], 0.016))

# starboard: three plastic drums end to end in a strap cage, and a traffic cone for a nose
DRUM = [(0, 0), (0.0, 0.27), (0.035, PR), (0.25, PR), (0.27, PR + 0.016), (0.31, PR + 0.016), (0.33, PR), (0.53, PR), (0.55, PR + 0.016), (0.59, PR + 0.016), (0.61, PR), (0.825, PR), (0.86, 0.27), (0.86, 0)]
for i, z0 in enumerate((-1.84, -0.94, -0.04)):
    P.append(lathe("drum", pool, (-PX, PY, z0), (0, 0, 1), DRUM, 12))
    P.append(cyl("drum_bung", bleach, (-PX + 0.13, PY + 0.1, z0 + 0.865), 0.035, 0.02, 6, "z"))
    for dz in (0.14, 0.72):                             # ratchet straps
        P.append(ring("drum_strap", web, (-PX, PY, z0 + dz), PR + 0.01, 0.014, (0, 0, 1), 12, 3))
P.append(tube("drum_keeper", galv, [(-PX - 0.25, PY + 0.12, -1.8), (-PX - 0.25, PY + 0.12, 0.8)], 0.024, 6))
P.append(box("cone_foot", cone, (-PX, PY, 0.86), (0.5, 0.5, 0.035), bevel=0.01))
P.append(lathe("cone", cone, (-PX, PY, 0.87), (0, 0, 1), [(0, 0.235), (0.22, 0.19)], 10))
P.append(lathe("cone_band", bleach, (-PX, PY, 1.09), (0, 0, 1), [(0, 0.194), (0.2, 0.15)], 10))
P.append(lathe("cone_tip", cone, (-PX, PY, 1.29), (0, 0, 1), [(0, 0.148), (0.36, 0.066), (0.4, 0.0)], 10))
for a in (45, 135, 225, 315):                          # the cone's foot, lashed back to the first drum
    ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
    P.append(rod("cone_lash", rope, (-PX + 0.22 * ca, PY + 0.22 * sa, 0.88), (-PX + 0.27 * ca, PY + 0.27 * sa, 0.62), 0.011, 4))

# float poles on the old axle lines (they pass through the wheel arches), two more under the floor, frame rails
POLE_Y = PY + PR + 0.03
for z, x1 in ((AXLE_F, 1.1), (AXLE_R, 1.14), (0.15, 1.02), (-1.9, 1.04)):
    P.append(tube("float_pole", galv if z != 0.15 else rust, [(-x1, POLE_Y, z), (x1, POLE_Y, z)], 0.032, 6))
    for s in (-1, 1):
        P.append(cyl("pole_cap", cone if (z, s) == (AXLE_R, 1) else iron, (s * (x1 + 0.01), POLE_Y, z), 0.04, 0.03, 6, "x"))
for s in (-1, 1):
    P.append(box("frame_rail", iron, (s * 0.45, FLOOR - 0.075, -0.05), (0.07, 0.07, 3.9)))
    # struts from the pole ends up into the arches: the load path shows
    P.append(tube("arch_strut", rust, [(s * 1.02, POLE_Y + 0.01, AXLE_F - 0.03), (s * (half(1.3) - 0.03), 0.62, 1.3)], 0.022, 5))
    P.append(tube("arch_strut", galv, [(s * 1.05, POLE_Y + 0.01, AXLE_R + 0.03), (s * (BW - 0.03), 0.62, -0.95)], 0.022, 5))

# ================================================================== BODY
for s in (-1, 1):
    at = side_at(s)
    # front wing, cut round the wheel arch
    wing = [(Z_COWL, SILL), (AXLE_F - ARCH, SILL)] + arc(AXLE_F, SILL, ARCH, 180, 0, 8)[1:] + [(Z_NOSE, SILL + 0.03), (Z_NOSE + 0.02, 0.62)] + [(z, shoulder(z)) for z in (Z_NOSE, 1.8, 1.55, 1.3, Z_COWL)]
    P.append(panel("wing", cream, wing, at, 0.035))
    P.append(tube("arch_lip", cream, [(s * (half(z) + 0.02), y, z) for z, y in arc(AXLE_F, SILL, ARCH + 0.012, 180, 0, 8)], 0.02, 4))
    for a0 in (180, 28):
        P.append(tube("arch_rust", scab, [(s * (half(z) + 0.024), y, z) for z, y in arc(AXLE_F, SILL, ARCH + 0.012, a0, a0 - 28, 2)], 0.024, 4))
    # bed side, cut round the rear arch
    bed = [(Z_CAB - 0.05, SILL), (AXLE_R + ARCH, SILL)] + arc(AXLE_R, SILL, ARCH, 0, 180, 8)[1:] + [(Z_TAIL, SILL), (Z_TAIL, RAIL), (Z_CAB - 0.05, RAIL)]
    P.append(panel("bed_side", cream, bed, at, 0.035))
    P.append(tube("arch_lip", cream, [(s * (BW + 0.02), y, z) for z, y in arc(AXLE_R, SILL, ARCH + 0.012, 0, 180, 8)], 0.02, 4))
    for a0 in (0, 152):
        P.append(tube("arch_rust", scab, [(s * (BW + 0.024), y, z) for z, y in arc(AXLE_R, SILL, ARCH + 0.012, a0, a0 + 28, 2)], 0.024, 4))
    P.append(box("bed_rail", trimc, (s * BW, RAIL + 0.012, (Z_CAB - 0.05 + Z_TAIL) / 2), (0.075, 0.045, Z_CAB - 0.05 - Z_TAIL + 0.03), bevel=0.008))
    P.append(box("bed_rib", cream, (s * (BW + 0.022), 0.7, -0.5), (0.012, 0.05, 0.62)))
    # wheel tubs inside the bed
    P.append(box("wheel_tub", cream, (s * (BW - 0.13), FLOOR + 0.12, AXLE_R), (0.24, 0.24, 0.74), bevel=0.03))
    # what is left of the cab's rear pillar, cut ragged
    P.append(panel("pillar_stub", cream, [(Z_CAB - 0.045, SILL), (Z_CAB + 0.03, SILL), (Z_CAB + 0.03, 1.2), (Z_CAB + 0.005, 1.13), (Z_CAB - 0.02, 1.24), (Z_CAB - 0.045, 1.1)], at, 0.04))
    # rust where water sits: the sills
    P.append(box("sill_rust", scab, (s * (BW + 0.004), SILL + 0.035, -0.47), (0.036, 0.07, 0.72)))

# port door: off another truck
at = side_at(1)
P.append(panel("door", primer, [(Z_CAB + 0.045, SILL + 0.02), (Z_COWL - 0.03, SILL + 0.02), (Z_COWL - 0.03, BELT), (Z_CAB + 0.045, BELT)], lambda z, y: (BW + 0.006, y, z), 0.04))
P.append(box("door_handle", galv, (BW + 0.035, 0.86, 0.12), (0.03, 0.035, 0.14), bevel=0.008))
P.append(box("door_rust", scab, (BW + 0.012, SILL + 0.07, 0.48), (0.04, 0.09, 0.9)))
for y in (0.55, 0.9):
    P.append(box("door_hinge", iron, (BW + 0.03, y, Z_COWL - 0.03), (0.03, 0.07, 0.05)))
# starboard door: gone. A shipping pallet on rope hinges does the job.
for k in range(6):
    z = Z_CAB + 0.11 + k * 0.165
    P.append(box("pallet_slat", honey if k % 3 else drift, (-BW - 0.03, 0.72 + rnd.uniform(-0.012, 0.012), z), (0.022, 0.6, 0.135), rz=0, bevel=0.004))
for y in (0.47, 0.72, 0.97):
    P.append(box("pallet_stringer", drift, (-BW + 0.005, y, 0.47), (0.05, 0.075, 1.0)))
for y in (0.6, 0.9):
    P.append(ring("pallet_hinge", rope, (-BW - 0.01, y, Z_COWL - 0.02), 0.05, 0.014, (0, 1, 0), 8, 4))
P.append(tube("pallet_latch", rope, [(-BW - 0.045, 0.86, Z_CAB + 0.1), (-BW - 0.03, 0.98, Z_CAB - 0.01), (-BW + 0.0, 1.16, Z_CAB - 0.01)], 0.011, 4))

# floor: ribbed bed, rubber mat in the cab, and the firewall
P.append(box("floor", deck, (0, FLOOR - 0.02, (Z_TAIL + Z_COWL) / 2), (2 * BW - 0.03, 0.04, Z_COWL - Z_TAIL)))
for x in (-0.36, -0.12, 0.12, 0.36):
    P.append(box("bed_rib_floor", steel, (x, FLOOR + 0.006, -1.02), (0.05, 0.012, 1.84)))
P.append(box("cab_mat", dark, (0, FLOOR + 0.008, 0.48), (1.3, 0.016, 0.98)))
P.append(box("firewall", dark, (0, (FLOOR + BELT - 0.08) / 2, Z_COWL - 0.02), (2 * BW - 0.06, BELT - 0.08 - FLOOR, 0.03)))
P.append(box("underbelly", iron, (0, SILL - 0.03, 1.5), (2 * NW - 0.1, 0.03, 0.95)))
# The game cuts the sea away inside the hull's footprint (so no water lies in the bed). Between two floats that would
# show the sea floor through the wheel arches and under the nose: this is the shadowed water under her instead.
P.append(panel("bilge_shadow", mat("#123240", "plain", 0.9), [(-1.95, -0.6), (1.2, -0.6), (1.6, -0.32), (1.84, 0.0), (1.6, 0.32), (1.2, 0.6), (-1.95, 0.6)], lambda z, x: (x, 0.0, z), 0.02))

# tailgate, its chains, the step bumper and the rudder gudgeons
P.append(box("tailgate", cream, (0, (SILL + RAIL) / 2, Z_TAIL - 0.02), (2 * BW + 0.02, RAIL - SILL, 0.045), bevel=0.01))
P.append(box("tailgate_inset", trimc, (0, 0.63, Z_TAIL - 0.046), (1.3, 0.3, 0.012)))
P.append(box("tailgate_cap", trimc, (0, RAIL + 0.012, Z_TAIL - 0.02), (2 * BW + 0.05, 0.045, 0.07), bevel=0.008))
for s in (-1, 1):
    P.extend(sag("tailgate_chain", iron, (s * (BW - 0.04), RAIL - 0.02, Z_TAIL + 0.3), (s * (BW - 0.06), RAIL - 0.05, Z_TAIL + 0.01), 0.05, 0.012, n=3, vertices=4)[0])
P.append(box("step_bumper", trimc, (0, SILL - 0.03, Z_TAIL - 0.09), (1.36, 0.08, 0.11), bevel=0.012))
for y in (0.46, 0.82):
    P.append(box("gudgeon", iron, (0, y, Z_TAIL - 0.14), (0.1, 0.035, 0.22)))

# bonnet off another truck, held shut by a ratchet strap; a riveted patch over the rust-through
P.append(sheet("bonnet", seaglass, lambda u, v: ((2 * v - 1) * (half(Z_COWL + u * 1.0) + 0.008), bonnet_y((2 * v - 1) * half(Z_COWL + u * 1.0), Z_COWL + u * 1.0) - (0.07 * max(0.0, u - 0.86) / 0.14 if u > 0.86 else 0.0), Z_COWL + u * (Z_NOSE + 0.035 - Z_COWL)), 6, 6, 0.028))
ZS = 1.74
pts = [(x, bonnet_y(x, ZS) + 0.022, ZS) for x in [-(half(ZS) + 0.012) + i * (2 * half(ZS) + 0.024) / 8 for i in range(9)]]
pts = [(-(half(ZS) + 0.03), 0.6, ZS)] + pts + [((half(ZS) + 0.03), 0.6, ZS)]
P.append(strap("bonnet_strap", cone, pts, 0.055, 0.008, across=(0, 0, 1)))
P.append(box("ratchet", iron, (0.34, bonnet_y(0.34, ZS) + 0.045, ZS), (0.1, 0.04, 0.085), bevel=0.008))
pa = [(-0.5, 1.2), (-0.2, 1.17), (-0.18, 1.46), (-0.52, 1.5)]
P.append(slab("bonnet_patch", rust, [(x, bonnet_y(x, z) + 0.02, z) for x, z in pa], 0.012, up=(0, 1, 0)))
P.extend(bolts("patch_rivet", iron, [(x * 0.94 - 0.02, bonnet_y(x, z) + 0.034, z + (0.02 if z < 1.3 else -0.02)) for x, z in pa], 0.024, (0, 1, 0)))

# nose: grille, one good headlight and one empty socket, bumper, bull bar, the number plate hanging by one bolt
P.append(box("nose", cream, (0, 0.6, Z_NOSE), (2 * NW + 0.02, 0.42, 0.045), bevel=0.012))
P.append(box("grille", opening, (0, 0.63, Z_NOSE + 0.024), (0.6, 0.2, 0.012)))
for k in range(4):
    P.append(box("grille_slat", galv, (0, 0.555 + k * 0.05, Z_NOSE + 0.034), (0.58, 0.016, 0.014)))
for s in (-1, 1):
    P.append(cyl("lamp_bezel", galv, (s * 0.46, 0.64, Z_NOSE + 0.03), 0.1, 0.05, 10, "z"))
P.append(cyl("lamp_lens", lens, (0.46, 0.64, Z_NOSE + 0.05), 0.078, 0.024, 10, "z"))
P.append(cyl("lamp_socket", opening, (-0.46, 0.64, Z_NOSE + 0.05), 0.078, 0.02, 10, "z"))
P.append(tube("lamp_wire", iron, [(-0.46, 0.63, Z_NOSE + 0.06), (-0.44, 0.52, Z_NOSE + 0.1), (-0.47, 0.44, Z_NOSE + 0.07)], 0.009, 4))
P.append(box("bumper", trimc, (0, 0.42, Z_NOSE + 0.085), (2 * NW + 0.16, 0.1, 0.085), bevel=0.015))
P.append(slab("number_plate", bleach, [(-0.36, 0.4, Z_NOSE + 0.132), (-0.06, 0.345, Z_NOSE + 0.132), (-0.075, 0.25, Z_NOSE + 0.132), (-0.375, 0.305, Z_NOSE + 0.132)], 0.008))
ZB = Z_NOSE + 0.17
P.append(tube("bull_bar", galv, fillet([(-0.4, 0.4, ZB - 0.04), (-0.4, 0.98, ZB), (0.4, 0.98, ZB), (0.4, 0.4, ZB - 0.04)], 0.09), 0.03, 6))
P.append(tube("bull_bar_mid", galv, [(-0.4, 0.7, ZB - 0.02), (0.4, 0.7, ZB - 0.02)], 0.024, 6))
for s in (-1, 1):
    P.append(tube("bull_bar_wrap", rust if s < 0 else galv, fillet([(s * 0.4, 0.86, ZB - 0.005), (s * 0.66, 0.84, ZB - 0.06), (s * (half(1.9) + 0.025), 0.8, 1.9)], 0.07), 0.024, 5))
P.append(ring("bow_line", rope, (-0.4, 0.62, ZB + 0.02), 0.09, 0.028, (0, 0.25, 1), 10, 4))
P.append(ring("bow_line", rope, (-0.4, 0.6, ZB + 0.05), 0.07, 0.024, (0, 0.25, 1), 9, 4))

# scuttle, dash, the windscreen frame with the roof torn off behind the header
P.append(box("dash", dark, (0, BELT - 0.04, 0.93), (2 * BW - 0.07, 0.08, 0.26), bevel=0.02))
P.append(box("cluster", dark, (-0.36, BELT + 0.035, 0.9), (0.3, 0.07, 0.13), bevel=0.02))
P.append(box("cowl", cream, (0, BELT - 0.015, Z_COWL + 0.005), (2 * BW, 0.03, 0.07)))
COL = ((-0.36, 0.95, 0.86), (-0.36, 1.09, 0.6))
P.append(rod("steering_column", iron, *COL, 0.022, 6))
axis = (0, COL[1][1] - COL[0][1], COL[1][2] - COL[0][2])
P.append(ring("steering_wheel", tyre, COL[1], 0.17, 0.022, axis, 12, 5))
AL = math.hypot(axis[1], axis[2])
WV = (0, -axis[2] / AL, axis[1] / AL)              # in the wheel's plane, at right angles to x
for a in (90, 210, 330):
    ca, sa = math.cos(math.radians(a)) * 0.16, math.sin(math.radians(a)) * 0.16
    P.append(rod("wheel_spoke", iron, COL[1], (COL[1][0] + ca, COL[1][1] + sa * WV[1], COL[1][2] + sa * WV[2]), 0.012, 4))
P.append(ring("mainsheet_coil", rope, (COL[1][0] + 0.03, COL[1][1] - 0.17, COL[1][2] - 0.04), 0.1, 0.026, axis, 9, 4))   # made off round the wheel
PT = {s: ((s * 0.69, BELT - 0.02, Z_COWL - 0.01), (s * 0.62, HEAD, 0.82)) for s in (-1, 1)}
for s in (-1, 1):
    P.append(tube("a_pillar", cream, [PT[s][0], PT[s][1]], 0.036, 4, spin=math.pi / 4))
P.append(tube("header", cream, [(-0.64, HEAD, 0.82), (0.64, HEAD, 0.82)], 0.04, 4, spin=math.pi / 4))
for s, zig in ((1, [(0.62, 0.86), (0.62, 0.64), (0.46, 0.7), (0.36, 0.63), (0.15, 0.72), (0.15, 0.86)]), (-1, [(-0.62, 0.86), (-0.62, 0.7), (-0.5, 0.64), (-0.3, 0.71), (-0.15, 0.66), (-0.15, 0.86)])):
    P.append(plate("roof_stub", cream, zig, lambda x, z: (x, HEAD + 0.03 - 0.03 * (0.86 - z) / 0.3, z), 0.016))
P.append(rod("wiper", iron, (0.16, BELT + 0.01, Z_COWL - 0.03), (0.5, BELT + 0.2, Z_COWL - 0.1), 0.01, 4))
P.append(rod("mirror_stalk", iron, (0.67, 1.14, 0.98), (0.88, 1.2, 0.99), 0.012, 4))
P.append(box("mirror", dark, (0.9, 1.21, 0.99), (0.13, 0.17, 0.03), bevel=0.01))
P.append(box("mirror_glass", m.lens, (0.9, 1.21, 0.972), (0.1, 0.14, 0.008)))
# the mast step (a wheel rim on the cab floor) and its partner: a plate and U-bolt on the windscreen header
P.append(cyl("mast_step", steel, (0, FLOOR + 0.06, MAST_Z), 0.2, 0.12, 12))
P.append(cyl("mast_step_well", opening, (0, FLOOR + 0.122, MAST_Z), 0.14, 0.01, 10))
P.extend(bolts("rim_nut", iron, [(0.165 * math.cos(a), FLOOR + 0.12, MAST_Z + 0.165 * math.sin(a)) for a in (0.4, 1.66, 2.9, 4.2, 5.4)], 0.03, (0, 1, 0)))
P.append(box("mast_partner", galv, (0, HEAD + 0.03, MAST_Z + 0.03), (0.34, 0.025, 0.16)))
P.append(ring("mast_ubolt", iron, (0, HEAD + 0.05, MAST_Z), 0.085, 0.014, (0, 1, 0), 10, 4))

# roll bar behind the cab (bent scaffold tube, one leg a different pipe), and the lifebuoy that hangs on it
RZ = Z_CAB - 0.04
P.append(tube("roll_bar", galv, fillet([(-0.69, RAIL, RZ), (-0.6, HEAD, RZ), (0.6, HEAD, RZ), (0.69, RAIL, RZ)], 0.14, 4), 0.032, 6))
P.append(tube("roll_bar_mid", rust, [(-0.64, 1.32, RZ), (0.64, 1.32, RZ)], 0.026, 6))
for s in (-1, 1):
    P.append(tube("roll_bar_brace", galv if s > 0 else rust, [(s * 0.62, 1.44, RZ), (s * (BW - 0.01), RAIL + 0.03, RZ - 0.58)], 0.026, 6))
    P.append(box("roll_bar_foot", iron, (s * (BW - 0.02), RAIL + 0.04, RZ), (0.13, 0.03, 0.13)))
BUOY = (0.7, 1.26, RZ - 0.3)
for k in range(8):
    P.append(ring("lifebuoy", cone if k % 2 == 0 else bleach, BUOY, 0.17, 0.052, (1, 0.12, 0), 3, 6, k * 45, k * 45 + 45))
P.append(rod("lifebuoy_lash", rope, (BUOY[0] - 0.04, BUOY[1] + 0.2, BUOY[2]), (0.63, 1.41, RZ - 0.06), 0.011, 4))

# the helm: the truck's own seat, bolted to a plastic crate
SZ = -1.33
P.append(box("seat_crate", pool, (0, FLOOR + 0.12, SZ), (0.38, 0.24, 0.36), bevel=0.012))
for dx, dz in ((0.191, 0), (-0.191, 0), (0, 0.181), (0, -0.181)):
    P.append(box("crate_slot", opening, (dx, FLOOR + 0.13, SZ + dz), (0.3 if dx == 0 else 0.008, 0.07, 0.008 if dx == 0 else 0.28)))
P.append(box("seat_cushion", vinyl, (0, FLOOR + 0.3, SZ + 0.03), (0.5, 0.12, 0.48), bevel=0.035))
P.append(box("seat_back", vinyl, (0, FLOOR + 0.63, SZ - 0.27), (0.48, 0.56, 0.11), rx=-0.2, bevel=0.035))
P.append(box("headrest", vinyl, (0, FLOOR + 1.0, SZ - 0.35), (0.26, 0.15, 0.09), rx=-0.2, bevel=0.03))
P.append(box("seat_tear", foam, (0.13, FLOOR + 0.362, SZ + 0.1), (0.15, 0.012, 0.1)))
P.append(box("seat_tear", foam, (-0.12, FLOOR + 0.72, SZ - 0.335), (0.12, 0.13, 0.012), rx=-0.2))
# bed clutter with a job: a jerry can and a coil of line
P.append(box("jerry", buoy, (0.55, FLOOR + 0.16, -1.86), (0.15, 0.32, 0.22), bevel=0.02))
P.append(box("jerry_cap", iron, (0.55, FLOOR + 0.335, -1.8), (0.05, 0.035, 0.05)))
P.append(ring("line_coil", rope, (-0.5, FLOOR + 0.04, -0.4), 0.14, 0.034, (0, 1, 0), 12, 4))
P.append(ring("line_coil", rope, (-0.5, FLOOR + 0.09, -0.4), 0.11, 0.03, (0, 1, 0), 10, 4))
# a whip aerial on the port wing with a rag on it
P.append(tube("aerial", iron, [(0.6, shoulder(1.25), 1.25), (0.62, 1.4, 1.2), (0.67, 1.78, 1.08)], 0.008, 4, r_end=0.004))
P.append(slab("aerial_rag", pink, [(0.672, 1.76, 1.075), (0.676, 1.77, 0.9), (0.668, 1.67, 0.93), (0.665, 1.69, 1.08)], 0.006))

# ================================================================== RUDDER: half a road sign on a scaffold stock
R = node("skiff_rudder")
RZ0 = -2.25
R.append(rod("rudder_stock", galv, (0, 0.92, RZ0), (0, -0.42, RZ0), 0.028, 6))
oct_ = [(-0.02, 0.3), (-0.34, 0.3), (-0.5, 0.14), (-0.5, -0.22), (-0.34, -0.38), (-0.02, -0.38)]
R.append(plate("rudder_blade", buoy, oct_, lambda u, v: (0.0, v - 0.02, RZ0 + u), 0.02))
rim = [(-0.045, 0.262), (-0.325, 0.262), (-0.462, 0.125), (-0.462, -0.205), (-0.325, -0.342), (-0.045, -0.342)]
for s in (-1, 1):
    for i in range(len(rim) - 1):
        (u0, v0), (u1, v1) = rim[i], rim[i + 1]
        R.append(rod("rudder_rim", bleach, (s * 0.012, v0 - 0.02, RZ0 + u0), (s * 0.012, v1 - 0.02, RZ0 + u1), 0.012, 4))
R.extend(bolts("rudder_bolt", iron, [(0, y, RZ0 - 0.06) for y in (0.2, -0.05, -0.3)], 0.035, (1, 0, 0)))

# ================================================================== REFIT STAGES
T = node("stage_worked")        # tyre fenders hung in the wheel arches: she has wheels again
for s in (-1, 1):
    for z in (AXLE_F, AXLE_R):
        x = s * (half(z) + 0.075)
        T.append(ring("fender_tyre", tyre, (x, 0.585, z), 0.2, 0.085, (1, 0, 0), 12, 6))
        T.append(rod("fender_rope", rope, (x - s * 0.03, 0.78, z), (x - s * 0.05, (shoulder(z) if z > 0 else RAIL) + 0.02, z), 0.012, 4))
F = node("stage_fitted")        # hubcaps on the fenders, a plough folded from two road signs, a storm lantern
for s in (-1, 1):
    for z in (AXLE_F, AXLE_R):
        x = s * (half(z) + 0.11)
        F.append(cyl("hubcap", galv if (s, z) != (-1, AXLE_R) else brass, (x, 0.585, z), 0.125, 0.03, 10, "x"))
        F.append(cyl("hubcap_boss", iron, (x + s * 0.02, 0.585, z), 0.04, 0.02, 6, "x"))
ZP = ZB + 0.03
for s in (-1, 1):
    F.append(plate("plough", bleach if s > 0 else steel, [(0.0, 0.3), (0.6, 0.36), (0.6, 0.6), (0.0, 0.68)], lambda u, v: (s * u, v, ZP + 0.26 - u * 0.48), 0.016))
    F.append(plate("plough_edge", buoy if s > 0 else rust, [(0.0, 0.3), (0.6, 0.36), (0.6, 0.42), (0.0, 0.37)], lambda u, v: (s * u, v, ZP + 0.272 - u * 0.48), 0.012))
F.append(rod("plough_stem", iron, (0, 0.28, ZP + 0.27), (0, 0.72, ZP + 0.27), 0.022, 5))
F.append(rod("lantern_post", iron, (0.4, 0.98, ZB), (0.4, 1.2, ZB), 0.014, 4))
F.append(box("lantern_cage", iron, (0.4, 1.21, ZB), (0.1, 0.02, 0.1)))
F.append(box("lantern_glow", glow, (0.4, 1.285, ZB), (0.085, 0.13, 0.085)))
F.append(box("lantern_cap", iron, (0.4, 1.36, ZB), (0.11, 0.025, 0.11)))

# ================================================================== UPGRADES (each one earned, each one fitted in place)
# --- Salvaged Outboard: clamped to the tailgate on a plank pad, to port of the rudder
E = node("up_engine_outboard")
EX = 0.42
E.append(box("ob_pad", honey, (EX, RAIL - 0.09, Z_TAIL - 0.055), (0.3, 0.24, 0.035)))
E.append(box("ob_clamp", iron, (EX, RAIL + 0.03, Z_TAIL - 0.03), (0.2, 0.06, 0.13)))
E.append(box("ob_cowl", bleach, (EX, RAIL + 0.3, Z_TAIL - 0.2), (0.27, 0.34, 0.38), bevel=0.06))
E.append(box("ob_stripe", cone, (EX, RAIL + 0.24, Z_TAIL - 0.2), (0.276, 0.06, 0.386)))
E.append(cyl("ob_pull", iron, (EX, RAIL + 0.49, Z_TAIL - 0.16), 0.05, 0.03, 8))
E.append(box("ob_leg", steel, (EX, 0.48, Z_TAIL - 0.22), (0.09, 0.8, 0.15), bevel=0.02))
E.append(box("ob_plate", steel, (EX, 0.04, Z_TAIL - 0.27), (0.2, 0.02, 0.3)))
E.append(lathe("ob_gearcase", steel, (EX, -0.14, Z_TAIL - 0.08), (0, 0, -1), [(0, 0), (0.05, 0.06), (0.3, 0.06), (0.36, 0.03), (0.37, 0)], 6))
E.append(tube("ob_tiller", iron, [(EX - 0.02, RAIL + 0.22, Z_TAIL - 0.02), (EX - 0.06, RAIL + 0.26, Z_TAIL + 0.3)], 0.016, 5))
E.append(rod("ob_grip", tyre, (EX - 0.05, RAIL + 0.25, Z_TAIL + 0.22), (EX - 0.063, RAIL + 0.263, Z_TAIL + 0.33), 0.024, 5))
E.extend(sag("ob_fuel_line", tyre, (EX + 0.08, RAIL + 0.16, Z_TAIL - 0.04), (0.56, FLOOR + 0.33, -1.82), 0.1, 0.01, n=4, vertices=4)[0])

# --- Twin Diesel Drive: two blocks off a harbour tug on a cradle over the step bumper, with truck stacks
D2 = node("up_engine_twin")
for s in (-1, 1):
    x = s * 0.45
    D2.append(box("td_cradle", iron, (x, SILL + 0.03, Z_TAIL - 0.3), (0.36, 0.05, 0.46)))
    D2.append(box("td_block", steel, (x, 0.62, Z_TAIL - 0.3), (0.3, 0.32, 0.42), bevel=0.02))
    D2.append(box("td_rocker", primer if s > 0 else seaglass, (x, 0.8, Z_TAIL - 0.3), (0.2, 0.05, 0.36), bevel=0.015))
    D2.append(cyl("td_flywheel", iron, (x, 0.6, Z_TAIL - 0.525), 0.13, 0.04, 10, "z"))
    D2.append(cyl("td_pulley", galv, (x, 0.6, Z_TAIL - 0.55), 0.05, 0.03, 8, "z"))
    D2.append(cyl("td_filter", bleach, (x - s * 0.06, 0.88, Z_TAIL - 0.2), 0.065, 0.1, 8))
    D2.append(box("td_leg", steel, (x, 0.22, Z_TAIL - 0.44), (0.09, 0.5, 0.14), bevel=0.02))
    D2.append(lathe("td_gearcase", steel, (x, -0.1, Z_TAIL - 0.3), (0, 0, -1), [(0, 0), (0.05, 0.065), (0.32, 0.065), (0.38, 0.03), (0.39, 0)], 6))
    xs = s * 0.66
    D2.append(tube("td_stack", rust, fillet([(x + s * 0.12, 0.7, Z_TAIL - 0.3), (xs, 0.74, Z_TAIL - 0.3), (xs + s * 0.02, 1.72 if s > 0 else 1.6, Z_TAIL - 0.36)], 0.07), 0.04, 6))
    D2.append(lathe("td_shield", galv, (xs + s * 0.006, 1.02, Z_TAIL - 0.318), (s * 0.02, 0.98, -0.06), [(0, 0.062), (0.4, 0.062)], 8))
    D2.append(slab("td_flap", iron, [(xs - 0.05, 1.75 if s > 0 else 1.63, Z_TAIL - 0.41), (xs + 0.07, 1.75 if s > 0 else 1.63, Z_TAIL - 0.41), (xs + 0.07, 1.79 if s > 0 else 1.67, Z_TAIL - 0.3), (xs - 0.05, 1.79 if s > 0 else 1.67, Z_TAIL - 0.3)], 0.008))
D2.append(rod("td_tiebar", galv, (-0.45, 0.16, Z_TAIL - 0.5), (0.45, 0.16, Z_TAIL - 0.5), 0.018, 5))
D2.append(box("td_tank", buoy, (0.5, FLOOR + 0.16, -1.8), (0.26, 0.32, 0.34), bevel=0.03))

# --- Copper-Banded Hull: copper sheet wrapped round the outer flanks and bellies of both floats
C = node("up_hull_copper")
for i, z in enumerate((-1.62, -0.92, -0.22, 0.48, 1.18)):
    C.append(lathe("cu_tank", copper if i % 2 else copper2, (PX, PY, z), (0, 0, 1), [(0, PR + 0.014), (0.42, PR + 0.014)], 8, arc=(-62, -200)))
C.append(lathe("cu_nose", copper2, (PX, PY, TZ1 + 0.02), (0, 0, 1), [(0, PR + 0.02), (0.36, 0.125)], 6, arc=(-30, -210), phase=0))
for i, z0 in enumerate((-1.84, -0.94, -0.04)):
    C.append(lathe("cu_drum", copper2 if i % 2 else copper, (-PX, PY, z0 + 0.34), (0, 0, 1), [(0, PR + 0.014), (0.18, PR + 0.014)], 8, arc=(62, 200)))
    C.append(lathe("cu_drum", copper if i % 2 else copper2, (-PX, PY, z0 + 0.62), (0, 0, 1), [(0, PR + 0.014), (0.2, PR + 0.014)], 8, arc=(62, 200)))
for s in (-1, 1):
    C.extend(bolts("cu_rivet", iron, [(s * (PX + (PR + 0.016) * math.sin(math.radians(66))), PY + (PR + 0.016) * math.cos(math.radians(66)), z) for z in (-1.5, -1.1, -0.8, -0.1, 0.6, 1.0, 1.3)], 0.026, (s, 0.4, 0)))

# --- Riveted Armour Plating: plate and road signs bolted over the doors and bed, a slotted visor on the windscreen
A = node("up_hull_armor")
AP = [(1, 0.05, 0.98, 0.5, 1.1, steel), (1, -0.92, -0.14, 0.52, 0.98, iron), (1, -1.98, -1.0, 0.56, 0.95, galv),
      (-1, -0.86, -0.12, 0.5, 0.96, galv), (-1, -1.98, -0.94, 0.55, 0.99, steel)]
for s, z0, z1, y0, y1, mm in AP:
    x = s * (BW + 0.05)
    A.append(plate("armour", mm, [(z0, y0), (z1, y0 + 0.02), (z1 - 0.02, y1), (z0 + 0.03, y1 - 0.03)], lambda z, y, x=x: (x, y, z), 0.022))
    A.extend(bolts("armour_bolt", iron, [(x + s * 0.012, y, z) for z in (z0 + 0.07, z1 - 0.07) for y in (y0 + 0.07, y1 - 0.08)], 0.034, (s, 0, 0)))
# the pallet door gets a warning triangle
x = -(BW + 0.062)
A.append(plate("armour_sign", bleach, [(0.08, 0.52), (0.92, 0.52), (0.5, 1.14)], lambda z, y: (x, y, z), 0.016))
A.append(plate("armour_sign_mark", buoy, [(0.24, 0.6), (0.76, 0.6), (0.5, 0.98)], lambda z, y: (x - 0.012, y, z), 0.01))
A.append(plate("armour_sign_core", bleach, [(0.34, 0.65), (0.66, 0.65), (0.5, 0.88)], lambda z, y: (x - 0.02, y, z), 0.008))
A.extend(bolts("armour_bolt", iron, [(x - 0.02, 0.56, 0.16), (x - 0.02, 0.56, 0.84), (x - 0.02, 1.07, 0.5)], 0.034, (-1, 0, 0)))
# windscreen visor: three strips with slits between, on the A-pillars
for k in range(3):
    t0, t1 = 0.34 + k * 0.215, 0.34 + k * 0.215 + 0.17
    q = lambda t, s: tuple(PT[s][0][i] + (PT[s][1][i] - PT[s][0][i]) * t + (0.0, 0.012, 0.03)[i] for i in range(3))
    A.append(slab("visor", (steel, rust, iron)[k], [q(t0, -1), q(t0, 1), q(t1, 1), q(t1, -1)], 0.018, up=(0, 0.3, 1)))
A.append(plate("armour_grille", steel, [(-0.34, 0.5), (0.34, 0.5), (0.3, 0.78), (-0.3, 0.78)], lambda u, v: (u, v, ZB + 0.035), 0.018))
for k in range(3):
    A.append(box("armour_grille_slot", opening, (0, 0.56 + k * 0.075, ZB + 0.047), (0.44, 0.022, 0.006)))

# --- Lashed Cargo Crate: a contractor's job box in the bed with a fish crate strapped on top
K1 = node("up_cargo_crate")
JX, JZ = 0.45, -0.46
K1.append(box("jobbox", mat("#4F7F80", "steel", 0.7, 0.32), (JX, FLOOR + 0.19, JZ), (0.4, 0.38, 0.66), bevel=0.015))
K1.append(box("jobbox_lid", steel, (JX, FLOOR + 0.395, JZ), (0.43, 0.04, 0.69), bevel=0.01))
for dz in (-0.2, 0.2):
    K1.append(box("jobbox_latch", galv, (JX - 0.205, FLOOR + 0.33, JZ + dz), (0.02, 0.09, 0.06)))
K1.append(box("fish_crate", pool, (JX, FLOOR + 0.52, JZ - 0.05), (0.36, 0.2, 0.46), bevel=0.012))
K1.append(box("fish_crate_in", opening, (JX, FLOOR + 0.622, JZ - 0.05), (0.31, 0.006, 0.41)))
K1.append(box("crate_load", foam, (JX - 0.03, FLOOR + 0.63, JZ - 0.1), (0.2, 0.05, 0.2), ry=0.3, bevel=0.01))
ys = FLOOR + 0.63
K1.append(strap("crate_strap", cone, [(JX - 0.22, FLOOR + 0.02, JZ - 0.05), (JX - 0.22, FLOOR + 0.42, JZ - 0.05), (JX - 0.186, ys, JZ - 0.05), (JX + 0.186, ys, JZ - 0.05), (JX + 0.22, FLOOR + 0.42, JZ - 0.05), (JX + 0.22, FLOOR + 0.02, JZ - 0.05)], 0.05, 0.008, across=(0, 0, 1)))

# --- Rope Cargo Nets: salvage bundles in net bags slung over both bed rails, ahead of the arches
K2 = node("up_cargo_net")
for s in (-1, 1):
    for k, (z, r, mm) in enumerate(((-0.72, 0.17, web), (-0.45, 0.19, pool if s > 0 else pink), (-0.2, 0.15, rope))):
        K2.append(sphere("net_bundle", mm, (s * (BW + 0.15), 0.6 + (0.02 if k == 1 else 0), z), r, 8, 5, scale=(0.72, 1.0, 1.0)))
    for z in (-0.84, -0.6, -0.33, -0.08):
        K2.append(tube("net_rope", rope, [(s * (BW - 0.02), RAIL + 0.04, z), (s * (BW + 0.2), 0.8, z), (s * (BW + 0.3), 0.58, z), (s * (BW + 0.2), 0.4, z), (s * (BW + 0.03), 0.41, z)], 0.011, 4))
    for y, dx in ((0.78, 0.215), (0.58, 0.31), (0.42, 0.2)):
        K2.append(rod("net_rope", rope, (s * (BW + dx), y, -0.88), (s * (BW + dx), y, -0.04), 0.011, 4))

# --- Fuel Drum Rack: four jerry cans in angle-iron cradles on the front wings
J = node("up_tank_drums")
for s in (-1, 1):
    for k, z in enumerate((1.2, 1.4)):
        x = s * 0.5
        y = bonnet_y(x, z) + 0.015
        mm = (buoy, steel, buoy, bleach)[(s > 0) * 2 + k]
        J.append(box("jc_can", mm, (x, y + 0.17, z), (0.26, 0.33, 0.16), bevel=0.022))
        J.append(box("jc_cap", iron, (x - s * 0.07, y + 0.35, z), (0.05, 0.035, 0.05)))
        J.append(box("jc_handle", mm, (x + s * 0.03, y + 0.355, z), (0.12, 0.03, 0.035)))
    y = bonnet_y(s * 0.5, 1.3) + 0.015
    J.append(tube("jc_cradle", iron, fillet([(s * 0.35, y, 1.1), (s * 0.35, y + 0.14, 1.1), (s * 0.35, y + 0.14, 1.5), (s * 0.35, y, 1.5)], 0.03, 2), 0.014, 4))
    J.append(tube("jc_cradle", iron, fillet([(s * 0.65, y - 0.03, 1.1), (s * 0.65, y + 0.14, 1.1), (s * 0.65, y + 0.14, 1.5), (s * 0.65, y - 0.03, 1.5)], 0.03, 2), 0.014, 4))
    J.append(strap("jc_strap", web, [(s * 0.34, y + 0.1, 1.3), (s * 0.34, y + 0.345, 1.3), (s * 0.66, y + 0.345, 1.3), (s * 0.66, y + 0.08, 1.3)], 0.045, 0.008, across=(0, 0, 1)))

# --- Brass Compass: a gimballed ball compass on the dash
B = node("up_compass")
CX = 0.34
B.append(cyl("compass_base", dark, (CX, BELT + 0.02, 0.92), 0.075, 0.05, 8))
B.append(sphere("compass_ball", brass, (CX, BELT + 0.085, 0.92), 0.085, 10, 6, scale=(1, 0.85, 1)))
B.append(ring("compass_gimbal", iron, (CX, BELT + 0.08, 0.92), 0.098, 0.011, (0, 0, 1), 10, 4))
B.append(cyl("compass_card", lens, (CX, BELT + 0.152, 0.92), 0.05, 0.012, 8))

# --- seats for the moving kit parts
MR = node("mount_radar")        # radar mast: a collar on the port tailgate corner, gusseted, braced to the rail
MT = node("mount_turbine")      # turbine tower: the same on the starboard corner
for nn, s in ((MR, 1), (MT, -1)):
    x, z = s * 0.6, -1.9
    nn.append(box("mount_plate", iron, (x, RAIL + 0.045, z), (0.22, 0.02, 0.2)))
    nn.append(cyl("mount_collar", steel, (x, RAIL + 0.13, z), 0.065, 0.16, 8))
    nn.append(rod("mount_brace", galv, (x, RAIL + 0.4, z), (x + s * 0.09, RAIL + 0.04, z + 0.42), 0.016, 5))
    nn.append(rod("mount_brace", galv, (x, RAIL + 0.4, z), (x - s * 0.3, RAIL + 0.04, z - 0.1), 0.016, 5))
MC = node("mount_crane")        # crane: a wheel rim bolted to the bed and the starboard wheel tub
CRX, CRZ = -0.42, -0.74
MC.append(cyl("crane_rim", steel, (CRX, FLOOR + 0.07, CRZ), 0.2, 0.14, 12))
MC.append(cyl("crane_rim_lip", iron, (CRX, FLOOR + 0.145, CRZ), 0.215, 0.02, 12))
MC.extend(bolts("crane_nut", galv, [(CRX + 0.15 * math.cos(a), FLOOR + 0.15, CRZ + 0.15 * math.sin(a)) for a in (0.3, 1.55, 2.8, 4.1, 5.3)], 0.034, (0, 1, 0)))
MC.append(rod("crane_stay", galv, (CRX, FLOOR + 0.5, CRZ), (-BW + 0.02, RAIL + 0.02, CRZ + 0.42), 0.016, 5))
MH = node("mount_harpoon")      # harpoon: a wheel rim bolted through the bonnet
HZ = 1.42
hy = bonnet_y(0, HZ)
MH.append(cyl("harpoon_rim", steel, (0, hy + 0.04, HZ), 0.17, 0.09, 12))
MH.append(cyl("harpoon_rim_lip", iron, (0, hy + 0.09, HZ), 0.185, 0.02, 12))
MH.extend(bolts("harpoon_nut", galv, [(0.125 * math.cos(a), hy + 0.1, HZ + 0.125 * math.sin(a)) for a in (0.5, 1.75, 3.0, 4.3, 5.5)], 0.03, (0, 1, 0)))

# --- Container Cabin: the cab gets a roof again (corrugated sheet on the roll bar and header), a back wall cut from
#     a container door with a washing-machine porthole, a tarp side, and a tomato plant on the dash
CB = node("up_cabin")
ROOF = HEAD + 0.045
CB.append(corrugated("cabin_roof", galv, (-0.7, ROOF, RZ - 0.12), (1, 0, 0), (0, 0.045, 1), 0.86, 0.82, 0.1, 0.014, 0.01))
CB.append(corrugated("cabin_roof", rust, (0.14, ROOF + 0.012, RZ - 0.16), (1, 0, 0), (0, 0.045, 1), 0.58, 0.84, 0.1, 0.014, 0.01))
CB.append(corrugated("cabin_wall", mat("#4F7F80", "steel", 0.7, 0.33), (-0.57, BELT + 0.02, RZ - 0.012), (1, 0, 0), (0, 1, 0), 1.14, 0.56, 0.12, 0.014, 0.012))
CB.append(ring("porthole", galv, (0.26, 1.33, RZ - 0.04), 0.14, 0.028, (0, 0, 1), 12, 4))
CB.append(cyl("porthole_glass", opening, (0.26, 1.33, RZ - 0.035), 0.125, 0.02, 12, "z"))
CB.append(box("porthole_hinge", iron, (0.43, 1.33, RZ - 0.04), (0.05, 0.08, 0.03)))
tp = lambda z, y: (0.69 - 0.03 * math.sin((z - RZ) * 7), y, z)
CB.append(sheet("cabin_tarp", pool, lambda u, v: tp(RZ + 0.04 + u * 0.6, ROOF - 0.03 - v * (0.44 + 0.08 * u)), 4, 2, 0.008))
CB.append(lathe("cabin_roll", pink, (-0.7, ROOF - 0.07, RZ + 0.02), (0, 0, 1), [(0, 0), (0, 0.06), (0.66, 0.065), (0.66, 0)], 7))
for z in (RZ + 0.14, RZ + 0.56):
    CB.append(ring("cabin_roll_tie", rope, (-0.7, ROOF - 0.07, z), 0.068, 0.01, (0, 0, 1), 7, 3))
CB.append(cyl("tomato_tin", galv, (0.02, BELT + 0.05, 0.93), 0.055, 0.1, 8))
CB.append(tube("tomato_stem", living, [(0.02, BELT + 0.1, 0.93), (0.03, BELT + 0.24, 0.92), (0.0, BELT + 0.34, 0.9)], 0.008, 4))
for dx, dy_, dz, r in ((0.05, 0.2, 0.0, 0.05), (-0.04, 0.27, 0.02, 0.055), (0.02, 0.34, -0.03, 0.045), (-0.05, 0.16, -0.02, 0.04)):
    CB.append(sphere("tomato_leaf", living, (0.02 + dx, BELT + dy_, 0.93 + dz), r, 6, 4, scale=(1.2, 0.6, 1.0)))
for dx, dy_ in ((0.07, 0.15), (-0.02, 0.21)):
    CB.append(sphere("tomato", buoy, (0.02 + dx, BELT + dy_, 0.96), 0.024, 6, 4))

# --- Solar Array: four cracked panels of two makes laid across the cab frame (they are the roof when there is none)
S = node("up_solar")
for i, (x, z, mm) in enumerate(((-0.33, RZ + 0.13, cells), (0.33, RZ + 0.13, cells2), (-0.33, RZ + 0.53, cells), (0.33, RZ + 0.55, cells))):
    tilt = (0.0, 0.03, -0.02, 0.05)[i]
    S.append(box("pv_frame", galv, (x, ROOF + 0.03, z), (0.62, 0.028, 0.37), ry=tilt))
    S.append(box("pv_cells", mm, (x, ROOF + 0.046, z), (0.57, 0.008, 0.32), ry=tilt))
    for k in (-1, 0, 1):
        S.append(box("pv_bus", galv, (x + k * 0.19, ROOF + 0.051, z), (0.008, 0.004, 0.32), ry=tilt))
S.append(slab("pv_crack", lens, [(0.12, ROOF + 0.053, RZ + 0.02), (0.2, ROOF + 0.053, RZ + 0.03), (0.47, ROOF + 0.053, RZ + 0.25), (0.44, ROOF + 0.053, RZ + 0.26)], 0.004, up=(0, 1, 0)))
S.append(tube("pv_rail", iron, [(-0.66, ROOF + 0.005, RZ + 0.0), (-0.66, ROOF + 0.005, RZ + 0.74)], 0.016, 4))
S.append(tube("pv_rail", iron, [(0.66, ROOF + 0.005, RZ + 0.0), (0.66, ROOF + 0.005, RZ + 0.74)], 0.016, 4))
S.extend(sag("pv_cable", tyre, (-0.6, ROOF, RZ), (-0.52, FLOOR + 0.3, RZ - 0.2), 0.06, 0.012, n=4, vertices=4)[0])
S.append(box("pv_battery", dark, (-0.5, FLOOR + 0.13, RZ - 0.26), (0.3, 0.24, 0.2), bevel=0.015))
S.append(box("pv_battery_top", bleach, (-0.5, FLOOR + 0.255, RZ - 0.26), (0.26, 0.012, 0.16)))

# --- String Lights & Spotlight: a lamp bar on the header, festoon bulbs back to the tailgate, and the headlight works
LG = node("up_lights")
LB = HEAD + 0.1
LG.append(tube("lightbar", iron, [(-0.58, LB, 0.84), (0.58, LB, 0.84)], 0.02, 5))
for x in (-0.6, 0.6):
    LG.append(rod("lightbar_leg", iron, (x * 0.98, HEAD, 0.83), (x * 0.96, LB, 0.84), 0.014, 4))
for x in (-0.42, -0.14, 0.14, 0.42):
    LG.append(cyl("spot_can", steel if abs(x) > 0.2 else galv, (x, LB + 0.075, 0.85), 0.07, 0.07, 8, "z"))
    LG.append(cyl("spot_lens", glow, (x, LB + 0.075, 0.89), 0.056, 0.014, 8, "z"))
LG.append(cyl("headlight_glow", glow, (0.46, 0.64, Z_NOSE + 0.066), 0.07, 0.01, 10, "z"))
for s in (-1, 1):
    a, b = (s * 0.6, HEAD + 0.02, RZ), (s * (BW - 0.02), RAIL + 0.42, Z_TAIL + 0.04)
    LG.append(rod("festoon_post", galv, (s * (BW - 0.02), RAIL, Z_TAIL + 0.04), b, 0.014, 4))
    segs, pts = sag("festoon", tyre, a, b, 0.2, 0.007, n=7, vertices=3)
    LG.extend(segs)
    for p in pts[1:-1]:
        LG.append(sphere("festoon_bulb", glow, (p[0], p[1] - 0.035, p[2]), 0.03, 6, 4))

# --- Trolling Rods: two rods in pipe holders welded to the bed rails, lines out astern with net floats
FR = node("up_fishing")
for s in (-1, 1):
    a, b = (s * (BW + 0.01), RAIL, -1.5), (s * 1.42, 1.72, -2.3)
    FR.append(rod("rod_holder", steel, (a[0], a[1] - 0.12, a[2] + 0.04), (a[0] + s * 0.06, a[1] + 0.12, a[2] - 0.06), 0.03, 6))
    FR.append(tube("rod", honey if s > 0 else bleach, [a, tuple(a[i] + (b[i] - a[i]) * 0.55 for i in range(3)), b], 0.014, 4, r_end=0.005))
    FR.append(cyl("rod_reel", iron, (a[0] + s * 0.11, a[1] + 0.2, a[2] - 0.11), 0.04, 0.05, 6, "x"))
    f = (s * 1.5, 0.02, -2.75)
    FR.append(rod("rod_line", lens, b, f, 0.005, 3))
    FR.append(sphere("rod_float", buoy, f, 0.055, 6, 4))
    FR.append(cyl("rod_float_tip", bleach, (f[0], f[1] + 0.06, f[2]), 0.02, 0.05, 5))

# ================================================================== VEHICLE CRADLES (Phase 2, Batch 2)
# The Wave Runner and the balloon used to float loose a metre off each side. They ride on purpose now: each on a
# cradle of scaffold tube that rests on the float poles' outboard ends and is clamped to the bed rail.
#   mount_runner   starboard (-x), over the drum float: two arms, a brace each down to the pole end, webbing slings
#                  (the runner sits in them at (-1.55, 0.42, -0.55): src/game/vehicles.ts stowSpots)
#   mount_balloon  port (+x), over the tank float: two arms and a pallet across them, ratchet straps
#                  (the water-tank basket stands on it at (1.55, 0.52, -0.7))
MRN = node("mount_runner")
RX, RZ = -1.55, -0.55
for z in (RZ - 0.75, RZ + 0.7):
    MRN.append(tube("cr_arm", galv, [(-BW + 0.02, RAIL + 0.02, z), (-1.3, RAIL - 0.02, z), (-2.08, 0.76, z)], 0.028, 6))
    MRN.append(tube("cr_brace", galv, [(-2.02, 0.74, z), (-1.12, POLE_Y + 0.02, z + (0.0 if z > RZ else 0.0))], 0.022, 5))
    MRN.append(box("cr_clamp", iron, (-BW + 0.02, RAIL + 0.03, z), (0.09, 0.06, 0.09)))
    MRN.append(cyl("cr_cap", cone, (-2.1, 0.76, z), 0.035, 0.04, 6, "x"))
for z in (RZ - 0.45, RZ + 0.45):                       # webbing slings under the runner's hull
    MRN.append(strap("cr_sling", web, [(-1.16, RAIL - 0.04, z), (-1.18, 0.4, z), (-1.4, 0.27, z), (-1.7, 0.27, z), (-1.92, 0.4, z), (-1.95, 0.78, z)], 0.07, 0.008, across=(0, 0, 1)))
MBL = node("mount_balloon")
BX, BZ = 1.55, -0.7
for z in (BZ - 0.42, BZ + 0.42):
    MBL.append(tube("cb_arm", galv, [(BW - 0.02, RAIL + 0.02, z), (1.2, 0.46, z), (2.08, 0.46, z)], 0.028, 6))
    MBL.append(tube("cb_brace", galv, [(2.0, 0.45, z), (1.12, POLE_Y + 0.02, z)], 0.022, 5))
    MBL.append(box("cb_clamp", iron, (BW - 0.02, RAIL + 0.03, z), (0.09, 0.06, 0.09)))
    MBL.append(cyl("cb_cap", cone, (2.1, 0.46, z), 0.035, 0.04, 6, "x"))
for k in range(5):                                     # a pallet laid across the arms
    MBL.append(box("cb_pallet", honey if k % 2 else drift, (BX, 0.505, BZ - 0.4 + k * 0.2), (0.96, 0.025, 0.12)))
for x in (BX - 0.42, BX, BX + 0.42):
    MBL.append(box("cb_pallet_bearer", drift, (x, 0.48, BZ), (0.08, 0.04, 0.9)))
for x in (BX - 0.3, BX + 0.3):                         # ratchet straps over the basket's pallet, down to the arms
    MBL.append(strap("cb_strap", cone, [(x, 0.46, BZ - 0.46), (x, 0.56, BZ - 0.4), (x, 0.56, BZ + 0.4), (x, 0.46, BZ + 0.46)], 0.04, 0.008))

# ================================================================== assemble
body(P, "tb_patchwork_skiff_mesh")
for name, parts in N.items():
    body(parts, name)
finish(args["out"], "Patchwork Skiff, reforged (pickup on a tank and three drums)", tags=("vessel", "dinghy"), nodes=["tb_patchwork_skiff_mesh", *N])
s = bpy.context.scene
brief = json.loads(s["gitcraft_brief"])
brief.update(tags=["scrap-tide", "vessel", "dinghy", "reforged"], frame="HULLS.dinghy (game metres, bow +Z, y 0 = waterline)")
s["gitcraft_brief"] = json.dumps(brief)
bpy.ops.wm.save_as_mainfile(filepath=args["out"], compress=True)
