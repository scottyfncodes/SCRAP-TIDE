"""CONCEPT BLOCKOUT, not a game asset: the Ironwake reforged (MeshCraft run_script).

What she is: the twin steel hulls stay (bare galvanised steel, red-lead trim: As Found). Three things she was built
from that the world will recognise:
- the rig: a wind-turbine blade stood on its root as a rigid wing sail, bolted into a cut ring of its own hub and
  turning on the turbine's pitch bearing, the way it turned on the tower. White GRP, red tip bands, one taped repair;
- the cross-structure: military Bailey-bridge panels, olive drab, pinned end to end as her fore and aft crossbeams;
- the wheelhouse: a container crane's operator cab, raked glazing and all, on a stub of its trolley frame.

Frame: HULLS.ironwake (two hulls of L 13, half-beam 1.15, centres at x = +/-2.7): metres, y = 0 at the waterline,
bow = +Z, +x = port. The rig stands at the old mast foot (z 0.8); the helm stays at x 1.3, z -5.3. Block level only.
See docs/reforged/reopened/.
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
root, m = start("concept_ironwake")
P = []

galvh = mat("#A2A59C", "steel", 0.6, 0.3)        # As Found: weathered galvanising
lead = mat("#8C4B3B", "steel", 0.8, 0.3)         # red-lead primer on the trim
rust = mat("#6B3F27", "metal", 0.9, 0.3)
deckc = mat("#6F7F76", "metal", 0.7, 0.5)
olive = mat("#5E6B45", "steel", 0.8, 0.3)        # Bailey panels: the colour they were issued in
gun = mat("#4A4F57", "metal", 0.6, 0.7)
blade = mat("#E9E6DD", "plastic", 0.6)           # turbine-blade GRP
tipred = mat("#C2443A", "plastic", 0.6)
tape = mat("#8E9A97", "cloth", 0.8)
hubc = mat("#B9BEBD", "metal", 0.5, 0.6)
cab = mat("#E8E4D8", "steel", 0.6, 0.3)
cabblue = mat("#3E6E8E", "steel", 0.6, 0.3)
glass = mat("#34404A", "plain", 0.9)
galv = mat("#A3AAA6", "metal", 0.5, 0.6)
yellowp = mat("#E5B23A", "steel", 0.6, 0.3)
tyre = mat("#2E3033", "rubber", 0.95)

CX, HL, HW, SH = 2.7, 6.5, 1.15, 1.3
def w(z):
    t = (z - 3.2) / (HL - 3.2)
    return HW * (1 - t ** 1.6) if z > 3.2 else (HW if z > -5.0 else HW * (1 - 0.3 * (-5.0 - z) / 1.5))
SEC = [(1, SH), (1, -0.15), (0, -0.9), (-1, -0.15), (-1, SH)]
def sec(v):
    f = v * (len(SEC) - 1)
    i = min(int(f), len(SEC) - 2)
    t = f - i
    return tuple(a + (b - a) * t for a, b in zip(SEC[i], SEC[i + 1]))
for s in (1, -1):
    cx = s * CX
    def hull(u, v, cx=cx):
        z = -HL + 2 * HL * u
        k, y = sec(v)
        yy = y + (0.25 * max(0, (z - 3.5) / 3.0)) if y > 1 else y
        return (cx + k * max(0.02, w(z)), yy, z)
    P.append(sheet("hull", galvh, hull, 14, 4))
    P.append(sheet("deck", deckc, lambda u, v, cx=cx: (cx + (2 * v - 1) * max(0.02, w(-HL + 2 * HL * u)) * 0.98, SH + 0.01 + 0.25 * max(0, (-HL + 2 * HL * u - 3.5) / 3.0), -HL + 2 * HL * u), 14, 1))
    for k in (1, -1):
        P.append(tube("sheer_strake", lead, [(cx + k * max(0.03, w(z)) * 1.01, SH - 0.06 + 0.25 * max(0, (z - 3.5) / 3.0), z) for z in [-HL + 0.05 + i * (2 * HL - 0.1) / 12 for i in range(13)]], 0.06, 5))
        P.append(tube("rust_band", rust, [(cx + k * max(0.03, w(z)) * 1.005, 0.05, z) for z in [-HL + 0.3 + i * (2 * HL - 1.0) / 12 for i in range(13)]], 0.07, 5))
    P.append(box("transom", galvh, (cx, 0.3, -HL), (HW * 1.4, 1.9, 0.05)))
    for z in (-3.0, 0.0, 3.0):
        P.append(ring("fender", tyre, (cx + s * (HW + 0.1), 0.7, z), 0.3, 0.11, normal=(1, 0, 0)))

# ------------------------------------------------------------------ bridge deck and two Bailey-bridge crossbeams
BY = SH + 0.35
P.append(box("bridge_deck", deckc, (0, BY, -1.1), (2 * CX, 0.08, 8.6)))
def bailey(z, x0, x1, y0, h=1.45):
    q = []
    q += [rod("chord", olive, (x0, y0, z), (x1, y0, z), 0.07), rod("chord", olive, (x0, y0 + h, z), (x1, y0 + h, z), 0.07)]
    n = 4
    for k in range(n + 1):
        x = x0 + (x1 - x0) * k / n
        q.append(rod("post", olive, (x, y0, z), (x, y0 + h, z), 0.055))
    for k in range(n):
        xa, xb = x0 + (x1 - x0) * k / n, x0 + (x1 - x0) * (k + 1) / n
        xm = (xa + xb) / 2
        q.append(rod("diag", olive, (xa, y0 + h, z), (xm, y0, z), 0.045))
        q.append(rod("diag", olive, (xm, y0, z), (xb, y0 + h, z), 0.045))
    for x in (x0, (x0 + x1) / 2, x1):
        q.append(cyl("pin", yellowp, (x, y0 + 0.05, z), 0.07, 0.3, 8, "z"))
    return q
for z in (3.25, -5.45):
    P += bailey(z, -CX - 0.2, 0.0, BY - 0.1)
    P += bailey(z, 0.0, CX + 0.2, BY - 0.1)
for s in (1, -1):
    P.append(tube("rail", galv, [(s * (CX + HW - 0.1), SH, 3.0), (s * (CX + HW - 0.1), SH + 1.0, 2.7), (s * (CX + HW - 0.1), SH + 1.0, -5.3), (s * (CX + HW - 0.1), SH, -5.6)], 0.035, 5))

# ------------------------------------------------------------------ the wheelhouse: a container crane's operator cab
CZ0, CZ1, CY0 = -4.6, -2.7, BY + 0.85
P.append(box("trolley_stub", gun, (0.4, BY + 0.42, (CZ0 + CZ1) / 2), (2.4, 0.84, 1.6)))
P.append(box("cab", cab, (0.4, CY0 + 1.0, (CZ0 + CZ1) / 2), (2.2, 2.0, CZ1 - CZ0)))
P.append(box("cab_band", cabblue, (0.4, CY0 + 0.3, (CZ0 + CZ1) / 2), (2.24, 0.45, CZ1 - CZ0 + 0.04)))
P.append(box("cab_glazing", glass, (0.4, CY0 + 1.1, CZ1 + 0.18), (1.9, 1.3, 0.04), rx=0.35))
P.append(box("cab_floor_window", glass, (0.4, CY0 + 0.02, CZ1 - 0.3), (1.4, 0.03, 0.5)))
for s in (1, -1):
    P.append(box("cab_side_win", glass, (0.4 + s * 1.11, CY0 + 1.2, (CZ0 + CZ1) / 2 + 0.2), (0.02, 0.9, 1.1)))
P.append(box("cab_roof", cabblue, (0.4, CY0 + 2.04, (CZ0 + CZ1) / 2), (2.3, 0.08, CZ1 - CZ0 + 0.1)))
P.append(cyl("beacon", tipred, (1.2, CY0 + 2.2, CZ0 + 0.3), 0.1, 0.2, 8))
# the helm, open on the bridge deck behind the cab (x 1.3, z -5.3)
P.append(box("pedestal", gun, (1.3, BY + 0.55, -5.15), (0.3, 1.1, 0.3)))
P.append(ring("helm_wheel", tyre, (1.3, BY + 1.45, -5.32), 0.4, 0.04, normal=(0, 0, 1)))

# ------------------------------------------------------------------ the rig: a wind-turbine blade as a wing sail
MZ = 0.8
P.append(cyl("pitch_bearing", yellowp, (0, BY + 0.12, MZ), 0.95, 0.2, 18))
P.append(cyl("bearing_bolts", gun, (0, BY + 0.24, MZ), 0.85, 0.06, 18))
P.append(lathe("hub_ring", hubc, (0, BY + 0.2, MZ), (0, 1, 0), [(0, 0.9), (0.5, 0.82), (0.9, 0.6), (0.9, 0.0)], 16))
SPAN, Y0 = 11.5, BY + 0.9
def chord(t):
    # round root, maximum chord about a quarter of the way out, a slim tip
    return 0.75 + (1.65 - 0.75) * min(1, t / 0.22) if t < 0.22 else 1.65 - (1.65 - 0.38) * ((t - 0.22) / 0.78) ** 0.85
def thick(t):
    return 0.75 if t < 0.05 else max(0.09, 0.75 * (1 - min(1, (t - 0.05) / 0.35)) + 0.12 * min(1, (t - 0.05) / 0.35))
def bladept(u, v, off=0.0, grow=1.0):
    t = u
    c, th = chord(t) * grow, thick(t) * grow
    a = 2 * math.pi * v
    # an airfoil: rounded leading edge forward (+z), sharp trailing edge aft
    zc = math.cos(a)
    zz = (0.35 * c) * zc if zc > 0 else (0.65 * c) * zc
    xx = 0.5 * th * math.sin(a) * (1 - 0.6 * max(0, -zc))
    tw = math.radians(12 * t)                           # a little twist toward the tip
    return (xx * math.cos(tw) - zz * math.sin(tw) + off, Y0 + SPAN * t, MZ + xx * math.sin(tw) + zz * math.cos(tw))
P.append(sheet("blade", blade, lambda u, v: bladept(u * 0.86, v), 18, 12))
P.append(sheet("blade_tip_band", tipred, lambda u, v: bladept(0.86 + 0.06 * u, v, grow=1.01), 2, 12))
P.append(sheet("blade_tip", blade, lambda u, v: bladept(0.92 + 0.08 * u, v), 3, 12))
P.append(sheet("blade_tape", tape, lambda u, v: bladept(0.5 + 0.035 * u, v, grow=1.015), 1, 12))
for s in (1, -1):                                        # two braces from the hub ring to the bridge deck
    P.append(rod("brace", galv, (s * 0.55, BY + 1.0, MZ), (s * 2.0, BY + 0.05, MZ - 1.2), 0.05))

body(P, "concept_ironwake_mesh")
finish(args["out"], "CONCEPT: Ironwake with a wind-turbine blade wing sail", tags=("concept",), nodes=["concept_ironwake_mesh"])
