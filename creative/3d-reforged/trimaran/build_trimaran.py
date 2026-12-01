"""Scrap Trimaran, reforged (MeshCraft run_script): the second vessel, built the way the Patchwork Skiff was.

WHAT SHE WAS: the front two thirds of a yellow school bus. Its back third, axle and engine went for scrap. Each part
has a job:
- the keel: a steel box pontoon from a drowned floating dock, raked at the bow, with its draft marks still painted
  on. It is what floats her; the bus is carried;
- the floats: two aircraft drop tanks, bare aluminium, with tail fins. They were already sealed, streamlined and
  light. They sit where the old outrigger floats sat (x = +/-4.375);
- the akas: highway guardrail (W-beam), laid across the keel ON THE BUS'S OLD AXLE LINES. They pass through the
  wheel arches and land on saddles on the tanks, with a guardrail terminal end flaring outboard of each tank. Two
  more lengths run fore and aft on the keel as bearers under the bus floor. The I-beam guardrail posts are the
  diagonal braces;
- the mast: a street-lamp column, stepped through the roof hatch to the bus floor. Its lamp head is the masthead
  light;
- the sail: the skin of a tall roadside pylon sign, carried above the roof (built in code: src/ship/shipModel.ts);
- the helm: the bus's own steering column and big flat wheel, moved aft onto the pontoon deck with the driver's seat.
  A cable runs from the column to a quadrant on the rudder stock, and the rudder is a cut road-works sign;
- one repair you can see: a window pane replaced by a riveted road sign, and a tarp across the cut end.
Colour: school-bus yellow over most of her (paint colour 1), black rub rails and bumper (paint colour 2), a white roof,
aluminium tanks and a grey pontoon. Rust only where water sits.

Frame: the sloop's (HULLS.sloop in src/ship/shipModel.ts): metres, y = 0 at the waterline, bow = game +Z, +x = PORT,
scale 1. Hull length 10 m (z -5..5). The layout block below is mirrored by REFORGED.sloop in shipModel.ts; change
them together. The runner and balloon stow where they always did (src/game/vehicles.ts stowSpots).

Nodes: `tb_scrap_trimaran_mesh` is the boat as found. `trimaran_wheel` is the steering wheel (the game turns it about
the column), `trimaran_rudder` the rudder (scaled by the Wide-Blade Rudder), `stage_*` the refit dress, `up_*` one per
upgrade, `mount_*` the seats for the moving gear-kit machines and the two vehicle cradles. See README.md beside this.
"""
import math, os, sys, json, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "3d-sloop", "upgrades"))
sys.path.insert(0, os.path.join(HERE, ".."))
import _sloopkit
from _sloopkit import *
from _forge import *
from engine.procedural.builders import HULLS

_sloopkit.H = HULLS["sloop"]
rnd = random.Random(1971)
root, m = start("tb_scrap_trimaran")

# ------------------------------------------------------------------ layout (game metres) -- mirrored in shipModel.ts
KY0, KY1 = -0.55, 0.55            # keel pontoon: bottom, top (= the aft deck)
KW = 0.85                         # keel half-width
KZ0, KZ1, KBOW = -4.95, 3.7, 4.95  # keel stern, start of the bow rake, stem head
DECK = KY1 + 0.03                 # aft deck plate
FL = 0.95                         # bus floor (sits on the guardrails)
SKIRT = 0.8                       # bottom edge of the bus side panels
SILL, WTOP, EAVE, CROWN = 2.02, 2.7, 3.1, 3.3   # window sill, window top, roof edge, roof crown
BW = 1.22                         # bus half-width
ZC, ZW, ZB, ZBUMP = -2.3, 2.85, 4.12, 4.25      # the cut, windscreen, front of the bonnet, bumper
AXLE_F, AXLE_R = 3.45, -1.55      # the bus's axle lines = the guardrail akas (the front one under the bonnet)
ARCH = 0.52                       # wheel-arch radius
TX, TY, TR, TL, TZ = 4.375, 0.25, 0.38, 7.4, -2.6   # drop tanks: x, axis height, radius, length, tail z
MAST_Z, MAST_TOP = 1.0, 9.6       # lamp column: station, top
HELM_Z = -3.75                    # steering column: hub station
HUB = (0.0, 1.5, HELM_Z)          # wheel hub (the captain sits aft of it, at SEAT_Z)
TILT = math.radians(56)           # the column rises 56 deg toward the driver, so the wheel lies nearly flat, as on a bus
SEAT_Z = -4.3


def roof_y(x):
    return EAVE + (CROWN - EAVE) * (1 - (x / BW) ** 2)


# ------------------------------------------------------------------ materials (palette roles; names matter in game)
yellow = mat("#E2A12C", "steel", 0.6, 0.3)      # GC_Steel_e2a12c_m3: school-bus yellow      <- paint colour 1
black = mat("#2B2E33", "steel", 0.7, 0.3)       # GC_Steel_2b2e33_m3: rub rails, bumper, trim <- paint colour 2
roofw = mat("#E6E0D0", "steel", 0.6, 0.31)      # the white roof (not paint)
glass = mat("#34404A", "plain", 0.9)            # windows: deep shadow, never black
rubber = mat("#2E3033", "rubber", 0.95)
pont = mat("#5A6068", "metal", 0.7, 0.5)        # the pontoon's grey
pont_dk = mat("#454B52", "metal", 0.75, 0.5)
primer = mat("#8C4B3B", "metal", 0.8, 0.31)     # red lead
scab = mat("#8A4526", "metal", 0.9, 0.2)        # rust where the water sits
algae = mat("#2E4A3E", "plain", 0.95)           # the boot line: weed at the waterline
alu = mat("#BAC0BF", "metal", 0.4, 0.8)         # drop tanks
alu_dk = mat("#8E9697", "metal", 0.45, 0.8)
galv = mat("#A3AAA6", "metal", 0.5, 0.6)        # guardrail, lamp column, scaffold
galv_dk = mat("#7E8682", "metal", 0.55, 0.6)     # the guardrail's valley, in shadow
iron = mat("#4A4F57", "metal", 0.6, 0.7)
steel = mat("#6F7F76", "metal", 0.55, 0.6)
stencil = mat("#C9473A", "plain", 0.7)          # the tanks' red band
markw = mat("#E8E2D2", "plain", 0.7)            # draft marks, stencils
vinyl = mat("#7A2A22", "cloth", 0.9)            # the driver's seat
benchg = mat("#3F5648", "cloth", 0.85)          # the passengers' bench seats: school-bus green vinyl
patchy = mat("#EDB43C", "steel", 0.6, 0.32)     # yellow sheet riveted over rust holes, newer than the paint round it
primerg = mat("#8E9690", "steel", 0.7, 0.32)    # a panel off another bus, never painted
grime = mat("#8A6A2A", "steel", 0.8, 0.33)      # dirt run down from the window corners
pink = mat("#D69A94", "plastic", 0.7)
foam = mat("#E9D8A6", "cloth", 0.95)
rope = mat("#C9A46B", "cloth", 0.9)
web = mat("#D8C7A0", "cloth", 0.9)
wire = mat("#8C8A86", "metal", 0.5, 0.6)
signorange = mat("#D9733A", "plastic", 0.6)     # road-works sign
signwhite = mat("#EDE6D6", "plastic", 0.6)
signblue = mat("#3E6E8E", "steel", 0.6, 0.31)   # the window's road-sign repair (a blue direction sign)
copper = mat("#D08A4A", "metal", 0.5, 0.8)
verd = mat("#6FA3A0", "metal", 0.6, 0.81)       # verdigris
cells = mat("#27425C", "plain", 0.3, 0.4)
cells2 = mat("#34506A", "plain", 0.3, 0.41)
contb = mat("#2F5E8E", "steel", 0.65, 0.32)     # a shipping container in its line's blue
honey = mat("#C99A5B", "wood", 0.8)             # the only timber: a plank pad, a rod
drift = mat("#9A948A", "wood", 0.9)
lens = mat("#E6E0CC", "plain", 0.3)
# sun-faded plastic accents (style guide 5a): small salvage only
pool = mat("#5A9FBF", "plastic", 0.6)
cone = mat("#D9733A", "plastic", 0.6)
buoy = mat("#C2443A", "plastic", 0.6)
bleach = mat("#EDE6D6", "plastic", 0.6)
glow = m.glow                                   # amber emissive: joins the game's glow mesh and shines at night

P = []          # the boat as found
N = {}          # named nodes


def node(name):
    return N.setdefault(name, [])


def side_panel(s):
    """A bus side, cut to its outline: skirt to eave from the cut to the windscreen, both wheel arches open."""
    out = [(ZC, SKIRT)]
    for zc in (AXLE_R,):
        a0, a1 = zc - ARCH, zc + ARCH
        out += [(a0, SKIRT)] + [(zc - ARCH * math.cos(math.radians(t)), SKIRT + 0.08 + ARCH * math.sin(math.radians(t))) for t in range(0, 181, 15)] + [(a1, SKIRT)]
    out += [(ZW, SKIRT), (ZW, EAVE), (ZC, EAVE)]
    return panel("bus_side", yellow, out, lambda z, y: (s * BW, y, z), 0.035)


# ================================================================== THE KEEL: a floating-dock pontoon
P.append(box("keel", pont, (0, (KY0 + KY1) / 2, (KZ0 + KZ1) / 2), (KW * 2, KY1 - KY0, KZ1 - KZ0)))
for s in (1, -1):
    P.append(panel("keel_bow_side", primer, [(KZ1, KY0), (KBOW, KY1 - 0.06), (KBOW, KY1), (KZ1, KY1)], lambda z, y, s=s: (s * KW, y, z), 0.03))
P.append(sheet("keel_bow_bottom", primer, lambda u, v: (KW * (2 * v - 1), KY0 + (KY1 - 0.06 - KY0) * u, KZ1 + (KBOW - KZ1) * u), 2, 2))
P.append(box("keel_bow_deck", pont_dk, (0, KY1 - 0.01, (KZ1 + KBOW) / 2), (KW * 2, 0.02, KBOW - KZ1)))
P.append(box("keel_transom", pont_dk, (0, (KY0 + KY1) / 2, KZ0 - 0.01), (KW * 2, KY1 - KY0, 0.02)))
for z in (-3.2, -1.2, 0.8, 2.8):                       # the dock's section seams, welded in red lead
    for s in (1, -1):
        P.append(box("seam", primer, (s * (KW + 0.004), 0.0, z), (0.01, KY1 - KY0, 0.05)))
for s in (1, -1):                                       # weed at the waterline and the boot line above it
    P.append(box("boot", algae, (s * (KW + 0.006), 0.04, (KZ0 + KZ1) / 2), (0.01, 0.12, KZ1 - KZ0)))
    for i, y in enumerate((-0.2, 0.0, 0.2, 0.4)):      # draft marks at the bow: the numbers it was built with
        P.append(box("draft_mark", markw, (s * (KW + 0.008), y, KZ1 - 0.25), (0.01, 0.05, 0.16 if i % 2 else 0.1)))
# the aft deck: chequer plate on the pontoon, widened to the bus's beam on angle brackets
P.append(box("aft_deck", steel, (0, DECK - 0.01, (KZ0 + ZC) / 2 - 0.02), (BW * 2, 0.04, ZC - KZ0 - 0.04)))
for z in (-4.6, -3.5, -2.6):
    for s in (1, -1):
        P.append(rod("deck_bracket", iron, (s * KW, 0.2, z), (s * (BW - 0.04), DECK - 0.03, z), 0.025))
for s in (1, -1):                                       # a rail of scaffold tube round the aft deck
    P.append(tube("aft_rail", galv, [(s * (BW - 0.05), DECK, ZC - 0.15), (s * (BW - 0.05), DECK + 0.85, ZC - 0.25), (s * (BW - 0.05), DECK + 0.85, KZ0 + 0.35), (s * (BW - 0.05), DECK, KZ0 + 0.15)], 0.024, 6))
P.append(tube("aft_rail_stern", galv, [(BW - 0.05, DECK + 0.85, KZ0 + 0.35), (0.35, DECK + 0.85, KZ0 + 0.3)], 0.024, 6))
P.append(tube("aft_rail_stern", galv, [(-BW + 0.05, DECK + 0.85, KZ0 + 0.35), (-0.35, DECK + 0.85, KZ0 + 0.3)], 0.024, 6))
# the shadowed water under her: the game cuts the sea out inside her footprint (half-beam 1.56), wider than the keel,
# so without this the sea floor would show under the bus skirt and between the bearers
P.append(panel("bilge_shadow", mat("#123240", "plain", 0.9), [(KZ0 + 0.05, -1.62), (KZ1, -1.62), (KBOW - 0.1, -0.7), (KBOW - 0.1, 0.7), (KZ1, 1.62), (KZ0 + 0.05, 1.62)], lambda z, x: (x, -0.01, z), 0.02))

# ================================================================== THE AKAS AND BEARERS: highway guardrail
def w_beam(name, a, b, up=(0, 1, 0), depth=0.31):
    """A W-beam guardrail between game points a and b, standing on edge: three folds, galvanised."""
    A, B = Vector(a), Vector(b)
    d = (B - A)
    L = d.length
    d.normalize()
    U = Vector(up).normalized()
    Nn = d.cross(U).normalized()
    out = []
    # the W: two crowns and a valley, each a strip tilted to the light differently, so the profile reads at a distance
    for dy, dn, tilt, m_ in ((-depth * 0.3, 0.06, 0.55, galv), (0.0, 0.0, 0.0, galv_dk), (depth * 0.3, 0.06, -0.55, galv)):
        c = (A + B) / 2 + U * dy + Nn * dn
        W_ = (U * math.cos(tilt) + Nn * math.sin(tilt)).normalized()
        o = sheet(name, m_, lambda u, v, c=c, W_=W_: tuple(c + d * (L * (u - 0.5)) + W_ * (depth * 0.19 * (2 * v - 1))), 1, 1, 0.006)
        out.append(o)
    return out


for z in (AXLE_R, AXLE_F):
    P += w_beam("aka", (-TX - 0.2, 0.76, z), (TX + 0.2, 0.76, z), up=(0, 1, 0))
    for s in (1, -1):
        # saddle on the tank: two straps over the tank and a block under the rail
        P.append(box("aka_saddle", iron, (s * TX, TY + TR + 0.06, z), (0.36, 0.12, 0.2)))
        P.append(ring("tank_strap", iron, (s * TX, TY, z), TR + 0.012, 0.016, (0, 0, 1), 14, 4))
        # the terminal end: a flared fishtail outboard of the tank, as on every motorway
        P.append(panel("terminal_end", galv, [(0.0, -0.16), (0.32, -0.2), (0.42, -0.08), (0.42, 0.08), (0.32, 0.2), (0.0, 0.16)], lambda u, v, s=s, z=z: (s * (TX + 0.2 + u), 0.76 + v, z + 0.06 * u), 0.008))
        # the guardrail post, an I-beam, as the diagonal brace from the keel to the rail
        P.append(box("aka_post", galv, (s * 2.35, 0.32, z), (0.09, 0.95, 0.08), rz=s * -0.98))
        P.append(box("aka_post_web", galv, (s * 2.35, 0.32, z), (0.02, 0.95, 0.15), rz=s * -0.98))
        # amber reflectors still bolted on
        for x in (1.9, 3.1):
            P.append(box("reflector", cone, (s * x, 0.92, z + 0.06), (0.07, 0.07, 0.01)))
for s in (1, -1):                                       # the fore-and-aft bearers under the bus floor
    P += w_beam("bearer", (s * 0.62, 0.76, ZC), (s * 0.62, 0.76, AXLE_F + 0.15), up=(0, 1, 0))
    for z in (-1.0, 0.6, 1.8):
        P.append(box("bearer_block", iron, (s * 0.62, 0.6, z), (0.12, 0.1, 0.12)))

# ================================================================== THE FLOATS: aircraft drop tanks
def drop_tank(s):
    q = []
    prof = [(0, 0), (0.25, 0.1), (0.8, 0.27), (1.2, TR), (6.0, TR), (6.6, 0.28), (7.1, 0.13), (TL, 0)]
    q.append(lathe("drop_tank", alu, (s * TX, TY, TZ), (0, 0, 1), prof, 14))
    q.append(ring("tank_seam", alu_dk, (s * TX, TY, TZ + 1.2), TR + 0.004, 0.012, (0, 0, 1), 14, 4))
    q.append(ring("tank_seam", alu_dk, (s * TX, TY, TZ + 6.0), TR + 0.004, 0.012, (0, 0, 1), 14, 4))
    q.append(ring("tank_band", stencil, (s * TX, TY, TZ + 4.6), TR + 0.006, 0.05, (0, 0, 1), 14, 4))
    q.append(cyl("filler_cap", iron, (s * TX, TY + TR + 0.02, TZ + 3.6), 0.06, 0.05, 8))
    for k in range(4):                                  # cruciform tail fins
        ang = math.radians(45 + 90 * k)
        dx, dy = math.cos(ang), math.sin(ang)
        q.append(panel("fin", alu, [(0, 0), (0.6, 0), (0.55, 0.36), (0.22, 0.36)],
                       lambda u, v, dx=dx, dy=dy: (s * TX + dx * (0.13 + v), TY + dy * (0.13 + v), TZ + 0.3 + u), 0.018))
    for z in (TZ + 2.4, TZ + 5.4):                      # the stencil it was issued with, faded to bars
        q.append(box("stencil", markw, (s * (TX + TR * 0.72), TY + TR * 0.66, z), (0.01, 0.05, 0.42), rz=s * 0.8))
    return q


P += drop_tank(1) + drop_tank(-1)
# the one dented, riveted patch: the starboard tank met something
P.append(sheet("tank_patch", alu_dk, lambda u, v: (-TX - TR * math.sin(math.radians(70 + 30 * v)) - 0.004, TY + TR * math.cos(math.radians(70 + 30 * v)), TZ + 2.4 + 0.5 * u), 2, 2))
P += bolts("tank_rivet", iron, [(-TX - TR - 0.004, TY + 0.02, TZ + 2.4 + 0.1 * k) for k in range(6)], 0.018, (-1, 0, 0))

# ================================================================== THE BUS
P.append(side_panel(1))
P.append(side_panel(-1))
P.append(box("bus_floor", black, (0, FL - 0.03, (ZC + ZW) / 2), (BW * 2, 0.06, ZW - ZC)))
P.append(sheet("roof", roofw, lambda u, v: (BW * (2 * v - 1) * 1.012, roof_y(BW * (2 * v - 1)) + 0.012, ZC + (ZW - ZC) * u), 6, 8))
# the roof's riveted bow seams, weathered darker than the panels between them, and a galvanised patch over a rust hole
roofseam = mat("#BDB6A4", "steel", 0.7, 0.31)
for z0 in (-1.55, -0.55, 0.4, 1.75):
    P.append(sheet("roof_seam", roofseam, lambda u, v, z0=z0: (BW * (2 * v - 1) * 1.01, roof_y(BW * (2 * v - 1)) + 0.016, z0 + 0.05 * u), 1, 6))
P.append(sheet("roof_patch", galv, lambda u, v: (0.25 + 0.55 * v, roof_y(0.25 + 0.55 * v) + 0.02, 2.05 + 0.5 * u), 1, 3))
P += bolts("roof_rivet", iron, [(x, roof_y(x) + 0.03, z) for x in (0.3, 0.75) for z in (2.1, 2.5)], 0.016, (0, 1, 0))
P.append(box("rain_gutter", roofw, (BW + 0.01, EAVE + 0.02, (ZC + ZW) / 2), (0.04, 0.05, ZW - ZC)))
P.append(box("rain_gutter", roofw, (-BW - 0.01, EAVE + 0.02, (ZC + ZW) / 2), (0.04, 0.05, ZW - ZC)))
P.append(box("mast_hatch_plate", steel, (0.0, CROWN + 0.03, MAST_Z), (0.7, 0.04, 0.7)))   # the mast's partner
for s in (1, -1):
    for i in range(7):                                  # the window row: six panes, and the front bay
        z0 = ZC + 0.05 + i * 0.75
        if s == -1 and i == 6:
            continue                                    # the door bay, starboard front
        if s == 1 and i == 6:                           # the driver's window, port front (a sliding pane)
            P.append(box("win", glass, (s * (BW + 0.02), (SILL + WTOP) / 2 - 0.1, ZW - 0.32), (0.02, WTOP - SILL + 0.16, 0.5)))
            continue
        if s == 1 and i == 3:
            # the repair: a blue direction sign riveted in where a pane was
            P.append(box("win_sign", signblue, (s * (BW + 0.022), (SILL + WTOP) / 2, z0 + 0.35), (0.02, WTOP - SILL - 0.04, 0.62)))
            P.append(box("win_sign_bar", signwhite, (s * (BW + 0.03), (SILL + WTOP) / 2 + 0.05, z0 + 0.35), (0.01, 0.06, 0.4)))
            P += bolts("win_rivet", iron, [(s * (BW + 0.03), y, z0 + 0.05 + 0.18 * k) for y in (SILL + 0.04, WTOP - 0.04) for k in range(4)], 0.016, (s, 0, 0))
        else:
            P.append(box("win", glass, (s * (BW + 0.02), (SILL + WTOP) / 2, z0 + 0.35), (0.02, WTOP - SILL - 0.04, 0.62)))
            P.append(box("win_split", black, (s * (BW + 0.026), (SILL + WTOP) / 2 + 0.02, z0 + 0.35), (0.01, 0.02, 0.64)))
    for y in (1.25, 1.6, SILL - 0.06):                  # three black rub rails
        P.append(box("rub_rail", black, (s * (BW + 0.03), y, (ZC + ZW) / 2), (0.03, 0.07, ZW - ZC)))
    P.append(box("skirt_rail", black, (s * (BW + 0.025), SKIRT + 0.05, (ZC + ZW) / 2), (0.025, 0.1, ZW - ZC)))
    # the district's lettering, sun-bleached to two bars under the windows
    P.append(box("ghost_letters", black, (s * (BW + 0.028), 1.82, 0.3), (0.01, 0.12, 2.4)))
    # wheel arches: rubber lips, and rust at their feet where the water sits
    for zc in (AXLE_R,):
        P.append(ring("arch_lip", black, (s * (BW + 0.03), SKIRT + 0.08, zc), ARCH + 0.02, 0.035, (1, 0, 0), 12, 4, 0, 180))
        for e in (-1, 1):
            P.append(box("arch_rust", scab, (s * (BW + 0.03), SKIRT + 0.1, zc + e * (ARCH + 0.06)), (0.012, 0.16, 0.1)))
# wear, where it has a reason: rust holes along the skirt patched with newer yellow sheet and pop rivets; one lower
# panel replaced with one off another bus, in primer; the body's own rivet seam; dirt run down from two window corners;
# a starboard bumper corner folded back by something hard
for s in (1, -1):
    for z0, w in ((-1.1 if s == 1 else -0.2, 0.5), (1.3 if s == 1 else 0.85, 0.36)):
        P.append(box("skirt_patch", patchy, (s * (BW + 0.024), SKIRT + 0.2, z0), (0.014, 0.24, w)))
        P += bolts("patch_rivet", iron, [(s * (BW + 0.032), SKIRT + y, z0 + e * (w / 2 - 0.04)) for y, e in ((0.1, -1), (0.3, 1))], 0.016, (s, 0, 0))
    P += bolts("seam_rivet", iron, [(s * (BW + 0.03), 1.08, ZC + 0.2 + 0.6 * k) for k in range(9)], 0.016, (s, 0, 0))
    for z in ((ZC + 0.05 + 1 * 0.75, ZC + 0.05 + 4 * 0.75) if s == 1 else (ZC + 0.05 + 2 * 0.75,)):
        P.append(box("dirt_run", grime, (s * (BW + 0.023), SILL - 0.2, z + 0.06), (0.008, 0.34, 0.035)))
P.append(box("odd_panel", primerg, (BW + 0.026, SKIRT + 0.28, 0.45), (0.014, 0.4, 0.8)))
P += bolts("odd_rivet", iron, [(BW + 0.034, SKIRT + y, 0.45 + e * 0.36) for y in (0.12, 0.44) for e in (-1, 1)], 0.016, (1, 0, 0))
P.append(box("bumper_fold", black, (-1.13, 1.04, ZBUMP - 0.1), (0.16, 0.22, 0.24), ry=0.5, bevel=0.02))
# the joints that hold her together: U-bolts clamp the bus floor down onto the guardrail bearers, chains with
# turnbuckles tie the skirt to the pontoon, plates welded where the akas cross the keel, U-bolts over the akas'
# W-beam into the tank saddles
for s in (1, -1):
    for z in (-1.6, 1.6):
        P.append(ring("ubolt", galv, (s * 0.62, 0.76, z), 0.19, 0.014, (0, 0, 1), 6, 3, 180, 360))
        for e in (-1, 1):
            P.append(rod("ubolt_leg", galv, (s * 0.62 + e * 0.19, 0.76, z), (s * 0.62 + e * 0.19, FL - 0.02, z), 0.014, 3))
    for z in (-2.0, 2.45):
        P.append(rod("tie_chain", wire, (s * (BW - 0.05), SKIRT + 0.02, z), (s * (KW + 0.02), 0.32, z), 0.014, 4))
        P.append(box("turnbuckle", iron, (s * (BW + KW) / 2, (SKIRT + 0.34) / 2, z), (0.05, 0.12, 0.05)))
    for z in (AXLE_R, AXLE_F):
        P.append(box("aka_weld", iron, (s * 0.72, KY1 + 0.03, z), (0.24, 0.05, 0.36)))
        P += bolts("aka_bolt", iron, [(s * (0.62 + dx), KY1 + 0.06, z + dz) for dx, dz in ((0, -0.12), (0.2, 0.12))], 0.022, (0, 1, 0))
        P.append(ring("aka_ubolt", galv, (s * TX, 0.76, z), 0.2, 0.012, (0, 0, 1), 6, 3, 0, 180))

# the folding door, starboard front: the boarding gate
DZ = ZW - 0.33
P.append(box("door_frame", black, (-BW - 0.025, (SKIRT + WTOP) / 2 + 0.05, DZ), (0.025, WTOP - SKIRT, 0.6)))
for z in (DZ - 0.14, DZ + 0.14):
    P.append(box("door_glass", glass, (-BW - 0.04, (SKIRT + WTOP) / 2 + 0.25, z), (0.02, WTOP - SKIRT - 0.5, 0.25)))
    P.append(box("door_glass_low", glass, (-BW - 0.04, SKIRT + 0.45, z), (0.02, 0.4, 0.25)))
P.append(box("step", black, (-BW + 0.15, FL - 0.06, DZ), (0.3, 0.05, 0.55)))
# the stop arm: port side behind the driver's window, swung out as it was when the water came
oct_ = [(0.3 * math.cos(math.radians(22.5 + 45 * k)), 0.3 * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
oct_in = [(0.25 * math.cos(math.radians(22.5 + 45 * k)), 0.25 * math.sin(math.radians(22.5 + 45 * k))) for k in range(8)]
SAZ = ZW - 0.95
P.append(rod("stop_arm_hinge", black, (BW + 0.03, 1.7, SAZ), (BW + 0.03, 1.95, SAZ), 0.03))
P.append(rod("stop_arm_bracket", black, (BW + 0.03, 1.82, SAZ), (BW + 0.38, 1.82, SAZ + 0.2), 0.022))
P.append(panel("stop_arm", signwhite, oct_, lambda u, v: (BW + 0.38 + 0.5 * (u + 0.3) * 0.86, 1.82 + v, SAZ + 0.2 + 0.5 * (u + 0.3) * 0.5), 0.015))
P.append(panel("stop_arm_face", buoy, oct_in, lambda u, v: (BW + 0.38 + 0.5 * (u + 0.3) * 0.86 - 0.012, 1.82 + v, SAZ + 0.2 + 0.5 * (u + 0.3) * 0.5 + 0.02), 0.008))
# the front: windscreen in two panes, the destination sign, eight-way warning lamps, marker lamps on the roof edge
P.append(panel("front_cap", yellow, [(-BW, 1.98), (BW, 1.98), (BW, EAVE), (-BW, EAVE)], lambda u, v: (u, v, ZW), 0.035))
P.append(panel("front_cheek", yellow, [(-BW, SKIRT), (-0.8, SKIRT), (-0.8, 1.98), (-BW, 1.98)], lambda u, v: (u, v, ZW), 0.035))
P.append(panel("front_cheek", yellow, [(0.8, SKIRT), (BW, SKIRT), (BW, 1.98), (0.8, 1.98)], lambda u, v: (u, v, ZW), 0.035))
for x in (-0.56, 0.56):
    P.append(box("windscreen", glass, (x, 2.3, ZW + 0.025), (1.06, 0.62, 0.02), rx=-0.08))
P.append(box("windscreen_post", black, (0, 2.3, ZW + 0.04), (0.06, 0.66, 0.03)))
P.append(box("dest_sign", black, (0, 2.82, ZW + 0.03), (1.3, 0.22, 0.02)))
P.append(box("dest_sign_text", foam, (0, 2.82, ZW + 0.042), (0.9, 0.07, 0.01)))
for x in (-0.98, -0.78, 0.78, 0.98):
    P.append(cyl("warn_lamp", buoy if abs(x) > 0.9 else cone, (x, 2.84, ZW + 0.05), 0.085, 0.06, 10, "z"))
    P.append(ring("warn_hood", black, (x, 2.84, ZW + 0.08), 0.09, 0.02, (0, 0, 1), 10, 4, 0, 180))
for x in (-0.6, -0.3, 0.3, 0.6):
    P.append(box("marker", cone, (x, EAVE + 0.06, ZW + 0.02), (0.08, 0.04, 0.05)))
# the bonnet (a conventional bus has a nose), black bumper, grille, round headlamps
P.append(box("cowl", yellow, (0, 1.42, (ZW + ZB) / 2), (1.56, 1.1, ZB - ZW)))
P.append(sheet("bonnet_top", yellow, lambda u, v: (0.8 * (2 * v - 1), 1.97 + 0.06 * math.sin(math.pi * v) - 0.08 * u, ZW + (ZB - ZW) * u), 4, 6))
for s in (1, -1):                                       # the front wings, over the front axle line (the forward aka)
    P.append(sheet("wing", yellow, lambda u, v, s=s: (s * (0.78 + 0.4 * v), 1.62 - 0.3 * v, ZW + (ZB - 0.1 - ZW) * u), 3, 3))
    zc = AXLE_F
    fo = [(ZW, SKIRT)] + [(zc - ARCH * math.cos(math.radians(t)), SKIRT + 0.08 + ARCH * math.sin(math.radians(t))) for t in range(0, 181, 15)] + [(ZB - 0.1, SKIRT), (ZB - 0.1, 1.32), (ZW, 1.32)]
    P.append(panel("wing_side", yellow, fo, lambda z, y, s=s: (s * 1.18, y, z), 0.03))
    P.append(ring("arch_lip", black, (s * 1.2, SKIRT + 0.08, zc), ARCH + 0.02, 0.035, (1, 0, 0), 12, 4, 0, 180))
    P.append(box("wing_rust", scab, (s * 1.2, SKIRT + 0.1, ZB - 0.16), (0.012, 0.16, 0.1)))
P.append(box("grille", black, (0, 1.35, ZB + 0.005), (1.05, 0.62, 0.03)))
for y in (1.15, 1.3, 1.45, 1.6):
    P.append(box("grille_bar", steel, (0, y, ZB + 0.025), (0.95, 0.03, 0.02)))
for s in (1, -1):
    P.append(cyl("headlamp_rim", steel, (s * 0.66, 1.42, ZB + 0.01), 0.13, 0.05, 12, "z"))
    P.append(cyl("headlamp", lens, (s * 0.66, 1.42, ZB + 0.035), 0.1, 0.02, 12, "z"))
P.append(box("bumper", black, (0, 1.05, ZBUMP), (2.36, 0.24, 0.16), bevel=0.02))
# crossview mirrors on stalks off the front wings, and the long west-coast mirrors by the windscreen
for s in (1, -1):
    P.append(tube("mirror_stalk", black, [(s * 0.72, 1.62, ZB - 0.12), (s * 0.92, 2.1, ZB + 0.12), (s * 0.98, 2.22, ZB + 0.18)], 0.018, 5))
    P.append(cyl("mirror", black, (s * 0.98, 2.27, ZB + 0.2), 0.14, 0.06, 10, "z"))
    P.append(cyl("mirror_face", glass, (s * 0.98, 2.27, ZB + 0.235), 0.12, 0.01, 10, "z"))
    P.append(tube("mirror_arm", black, [(s * BW, 2.45, ZW - 0.05), (s * (BW + 0.32), 2.45, ZW - 0.1)], 0.016, 5))
    P.append(box("mirror_long", black, (s * (BW + 0.34), 2.25, ZW - 0.1), (0.05, 0.42, 0.18)))
# the rear: when the back third was cut off for scrap, its rear cap was kept and bolted back onto the stub, so she
# still ends the way a school bus ends: yellow, black stripes, red lamps, the bumper. The emergency door came off its
# hinges, and its doorway is how you get aboard from the helm (and how you see the benches from the chase camera).
DX, DTOP = 0.6, 2.72                                     # the emergency doorway: half-width, head
ZR = ZC + 0.01
for sx in (1, -1):                                       # the two pillars of the cap either side of the doorway
    P.append(panel("rear_pillar", yellow, [(sx * DX, SKIRT), (sx * BW, SKIRT), (sx * BW, EAVE), (sx * DX, EAVE)], lambda u, v: (u, v, ZR), 0.035))
    P.append(box("rear_window", glass, (sx * (DX + BW) / 2, (SILL + WTOP) / 2 + 0.02, ZR - 0.022), (BW - DX - 0.16, WTOP - SILL - 0.08, 0.02)))
    for y in (1.25, 1.6):                                # the rub rails wrap round the back
        P.append(box("rear_rub", black, (sx * (DX + BW) / 2, y, ZR - 0.03), (BW - DX, 0.07, 0.03)))
    P.append(cyl("rear_lamp_red", buoy, (sx * 0.98, 2.88, ZR - 0.04), 0.085, 0.06, 8, "z"))     # the eight-way lamps
    P.append(cyl("rear_lamp_amber", cone, (sx * 0.76, 2.88, ZR - 0.04), 0.075, 0.06, 8, "z"))
    P.append(cyl("tail_lamp", buoy, (sx * 0.98, 1.0, ZR - 0.04), 0.07, 0.05, 8, "z"))
    P.append(cyl("reverse_lamp", lens, (sx * 0.8, 1.0, ZR - 0.04), 0.05, 0.05, 8, "z"))
    P.append(box("cap_rust", scab, (sx * (BW - 0.08), SKIRT + 0.08, ZR - 0.025), (0.12, 0.12, 0.012)))    # where spray sits
P.append(panel("rear_header", yellow, [(-DX, DTOP)] + [(x, roof_y(x)) for x in (-DX, -0.3, 0.0, 0.3, DX)] + [(DX, DTOP)], lambda u, v: (u, v, ZR), 0.035))
P.append(panel("rear_sill", yellow, [(-DX, SKIRT), (DX, SKIRT), (DX, FL + 0.02), (-DX, FL + 0.02)], lambda u, v: (u, v, ZR), 0.035))
P.append(box("rear_lettering", black, (0, 2.97, ZR - 0.03), (1.0, 0.13, 0.02)))           # SCHOOL BUS, faded to its band
for k in range(6):
    P.append(box("rear_letter", foam, (-0.38 + 0.15 * k, 2.97, ZR - 0.042), (0.09 if k != 3 else 0.03, 0.07, 0.008)))
P.append(box("rear_bumper", black, (0, SKIRT + 0.06, ZR - 0.09), (BW * 2 + 0.06, 0.18, 0.14), bevel=0.02))
P.append(box("rear_skirt", black, (0, SKIRT + 0.05, ZR - 0.025), (BW * 2, 0.1, 0.02)))
for y in (1.3, 2.0, 2.55):                               # the emergency door's hinges, still on the frame
    P.append(box("door_hinge", black, (DX + 0.03, y, ZR - 0.04), (0.06, 0.12, 0.05)))
for sx in (1, -1):                                       # the doorway's rubber seal
    P.append(box("door_seal", rubber, (sx * (DX + 0.015), (FL + DTOP) / 2, ZR - 0.02), (0.03, DTOP - FL, 0.03)))
P.append(box("door_seal", rubber, (0, DTOP + 0.015, ZR - 0.02), (DX * 2 + 0.06, 0.03, 0.03)))
# inside: the bus as it was, pale lining, a black rubber floor and its green bench seats, two rows each side still in
P.append(box("lining", roofw, (BW - 0.04, (FL + EAVE) / 2, ZC + 1.0), (0.02, EAVE - FL, 2.0)))
P.append(box("lining", roofw, (-BW + 0.04, (FL + EAVE) / 2, ZC + 1.0), (0.02, EAVE - FL, 2.0)))
P.append(box("aisle_bulkhead", glass, (0, (FL + EAVE) / 2, ZC + 2.05), (BW * 2 - 0.1, EAVE - FL, 0.02)))   # the dark beyond
for s in (1, -1):
    for z in (ZC + 0.45, ZC + 1.2):
        P.append(box("bench_seat", benchg, (s * 0.68, FL + 0.42, z), (0.9, 0.12, 0.42), bevel=0.02))
        P.append(box("bench_back", benchg, (s * 0.68, FL + 0.82, z - 0.21), (0.9, 0.72, 0.1), bevel=0.03))
        P.append(box("bench_leg", iron, (s * 0.35, FL + 0.18, z), (0.04, 0.36, 0.3)))
# the tarp that closes the doorway at night, rolled up and tied inside its head by day
P.append(cyl("tarp_roll", pool, (0, DTOP - 0.1, ZC + 0.06), 0.09, DX * 2 - 0.04, 10, "x"))
for x in (-0.35, 0.35):
    P.append(ring("tarp_tie", rope, (x, DTOP - 0.1, ZC + 0.06), 0.1, 0.012, (1, 0, 0), 10, 3))
# the bus floor's sill steps down onto the aft deck: a short ladder of the bus's own grab rail
P.append(tube("grab_rail", steel, [(0.55, DECK, ZC - 0.25), (0.55, FL + 0.9, ZC - 0.05), (0.55, FL + 1.1, ZC + 0.15)], 0.02, 5))

# ================================================================== THE HELM: the bus's column, seat and wheel, moved aft
# the column: a tube leaning back from a plate on the deck, the wheel at its head (the wheel itself is its own node)
axis = Vector((0, math.sin(TILT), -math.cos(TILT)))      # up the column, toward the driver: the wheel's axle
hub = Vector(HUB)
base = hub - Vector((0, 0.95, -0.35))
P.append(box("column_plate", iron, (0, DECK + 0.02, base.z), (0.36, 0.04, 0.36)))
P.append(tube("column", black, [tuple(base), tuple(hub - axis * 0.12)], 0.05, 8))
P.append(cyl("column_boot", rubber, tuple(base + Vector((0, 0.1, 0))), 0.075, 0.18, 8))
# the bus's column shroud and its turn-signal stalk, still on the column
P.append(lathe("column_shroud", black, tuple(hub - axis * 0.42), tuple(axis), [(0, 0.08), (0.18, 0.075), (0.3, 0.06), (0.3, 0)], 8))
P.append(rod("signal_stalk", black, tuple(hub - axis * 0.2), tuple(hub - axis * 0.22 + Vector((0.2, 0.02, 0.02))), 0.012, 5))
# the driver's instrument pod, unbolted from the dash and set on two struts just ahead of the wheel, facing the seat:
# speedometer and fuel gauge, a row of warning lamps, the rocker switches, and the chrome lever that worked the door
DZ0, DY0 = HELM_Z + 0.47, 1.72
P.append(box("dash_pod", black, (0, DY0, DZ0), (0.66, 0.26, 0.16), rx=0.25, bevel=0.02))
P.append(box("dash_hood", black, (0, DY0 + 0.15, DZ0 - 0.03), (0.7, 0.04, 0.24), rx=0.25))
for x in (-0.15, 0.15):
    P.append(cyl("gauge_rim", steel, (x, DY0 + 0.01, DZ0 - 0.085), 0.075, 0.02, 12, "z"))
    P.append(cyl("gauge_face", lens, (x, DY0 + 0.01, DZ0 - 0.095), 0.062, 0.01, 12, "z"))
for k, m_ in enumerate((cone, buoy, cone, steel)):
    P.append(box("warn_light", m_, (-0.06 + 0.04 * k, DY0 - 0.09, DZ0 - 0.09), (0.025, 0.025, 0.01)))
for k in range(4):
    P.append(box("rocker", rubber, (0.27 - 0.04 * k if k < 2 else -0.27 + 0.04 * (k - 2), DY0 - 0.08, DZ0 - 0.09), (0.025, 0.04, 0.015)))
for x in (-0.22, 0.22):
    P.append(rod("dash_strut", iron, (x, DY0 - 0.12, DZ0 + 0.03), (x * 0.6, DECK + 0.03, DZ0 + 0.25), 0.02, 5))
P.append(tube("door_lever", steel, [(0.33, DY0 - 0.02, DZ0 - 0.02), (0.42, DY0 - 0.1, DZ0 - 0.1), (0.46, DY0 - 0.35, DZ0 - 0.16)], 0.012, 5))
P.append(sphere("door_lever_knob", rubber, (0.46, DY0 - 0.37, DZ0 - 0.16), 0.03, 6, 4))
for x in (-0.1, 0.1):                                    # the pedals, bolted to the deck plate
    P.append(box("pedal", rubber, (x, DECK + 0.1, SEAT_Z + 0.5), (0.08, 0.02, 0.14), rx=-0.6))
P.append(rod("driver_mirror_stalk", black, (-0.3, DY0 + 0.12, DZ0), (-0.4, DY0 + 0.42, DZ0 + 0.02), 0.012, 5))
P.append(cyl("driver_mirror", black, (-0.42, DY0 + 0.47, DZ0 + 0.02), 0.08, 0.04, 10, "z"))
P.append(cyl("driver_mirror_face", glass, (-0.42, DY0 + 0.47, DZ0 - 0.0), 0.068, 0.01, 10, "z"))
# the driver's seat: the bus's own, on its pedestal, bolted to the deck
P.append(box("seat_pedestal", iron, (0, DECK + 0.2, SEAT_Z), (0.32, 0.36, 0.32)))
P.append(box("seat", vinyl, (0, DECK + 0.45, SEAT_Z), (0.56, 0.12, 0.5), bevel=0.02))
P.append(box("seat_back", vinyl, (0, DECK + 0.84, SEAT_Z - 0.27), (0.56, 0.7, 0.12), rx=-0.12, bevel=0.02))
P.append(box("seat_tear", foam, (0.14, DECK + 0.52, SEAT_Z + 0.05), (0.16, 0.02, 0.12)))
# the steering cable: a run of wire rope from the column foot back to the rudder quadrant, through two sheaves
for s in (1, -1):
    P.append(tube("steer_cable", wire, [(s * 0.12, DECK + 0.05, base.z), (s * 0.35, DECK + 0.04, -4.4), (s * 0.3, DECK + 0.04, KZ0 + 0.05)], 0.008, 4))
    P.append(cyl("sheave", iron, (s * 0.35, DECK + 0.06, -4.4), 0.06, 0.04, 8))
P.append(cyl("quadrant", iron, (0, DECK + 0.08, KZ0 + 0.05), 0.32, 0.04, 10))

W = node("trimaran_wheel")                               # the wheel: rim, two spokes, the horn boss, a spinner knob
WR = 0.31
U = Vector((1, 0, 0))
V = U.cross(axis).normalized()                           # 'up' in the wheel's plane: forward and a little up
def wp(a, r, off=0.0):
    return tuple(hub + U * (math.sin(a) * r) + V * (math.cos(a) * r) + axis * off)
W.append(ring("wheel_rim", rubber, tuple(hub), WR, 0.026, tuple(axis), 20, 5))
for a in (math.radians(100), math.radians(-100)):        # two flat spokes, dropped below the centre as on a bus
    W.append(tube("wheel_spoke", black, [wp(a, 0.07), wp(a, WR - 0.01)], 0.022, 5))
W.append(cyl("wheel_boss", black, tuple(hub), 0.085, 0.06, 12))
W[-1].rotation_euler = (TILT - math.radians(90), 0, 0)
W.append(cyl("horn_button", markw, tuple(hub + axis * 0.035), 0.05, 0.02, 12))
W[-1].rotation_euler = (TILT - math.radians(90), 0, 0)
W.append(lathe("spinner_knob", buoy, wp(math.radians(125), WR), tuple(axis), [(0, 0.03), (0.04, 0.03), (0.06, 0.02), (0.07, 0)], 8))
for a in range(-8, 9, 8):                                # tape at twelve o'clock: straight ahead
    W.append(ring("wheel_tape", pool, wp(math.radians(a), WR), 0.03, 0.006, tuple(U.cross(axis) * 0 + U), 6, 3))

# ================================================================== THE MAST: a street-lamp column
MB = FL                                                  # stepped on the bus floor, through the roof partner
P.append(cyl("lamp_column", galv, (0, (MB + MAST_TOP - 0.4) / 2, MAST_Z), 0.11, MAST_TOP - 0.4 - MB, 10, r2=0.075))
P.append(cyl("lamp_column_base", galv, (0, MB + 0.25, MAST_Z), 0.15, 0.5, 10))
P.append(cyl("lamp_column_door", steel, (0, MB + 1.2, MAST_Z + 0.13), 0.05, 0.25, 6))   # the inspection door, still bolted
P.append(tube("lamp_arm", galv, [(0, MAST_TOP - 0.45, MAST_Z), (0, MAST_TOP - 0.05, MAST_Z + 0.35), (0, MAST_TOP, MAST_Z + 1.05)], 0.05, 6))
P.append(box("lamp_head", galv, (0, MAST_TOP - 0.02, MAST_Z + 1.28), (0.34, 0.14, 0.62), bevel=0.03))
P.append(box("lamp_lens", glow, (0, MAST_TOP - 0.1, MAST_Z + 1.28), (0.26, 0.02, 0.48)))
P.append(box("lamp_bracket", iron, (0, MAST_TOP + 0.08, MAST_Z), (0.08, 0.16, 0.08)))      # where a flag can fly
# standing rigging: wire from the roof's corners to the column, below the arm
for x, z in ((BW - 0.05, ZC + 0.1), (-BW + 0.05, ZC + 0.1), (0.0, ZW - 0.05)):
    P.append(rod("stay", wire, (x, roof_y(x) + 0.02, z), (0, MAST_TOP - 0.7, MAST_Z), 0.008, 4))
    P.append(box("stay_plate", iron, (x, roof_y(x) + 0.03, z), (0.08, 0.04, 0.08)))

# ================================================================== THE RUDDER: a road-works sign on a scaffold stock
R = node("trimaran_rudder")
R.append(rod("rudder_stock", galv, (0, DECK + 0.35, KZ0 - 0.12), (0, -0.85, KZ0 - 0.12), 0.035))
for z in (KZ0 + 0.01,):
    R.append(box("rudder_gudgeon", iron, (0, 0.2, z - 0.06), (0.12, 0.08, 0.14)))
    R.append(box("rudder_gudgeon", iron, (0, -0.35, z - 0.06), (0.12, 0.08, 0.14)))
diamond = [(0.0, 0.5), (0.5, 0.0), (0.0, -0.5), (-0.5, 0.0)]
R.append(panel("rudder_sign", signorange, [(-0.62, 0.22), (-0.12, -0.28), (-0.12, 0.62)], lambda u, v: (0, v - 0.35, KZ0 - 0.12 + u), 0.02))
R.append(panel("rudder_sign_b", signorange, [(-0.12, -0.28), (-0.62, -0.78), (-0.62, 0.22)], lambda u, v: (0, v - 0.35, KZ0 - 0.12 + u), 0.02))
R.append(panel("rudder_border", black, [(-0.6, 0.22), (-0.14, -0.24), (-0.14, -0.2), (-0.56, 0.22)], lambda u, v: (0.012, v - 0.35, KZ0 - 0.12 + u), 0.004))
R.append(box("rudder_tiller_arm", iron, (0, DECK + 0.08, KZ0 - 0.02), (0.06, 0.04, 0.3)))

# ================================================================== REFIT STAGES
# Rigged: tyres in the wheel arches as fenders, so she has wheels again; tyre fenders on the pontoon bow
SW = node("stage_worked")
for s in (1, -1):
    for zc in (AXLE_R, AXLE_F):
        SW.append(ring("arch_tyre", rubber, (s * (BW - 0.1 if zc == AXLE_R else 1.08), SKIRT + 0.1, zc), ARCH - 0.16, 0.13, (1, 0, 0), 14, 6))
        SW.append(rod("tyre_chain", wire, (s * (BW - 0.1 if zc == AXLE_R else 1.08), SKIRT + 0.47, zc), (s * (BW - 0.1 if zc == AXLE_R else 1.08), FL + 0.15, zc), 0.012, 4))
    for z in (KZ1 - 0.6, -0.6, -3.0):
        SW.append(ring("keel_tyre", rubber, (s * (KW + 0.1), 0.12, z), 0.24, 0.09, (1, 0, 0), 12, 5))
        SW.append(rod("keel_tyre_rope", rope, (s * (KW + 0.09), 0.36, z), (s * (KW - 0.05), KY1, z), 0.012, 4))
# Fitted Out: a plough folded from road signs on the bumper, hubcaps on the arch tyres, a work lamp on the bonnet
SF = node("stage_fitted")
for s in (1, -1):
    SF.append(panel("plough", signwhite, [(0.0, 0.0), (1.05, 0.0), (1.05, 0.55), (0.0, 0.7)], lambda u, v, s=s: (s * (0.02 + u * 0.95), 0.55 + v, ZBUMP + 0.12 + (1.05 - u) * 0.45), 0.015))
    SF.append(panel("plough_stripe", buoy, [(0.2, 0.15), (0.5, 0.15), (0.65, 0.55), (0.35, 0.55)], lambda u, v, s=s: (s * (0.02 + u * 0.95) + s * 0.008, 0.55 + v, ZBUMP + 0.13 + (1.05 - u) * 0.45), 0.004))
    for zc in (AXLE_R, AXLE_F):
        SF.append(cyl("hubcap", steel, (s * ((BW if zc == AXLE_R else 1.16) + 0.04), SKIRT + 0.1, zc), 0.2, 0.04, 12, "x"))
SF.append(rod("plough_strut", iron, (0, 0.6, ZBUMP + 0.55), (0, 1.0, ZBUMP + 0.02), 0.03))
SF.append(rod("work_lamp_post", iron, (0.62, 1.98, ZB - 0.2), (0.62, 2.32, ZB - 0.15), 0.02))
SF.append(box("work_lamp", iron, (0.62, 2.38, ZB - 0.14), (0.16, 0.12, 0.1)))
SF.append(box("work_lamp_lens", glow, (0.62, 2.38, ZB - 0.085), (0.12, 0.08, 0.01)))

# ================================================================== UPGRADES, each modelled in place
# --- Salvaged Outboard: clamped to the pontoon's transom on a plank pad, to port of the rudder
E = node("up_engine_outboard")
EX = 0.5
E.append(box("ob_pad", honey, (EX, DECK + 0.02, KZ0 + 0.18), (0.36, 0.04, 0.36)))
E.append(box("ob_clamp", iron, (EX, DECK + 0.03, KZ0 - 0.05), (0.22, 0.08, 0.14)))
E.append(box("ob_cowl", bleach, (EX, DECK + 0.32, KZ0 - 0.22), (0.3, 0.42, 0.36), bevel=0.04))
E.append(box("ob_cowl_band", cone, (EX, DECK + 0.38, KZ0 - 0.22), (0.31, 0.06, 0.37)))
E.append(box("ob_leg", iron, (EX, -0.25, KZ0 - 0.24), (0.1, 1.2, 0.16)))
E.append(cyl("ob_prop_hub", iron, (EX, -0.78, KZ0 - 0.2), 0.05, 0.22, 8, "z"))
E.append(box("ob_can", buoy, (0.3, DECK + 0.15, KZ0 + 0.22), (0.18, 0.3, 0.26)))
E.append(tube("ob_fuel_line", rubber, [(0.36, DECK + 0.3, KZ0 + 0.22), (EX, DECK + 0.1, KZ0 + 0.1), (EX, DECK + 0.25, KZ0 - 0.05)], 0.012, 4))
# --- Twin Diesel Drive: a tug's two diesels, one on the tail of each drop tank, each with its own stack and shaft
E2 = node("up_engine_twin")
for s in (1, -1):
    z = 1.4
    E2.append(box("td_cradle", iron, (s * TX, TY + TR + 0.06, z), (0.5, 0.1, 0.9)))
    for zz in (z - 0.35, z + 0.35):
        E2.append(ring("td_strap", iron, (s * TX, TY, zz), TR + 0.012, 0.018, (0, 0, 1), 14, 4))
    E2.append(box("td_block", pont_dk, (s * TX, TY + TR + 0.36, z), (0.48, 0.5, 0.78), bevel=0.03))
    E2.append(box("td_head", buoy, (s * TX, TY + TR + 0.66, z), (0.42, 0.12, 0.7)))    # tug red, faded
    E2.append(cyl("td_stack", iron, (s * TX + s * 0.15, TY + TR + 1.0, z - 0.25), 0.06, 0.8, 8))
    E2.append(cyl("td_stack_cap", black, (s * TX + s * 0.15, TY + TR + 1.42, z - 0.25), 0.075, 0.06, 8))
    E2.append(rod("td_shaft", iron, (s * (TX + TR + 0.04), TY + TR + 0.2, z - 0.4), (s * (TX + TR + 0.04), TY - TR - 0.1, z - 1.6), 0.035))
    E2.append(cyl("td_prop", iron, (s * (TX + TR + 0.04), TY - TR - 0.12, z - 1.65), 0.18, 0.05, 6, "z"))
# --- Copper-Banded Hull: copper over the drop tanks' bellies and the pontoon's waterline, some gone to verdigris
CU = node("up_hull_copper")
for s in (1, -1):
    for k in range(8):
        z0 = TZ + 1.2 + k * 0.6
        CU.append(sheet("cu_tank", copper if k % 3 else verd, lambda u, v, z0=z0, s=s: (s * TX + (TR + 0.008) * math.sin(math.radians(150 + 60 * v)) * -1, TY + (TR + 0.008) * math.cos(math.radians(150 + 60 * v)), z0 + 0.55 * u), 1, 3))
    for k in range(7):
        z0 = KZ0 + 0.1 + k * 1.2
        CU.append(box("cu_keel", copper if k % 3 != 1 else verd, (s * (KW + 0.012), -0.12, z0 + 0.55), (0.012, 0.36, 1.14)))
# --- Riveted Armour Plating: plate over the lower half of every window, a slotted visor on the windscreen
A = node("up_hull_armor")
for s in (1, -1):
    for i in range(6):
        z0 = ZC + 0.05 + i * 0.75
        A.append(box("ar_plate", steel, (s * (BW + 0.05), SILL + 0.17, z0 + 0.35), (0.02, 0.32, 0.66)))
        A += bolts("ar_rivet", iron, [(s * (BW + 0.06), SILL + 0.06, z0 + 0.05 + 0.18 * k) for k in range(4)], 0.016, (s, 0, 0))
    A.append(box("ar_skirt", steel, (s * (BW + 0.05), SKIRT + 0.25, ZC + 0.2), (0.02, 0.35, 0.6)))
for x in (-0.56, 0.56):
    A.append(box("ar_visor", steel, (x, 2.2, ZW + 0.06), (1.04, 0.42, 0.02), rx=-0.08))
    for y in (2.12, 2.26):
        A.append(box("ar_slot", glass, (x, y, ZW + 0.075), (0.8, 0.035, 0.01)))
A.append(box("ar_grille", steel, (0, 1.35, ZB + 0.05), (1.1, 0.66, 0.02)))
for k in range(5):
    A.append(box("ar_grille_slot", glass, (-0.4 + 0.2 * k, 1.35, ZB + 0.065), (0.07, 0.5, 0.01)))
# --- Site Job Box: a contractor's steel box strapped to the roof, aft, between the crane and the turbine
J = node("up_cargo_crate")
JX, JZ = 0.05, -2.0
J.append(box("job_box", buoy, (JX, roof_y(JX) + 0.25, JZ), (0.72, 0.42, 0.5), bevel=0.02))
J.append(box("job_lid", iron, (JX, roof_y(JX) + 0.48, JZ), (0.76, 0.05, 0.54)))
J.append(box("job_badge", markw, (JX, roof_y(JX) + 0.3, JZ + 0.255), (0.24, 0.08, 0.01)))
for x in (JX - 0.22, JX + 0.22):
    J.append(strap("job_strap", cone, [(x, roof_y(x) + 0.0, JZ - 0.32), (x, roof_y(x) + 0.52, JZ - 0.26), (x, roof_y(x) + 0.52, JZ + 0.26), (x, roof_y(x) + 0.0, JZ + 0.32)], 0.04, 0.006))
# --- Rope Cargo Nets: salvage bundles in net bags slung under the guardrails, between the bus and the tanks
NB = node("up_cargo_net")
for s in (1, -1):
    for z, x in ((AXLE_R, 2.6), (AXLE_F, 2.0), (AXLE_R, 3.4)):
        NB.append(sphere("net_bag", rope, (s * x, 0.42, z + 0.25), 0.24, 8, 5, (1, 1.15, 1.1)))
        NB.append(rod("net_sling", rope, (s * x, 0.62, z + 0.25), (s * x, 0.76, z + 0.05), 0.012, 4))
        NB.append(box("net_bundle", drift if x > 3 else steel, (s * x, 0.5, z + 0.25), (0.22, 0.12, 0.3)))
# --- Fuel Drum Rack: three drums in an angle-iron cradle on the starboard tank's nose, jerry cans beside them
FD = node("up_tank_drums")
for k, z in enumerate((2.45, 2.98)):
    FD.append(box("fd_cradle", iron, (-TX, TY + TR + 0.05, z), (0.62, 0.06, 0.5)))
    FD.append(cyl("fd_drum", pool if k else buoy, (-TX, TY + TR + 0.38, z), 0.28, 0.62, 12))
    for y in (TY + TR + 0.2, TY + TR + 0.56):
        FD.append(ring("fd_hoop", iron, (-TX, y, z), 0.285, 0.012, (0, 1, 0), 12, 3))
FD.append(ring("fd_strap", iron, (-TX, TY, 2.72), TR + 0.012, 0.018, (0, 0, 1), 14, 4))
for k in range(2):
    FD.append(box("fd_jerry", buoy, (-TX + 0.42, TY + TR + 0.2, 2.3 + 0.32 * k), (0.12, 0.34, 0.26), bevel=0.02))
# --- Dash Compass: a car's dash compass on a bent bracket beside the steering wheel
C = node("up_compass")
C.append(rod("cp_bracket", iron, (0.22, DY0 + 0.17, DZ0 - 0.02), (0.22, DY0 + 0.26, DZ0 - 0.05), 0.012, 5))
C.append(sphere("cp_ball", glass, (0.22, DY0 + 0.32, DZ0 - 0.06), 0.06, 10, 6))
C.append(cyl("cp_bezel", black, (0.22, DY0 + 0.28, DZ0 - 0.06), 0.065, 0.04, 10))
# --- Container Cabin (+2 berths): on her it is no box. The bus itself becomes the cabin, made fit to live in:
#     - furnished: two bench seats made up as bunks, a camp stove and kettle on another, a shelf of jars, a lantern;
#     - weatherproofed: corrugated awnings over both window rows, the rear cap's seam tarred, a stove pipe through
#       the roof;
#     - reinforced: an angle-iron frame round the emergency doorway, braced and bolted to the deck.
#     The doorway stays open, so the benches, bunks and lantern are what you see from the chase camera.
CB = node("up_cabin")
for (x, z, blanket) in ((0.68, ZC + 0.45, pink), (-0.68, ZC + 1.2, pool)):
    CB.append(box("bunk_mattress", foam, (x, FL + 0.53, z), (0.84, 0.1, 0.5), bevel=0.03))
    CB.append(box("bunk_blanket", blanket, (x + (0.08 if x > 0 else -0.08), FL + 0.6, z + 0.05), (0.72, 0.05, 0.46), rz=0.04 if x > 0 else -0.04))
    CB.append(box("bunk_pillow", markw, (x * 1.22 - (0.0), FL + 0.62, z - 0.12), (0.22, 0.08, 0.2)))
CB.append(box("stove", iron, (-0.68, FL + 0.56, ZC + 0.47), (0.32, 0.12, 0.26)))
CB.append(cyl("kettle", steel, (-0.62, FL + 0.7, ZC + 0.47), 0.07, 0.14, 8))
CB.append(cyl("gas_bottle", buoy, (-0.92, FL + 0.66, ZC + 0.47), 0.07, 0.3, 8))
CB.append(box("shelf", honey, (BW - 0.1, EAVE - 0.24, ZC + 0.95), (0.16, 0.03, 1.3)))
for k in range(5):
    CB.append(cyl("jar", glass if k % 2 else lens, (BW - 0.1, EAVE - 0.16, ZC + 0.4 + 0.27 * k), 0.045, 0.13, 8))
CB.append(rod("lantern_wire", wire, (0.42, CROWN - 0.05, ZC + 0.8), (0.42, EAVE - 0.3, ZC + 0.8), 0.006, 3))
CB.append(box("lantern", glow, (0.42, EAVE - 0.4, ZC + 0.8), (0.12, 0.18, 0.12)))
CB.append(box("lantern_cap", iron, (0.42, EAVE - 0.29, ZC + 0.8), (0.14, 0.04, 0.14)))
for s in (1, -1):                                        # corrugated awnings over the windows, on three brackets
    CB.append(corrugated("awning", galv, (s * (BW + 0.02), WTOP + 0.09, ZC + 0.08), (0, 0, 1), (s * 0.86, -0.5, 0), ZW - 0.45 - ZC, 0.3, 0.2, 0.02, 0))
    for z in (ZC + 0.3, 0.35, ZW - 0.6):
        CB.append(rod("awning_bracket", iron, (s * (BW + 0.02), WTOP - 0.12, z), (s * (BW + 0.25), WTOP - 0.04, z), 0.014, 4))
    CB.append(box("cap_seam_tar", rubber, (s * (BW + 0.005), (SKIRT + EAVE) / 2, ZC + 0.005), (0.04, EAVE - SKIRT, 0.04)))
CB.append(cyl("stove_pipe", steel, (-0.62, roof_y(-0.62) + 0.42, -2.05), 0.055, 0.84, 8))
CB.append(cyl("pipe_cap", iron, (-0.62, roof_y(-0.62) + 0.88, -2.05), 0.11, 0.04, 8))
CB.append(cyl("pipe_flashing", rubber, (-0.62, roof_y(-0.62) + 0.03, -2.05), 0.1, 0.05, 8))
for sx in (1, -1):                                       # the doorway's angle-iron frame
    CB.append(box("door_frame_post", galv, (sx * (DX + 0.07), (DECK + DTOP + 0.08) / 2, ZR - 0.07), (0.06, DTOP + 0.08 - DECK, 0.06)))
    CB.append(box("door_frame_foot", iron, (sx * (DX + 0.07), DECK + 0.02, ZR - 0.12), (0.14, 0.04, 0.16)))
    CB.append(rod("door_frame_brace", galv, (sx * (DX + 0.07), DTOP, ZR - 0.07), (sx * (BW - 0.1), EAVE - 0.05, ZR - 0.04), 0.022, 4))
    CB += bolts("door_frame_bolt", iron, [(sx * (DX + 0.1), y, ZR - 0.1) for y in (1.2, 1.9, 2.5)], 0.02, (0, 0, -1))
CB.append(box("door_frame_lintel", galv, (0, DTOP + 0.1, ZR - 0.07), (DX * 2 + 0.2, 0.06, 0.06)))
# --- Solar Array: four panels of two makes laid across the roof on its rain gutters, amidships
SO = node("up_solar")
for i, (x, z) in enumerate(((-0.55, -0.15), (0.55, -0.15), (-0.55, 0.55), (0.55, 0.55))):
    y = roof_y(x) + 0.08
    SO.append(box("so_frame", alu, (x, y, z), (1.0, 0.04, 0.64), rz=0.06 if x < 0 else -0.06))
    SO.append(box("so_cells", cells if i % 2 else cells2, (x, y + 0.025, z), (0.92, 0.01, 0.56), rz=0.06 if x < 0 else -0.06))
SO.append(box("so_crack", markw, (0.62, roof_y(0.62) + 0.112, 0.5), (0.3, 0.004, 0.012), ry=0.4))
for z in (-0.5, 0.9):
    SO.append(box("so_rail", galv, (0, CROWN + 0.03, z), (BW * 2, 0.04, 0.05)))
# --- String Lights & Spotlight: festoon from the lamp arm to the stern quarters, the roof marker lamps and the
#     headlamps lit, a spotlight on the roof's front edge
LT = node("up_lights")
for s in (1, -1):
    a = Vector((0, MAST_TOP - 0.8, MAST_Z)); b = Vector((s * (BW - 0.05), DECK + 0.85, KZ0 + 0.35))
    for k in range(1, 12):
        t = k / 12
        p = a.lerp(b, t) + Vector((0, -0.35 * math.sin(math.pi * t), 0))
        LT.append(sphere("bulb", glow, tuple(p), 0.04, 6, 4))
    LT.append(tube("festoon", wire, [tuple(a.lerp(b, k / 8) + Vector((0, -0.35 * math.sin(math.pi * k / 8), 0))) for k in range(9)], 0.006, 3))
for x in (-0.6, -0.3, 0.3, 0.6):
    LT.append(box("marker_lit", glow, (x, EAVE + 0.06, ZW + 0.045), (0.07, 0.03, 0.01)))
for s in (1, -1):
    LT.append(cyl("headlamp_lit", glow, (s * 0.66, 1.42, ZB + 0.05), 0.09, 0.01, 12, "z"))
LT.append(box("spot_bracket", iron, (0.0, 3.0, ZW + 0.05), (0.12, 0.06, 0.1)))
LT.append(cyl("spot", iron, (0.0, 3.05, ZW + 0.14), 0.1, 0.2, 10, "z"))
LT.append(cyl("spot_lens", glow, (0.0, 3.05, ZW + 0.245), 0.085, 0.01, 10, "z"))
# --- Trolling Rods: in pipe holders welded to the rear guardrail by each tank, and one at the aft rail
FR = node("up_fishing")
for s in (1, -1):
    FR.append(cyl("rod_holder", galv, (s * 3.9, 0.95, AXLE_R - 0.1), 0.03, 0.3, 6))
    FR.append(rod("trolling_rod", drift, (s * 3.9, 0.85, AXLE_R - 0.1), (s * 4.6, 2.6, AXLE_R - 1.4), 0.014, 5))
    FR.append(cyl("reel", buoy, (s * 3.93, 1.12, AXLE_R - 0.15), 0.05, 0.05, 8, "x"))
    FR.append(rod("line", wire, (s * 4.6, 2.6, AXLE_R - 1.4), (s * 5.2, 0.0, AXLE_R - 3.4), 0.004, 3))
FR.append(cyl("rod_holder_aft", galv, (BW - 0.05, DECK + 0.9, KZ0 + 0.6), 0.03, 0.3, 6))
FR.append(rod("trolling_rod_aft", honey, (BW - 0.05, DECK + 0.8, KZ0 + 0.6), (BW + 0.6, 2.8, KZ0 - 0.6), 0.014, 5))

# ================================================================== SEATS FOR THE MOVING MACHINES (gear kit)
# radar: a scaffold collar on the aft rail's port corner, braced down to the deck (clear of the sails' sweep)
MR = node("mount_radar")
RX, RY, RZ = BW - 0.1, DECK + 0.85, KZ0 + 0.3
MR.append(cyl("radar_collar", galv, (RX, RY + 0.08, RZ), 0.09, 0.26, 8))
MR.append(rod("radar_strut", galv, (RX, RY - 0.05, RZ), (RX, DECK + 0.02, RZ), 0.03, 6))
MR.append(rod("radar_brace", galv, (RX, RY - 0.1, RZ), (RX - 0.45, DECK + 0.02, RZ + 0.1), 0.02, 5))
MR.append(box("radar_foot", iron, (RX, DECK + 0.02, RZ), (0.16, 0.03, 0.16)))
# turbine: a collar on the roof's rear port corner, braced to the rib
MT = node("mount_turbine")
TUX, TUZ = 0.78, ZC + 0.35
MT.append(cyl("turbine_collar", galv, (TUX, roof_y(TUX) + 0.14, TUZ), 0.09, 0.26, 8))
for dx, dz in ((0.2, 0), (-0.14, 0.15), (-0.1, -0.15)):
    MT.append(rod("turbine_foot", galv, (TUX, roof_y(TUX) + 0.1, TUZ), (TUX + dx, roof_y(TUX + dx) + 0.01, TUZ + dz), 0.018, 5))
# crane: a wheel rim bolted to the roof's rear starboard side, on a plate across both gutters
MC = node("mount_crane")
CRX, CRZ = -0.62, -1.2
MC.append(box("crane_plate", steel, (CRX + 0.25, roof_y(CRX) + 0.03, CRZ), (1.1, 0.04, 0.7)))
MC.append(ring("crane_rim", iron, (CRX, roof_y(CRX) + 0.1, CRZ), 0.28, 0.04, (0, 1, 0), 14, 4))
MC.append(cyl("crane_rim_web", iron, (CRX, roof_y(CRX) + 0.08, CRZ), 0.25, 0.04, 14))
# harpoon: a wheel rim through the bonnet, on two struts to the bumper
MH = node("mount_harpoon")
HZ = 3.55
MH.append(ring("harpoon_rim", iron, (0, 2.03, HZ), 0.26, 0.04, (0, 1, 0), 14, 4))
MH.append(cyl("harpoon_rim_web", iron, (0, 2.0, HZ), 0.23, 0.04, 14))
for s in (1, -1):
    MH.append(rod("harpoon_strut", iron, (s * 0.2, 2.0, HZ + 0.1), (s * 0.5, 1.12, ZBUMP - 0.04), 0.022))

# ================================================================== VEHICLE CRADLES
# the balloon's water-tank basket stands at (4.375, 1.06, -0.75) on the port tank: a pallet on two saddles
MBL = node("mount_balloon")
BX, BZ = TX, -0.75
for z in (BZ - 0.45, BZ + 0.45):
    MBL.append(box("bl_saddle", iron, (BX, TY + TR + 0.2, z), (0.9, 0.38, 0.12)))
    MBL.append(ring("bl_strap", iron, (BX, TY, z), TR + 0.012, 0.016, (0, 0, 1), 14, 4))
for k in range(5):
    MBL.append(box("bl_pallet", honey if k % 2 else drift, (BX, 1.035, BZ - 0.48 + k * 0.24), (1.1, 0.025, 0.14)))
for x in (BX - 0.45, BX + 0.45):
    MBL.append(box("bl_bearer", drift, (x, 1.005, BZ), (0.09, 0.04, 1.1)))
# the runner ties up alongside the starboard tank at (-5.25, 0.15, -0.39): a fender board and two tyre fenders
MRN = node("mount_runner")
for z in (-1.1, 0.35):
    MRN.append(ring("rn_tyre", rubber, (-TX - TR - 0.1, TY + 0.05, z), 0.2, 0.08, (1, 0, 0), 12, 5))
    MRN.append(rod("rn_tyre_rope", rope, (-TX - TR - 0.08, TY + 0.27, z), (-TX - 0.1, 0.62, z), 0.01, 4))
MRN.append(box("rn_cleat", iron, (-TX - 0.2, TY + TR + 0.04, -0.4), (0.06, 0.05, 0.24)))
MRN.append(tube("rn_painter", rope, [(-TX - 0.2, TY + TR + 0.07, -0.4), (-TX - 0.55, 0.3, -0.1), (-5.25, 0.45, 0.35)], 0.01, 4))

# ================================================================== assemble
body(P, "tb_scrap_trimaran_mesh")
for name, parts in N.items():
    body(parts, name)
finish(args["out"], "Scrap Trimaran, reforged (a school bus on a pontoon keel and two drop tanks)", tags=("vessel", "sloop"), nodes=["tb_scrap_trimaran_mesh", *N])
s = bpy.context.scene
brief = json.loads(s["gitcraft_brief"])
brief.update(tags=["scrap-tide", "vessel", "sloop", "reforged"], frame="HULLS.sloop (game metres, bow +Z, y 0 = waterline)")
s["gitcraft_brief"] = json.dumps(brief)
bpy.ops.wm.save_as_mainfile(filepath=args["out"], compress=True)
