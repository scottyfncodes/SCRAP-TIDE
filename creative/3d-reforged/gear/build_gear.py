"""Reforged gear kit (MeshCraft run_script): the four machines a vessel earns that MOVE, as fleet-wide components.

Each machine is built about its own mounting flange (origin, y up, +Z forward, true metres, sized for a 4 to 5 m hull)
and bolts to a seat the vessel supplies (the skiff's are wheel rims and scaffold collars: its mount_* nodes). The
static part and the part the game turns are separate nodes; a moving node's origin is its pivot.

  gear_crane             the whole crane slews about its base (the game swings it while hauling); jib along +Z
  gear_harpoon_base      an office chair's star base and gas strut
  gear_harpoon           the gun, on the chair's swivel (the game aims it); barrel along +Z
  gear_turbine           tower, generator and tail vane
  gear_turbine_rotor     the rotor (the game spins it about its Z axis)
  gear_radar             mast, aerial, screen and the drill that drives the scanner
  gear_radar_scanner     the dish and its counterweight (the game spins it about Y)

WHAT THEY WERE
- Crane: an aluminium extension ladder for a jib, slung from a scaffold pole. The winch is a bicycle: its crank and
  chain turn the cable drum, its frame triangle braces the pole, and its back wheel is the sheave at the jib head.
  The counterweight is a milk crate of breeze blocks.
- Harpoon: a length of drainpipe for a barrel, a fire extinguisher for the air, a crutch for a stock and an
  extension-cord reel for the line, on an office chair's swivel base.
- Turbine: a ceiling fan turned to face the wind (one blade replaced with a slice of plastic drum, one splinted with
  tape), on a surveyor's ranging pole, with a one-way arrow sign for a tail vane.
- Radar: a satellite dish spun by a cordless drill, balanced by a paint tin, on a TV aerial's pole, with an old CRT
  monitor strapped on for the screen.
"""
import math, os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "3d-sloop", "upgrades"))
sys.path.insert(0, os.path.join(HERE, ".."))
import _sloopkit
from _sloopkit import *
from _forge import *

root, m = start("tb_gear_kit")

galv = mat("#9AA3A0", "metal", 0.5, 0.6)
alu = mat("#C3CAC7", "metal", 0.4, 0.61)        # ladder, crutch, aerial: bright, barely weathered
steel = mat("#6F7F76", "metal", 0.55, 0.6)
iron = mat("#4A4F57", "metal", 0.6, 0.7)
dark = mat("#3E4A52", "plain", 0.8)             # moulded nylon, rubber grips, bezels
tyre = mat("#2E3033", "rubber", 0.95)
rope = mat("#C9A46B", "cloth", 0.9)
web = mat("#D8C7A0", "cloth", 0.9)
concrete = mat("#A9A79E", "plain", 0.95)
brass = mat("#A88A4F", "metal", 0.4, 0.8)
rust = mat("#A24B21", "metal", 0.85, 0.3)
pool = mat("#5A9FBF", "plastic", 0.6)
cone = mat("#D9733A", "plastic", 0.6)
buoy = mat("#C2443A", "plastic", 0.6)
bleach = mat("#EDE6D6", "plastic", 0.6)
screen = m.lens                                  # pale blue, emissive: the radar screen glows at night
O = (0, 0, 0)

# ================================================================== CRANE
C = []
C.append(cyl("crane_hub", iron, (0, 0.03, 0), 0.1, 0.06, 10))
C.append(tube("crane_pole", galv, [(0, 0, 0), (0, 1.5, 0)], 0.04, 6))
C.append(cyl("crane_pole_cap", cone, (0, 1.51, 0), 0.044, 0.03, 6))
# the bicycle: frame triangle welded to the pole, crank and chain down to the cable drum
BB = (0, 0.66, -0.2)
C.append(tube("bike_seat_tube", pool, [BB, (0, 1.0, -0.3)], 0.02, 5))
C.append(tube("bike_top_tube", pool, [(0, 1.0, -0.3), (0, 1.02, 0)], 0.02, 5))
C.append(tube("bike_down_tube", pool, [BB, (0, 0.8, 0)], 0.022, 5))
C.append(box("bike_saddle", dark, (0, 1.045, -0.33), (0.1, 0.035, 0.2), bevel=0.012))
C.append(cyl("chainring", galv, (0.05, BB[1], BB[2]), 0.095, 0.012, 10, "x"))
C.append(rod("crank_axle", iron, (-0.09, BB[1], BB[2]), (0.09, BB[1], BB[2]), 0.014, 5))
for s, a in ((1, 0.9), (-1, 0.9 + math.pi)):
    e = (s * 0.09, BB[1] + 0.16 * math.sin(a), BB[2] + 0.16 * math.cos(a))
    C.append(rod("crank_arm", iron, (s * 0.09, BB[1], BB[2]), e, 0.012, 4))
    C.append(box("pedal", dark, (s * 0.135, e[1], e[2]), (0.08, 0.022, 0.06)))
DR = (0, 0.36, -0.2)
C.append(cyl("drum", steel, DR, 0.07, 0.2, 8, "x"))
for s in (-1, 1):
    C.append(cyl("drum_flange", iron, (s * 0.105, DR[1], DR[2]), 0.11, 0.012, 10, "x"))
C.append(cyl("drum_cable", rope, DR, 0.085, 0.15, 8, "x"))
C.append(cyl("drum_sprocket", galv, (0.05, DR[1], DR[2]), 0.045, 0.012, 8, "x"))
for dz in (-0.07, 0.065):
    C.append(rod("chain", iron, (0.05, BB[1], BB[2] + dz * 1.3), (0.05, DR[1], DR[2] + dz * 0.6), 0.007, 3))
C.append(tube("drum_bracket", iron, [(0, 0.2, 0), (0, 0.36, -0.2), (0, 0.5, 0)], 0.014, 4))
# the ladder: the jib. It pivots on a bracket near the top of the pole; its tail carries the counterweight
PV = (0, 1.2, 0)
def lad(z):
    return PV[1] + 0.2 * z
TAIL, TIP = -0.62, 1.62
for s in (-1, 1):
    C.append(tube("ladder_rail", alu, [(s * 0.15, lad(TAIL), TAIL), (s * 0.15, lad(TIP), TIP)], 0.028, 4, spin=math.pi / 4))
    for z in (TAIL, TIP):
        C.append(box("ladder_foot", cone, (s * 0.15, lad(z), z + (0.02 if z > 0 else -0.02)), (0.07, 0.075, 0.07)))
for k in range(9):
    z = TAIL + 0.14 + k * 0.25
    C.append(rod("ladder_rung", alu, (-0.15, lad(z), z), (0.15, lad(z), z), 0.016, 4))
C.append(rod("jib_pin", iron, (-0.19, PV[1], 0), (0.19, PV[1], 0), 0.016, 5))
C.append(box("ladder_label", bleach, (0.18, lad(0.5), 0.5), (0.004, 0.035, 0.16)))
# stays from the head of the pole to the ladder: the load path
C.append(rod("jib_stay", iron, (0, 1.49, 0), (0, lad(1.15) + 0.02, 1.15), 0.007, 3))
C.append(rod("jib_stay", iron, (0, 1.49, 0), (0, lad(-0.5) + 0.02, -0.5), 0.007, 3))
# counterweight: a milk crate of breeze blocks hung under the tail
CW = (0, lad(TAIL) - 0.25, TAIL + 0.14)
C.append(box("cw_crate", buoy, CW, (0.3, 0.22, 0.3), bevel=0.012))
C.append(box("cw_block", concrete, (-0.06, CW[1] + 0.12, CW[2]), (0.13, 0.1, 0.24)))
C.append(box("cw_block", concrete, (0.08, CW[1] + 0.13, CW[2] + 0.01), (0.12, 0.12, 0.22), ry=0.2))
for s in (-1, 1):
    C.append(rod("cw_sling", rope, (s * 0.15, lad(TAIL + 0.14), TAIL + 0.14), (s * 0.14, CW[1] + 0.1, CW[2]), 0.01, 4))
# the bicycle's back wheel is the sheave at the jib head
WH = (0, lad(TIP) + 0.05, TIP + 0.1)
C.append(ring("sheave_tyre", tyre, WH, 0.2, 0.02, (1, 0, 0), 12, 4))
C.append(ring("sheave_rim", galv, WH, 0.172, 0.01, (1, 0, 0), 12, 3))
for a in (0, 60, 120):
    ca, sa = math.cos(math.radians(a)) * 0.165, math.sin(math.radians(a)) * 0.165
    C.append(rod("sheave_spoke", galv, (0, WH[1] - sa, WH[2] - ca), (0, WH[1] + sa, WH[2] + ca), 0.005, 3))
C.append(rod("sheave_axle", iron, (-0.16, WH[1], WH[2]), (0.16, WH[1], WH[2]), 0.012, 4))
# cable: drum, up the pole, along the ladder, over the wheel, down to the hook
C.append(rod("cable", tyre, (0, DR[1] + 0.08, DR[2]), (0, PV[1] + 0.08, -0.04), 0.006, 3))
C.append(rod("cable", tyre, (0, PV[1] + 0.08, -0.04), (0, WH[1] + 0.2, WH[2]), 0.006, 3))
HK = (0, WH[1] - 0.72, WH[2] + 0.2)
C.append(rod("cable", tyre, (0, WH[1], WH[2] + 0.2), (0, HK[1] + 0.08, HK[2]), 0.006, 3))
C.append(box("hook_block", cone, (0, HK[1] + 0.03, HK[2]), (0.07, 0.11, 0.09), bevel=0.012))
C.append(ring("hook", steel, (0, HK[1] - 0.085, HK[2]), 0.05, 0.014, (1, 0, 0), 8, 4, -40, 220))
pivot("gear_crane", O, C)

# ================================================================== HARPOON
HB = []
for k in range(5):
    a = math.radians(90 + k * 72)
    e = (0.27 * math.cos(a), 0.035, 0.27 * math.sin(a))
    HB.append(tube("star_leg", dark, [(0, 0.075, 0), e], 0.03, 4, r_end=0.02, spin=math.pi / 4))
    HB.append(cyl("star_castor", iron, (e[0], 0.022, e[2]), 0.03, 0.04, 6))
HB.append(cyl("star_hub", dark, (0, 0.08, 0), 0.07, 0.08, 8))
HB.append(cyl("gas_shroud", dark, (0, 0.19, 0), 0.045, 0.16, 8))
HB.append(cyl("gas_strut", galv, (0, 0.33, 0), 0.026, 0.14, 8))
pivot("gear_harpoon_base", O, HB)

HP = (0, 0.4, 0)
G = []
BY = HP[1] + 0.13
G.append(box("swivel_plate", iron, (0, HP[1] + 0.012, 0), (0.2, 0.024, 0.24)))
for z in (-0.08, 0.1):
    G.append(tube("cradle", iron, [(-0.07, HP[1] + 0.02, z), (-0.07, BY, z), (0.07, BY, z), (0.07, HP[1] + 0.02, z)], 0.012, 4))
# barrel: drainpipe, with a coupling where two lengths were joined
G.append(cyl("barrel", bleach, (0, BY, 0.22), 0.048, 1.1, 8, "z"))
G.append(cyl("barrel_coupling", concrete, (0, BY, 0.3), 0.06, 0.1, 8, "z"))
G.append(cyl("barrel_breech", steel, (0, BY, -0.36), 0.058, 0.09, 8, "z"))
G.append(cyl("barrel_bore", dark, (0, BY, 0.772), 0.038, 0.006, 8, "z"))
G.append(ring("sight", iron, (0, BY + 0.085, 0.62), 0.03, 0.007, (0, 0, 1), 8, 3))
G.append(rod("sight_post", iron, (0, BY + 0.04, 0.62), (0, BY + 0.06, 0.62), 0.007, 3))
# the harpoon: rebar, with a head cut from a road sign
G.append(rod("spear", steel, (0, BY, 0.6), (0, BY, 1.12), 0.014, 5))
G.append(plate("spear_head", bleach, [(1.06, 0.0), (1.12, 0.075), (1.3, 0.0), (1.12, -0.075)], lambda z, x: (x, BY, z), 0.012))
G.append(plate("spear_head_mark", buoy, [(1.1, 0.0), (1.13, 0.04), (1.22, 0.0), (1.13, -0.04)], lambda z, x: (x, BY + 0.008, z), 0.006))
# the air: a fire extinguisher strapped alongside, its hose into the breech
EX = (-0.125, BY - 0.01)
G.append(lathe("extinguisher", buoy, (EX[0], EX[1], -0.3), (0, 0, 1), [(0, 0), (0.0, 0.05), (0.03, 0.068), (0.34, 0.068), (0.39, 0.04), (0.41, 0.03)], 8))
G.append(cyl("ext_valve", dark, (EX[0], EX[1], 0.135), 0.03, 0.06, 6, "z"))
G.append(box("ext_lever", iron, (EX[0], EX[1] + 0.045, 0.14), (0.025, 0.02, 0.11)))
G.append(box("ext_label", bleach, (EX[0] - 0.068, EX[1], -0.1), (0.006, 0.07, 0.14)))
G.append(tube("ext_hose", tyre, [(EX[0], EX[1], 0.16), (EX[0], EX[1] + 0.12, 0.2), (-0.03, BY + 0.11, -0.1), (0, BY + 0.05, -0.34)], 0.012, 4))
for z in (-0.2, 0.02):
    G.append(ring("ext_strap", web, (-0.06, BY - 0.005, z), 0.118, 0.01, (0, 0, 1), 10, 3))
# the stock: a crutch
G.append(tube("crutch", alu, [(-0.04, BY - 0.03, -0.38), (-0.045, BY - 0.07, -0.8)], 0.012, 5))
G.append(tube("crutch", alu, [(0.04, BY - 0.03, -0.38), (0.045, BY - 0.07, -0.8)], 0.012, 5))
G.append(box("crutch_pad", dark, (0, BY - 0.07, -0.82), (0.17, 0.055, 0.06), bevel=0.015))
G.append(rod("crutch_grip", dark, (-0.045, BY - 0.05, -0.58), (0.045, BY - 0.05, -0.58), 0.016, 5))
# the line: an extension-cord reel on the off side
RL = (0.15, BY - 0.02, -0.02)
for s in (-1, 1):
    G.append(cyl("reel_flange", cone, (RL[0] + s * 0.035, RL[1], RL[2]), 0.11, 0.012, 10, "x"))
G.append(cyl("reel_line", rope, RL, 0.08, 0.06, 8, "x"))
G.append(rod("reel_handle", dark, (RL[0] + 0.045, RL[1] + 0.06, RL[2]), (RL[0] + 0.09, RL[1] + 0.06, RL[2]), 0.012, 4))
G.append(rod("reel_axle", iron, (0.07, RL[1], RL[2]), (RL[0] + 0.05, RL[1], RL[2]), 0.012, 4))
G.append(tube("line", rope, [(RL[0], RL[1] + 0.08, RL[2] + 0.02), (0.07, BY + 0.03, 0.5), (0.012, BY + 0.012, 0.66)], 0.007, 3))
pivot("gear_harpoon", HP, G)

# ================================================================== TURBINE
T = []
HUB = 1.5
for k in range(7):                                       # a surveyor's ranging pole: red and white bands
    T.append(cyl("ranging_pole", buoy if k % 2 == 0 else bleach, (0, 0.1 + k * 0.2, 0), 0.036, 0.2, 6))
T.append(cyl("pole_spike", iron, (0, 1.42, 0), 0.036, 0.05, 6))
T.append(cyl("yaw_collar", steel, (0, HUB - 0.07, 0), 0.05, 0.05, 8))
# the ceiling fan: its motor housing is the generator, its canopy cup faces aft
T.append(lathe("fan_motor", bleach, (0, HUB, -0.07), (0, 0, 1), [(0, 0), (0.0, 0.07), (0.03, 0.115), (0.13, 0.125), (0.17, 0.09), (0.19, 0.05)], 10))
T.append(ring("fan_trim", brass, (0, HUB, 0.07), 0.123, 0.01, (0, 0, 1), 10, 3))
T.append(lathe("fan_canopy", bleach, (0, HUB, -0.07), (0, 0, -1), [(0, 0.03), (0.07, 0.03), (0.1, 0.065), (0.11, 0.065)], 8))
T.append(tube("tail_boom", galv, [(0, HUB, -0.16), (0, HUB + 0.03, -0.66)], 0.016, 5))
# tail vane: a one-way arrow sign
VZ0, VZ1 = -0.56, -1.0
T.append(plate("tail_sign", pool, [(VZ0, HUB - 0.09), (VZ1, HUB - 0.09), (VZ1, HUB + 0.15), (VZ0, HUB + 0.15)], lambda z, y: (0.0, y, z), 0.014))
arrow = [(VZ0 - 0.05, HUB + 0.0), (VZ0 - 0.05, HUB + 0.06), (VZ1 + 0.18, HUB + 0.06), (VZ1 + 0.18, HUB + 0.11), (VZ1 + 0.05, HUB + 0.03), (VZ1 + 0.18, HUB - 0.05), (VZ1 + 0.18, HUB + 0.0)]
for s in (-1, 1):
    T.append(plate("tail_arrow", bleach, arrow, lambda z, y, s=s: (s * 0.01, y, z), 0.006))
T.extend(bolts("tail_bolt", iron, [(0.012, HUB + 0.03, VZ0 - 0.03), (0.012, HUB + 0.03, VZ0 - 0.14)], 0.022, (1, 0, 0)))
T.append(rod("pull_chain", brass, (0.05, HUB - 0.11, 0.02), (0.05, HUB - 0.3, 0.02), 0.005, 3))
T.append(sphere("pull_bead", brass, (0.05, HUB - 0.31, 0.02), 0.018, 5, 3))
T.extend(sag("gen_cable", tyre, (0, HUB - 0.1, -0.03), (0.03, 0.7, -0.03), 0.02, 0.007, n=3, vertices=3)[0])
pivot("gear_turbine", O, T)

RP = (0, HUB, 0.14)
Rr = []
Rr.append(lathe("rotor_hub", brass, RP, (0, 0, 1), [(0, 0.07), (0.03, 0.06), (0.05, 0.0)], 8))
BL = [(bleach, 0.5), (bleach, 0.5), (pool, 0.44), (bleach, 0.5)]
for k, (mm, R1) in enumerate(BL):
    a = math.radians(45 + k * 90)
    ca, sa = math.cos(a), math.sin(a)
    def bp(r, w, dz, ca=ca, sa=sa):                      # a point on the blade: radius r, w across, pitched
        return (RP[0] + r * ca - w * sa, RP[1] + r * sa + w * ca, RP[2] + 0.01 + dz)
    Rr.append(rod("blade_iron", iron, bp(0.05, 0, 0), bp(0.2, 0, 0), 0.012, 4))
    w0, w1 = 0.065, 0.095
    Rr.append(slab("blade", mm, [bp(0.17, -w0, -0.02), bp(R1, -w1, -0.03), bp(R1, w1, 0.03), bp(0.17, w0, 0.02)], 0.012))
    if k == 3:                                           # the cracked one, splinted with tape
        Rr.append(slab("blade_tape", cone, [bp(0.3, -0.075, -0.034), bp(0.36, -0.078, -0.036), bp(0.36, 0.078, 0.036), bp(0.3, 0.075, 0.034)], 0.022))
pivot("gear_turbine_rotor", RP, Rr)

# ================================================================== RADAR
Ra = []
TOP = 1.5
Ra.append(tube("aerial_pole", galv, [(0, 0, 0), (0, TOP, 0)], 0.034, 6))
# the TV aerial it came with, still clamped on
AY = 1.12
Ra.append(tube("yagi_boom", alu, [(0.04, AY, -0.42), (0.04, AY, 0.4)], 0.012, 4))
for k, z in enumerate((-0.4, -0.26, -0.12, 0.02, 0.16, 0.3)):
    L = 0.3 - k * 0.036
    Ra.append(rod("yagi_element", alu, (0.04 - L, AY + 0.014, z), (0.04 + L, AY + 0.014, z), 0.009, 3))
Ra.append(box("yagi_clamp", iron, (0.02, AY, 0), (0.07, 0.05, 0.05)))
# the screen: a CRT monitor strapped to the pole, facing aft so the helm (and the camera) can read it
MY = 0.6
Ra.append(box("crt", bleach, (0, MY, -0.17), (0.32, 0.27, 0.3), bevel=0.025))
Ra.append(box("crt_back", bleach, (0, MY - 0.01, 0.0), (0.22, 0.2, 0.12), bevel=0.03))
Ra.append(box("crt_bezel", dark, (0, MY + 0.01, -0.322), (0.27, 0.21, 0.012)))
Ra.append(box("crt_screen", screen, (0, MY + 0.01, -0.33), (0.23, 0.17, 0.008)))
Ra.append(box("crt_stand", dark, (0, MY - 0.16, -0.15), (0.2, 0.05, 0.2), bevel=0.012))
Ra.append(strap("crt_strap", cone, [(0.0, MY - 0.14, -0.3), (0.0, MY + 0.14, -0.3), (0.0, MY + 0.14, 0.05), (0.0, MY - 0.14, 0.05)], 0.04, 0.008, across=(1, 0, 0)))
Ra.extend(sag("crt_cable", tyre, (0.09, MY + 0.05, 0.05), (0.03, TOP - 0.1, 0.02), 0.03, 0.007, n=4, vertices=3)[0])
# the drive: a cordless drill hose-clamped to the head of the pole, chuck up
Ra.append(cyl("drill_body", pool, (0.0, TOP + 0.05, 0.0), 0.045, 0.18, 8))
Ra.append(box("drill_grip", pool, (0.0, TOP - 0.04, -0.09), (0.055, 0.17, 0.07), rx=0.35, bevel=0.012))
Ra.append(box("drill_battery", dark, (0.0, TOP - 0.13, -0.13), (0.075, 0.06, 0.12), bevel=0.01))
Ra.append(cyl("drill_chuck", iron, (0.0, TOP + 0.17, 0.0), 0.028, 0.07, 6))
for y in (TOP - 0.02, TOP + 0.1):
    Ra.append(ring("drill_clamp", galv, (0, y, 0), 0.05, 0.007, (0, 1, 0), 8, 3))
pivot("gear_radar", O, Ra)

SP = (0, TOP + 0.21, 0)
Sc = []
Sc.append(rod("scan_shaft", iron, SP, (0, SP[1] + 0.2, 0), 0.012, 5))
Sc.append(rod("scan_arm", galv, (0, SP[1] + 0.16, -0.3), (0, SP[1] + 0.16, 0.2), 0.014, 4))
# the dish, tipped up, with its feed arm
AX = (0, math.sin(math.radians(24)), math.cos(math.radians(24)))
DC = (0, SP[1] + 0.2, 0.16)
Sc.append(lathe("dish", bleach, DC, AX, [(0, 0.0), (0.006, 0.1), (0.03, 0.2), (0.075, 0.3), (0.082, 0.305)], 10))
Sc.append(ring("dish_rim", concrete, tuple(DC[i] + AX[i] * 0.08 for i in range(3)), 0.305, 0.012, AX, 10, 3))
fp = tuple(DC[i] + AX[i] * 0.34 for i in range(3))
Sc.append(tube("feed_arm", galv, [(0, DC[1] - 0.26, DC[2] + 0.14), fp], 0.01, 4))
Sc.append(box("feed_horn", dark, fp, (0.06, 0.06, 0.09), bevel=0.01))
Sc.append(plate("dish_patch", galv, [(-0.04, 0.05), (0.1, 0.07), (0.09, 0.19), (-0.05, 0.17)], lambda x, y: (x + 0.08, DC[1] + y * math.cos(math.radians(24)) - 0.02 + 0.03, DC[2] + 0.05 + y * 0.2), 0.008))
# balanced by a paint tin on the other end of the arm
Sc.append(cyl("paint_tin", buoy, (0, SP[1] + 0.07, -0.3), 0.075, 0.15, 8))
Sc.append(cyl("paint_tin_lid", galv, (0, SP[1] + 0.15, -0.3), 0.078, 0.012, 8))
Sc.append(ring("paint_tin_handle", iron, (0, SP[1] + 0.15, -0.3), 0.07, 0.006, (0, 0, 1), 8, 3, 0, 180))
Sc.append(box("paint_drip", bleach, (0.072, SP[1] + 0.08, -0.3), (0.012, 0.09, 0.05)))
pivot("gear_radar_scanner", SP, Sc)

# ================================================================== SEATS (Phase 2, Batch 4): the bigger vessels' mounts
# Each seat is built about the machine's flange (its origin) and reaches DOWN to the deck: `_low` seats (crane, harpoon)
# stand LOW m tall, `_mast` seats (turbine, radar) MAST m, so a seat and its machine share one transform and one scale.
# The three tiers are the fleet's progression, told in how well the thing is made rather than in how much metal:
#   t1 (the Trimaran), rigged:     a drum of concrete ratchet-strapped down; a scaffold pole on guy ropes
#   t2 (the Brig), fitted:         a dock bollard with a welded flange; a section of radio-mast lattice
#   t3 (the Ironwake), engineered: a lorry crane's slewing pedestal; a street-lamp column with its junction box
LOW, MAST = 0.45, 0.75
paint_blk = mat("#2F3336", "steel", 0.6, 0.35)
primer = mat("#9A4A33", "steel", 0.8, 0.3)
plate_blue = mat("#3E6A8C", "plain", 0.6)
ply = mat("#A88D66", "wood", 0.9)
grey_box = mat("#8E979A", "plain", 0.7)
drumblue = mat("#3E6A8C", "steel", 0.6, 0.33)
drumred = mat("#B4473B", "steel", 0.6, 0.34)
glass = mat("#27425C", "plain", 0.2, 0.4)
paper = mat("#DCCFAE", "cloth", 0.9)
SEATS = []


def flange(q, r, mt, y=0.0, n=10, t=0.025, bolts_n=6):
    q.append(cyl("seat_flange", mt, (0, y - t / 2, 0), r, t, n))
    for k in range(bolts_n):
        a = 2 * math.pi * k / bolts_n
        q.append(box("seat_bolt", iron, (math.cos(a) * r * 0.78, y + 0.008, math.sin(a) * r * 0.78), (0.025, 0.02, 0.025)))


# -- t1: rigged
q = []
q.append(lathe("t1_drum", drumred, (0, -LOW, 0), (0, 1, 0), [(0, 0.0), (0.0, 0.24), (0.02, 0.25), (LOW - 0.08, 0.25), (LOW - 0.08, 0.0)], 10))
q.append(cyl("t1_concrete", concrete, (0, -0.075, 0), 0.235, 0.02, 10))
q.append(lathe("t1_brakedrum", steel, (0, -0.07, 0), (0, 1, 0), [(0, 0.15), (0.05, 0.15), (0.05, 0.11), (0.07, 0.11), (0.07, 0.0)], 10))
for k in range(4):                                    # ratchet straps from the drum's rim out to deck eyes
    a = math.pi / 4 + k * math.pi / 2
    top = (math.cos(a) * 0.25, -0.1, math.sin(a) * 0.25)
    foot = (math.cos(a) * 0.52, -LOW, math.sin(a) * 0.52)
    q.append(strap("t1_strap", cone if k % 2 else pool, [top, foot], 0.035, 0.006, (-math.sin(a), 0, math.cos(a))))
    q.append(ring("t1_eye", galv, foot, 0.03, 0.008, (0, 1, 0), 6, 3))
pivot("seat_t1_low", O, q); SEATS.append("seat_t1_low")
q = []
q.append(tube("t1_pole", galv, [(0, -MAST, 0), (0, 0, 0)], 0.03, 6))
q.append(box("t1_pad", ply, (0, -MAST + 0.02, 0), (0.32, 0.04, 0.32)))
for y in (-MAST + 0.12, -0.12):
    q.append(box("t1_clamp", iron, (0.035, y, 0), (0.05, 0.07, 0.08)))
for k in range(3):                                    # guy ropes from the top clamp to the deck
    a = k * 2 * math.pi / 3 + 0.4
    q.append(rod("t1_guy", rope, (0, -0.12, 0), (math.cos(a) * 0.6, -MAST, math.sin(a) * 0.6), 0.007, 3))
    q.append(ring("t1_guy_eye", galv, (math.cos(a) * 0.6, -MAST, math.sin(a) * 0.6), 0.025, 0.007, (0, 1, 0), 6, 3))
flange(q, 0.09, steel, 0.0, 8, 0.02, 4)
pivot("seat_t1_mast", O, q); SEATS.append("seat_t1_mast")

# -- t2: fitted
q = []
q.append(lathe("t2_bollard", paint_blk, (0, -LOW, 0), (0, 1, 0), [(0, 0.0), (0.0, 0.22), (0.05, 0.22), (0.07, 0.17), (LOW - 0.12, 0.15), (LOW - 0.08, 0.2), (LOW - 0.05, 0.2), (LOW - 0.05, 0.0)], 12))
q.append(lathe("t2_bollard_chip", steel, (0, -0.08, 0), (0, 1, 0), [(0, 0.202), (0.03, 0.202)], 12, arc=(30, 120)))
q.append(box("t2_deckplate", primer, (0, -LOW + 0.008, 0), (0.62, 0.016, 0.62)))
for sx in (-1, 1):
    for sz in (-1, 1):
        q.append(box("t2_deckbolt", iron, (sx * 0.25, -LOW + 0.025, sz * 0.25), (0.032, 0.02, 0.032)))
for k in range(4):                                    # gussets welded between the flange and the bollard's head
    a = k * math.pi / 2
    q.append(panel("t2_gusset", primer, [(0.0, 0.0), (0.1, 0.0), (0.0, -0.09)], lambda u, v, a=a: (math.cos(a) * (0.12 + u), v - 0.03, math.sin(a) * (0.12 + u)), 0.012))
flange(q, 0.2, primer, 0.0, 12, 0.03, 8)
pivot("seat_t2_low", O, q); SEATS.append("seat_t2_low")
q = []
LR = 0.17
legs = [(math.cos(a) * LR, math.sin(a) * LR) for a in (math.pi / 2, math.pi / 2 + 2 * math.pi / 3, math.pi / 2 + 4 * math.pi / 3)]
for (x, z) in legs:
    q.append(rod("t2_leg", galv, (x, -MAST, z), (x * 0.7, 0, z * 0.7), 0.016, 5))
nb = 4
for k in range(nb):                                   # the zigzag lacing of a radio-mast section
    y0, y1 = -MAST + k * MAST / nb, -MAST + (k + 1) * MAST / nb
    f0, f1 = 1 - 0.3 * (k / nb), 1 - 0.3 * ((k + 1) / nb)
    for i in range(3):
        a, b2 = legs[i], legs[(i + 1) % 3]
        q.append(rod("t2_lace", galv, (a[0] * f0, y0, a[1] * f0), (b2[0] * f1, y1, b2[1] * f1), 0.007, 3))
q.append(box("t2_mast_foot", primer, (0, -MAST + 0.008, 0), (0.5, 0.016, 0.5)))
q.append(tube("t2_conduit", dark, [(legs[0][0] + 0.03, -MAST, legs[0][1]), (legs[0][0] * 0.72 + 0.03, -0.05, legs[0][1] * 0.72)], 0.012, 4))
flange(q, 0.13, primer, 0.0, 10, 0.025, 6)
pivot("seat_t2_mast", O, q); SEATS.append("seat_t2_mast")

# -- t3: engineered
q = []
q.append(lathe("t3_pedestal", galv, (0, -LOW, 0), (0, 1, 0), [(0, 0.0), (0.0, 0.3), (0.035, 0.3), (0.04, 0.2), (LOW - 0.06, 0.16), (LOW - 0.04, 0.22), (LOW - 0.02, 0.22), (LOW - 0.02, 0.0)], 14))
for k in range(10):                                   # the base flange's ring of bolts
    a = 2 * math.pi * k / 10
    q.append(box("t3_basebolt", iron, (math.cos(a) * 0.26, -LOW + 0.045, math.sin(a) * 0.26), (0.029, 0.025, 0.029)))
q.append(box("t3_makerplate", plate_blue, (0, -LOW * 0.55, 0.185), (0.12, 0.07, 0.01)))
q.append(cyl("t3_grease", brass, (0.17, -0.06, 0.1), 0.01, 0.03, 5))
q.append(tube("t3_cable", dark, [(-0.3, -LOW + 0.02, 0.05), (-0.22, -LOW + 0.02, 0.05), (-0.19, -LOW * 0.6, 0.05)], 0.014, 4))
q.append(box("t3_gland", grey_box, (-0.19, -LOW * 0.6, 0.05), (0.05, 0.05, 0.05)))
flange(q, 0.22, galv, 0.0, 14, 0.03, 10)
pivot("seat_t3_low", O, q); SEATS.append("seat_t3_low")
q = []
q.append(lathe("t3_column", galv, (0, -MAST, 0), (0, 1, 0), [(0, 0.0), (0.0, 0.16), (0.03, 0.16), (0.04, 0.085), (MAST, 0.06), (MAST, 0.0)], 10))
for k in range(6):
    a = 2 * math.pi * k / 6
    q.append(box("t3_colbolt", iron, (math.cos(a) * 0.13, -MAST + 0.04, math.sin(a) * 0.13), (0.025, 0.02, 0.025)))
q.append(box("t3_door", galv, (0, -MAST + 0.3, 0.083), (0.07, 0.18, 0.012)))
q.append(box("t3_door_lock", iron, (0, -MAST + 0.26, 0.09), (0.015, 0.015, 0.008)))
q.append(box("t3_junction", grey_box, (0.14, -MAST + 0.16, 0), (0.12, 0.16, 0.08)))
q.append(tube("t3_junction_cable", dark, [(0.14, -MAST + 0.08, 0), (0.14, -MAST + 0.02, 0.0), (0.3, -MAST + 0.02, 0.0)], 0.012, 4))
flange(q, 0.1, galv, 0.0, 10, 0.02, 6)
pivot("seat_t3_mast", O, q); SEATS.append("seat_t3_mast")

# ================================================================== FLEET FITTINGS (Batch 4): origin at deck contact, +Z forward
FIT = []
# -- the crate: a steel site job box with a plastic fish crate on it, strapped down
q = [box("fc_jobbox", drumblue, (0, 0.28, 0), (0.95, 0.5, 0.55), bevel=0.02)]
q.append(box("fc_jobbox_lid", drumblue, (0, 0.55, 0), (0.98, 0.06, 0.58)))
for sx in (-1, 1):
    q.append(box("fc_hasp", galv, (sx * 0.25, 0.47, 0.285), (0.05, 0.08, 0.02)))
    q.append(box("fc_skid", galv, (sx * 0.38, 0.02, 0), (0.06, 0.04, 0.6)))
q.append(box("fc_padlock", brass, (0.25, 0.42, 0.3), (0.04, 0.05, 0.02)))
q.append(box("fc_label", bleach, (-0.2, 0.32, 0.278), (0.26, 0.12, 0.01)))
q.append(box("fc_fishcrate", buoy, (0.05, 0.75, -0.02), (0.72, 0.34, 0.46)))
q.append(box("fc_fishcrate_in", dark, (0.05, 0.8, -0.02), (0.64, 0.3, 0.38)))
for sx in (-1, 1):
    q.append(box("fc_fishcrate_hand", dark, (0.05 + sx * 0.362, 0.85, -0.02), (0.01, 0.06, 0.16)))
q.append(strap("fc_strap", web, [(-0.5, 0.0, 0.1), (-0.5, 0.93, 0.1), (0.5, 0.93, 0.1), (0.5, 0.0, 0.1)], 0.04, 0.006, (0, 0, 1)))
pivot("fleet_crate", O, q); FIT.append("fleet_crate")
# -- the compass: a car-dash ball compass on a bent bracket, its card lit; a laminated chart bungeed beside it
q = [box("fp_post", galv, (0, 0.45, 0), (0.06, 0.9, 0.06))]
q.append(box("fp_bracket", galv, (0, 0.9, 0.06), (0.18, 0.02, 0.18)))
q.append(sphere("fp_ball", glass, (0, 0.98, 0.07), 0.07, 10, 6))
q.append(cyl("fp_ball_base", dark, (0, 0.92, 0.07), 0.075, 0.03, 10))
q.append(box("fp_card", m.lens, (0, 0.985, 0.07), (0.1, 0.01, 0.1)))
q.append(box("fp_chart", paper, (0.1, 0.72, 0.05), (0.17, 0.22, 0.01), rz=0.12))
q.append(rod("fp_bungee", cone, (0.0, 0.7, 0.06), (0.2, 0.68, 0.06), 0.008, 3))
q.append(box("fp_foot", galv, (0, 0.01, 0), (0.2, 0.02, 0.2)))
pivot("fleet_compass", O, q); FIT.append("fleet_compass")
# -- the drums: two steel drums on their sides in an angle-iron cradle, a plastic one standing, a hand pump
q = []
for k, (z, col) in enumerate(((-0.3, drumblue), (0.3, drumred))):
    q.append(lathe("fd_drum", col, (-0.45, 0.33, z), (1, 0, 0), [(0, 0.0), (0.0, 0.27), (0.02, 0.28), (0.86, 0.28), (0.88, 0.27), (0.88, 0.0)], 10))
    for t in (0.28, 0.6):
        q.append(lathe("fd_hoop", col, (-0.45 + t, 0.33, z), (1, 0, 0), [(0, 0.29), (0.03, 0.29)], 10))
    q.append(lathe("fd_label", bleach, (-0.45 + 0.35, 0.33, z), (1, 0, 0), [(0, 0.283), (0.16, 0.283)], 10, arc=(-50, 50)))
for x in (-0.38, 0.36):
    q.append(box("fd_cradle", steel, (x, 0.05, 0), (0.06, 0.1, 1.2)))
    for z in (-0.3, 0.3):
        q.append(box("fd_chock", steel, (x, 0.1, z), (0.06, 0.06, 0.4)))
q.append(lathe("fd_plastic", pool, (0.7, 0.0, 0.0), (0, 1, 0), [(0, 0.0), (0.0, 0.26), (0.85, 0.26), (0.9, 0.2), (0.9, 0.0)], 10))
q.append(cyl("fd_pump", buoy, (0.7, 1.05, 0.05), 0.04, 0.3, 6))
q.append(rod("fd_pump_handle", iron, (0.7, 1.18, 0.05), (0.85, 1.2, 0.05), 0.012, 4))
q.append(tube("fd_hose", tyre, [(0.7, 1.0, 0.09), (0.6, 0.7, 0.35), (0.25, 0.65, 0.35)], 0.018, 4))
pivot("fleet_drums", O, q); FIT.append("fleet_drums")
# -- the console: a car's dashboard and steering column in an angle-iron frame, a CB radio, a plywood chart shelf
q = []
for sx in (-1, 1):
    for sz in (-1, 1):
        q.append(box("fn_frame_leg", steel, (sx * 0.42, 0.45, sz * 0.22), (0.04, 0.9, 0.04)))
q.append(box("fn_shelf", ply, (0, 0.9, 0), (0.92, 0.03, 0.5)))
q.append(box("fn_dash", dark, (0, 1.05, 0.08), (0.9, 0.3, 0.3), rx=0.35))
for x in (-0.15, 0.15):
    q.append(cyl("fn_dial", glass, (x, 1.12, 0.2), 0.08, 0.02, 10, "z"))
q.append(rod("fn_column", dark, (0, 0.95, 0.2), (0, 1.1, 0.42), 0.03, 6))
q.append(ring("fn_wheel", dark, (0, 1.13, 0.45), 0.19, 0.02, (0, 0.5, 1), 14, 4))
q.append(box("fn_cb", iron, (0.3, 0.97, -0.05), (0.2, 0.06, 0.16)))
q.append(tube("fn_cb_cord", dark, [(0.34, 0.97, 0.03), (0.4, 0.8, 0.12), (0.36, 0.7, 0.2)], 0.008, 3))
q.append(box("fn_handset", dark, (0.36, 0.68, 0.22), (0.05, 0.1, 0.03)))
q.append(box("fn_chart", paper, (-0.2, 0.92, -0.1), (0.4, 0.01, 0.28)))
q.append(box("fn_panel", ply, (0, 0.45, 0.24), (0.84, 0.8, 0.02)))
pivot("fleet_console", O, q); FIT.append("fleet_console")

# -- davits (the Brig and the Ironwake): two bent scaffold-pipe arms at the rail, a spreader between their heads, the
#    falls down to slings. Origin at deck level on the rail, +X outboard; the vehicle the game stows hangs under them
#    (its spot in src/game/vehicles.ts stowSpots: 1.0 m outboard, hoisted clear of the rail: the falls end 1.2 m up)
q = []
DX, DH, FE = 1.0, 2.4, 1.2
for z in (-0.75, 0.75):
    pts = [(0, 0, z), (0, DH - 0.35, z), (0.25, DH - 0.05, z), (DX * 0.7, DH, z), (DX, DH - 0.1, z)]
    q.append(tube("dv_arm", galv, pts, 0.045, 6))
    q.append(box("dv_foot", primer, (0, 0.01, z), (0.22, 0.02, 0.22)))
    q.append(box("dv_block", iron, (DX, DH - 0.22, z), (0.07, 0.14, 0.05)))
    q.append(rod("dv_fall", rope, (DX, DH - 0.29, z), (DX, FE, z), 0.012, 3))
    q.append(ring("dv_hook", iron, (DX, FE - 0.04, z), 0.04, 0.01, (0, 0, 1), 8, 3, 180, 360))
    q.append(rod("dv_sling", web, (DX, FE - 0.08, z), (DX - 0.35, FE - 0.75, z), 0.02, 3))
    q.append(rod("dv_sling", web, (DX, FE - 0.08, z), (DX + 0.35, FE - 0.75, z), 0.02, 3))
    q.append(box("dv_cleat", iron, (0.07, 0.9, z), (0.03, 0.12, 0.05)))
    q.append(rod("dv_tail", rope, (DX, DH - 0.29, z), (0.08, 0.95, z), 0.01, 3))
q.append(tube("dv_spreader", galv, [(DX * 0.7, DH + 0.02, -0.78), (DX * 0.7, DH + 0.02, 0.78)], 0.035, 6))
pivot("fleet_davits", O, q); FIT.append("fleet_davits")

NODES = ["gear_crane", "gear_harpoon_base", "gear_harpoon", "gear_turbine", "gear_turbine_rotor", "gear_radar", "gear_radar_scanner"] + SEATS + FIT
finish(args["out"], "Reforged gear kit (crane, harpoon, turbine, radar)", tags=("gear", "fleet"), nodes=NODES)
s = bpy.context.scene
brief = json.loads(s["gitcraft_brief"])
brief.update(tags=["scrap-tide", "gear", "fleet", "reforged"], frame="each machine about its own mounting flange (y up, +Z forward, metres)")
s["gitcraft_brief"] = json.dumps(brief)
bpy.ops.wm.save_as_mainfile(filepath=args["out"], compress=True)
