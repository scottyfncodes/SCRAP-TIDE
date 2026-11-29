"""Landmarks, reforged (Phase 2, Batch 3): six things the world used to be, for tb_landmark_kit.

Each is a recognisable piece of the drowned world that survivors have since found a use for. Some keep their factory
construction (the overpass, the canopy, the travel lift); the hand-made parts are the survivors' additions on top.
Weathering goes where it would: tide lines and barnacles at the foot, rust running down from steel, paint faded on
the sunny side.

Contracts (src/world/environment.ts): origin at ground contact, +z the object's front, every footprint kept so the
colliders still sit on solid parts.

  skull_rock   a water-park mascot's fibreglass head, half buried, its paint peeled to bone-white gelcoat: hollow eyes,
               a lost nose and a big chipped grin, so "the grinning skull" of the treasure clue still reads. Faces +z
               (out to sea). Its cap lies upside down beside it, catching rain; a length of slide flume lies behind.
               Collider r 3.4.
  lighthouse   a decommissioned concrete lighthouse: grey shaft, the red bands faded to ghosts, rust running from the
               gallery. The lamp room's glazing is half boarded, a stadium floodlight bank where the lens was; a solar
               panel, a dish, washing and a davit with a bucket on the gallery. Lamp centre 17.5 m (the game's night
               lamp sits there). Collider r 2.9.
  pillar_ring  a drowned petrol-station canopy: four steel columns on the collider points (a pentagon of r 4.5, the
               fifth point the price pylon), half the roof fallen onto a snapped column, a pump island, the gutter run
               into a bathtub.
  sun_arch     a slip-road overpass: two concrete piers at x = +-3.2 (the colliders), the deck with its barriers, one
               end collapsed to the ground with rebar showing, the exit sign faded; a survivor's shack on the deck.
  wreck        a fibreglass fishing boat lying on her starboard side, red antifouling to the sky, propeller and rudder
               up; a scaffold tripod is pulling the bronze propeller. Her wheelhouse sheared off and stands in the sand
               astern, a stovepipe through its roof. Kept: hull colliders at x 3.9, z -8/-4/4; wheelhouse at z 9.5
               (r 2.5); the searches at the wheelhouse door (0, 6.5), the bell (0, -5) and the hold (-1.5, 0.5).
  slipway      a marina travel lift: a steel portal on four tyres, a hull in its slings half re-plated.
"""
import math, os, sys, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *
from mathutils import Vector, Matrix
import _sloopkit

root, _m = start("tb_landmark_patch")
c = palette()
R = random.Random(31)

gel = mat("#E4DCCB", "plain", 0.7)              # fibreglass gelcoat, sun-bleached
gel_dk = mat("#CFC6B2", "plain", 0.8)
skin = mat("#D6A45A", "plain", 0.8)             # the mascot's paint, what is left of it
cheek = mat("#C98F84", "plain", 0.8)
capblue = mat("#4E7BA6", "plain", 0.8)
flume = mat("#5A9FBF", "plain", 0.6)
crete = mat("#A9A69C", "plain", 0.95)           # cast concrete
crete_dk = mat("#8D8A80", "plain", 0.95)
crete_lt = mat("#BDB9AD", "plain", 0.95)
ghost = mat("#BFA39A", "plain", 0.95)           # a red band faded into concrete
oxide = mat("#8C4634", "metal", 0.8, 0.4)       # lantern cupola paint, gone to oxide
streak = mat("#7A5A44", "plain", 0.95)          # rust run-off on concrete
white = mat("#E2DFD6", "steel", 0.6, 0.3)       # painted steel, white
red_f = mat("#A9483C", "steel", 0.6, 0.3)       # faded brand red
lift = mat("#4C6F8C", "steel", 0.6, 0.35)       # a travel lift's blue
primer = mat("#9A4A33", "steel", 0.8, 0.3)      # new plate in red-oxide primer
antifoul = mat("#8E3B2E", "plain", 0.9)
sign = mat("#647A69", "plain", 0.85)            # an exit sign's green, faded
sand = mat("#B9A88A", "plain", 0.95)
water = mat("#3C5560", "plain", 0.3)
cloth_a = mat("#D69A94", "cloth", 0.9)
cloth_b = mat("#E9E2D2", "cloth", 0.9)
cloth_c = mat("#5A9FBF", "cloth", 0.9)
tarp = mat("#5A9FBF", "cloth", 0.85)
corr = mat("#8E8A80", "metal", 0.7, 0.5)        # galvanised corrugated sheet, dulled
ply = mat("#A88D66", "wood", 0.9)
enamel = mat("#EDE8DC", "plain", 0.5)


# ------------------------------------------------------------------ helpers
def turn(o, centre, rx=0.0, ry=0.0, rz=0.0):
    """Rotate a part's mesh about a game point: rx about game x, then rz about game z, then ry about the vertical."""
    _sloopkit.geo.apply_xf(o)                       # primitives carry their placement on the object: bake it first
    C = Vector(centre)
    M = Matrix.Rotation(ry, 3, "Y") @ Matrix.Rotation(rz, 3, "Z") @ Matrix.Rotation(rx, 3, "X")
    for v in o.data.vertices:
        g = Vector((v.co.x, v.co.z, -v.co.y)) - C      # blender -> game
        g = M @ g + C
        v.co = Vector(g2b(g.x, g.y, g.z))
    o.data.update()
    return o


def rot(p, centre, rx=0.0, rz=0.0):
    """A game point turned about `centre`: rx about the x axis, then rz about z."""
    x, y, z = (p[k] - centre[k] for k in range(3))
    y, z = y * math.cos(rx) - z * math.sin(rx), y * math.sin(rx) + z * math.cos(rx)
    x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
    return (x + centre[0], y + centre[1], z + centre[2])


def obox(name, material, c, size, pivot, rx=0.0, rz=0.0):
    """A box (centre c, size sx, sy, sz) turned about `pivot`, built from its corners (for pieces that fell)."""
    hx, hy, hz = (v / 2 for v in size)
    pts = [rot((c[0] + sx * hx, c[1] + sy * hy, c[2] + sz * hz), pivot, rx, rz) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return outward(mesh_obj(name, [g2b(*p) for p in pts], faces, material), 0)


def onsphere(C, r, az, el):
    """Game point on a sphere about C: azimuth from +z toward +x, elevation up from the equator (radians)."""
    return (C[0] + r * math.cos(el) * math.sin(az), C[1] + r * math.sin(el), C[2] + r * math.cos(el) * math.cos(az))


def dirof(az, el):
    return (math.cos(el) * math.sin(az), math.sin(el), math.cos(el) * math.cos(az))


def barnacles(name, pts, s=0.12):
    return [box(name, c.barnacle, p, (s, s * 0.6, s), ry=R.uniform(0, 3)) for p in pts]


# ================================================================== skull_rock: the mascot head
HC, HR = (0.0, 1.95, 0.2), 2.7
q = [sphere("mh_head", gel, HC, HR, 14, 9)]
# what is left of the paint: the skin on the back of the head and the crown, two cheek patches
q.append(lathe("mh_paint_back", skin, HC, (0, 1, 0), [(math.sin(e) * (HR + 0.015), math.cos(e) * (HR + 0.015)) for e in (-0.3, 0.2, 0.7, 1.0)], 8, arc=(120, 250)))
q.append(lathe("mh_paint_crown", skin, HC, (0, 1, 0), [(math.sin(e) * (HR + 0.015), math.cos(e) * (HR + 0.015)) for e in (0.95, 1.45)], 8, arc=(20, 140)))
for s in (-1, 1):
    a = dirof(s * 0.85, -0.2)
    q.append(lathe("mh_cheek", cheek, tuple(HC[k] + a[k] * (HR - 0.12) for k in range(3)), a, [(0, 0.55), (0.14, 0.5)], 10))
# the eyes: two big ovals, their printed eyeballs long gone; fibreglass lips round the holes
for s in (-1, 1):
    az, el = s * 0.42, 0.33
    d = dirof(az, el)
    p = onsphere(HC, HR - 0.32, az, el)
    q.append(lathe("mh_eye_hole", c.opening, onsphere(HC, HR - 0.45, az, el), d, [(0, 0.0), (0.0, 0.74), (0.5, 0.76), (0.5, 0.0)], 12))
    q.append(lathe("mh_eye_shade", c.dark, onsphere(HC, HR - 0.05, az, el), d, [(0, 0.83), (0.07, 0.8)], 12))
# the nose broke off and left a hole
q.append(lathe("mh_nose_hole", c.opening, onsphere(HC, HR - 0.3, 0.0, -0.08), dirof(0, -0.08), [(0, 0.0), (0.0, 0.36), (0.34, 0.34), (0.34, 0.0)], 3, phase=math.pi / 2))
# the grin: a wide crescent, its ends turned up; chunky teeth along the top, three of them gone
GA = 1.05
def grin(u, v):
    az = (u - 0.5) * 2 * GA
    el = -0.52 + 0.28 * (2 * u - 1) ** 2 + v * (0.26 - 0.1 * (2 * u - 1) ** 2)
    return onsphere(HC, HR + 0.02, az, el)
q.append(sheet("mh_grin", c.opening, grin, 12, 1, 0.0))
for k in range(9):
    if k in (2, 6):
        continue
    u = 0.12 + k * 0.095
    az = (u - 0.5) * 2 * GA
    el = -0.52 + 0.28 * (2 * u - 1) ** 2 + 0.26 - 0.1 * (2 * u - 1) ** 2 - 0.09
    p = onsphere(HC, HR + 0.03, az, el)
    h = 0.34 if k != 4 else 0.18                    # one chipped short
    q.append(box("mh_tooth", gel, p, (0.27, h, 0.14), ry=az, rx=-el))
# cracks in the gelcoat and a hole kicked through the side, its edge showing the glass mat
for (az, el, ln, crot) in ((0.9, 0.85, 1.3, 0.5), (-1.3, 0.3, 1.1, -0.2), (2.6, 0.5, 1.4, 1.0)):
    p = onsphere(HC, HR + 0.01, az, el)
    q.append(box("mh_crack", c.dark, p, (0.04, 0.02, ln), ry=az + crot, rx=-el))
hd = dirof(-2.2, 0.15)
q.append(lathe("mh_side_hole", c.opening, onsphere(HC, HR - 0.25, -2.2, 0.15), hd, [(0, 0.0), (0.0, 0.7), (0.3, 0.7), (0.3, 0.0)], 9))
q.append(ring("mh_side_hole_edge", gel_dk, onsphere(HC, HR, -2.2, 0.15), 0.7, 0.06, hd, 9, 3))
# sand drifted up round the chin, a tide line and barnacles low down
GR = lambda y: math.sqrt(max(0.0, HR * HR - (HC[1] - y) ** 2))   # the head's radius at height y
q.append(lathe("mh_tideline", c.algae, (0, 0.0, 0.2), (0, 1, 0), [(0.0, GR(0.0) + 0.02), (0.4, GR(0.4) + 0.02)], 12))
q += barnacles("mh_barnacle", [(math.sin(a) * GR(0.25), 0.2 + 0.12 * (i % 2), 0.2 + math.cos(a) * GR(0.25)) for i, a in enumerate([0.9, 2.4, 3.6, 5.3])])
# the steel post it sat on at the top of the slide tower, bent over behind it
q.append(rod("mh_post", c.galv, (-0.4, 0.0, -2.0), (-0.9, 1.7, -3.1), 0.12, 6))
q.append(box("mh_post_plate", c.rust, (-0.9, 1.75, -3.12), (0.5, 0.06, 0.5), rx=0.4))
# its cap, upside down beside it and full of rainwater, a hose from a hole in it to the survivors' drum
CP = (3.05, 0.0, -0.4)
q.append(lathe("mh_cap", capblue, (CP[0], 0.15, CP[2]), (0, 1, 0), [(0, 0.0), (0.0, 0.35), (0.25, 0.8), (0.6, 1.05), (0.95, 1.1), (0.95, 1.0), (0.3, 0.75), (0.1, 0.3)], 10))
q.append(cyl("mh_cap_water", water, (CP[0], 0.98, CP[2]), 1.0, 0.02, 10))
q.append(box("mh_cap_peak", capblue, (CP[0] + 0.3, 0.85, CP[2] + 1.25), (1.3, 0.05, 0.8), ry=0.2, rx=-0.5, bevel=0.03))
q.append(cyl("mh_cap_button", capblue, (CP[0], 0.12, CP[2]), 0.12, 0.08, 8))
q.append(tube("mh_hose", c.rubber, [(CP[0] - 0.5, 0.35, CP[2] + 0.6), (2.2, 0.08, 1.7), (1.4, 0.06, 2.6)], 0.04, 5))
# a length of the slide's flume lying behind, on one of its steel saddles
q.append(lathe("mh_flume", flume, (-2.9, 0.75, -2.6), (0.3, -0.12, 1.0), [(0, 0.82), (3.4, 0.82)], 8, arc=(100, 260)))
q.append(lathe("mh_flume_in", gel_dk, (-2.9, 0.75, -2.6), (0.3, -0.12, 1.0), [(0, 0.76), (3.4, 0.76)], 8, arc=(100, 260)))
q.append(box("mh_flume_flange", flume, (-2.9, 0.4, -2.6), (1.7, 0.1, 0.12), ry=0.3))
q.append(rod("mh_saddle", c.galv, (-2.3, 0.0, -1.0), (-2.3, 0.35, -1.0), 0.07, 6))
node("skull_rock", q)


# ================================================================== lighthouse
LH = 15.0                                        # top of the shaft; the gallery floor
LC = 17.5                                        # lamp centre (the game's night lamp)
q = [lathe("lh_plinth", crete_dk, (0, -0.4, 0), (0, 1, 0), [(0, 2.75), (1.2, 2.75), (1.3, 2.55), (1.3, 0.0)], 8)]
q.append(lathe("lh_shaft", crete, (0, 0.9, 0), (0, 1, 0), [(0, 2.15), (LH - 0.9, 1.5)], 12))
for (y0, y1) in ((3.2, 5.0), (7.8, 9.6), (12.0, 13.6)):          # the bands, faded to ghosts
    r0, r1 = 2.15 - 0.65 * (y0 - 0.9) / (LH - 0.9), 2.15 - 0.65 * (y1 - 0.9) / (LH - 0.9)
    q.append(lathe("lh_ghost", ghost, (0, y0, 0), (0, 1, 0), [(0, r0 + 0.012), (y1 - y0, r1 + 0.012)], 12))
q.append(lathe("lh_tide", c.algae, (0, 0.85, 0), (0, 1, 0), [(0, 2.17), (0.7, 2.13)], 12))
q.append(lathe("lh_tide_plinth", c.algae, (0, -0.4, 0), (0, 1, 0), [(0, 2.77), (0.9, 2.77)], 8))
q += barnacles("lh_barnacle", [(math.sin(a) * 2.78, 0.1 + 0.25 * (i % 3), math.cos(a) * 2.78) for i, a in enumerate([0.2, 1.9, 3.5, 5.0])], 0.18)
# rust run down from the gallery brackets and the windows
for k, a in enumerate((0.4, 1.3, 2.4, 3.3, 4.6, 5.6)):
    y1 = LH - 0.2; y0 = y1 - (3.0 + 1.5 * (k % 3))
    rr = 2.15 - 0.65 * ((y0 + y1) / 2 - 0.9) / (LH - 0.9) + 0.02
    q.append(box("lh_streak", streak, (math.sin(a) * rr, (y0 + y1) / 2, math.cos(a) * rr), (0.12, y1 - y0, 0.02), ry=a))
# slot windows up the stair, and the door: the old one gone, a shipping container's door fitted in its place
for k, y in enumerate((4.2, 8.4, 12.4)):
    a = 0.5 + k * 2.2
    rr = 2.15 - 0.65 * (y - 0.9) / (LH - 0.9)
    q.append(box("lh_window", c.opening, (math.sin(a) * rr, y, math.cos(a) * rr), (0.32, 0.8, 0.12), ry=a))
q.append(box("lh_door_frame", crete_lt, (0, 1.95, 2.08), (1.25, 2.3, 0.2)))
q.append(corrugated("lh_door", oxide, (-0.5, 0.9, 2.2), (1, 0, 0), (0, 1, 0), 1.0, 2.0, pitch=0.2, amp=0.02, t=0.02))
q.append(rod("lh_door_bar", c.galv, (-0.45, 1.9, 2.26), (0.45, 1.9, 2.26), 0.025, 5))
q.append(box("lh_step", crete_dk, (0, 0.85, 2.6), (1.4, 0.3, 0.9)))
# the gallery: slab, brackets, rail
q.append(lathe("lh_gallery", crete_lt, (0, LH, 0), (0, 1, 0), [(0, 0.0), (0, 2.35), (0.22, 2.35), (0.22, 0.0)], 12))
for k in range(8):
    a = k * math.pi / 4
    q.append(rod("lh_bracket", c.iron, (math.sin(a) * 1.5, LH - 0.9, math.cos(a) * 1.5), (math.sin(a) * 2.2, LH, math.cos(a) * 2.2), 0.06, 4))
q.append(ring("lh_rail", c.iron, (0, LH + 1.05, 0), 2.28, 0.035, (0, 1, 0), 16, 3))
for k in range(8):
    a = k * math.pi / 4
    q.append(rod("lh_stanchion", c.iron, (math.sin(a) * 2.28, LH + 0.22, math.cos(a) * 2.28), (math.sin(a) * 2.28, LH + 1.05, math.cos(a) * 2.28), 0.025, 4))
# the lamp room: a steel parapet, the glazing (some panes boarded, one sheeted over), the floodlights inside
q.append(lathe("lh_parapet", white, (0, LH + 0.22, 0), (0, 1, 0), [(0, 1.38), (1.0, 1.38)], 12))
q.append(lathe("lh_glazing", c.lens, (0, LH + 1.22, 0), (0, 1, 0), [(0, 1.32), (2.0, 1.32)], 12))
for k in range(8):
    a = k * math.pi / 4 + math.pi / 8
    q.append(box("lh_mullion", white, (math.sin(a) * 1.34, LH + 2.22, math.cos(a) * 1.34), (0.07, 2.0, 0.07), ry=a))
for k, a in enumerate((2.1, 2.6, 3.65)):
    q.append(box("lh_boarded", ply if k < 2 else corr, (math.sin(a) * 1.36, LH + 2.1 - 0.1 * k, math.cos(a) * 1.36), (0.66, 1.6 + 0.2 * k, 0.04), ry=a))
for k in range(4):                                 # a stadium floodlight bank where the lens was
    a = k * math.pi / 2 + 0.3
    p = (math.sin(a) * 0.55, LC - 0.3 + 0.45 * (k % 2), math.cos(a) * 0.55)
    q.append(box("lh_flood", c.iron, p, (0.6, 0.45, 0.22), ry=a))
    q.append(box("lh_flood_face", c.chrome, (p[0] + math.sin(a) * 0.12, p[1], p[2] + math.cos(a) * 0.12), (0.5, 0.36, 0.02), ry=a))
q.append(rod("lh_flood_pole", c.galv, (0, LH + 0.2, 0), (0, LC + 0.5, 0), 0.07, 6))
# the cupola, its paint gone to oxide, the vent ball and the rod
q.append(lathe("lh_cupola", oxide, (0, LH + 3.22, 0), (0, 1, 0), [(0, 1.52), (0.12, 1.52), (0.7, 1.2), (1.35, 0.55), (1.6, 0.18), (1.6, 0.0)], 10))
q.append(sphere("lh_vent", oxide, (0, LH + 5.0, 0), 0.32, 8, 5))
q.append(rod("lh_rod", c.iron, (0, LH + 5.2, 0), (0, LH + 5.9, 0), 0.03, 4))
# survivors' kit on the gallery: a solar panel, a dish, washing on a line, a davit with a bucket on a rope
q.append(rod("lh_solar_leg", c.galv, (1.6, LH + 0.22, 1.2), (1.75, LH + 1.0, 1.3), 0.03, 4))
q.append(box("lh_solar", c.lens, (1.85, LH + 1.15, 1.35), (1.2, 0.05, 0.8), ry=0.95, rx=-0.55))
q.append(box("lh_solar_frame", c.alu, (1.85, LH + 1.13, 1.35), (1.26, 0.03, 0.86), ry=0.95, rx=-0.55))
DP = (-2.05, LH + 1.3, 0.9)
q.append(lathe("lh_dish", c.bleach, DP, (-0.7, 0.4, 0.6), [(0, 0.0), (0.0, 0.05), (0.18, 0.5), (0.2, 0.52), (0.2, 0.0)], 10))
q.append(rod("lh_dish_arm", c.galv, (-1.8, LH + 0.9, 0.7), DP, 0.03, 4))
q.append(rod("lh_dish_lnb", c.galv, DP, (-2.45, LH + 1.55, 1.25), 0.015, 4))
_r, line = sag("lh_line", c.rope, (-1.4, LH + 1.05, -1.75), (0.9, LH + 1.05, -2.1), 0.25, 0.012, 5, 3)
q += _r
for k, (col, t) in enumerate(((cloth_a, 0.25), (cloth_b, 0.5), (cloth_c, 0.75))):
    x = -1.4 + 2.3 * t; z = -1.75 - 0.35 * t
    q.append(box("lh_washing", col, (x, LH + 0.72 - 0.25 * 4 * t * (1 - t), z - 0.03), (0.42, 0.6, 0.02), ry=-0.15))
q.append(rod("lh_davit", c.iron, (2.25, LH + 0.25, -0.6), (2.3, LH + 2.0, -0.6), 0.06, 6))
q.append(rod("lh_davit_arm", c.iron, (2.3, LH + 2.0, -0.6), (3.0, LH + 2.15, -0.75), 0.05, 6))
q.append(rod("lh_davit_rope", c.rope, (3.0, LH + 2.1, -0.75), (3.0, 4.2, -0.75), 0.015, 3))
q.append(lathe("lh_bucket", c.galv, (3.0, 3.75, -0.75), (0, 1, 0), [(0, 0.0), (0.0, 0.18), (0.42, 0.24), (0.42, 0.0)], 8))
node("lighthouse", q)


# ================================================================== pillar_ring: the petrol-station canopy
PT = [(4.5 * math.cos(k * 2 * math.pi / 5), 4.5 * math.sin(k * 2 * math.pi / 5)) for k in range(5)]   # (x, z)
CH = 5.0                                         # underside of the canopy
q = []
# the forecourt slab, broken up and drifted with sand
for (x, z, w, d, ry, rz) in ((-1.0, -2.0, 6.2, 4.4, 0.05, 0.0), (-1.4, 2.4, 5.0, 3.6, -0.08, 0.04), (3.0, 0.3, 2.6, 3.2, 0.3, -0.05)):
    q.append(box("pc_slab", crete_dk, (x, 0.05, z), (w, 0.22, d), ry=ry, rz=rz))
# the columns: box-section steel, white with the red band, tide-stained at the foot. P1 snapped off; P2 leaning
for k in (1, 2, 3, 4):
    x, z = PT[k]
    top = CH if k != 1 else 2.6
    lean = 0.08 if k == 2 else 0.0
    q.append(box("pc_column", white, (x, top / 2, z), (0.42, top, 0.42), rx=lean))
    q.append(box("pc_column_band", red_f, (x, 1.1, z), (0.44, 0.35, 0.44), rx=lean))
    q.append(box("pc_column_tide", c.algae, (x, 0.35, z), (0.445, 0.7, 0.445)))
    q.append(box("pc_plinth", crete, (x, 0.2, z), (0.8, 0.4, 0.8)))
    q += barnacles("pc_barnacle", [(x + 0.24, 0.3, z), (x - 0.1, 0.5, z + 0.24)], 0.1)
x1, z1 = PT[1]
for k in range(4):                                # the snapped column's torn top
    q.append(rod("pc_torn", c.rust, (x1 + (k % 2 - 0.5) * 0.3, 2.55, z1 + (k // 2 - 0.5) * 0.3), (x1 + (k % 2 - 0.5) * 0.4, 2.8 + 0.1 * k, z1 + (k // 2 - 0.5) * 0.5), 0.02, 3))
# the half of the roof still up: fascia box, soffit with its light boxes (some fallen out), the red stripe
ROOF = (-4.4, 2.2, -5.0, 0.4)                    # x0, x1, z0, z1
rx0, rx1, rz0, rz1 = ROOF
q.append(box("pc_roof", white, ((rx0 + rx1) / 2, CH + 0.45, (rz0 + rz1) / 2), (rx1 - rx0, 0.9, rz1 - rz0)))
q.append(box("pc_stripe", red_f, ((rx0 + rx1) / 2, CH + 0.55, rz0 - 0.01), (rx1 - rx0, 0.3, 0.02)))
q.append(box("pc_stripe_x", red_f, (rx1 + 0.01, CH + 0.55, (rz0 + rz1) / 2), (0.02, 0.3, rz1 - rz0)))
q.append(box("pc_soffit", c.galv, ((rx0 + rx1) / 2, CH - 0.01, (rz0 + rz1) / 2), (rx1 - rx0 - 0.1, 0.03, rz1 - rz0 - 0.1)))
for k, (x, z) in enumerate(((-3.0, -3.6), (-0.6, -3.6), (1.4, -3.4), (-3.0, -1.2), (-0.6, -1.0), (1.4, -1.1))):
    q.append(box("pc_light", c.opening if k in (1, 5) else c.chrome, (x, CH - 0.04, z), (0.9, 0.05, 0.5)))
q.append(box("pc_light_hanging", c.chrome, (-0.6, CH - 0.7, -0.8), (0.9, 0.05, 0.5), rx=1.2))
q.append(rod("pc_light_wire", c.dark, (-0.6, CH - 0.02, -1.0), (-0.6, CH - 0.5, -0.75), 0.01, 3))
# the other half fell: hinged down at z 0.4, its far edge resting on the snapped column
HP = ((rx0 + rx1) / 2, CH + 0.9, rz1)
q.append(obox("pc_roof_fallen", white, ((rx0 + rx1) / 2, CH + 0.45, rz1 + 2.45), (rx1 - rx0 - 0.4, 0.8, 4.9), HP, rx=0.5, rz=0.06))
q.append(obox("pc_stripe_fallen", red_f, (rx1 - 0.19, CH + 0.55, rz1 + 2.45), (0.03, 0.3, 4.9), HP, rx=0.5, rz=0.06))
# survivors: the gutter along the standing edge, its downpipe into a bathtub at the foot of a column
q.append(lathe("pc_gutter", c.galv, (rx0, CH + 0.05, rz0 - 0.15), (1, 0, 0), [(0, 0.12), (rx1 - rx0, 0.12)], 6, arc=(100, 260)))
x3, z3 = PT[3]
q.append(rod("pc_downpipe", c.galv, (x3 - 0.5, CH, rz0 - 0.15), (x3 - 0.5, 0.95, z3 - 0.9), 0.07, 6))
q.append(lathe("pc_bath", enamel, (x3 - 0.6, 0.08, z3 - 1.0), (0, 0, 1), [(-0.8, 0.0), (-0.8, 0.4), (0.8, 0.4), (0.8, 0.0)], 10, arc=(90, 270)))
q.append(box("pc_bath_water", water, (x3 - 0.6, 0.38, z3 - 1.0), (0.72, 0.02, 1.5)))
for s in (-1, 1):
    q.append(box("pc_bath_foot", c.iron, (x3 - 0.6 + s * 0.25, 0.05, z3 - 1.0 + s * 0.6), (0.1, 0.12, 0.1)))
# the pump island: one pump still standing, one on its side
q.append(box("pc_island", crete, (-1.2, 0.3, -1.2), (1.1, 0.3, 3.6), bevel=0.05))
q.append(box("pc_pump", white, (-1.2, 1.25, -1.8), (0.55, 1.6, 0.85)))
q.append(box("pc_pump_red", red_f, (-1.2, 1.7, -1.8), (0.57, 0.35, 0.87)))
q.append(box("pc_pump_display", c.dark, (-0.92, 1.35, -1.8), (0.02, 0.3, 0.55)))
q.append(tube("pc_hose", c.rubber, [(-0.92, 1.6, -1.55), (-0.6, 1.0, -1.4), (-0.75, 0.4, -1.2), (-0.85, 0.48, -0.95)], 0.035, 5))
q.append(box("pc_pump_down", white, (0.4, 0.33, 0.9), (1.6, 0.55, 0.85), ry=0.6))
q.append(box("pc_pump_down_red", red_f, (0.0, 0.33, 0.62), (0.35, 0.57, 0.87), ry=0.6))
# the price pylon on the fifth point, leaning: two legs, the brand box (its logo long gone), the price rows
x0, z0 = PT[0]
py = []
for s in (-1, 1):
    py.append(box("pc_pylon_leg", c.steel, (x0, 2.6, z0 + s * 0.55), (0.2, 5.2, 0.2)))
py.append(box("pc_pylon_brand", red_f, (x0, 5.6, z0), (0.3, 1.0, 1.6)))
py.append(box("pc_pylon_brand_blank", white, (x0 + 0.16, 5.6, z0), (0.02, 0.6, 1.0)))
for k in range(3):
    y = 4.65 - k * 0.62
    if k == 1:
        py.append(box("pc_price_frame", c.iron, (x0, y, z0), (0.3, 0.5, 1.6)))      # a panel gone: its frame
        continue
    py.append(box("pc_price_row", c.dark, (x0, y, z0), (0.3, 0.5, 1.6)))
    for d in range(3):
        py.append(box("pc_price_digit", white, (x0 + 0.16, y, z0 - 0.45 + d * 0.38), (0.02, 0.32, 0.18)))
py.append(box("pc_pylon_base", crete, (x0, 0.25, z0), (0.8, 0.5, 1.8)))
for o in py:
    turn(o, (x0, 0.0, z0), rz=-0.13)
q += py
node("pillar_ring", q)


# ================================================================== sun_arch: the slip-road overpass
PH = 6.9                                        # top of the piers
DK = PH + 0.6                                   # underside of the deck
q = []
for s in (-1, 1):
    x = s * 3.2
    q.append(lathe("ov_pier", crete, (x, 0.0, 0), (0, 1, 0), [(0, 0.95), (PH, 0.85)], 10))
    q.append(box("ov_cap", crete_lt, (x, PH + 0.3, 0), (1.6, 0.6, 3.0), bevel=0.05))
    q.append(lathe("ov_pier_tide", c.algae, (x, 0.0, 0), (0, 1, 0), [(0, 0.965), (0.9, 0.96)], 10))
    q += barnacles("ov_barnacle", [(x + 0.96 * math.sin(a), 0.2 + 0.3 * (i % 2), 0.96 * math.cos(a)) for i, a in enumerate((0.4, 2.9, 5.3))])
    # spalled concrete, rebar showing, rust run down from the bearing
    q.append(box("ov_spall", crete_dk, (x + 0.5, 3.6 + s * 0.8, 0.72), (0.5, 0.9, 0.12), ry=0.6))
    for k in range(3):
        q.append(rod("ov_spall_bar", c.rust, (x + 0.38 + k * 0.1, 3.2 + s * 0.8, 0.78), (x + 0.38 + k * 0.1, 4.0 + s * 0.8, 0.8), 0.015, 3))
    q.append(box("ov_streak", streak, (x - 0.2, PH - 1.3, 0.87), (0.14, 2.4, 0.02)))
# the deck: girder, slab, the barriers at both edges. Whole from x -3.9 to its broken end at +4.9
X0, X1 = -3.9, 4.9
q.append(box("ov_girder", crete, ((X0 + X1) / 2, DK + 0.45, 0), (X1 - X0, 0.9, 2.4)))
q.append(box("ov_slab", crete_lt, ((X0 + X1) / 2, DK + 1.05, 0), (X1 - X0, 0.3, 3.3)))
for s in (-1, 1):
    q.append(box("ov_barrier", crete, ((X0 + X1) / 2, DK + 1.55, s * 1.5), (X1 - X0, 0.7, 0.3), bevel=0.04))
    q.append(box("ov_barrier_foot", crete, ((X0 + X1) / 2, DK + 1.3, s * 1.42), (X1 - X0, 0.2, 0.42)))
# the break at +x: torn slab edge, rebar sticking out
for k in range(7):
    z = -1.4 + k * 0.47
    q.append(rod("ov_rebar", c.rust, (X1, DK + 1.0 + 0.1 * (k % 2), z), (X1 + 0.5 + 0.25 * (k % 3), DK + 0.85 + 0.25 * (k % 2), z + 0.1 * (k % 2)), 0.025, 3))
q.append(box("ov_break", crete_dk, (X1 - 0.05, DK + 0.6, 0.4), (0.12, 1.1, 1.6), ry=0.2))
# the -x end came down: a slab section hinged off the deck, its far end on the ground
OP = (X0, DK + 1.2, 0)
FL = 8.2                                         # long enough to reach the ground
q.append(obox("ov_fallen_slab", crete_lt, (X0 - FL / 2, DK + 1.05, 0), (FL, 0.3, 3.3), OP, rz=1.22))
q.append(obox("ov_fallen_girder", crete, (X0 - FL / 2, DK + 0.45, 0), (FL, 0.9, 2.4), OP, rz=1.22))
for s in (-1, 1):
    q.append(obox("ov_fallen_barrier", crete, (X0 - FL / 2, DK + 1.55, s * 1.5), (FL, 0.7, 0.3), OP, rz=1.22))
for k in range(5):
    z = -1.2 + k * 0.6
    q.append(rod("ov_hinge_bar", c.rust, (X0, DK + 1.05, z), (X0 - 0.25, DK + 0.55, z + 0.1), 0.025, 3))
# the exit sign on the sea face of the girder, its green faded, a white border and arrow
q.append(box("ov_sign", sign, (1.4, DK + 0.25, 1.3), (2.6, 1.3, 0.06)))
q.append(box("ov_sign_border", c.bleach, (1.4, DK + 0.25, 1.32), (2.45, 1.15, 0.02)))
q.append(box("ov_sign_field", sign, (1.4, DK + 0.25, 1.335), (2.3, 1.0, 0.02)))
q.append(box("ov_sign_arrow", c.bleach, (2.15, DK + 0.42, 1.35), (0.5, 0.1, 0.02), rz=-0.7))
q.append(box("ov_sign_arrow2", c.bleach, (2.3, DK + 0.2, 1.35), (0.1, 0.45, 0.02)))
for k in range(2):
    q.append(box("ov_sign_text", c.bleach, (1.05, DK + 0.45 - k * 0.32, 1.35), (1.2 - 0.3 * k, 0.12, 0.02)))
for s in (-1, 1):
    q.append(box("ov_sign_bracket", c.galv, (1.4 + s * 0.9, DK + 0.25, 1.24), (0.08, 1.5, 0.08)))
# a lamp column on the deck, bent
q.append(rod("ov_lamp", c.galv, (-2.4, DK + 1.2, -1.2), (-2.6, DK + 3.4, -1.25), 0.06, 6))
q.append(rod("ov_lamp_arm", c.galv, (-2.6, DK + 3.4, -1.25), (-2.1, DK + 3.1, -0.4), 0.05, 6))
q.append(box("ov_lamp_head", c.iron, (-2.05, DK + 3.05, -0.3), (0.3, 0.12, 0.55), rx=0.4))
# survivors: a shack on the deck from sheet and a pallet floor, a tarp awning, a ladder of rebar rungs down a pier
SX = 1.6
q.append(box("ov_shack_floor", c.pallet, (SX, DK + 1.25, -0.2), (2.3, 0.12, 2.4)))
q.append(corrugated("ov_shack_back", corr, (SX - 1.1, DK + 1.3, -1.3), (1, 0, 0), (0, 1, 0), 2.2, 1.9, pitch=0.3, amp=0.03, t=0.02))
q.append(corrugated("ov_shack_side", corr, (SX + 1.1, DK + 1.3, -1.3), (0, 0, 1), (0, 1, 0), 2.1, 1.7, pitch=0.3, amp=0.03, t=0.02))
q.append(corrugated("ov_shack_side2", oxide, (SX - 1.1, DK + 1.3, -1.3), (0, 0, 1), (0, 1, 0), 1.2, 1.9, pitch=0.3, amp=0.03, t=0.02))
q.append(slab("ov_shack_roof", corr, [(SX - 1.3, DK + 3.25, -1.45), (SX + 1.3, DK + 3.25, -1.45), (SX + 1.3, DK + 2.95, 1.0), (SX - 1.3, DK + 2.95, 1.0)], 0.03))
q.append(sheet("ov_awning", tarp, lambda u, v: (SX - 1.3 + 2.6 * u, DK + 2.95 - 0.35 * v - 0.12 * math.sin(u * math.pi) * v, 1.0 + 0.9 * v), 3, 2, 0.01))
for s in (-1, 1):
    q.append(rod("ov_awning_pole", c.galv, (SX + s * 1.25, DK + 1.3, 1.85), (SX + s * 1.25, DK + 2.6, 1.85), 0.025, 4))
q.append(cyl("ov_stovepipe", c.iron, (SX + 0.8, DK + 3.6, -1.0), 0.07, 1.0, 6))
for k in range(7):
    y = 0.6 + k * 0.95
    q.append(rod("ov_rung", c.rust, (3.2 + 0.7, y, 0.68), (3.2 + 0.2, y, 0.95), 0.02, 3))
q.append(rod("ov_rope_rail", c.rope, (3.95, DK + 1.9, 0.75), (3.9, 0.2, 0.75), 0.02, 3))
# dead creepers hanging off the barrier
for k, z in enumerate((-1.62, 1.62)):
    for j in range(2):
        x = -1.0 + j * 2.6 + k
        q.append(tube("ov_creeper", mat("#6E5E48", "plain", 0.95), [(x, DK + 1.8, z * 1.01), (x + 0.2, DK + 0.6, z * 1.03), (x - 0.1, DK - 1.0 - j, z * 1.02)], 0.03, 3))
node("sun_arch", q)


# ================================================================== wreck: a fishing boat heeled over on the shoal
LZ0, LZ1 = -11.0, 6.4                         # bow, transom
ROLL = math.radians(65)                       # over on her starboard side: deck to the beach, red bottom to the sky
XOFF, YOFF = 3.2, 2.3


def hull_hb(z):
    t = (z - LZ0) / (LZ1 - LZ0)
    return 2.7 * min(1.0, math.sin(min(1.0, t * 1.7) * math.pi / 2) ** 0.75) * (1 - 0.08 * t)


def hull_d(z):
    t = (z - LZ0) / (LZ1 - LZ0)
    return 3.0 + 0.7 * (1 - t) ** 2


def T(xb, yb, z):
    """Boat frame (beam to port, up from keel, along) -> node space, heeled ROLL onto her starboard side."""
    x = xb * math.cos(ROLL) - yb * math.sin(ROLL)
    y = xb * math.sin(ROLL) + yb * math.cos(ROLL)
    return (x + XOFF, y + YOFF, z)


DN = (-math.sin(ROLL), math.cos(ROLL), 0.0)   # the deck's normal now: toward the beach and up


def girth(u, v):
    z = LZ0 + (LZ1 - LZ0) * u
    phi = (v - 0.5) * math.pi
    hb, d = hull_hb(z), hull_d(z)
    keel = 0.3 * (1 - abs(2 * v - 1)) ** 4 * (1 - u * 0.3)
    return hb * math.sin(phi), d * (1 - math.cos(phi)) ** 0.85 - keel, z


AF = 0.34                                      # girth fraction either side of the keel under antifouling


def skin(name, material, v0, v1, off=0.0, nu=10, nv=4, t=0.05):
    def f(u, v):
        xb, yb, z = girth(u, v0 + (v1 - v0) * v)
        k = 1 + off / max(0.5, math.hypot(xb, yb - 1.4))
        return T(xb * k, 1.4 + (yb - 1.4) * k, z)
    return sheet(name, material, f, nu, nv, t)   # the hull is solid (the game draws one side of a face); overlays are not


q = [skin("wk_topside_port", gel, 0.5 + AF, 1.0, nv=2), skin("wk_bottom", antifoul, 0.5 - AF, 0.5 + AF, nv=4), skin("wk_topside_stbd", gel, 0.0, 0.5 - AF, nv=2)]
q.append(skin("wk_boot", c.drumblue, 0.5 + AF - 0.005, 0.5 + AF + 0.03, off=0.02, nv=1, t=0.0))
# the deck, with her bulwarks; the hold hatch open, the net spilling out of it down onto the sand
dz = lambda u: LZ0 + (LZ1 - LZ0) * u
q.append(sheet("wk_deck", gel_dk, lambda u, v: T(hull_hb(dz(u)) * (2 * v - 1) * 0.97, hull_d(dz(u)) - 0.05, dz(u)), 10, 2, 0.05))
for sd in (-1, 1):
    q.append(sheet("wk_bulwark", gel, lambda u, v, sd=sd: T(sd * hull_hb(dz(u)) * 0.98, hull_d(dz(u)) + 0.8 * v, dz(u)), 10, 1, 0.04))
HZ = 0.5
q.append(slab("wk_hatch", gel, [T(-0.9, hull_d(HZ), HZ - 0.9), T(0.9, hull_d(HZ), HZ - 0.9), T(0.9, hull_d(HZ), HZ + 0.9), T(-0.9, hull_d(HZ), HZ + 0.9)], 0.35, up=DN))
q.append(slab("wk_hatch_hole", c.opening, [T(-0.72, hull_d(HZ) + 0.36, HZ - 0.72), T(0.72, hull_d(HZ) + 0.36, HZ - 0.72), T(0.72, hull_d(HZ) + 0.36, HZ + 0.72), T(-0.72, hull_d(HZ) + 0.36, HZ + 0.72)], 0.02, up=DN))
q.append(box("wk_hatch_cover", gel_dk, (-1.9, 0.9, HZ + 1.5), (1.5, 0.1, 1.5), ry=0.5, rz=0.1))
H0 = T(-0.6, hull_d(HZ) + 0.36, HZ)
q.append(sheet("wk_net", c.net, lambda u, v: (H0[0] + (-2.8 - H0[0]) * u, H0[1] + (0.9 - H0[1]) * u ** 0.7 + 0.15 * math.sin(u * 7 + v * 4), HZ - 0.7 + 1.6 * v + 0.9 * u), 5, 2, 0.03))
for k in range(3):
    q.append(sphere("wk_float", c.cone, (-1.6 - 0.6 * k, 0.98, HZ - 0.4 + 0.5 * k), 0.14, 6, 4))
# the gallows over the bow deck, the bell hanging from it
GZ = -5.0
GA = tuple(T(0, hull_d(GZ), GZ)[k] + DN[k] * 1.9 for k in range(3))
for sd in (-1, 1):
    q.append(rod("wk_gallows", c.rust, T(sd * 1.1, hull_d(GZ), GZ + sd * 0.4), GA, 0.09, 6))
q.append(rod("wk_bell_hanger", c.iron, GA, (GA[0], GA[1] - 0.5, GA[2]), 0.02, 3))
q.append(lathe("wk_bell", c.bronze, (GA[0], GA[1] - 0.95, GA[2]), (0, 1, 0), [(0, 0.0), (0.0, 0.26), (0.08, 0.27), (0.3, 0.2), (0.45, 0.12), (0.47, 0.0)], 10))
# the transom, keel, rudder and propeller, up in the air
TZ = LZ1
q.append(panel("wk_transom", gel, [(math.sin((k / 8 - 0.5) * math.pi), (1 - math.cos((k / 8 - 0.5) * math.pi)) ** 0.85) for k in range(9)],
               lambda a, b: T(a * hull_hb(TZ), b * hull_d(TZ), TZ), 0.05))
q.append(rod("wk_keel", c.dark, T(0, -0.3, LZ0 + 1.2), T(0, -0.3, LZ1 - 0.3), 0.11, 4))
q.append(slab("wk_rudder", c.rust, [T(0, -0.2, TZ + 0.2), T(0, -0.2, TZ + 1.0), T(0, 1.3, TZ + 1.0), T(0, 1.3, TZ + 0.2)], 0.08))
PP = T(0, 0.45, TZ - 0.4)
q.append(rod("wk_shaft", c.bronze, T(0, 0.6, TZ - 1.8), PP, 0.06, 6))
q.append(cyl("wk_prop_hub", c.bronze, PP, 0.15, 0.3, 8, "z"))
for k in range(4):
    a = k * math.pi / 2 + 0.3
    q.append(box("wk_prop_blade", c.bronze, (PP[0] + math.cos(a) * 0.38, PP[1] + math.sin(a) * 0.38, PP[2]), (0.55, 0.22, 0.04), rz=-a, ry=0.3))
# weathering: barnacles and weed on the red, a split in the white
q += barnacles("wk_barnacle", [T(R.uniform(-1.4, 1.4), R.uniform(0.3, 1.2), R.uniform(-8, 4)) for _ in range(7)], 0.2)
q.append(skin("wk_weed", c.algae, 0.5 - AF + 0.02, 0.5 - AF + 0.09, off=0.015, nu=6, nv=1, t=0.0))
q.append(skin("wk_weed", c.algae, 0.5 + 0.02, 0.5 + 0.07, off=0.015, nu=6, nv=1, t=0.0))
q.append(skin("wk_split", c.opening, 0.5 + AF + 0.12, 0.5 + AF + 0.14, off=0.02, nu=2, nv=1, t=0.0))
# survivors pulling the propeller: a tripod of scaffold tube over the stern, a chain block on it
APEX = (PP[0] + 0.3, PP[1] + 2.4, PP[2] + 0.4)
for (x, z) in ((PP[0] - 1.6, TZ + 2.0), (PP[0] + 1.9, TZ + 1.7), (PP[0] + 0.6, TZ - 2.2)):
    q.append(rod("wk_tripod", c.galv, (x, 0.8, z), APEX, 0.06, 5))
q.append(box("wk_chainblock", c.iron, (APEX[0], APEX[1] - 0.5, APEX[2]), (0.28, 0.4, 0.22)))
q.append(rod("wk_chain", c.iron, (APEX[0], APEX[1] - 0.7, APEX[2]), (PP[0], PP[1] + 0.2, PP[2]), 0.025, 3))
# the wheelhouse, sheared off and standing in the sand astern: a band of windows all round, the roof overhanging,
# the radar arch; a tarp over a broken pane and a stovepipe through the roof, for whoever lives in it now
WH = (0.0, 0.8, 9.5)
W, Hh, D = 2.8, 2.4, 3.0
wh = [box("wk_wh", gel, (0, WH[1] + Hh / 2, WH[2]), (W, Hh, D)),
      box("wk_wh_roof", gel_dk, (0, WH[1] + Hh + 0.08, WH[2]), (W + 0.5, 0.16, D + 0.5)),
      box("wk_wh_band_f", c.lens, (0, WH[1] + Hh - 0.55, WH[2] - D / 2 - 0.01), (W - 0.3, 0.7, 0.04)),
      box("wk_wh_band_b", c.lens, (0, WH[1] + Hh - 0.55, WH[2] + D / 2 + 0.01), (W - 0.3, 0.7, 0.04)),
      box("wk_wh_band_s", c.lens, (-W / 2 - 0.01, WH[1] + Hh - 0.55, WH[2]), (0.04, 0.7, D - 0.3)),
      box("wk_wh_band_p", c.lens, (W / 2 + 0.01, WH[1] + Hh - 0.55, WH[2]), (0.04, 0.7, D - 0.3)),
      box("wk_wh_tarp", tarp, (-0.6, WH[1] + Hh - 0.55, WH[2] - D / 2 - 0.04), (1.0, 0.8, 0.02)),
      box("wk_wh_door", c.opening, (0.75, WH[1] + 0.85, WH[2] - D / 2 - 0.02), (0.7, 1.6, 0.04)),
      box("wk_wh_stripe", c.drumblue, (0, WH[1] + 0.3, WH[2]), (W + 0.02, 0.2, D + 0.02)),
      box("wk_wh_torn", c.opening, (0, WH[1] + 0.05, WH[2]), (W - 0.2, 0.1, D - 0.2)),
      cyl("wk_wh_stove", c.iron, (0.8, WH[1] + Hh + 0.6, WH[2] + 0.7), 0.08, 1.2, 6),
      box("wk_wh_stove_cap", c.iron, (0.8, WH[1] + Hh + 1.25, WH[2] + 0.7), (0.3, 0.05, 0.3))]
for sd in (-1, 1):
    wh.append(rod("wk_wh_arch", c.alu, (sd * 1.1, WH[1] + Hh + 0.15, WH[2] + 0.3), (sd * 0.7, WH[1] + Hh + 1.3, WH[2] + 0.1), 0.05, 5))
wh.append(rod("wk_wh_arch_top", c.alu, (-0.7, WH[1] + Hh + 1.3, WH[2] + 0.1), (0.7, WH[1] + Hh + 1.3, WH[2] + 0.1), 0.05, 5))
wh.append(cyl("wk_wh_radome", c.bleach, (-0.2, WH[1] + Hh + 1.45, WH[2] + 0.1), 0.35, 0.25, 8))
for o in wh:
    turn(o, WH, rz=-0.12, rx=0.07, ry=0.15)
q += wh
node("wreck", q)


# ================================================================== slipway: the marina travel lift
q = []
XL, XR = -4.0, 2.6                              # the two side frames
ZB, ZF = -6.0, 3.8                              # back and front legs
TOPY = 6.0
q.append(box("tl_ramp", crete_dk, (-0.7, 0.05, -1.2), (7.6, 0.2, 12.0)))
q.append(box("tl_ramp_tide", c.algae, (-0.7, 0.06, 4.0), (7.62, 0.2, 1.6)))
for x in (XL, XR):
    for z in (ZB, ZF):
        q.append(box("tl_leg", lift, (x, (TOPY + 1.2) / 2, z), (0.42, TOPY - 1.2, 0.5)))
        q.append(box("tl_bogie", lift, (x, 0.95, z), (0.55, 0.5, 1.3)))
        q.append(cyl("tl_tyre", c.rubber, (x, 0.55, z), 0.55, 0.42, 12, "x"))
        q.append(cyl("tl_hub", c.galv, (x + (0.22 if x > 0 else -0.22), 0.55, z), 0.22, 0.04, 8, "x"))
    q.append(box("tl_beam", lift, (x, TOPY, (ZB + ZF) / 2), (0.5, 0.7, ZF - ZB + 0.5)))
    q.append(box("tl_streak", c.rust, (x + (0.26 if x > 0 else -0.26), TOPY - 1.2, ZF), (0.02, 1.6, 0.14)))
    q.append(box("tl_streak", c.rust, (x + (0.26 if x > 0 else -0.26), TOPY - 1.0, ZB), (0.02, 1.2, 0.14)))
q.append(box("tl_crossbeam", lift, ((XL + XR) / 2, TOPY + 0.15, ZB), (XR - XL + 0.5, 0.8, 0.5)))
# the engine and its cab on the back cross-beam corner, exhaust stack
q.append(box("tl_engine", lift, (XR - 0.2, 2.2, ZB - 0.9), (1.2, 1.2, 1.4)))
q.append(box("tl_cab", white, (XR + 0.15, 3.3, ZB - 0.9), (0.9, 1.1, 1.0)))
q.append(box("tl_cab_glass", c.lens, (XR + 0.61, 3.45, ZB - 0.9), (0.02, 0.6, 0.8)))
q.append(rod("tl_exhaust", c.iron, (XR - 0.5, 2.8, ZB - 1.4), (XR - 0.5, 4.2, ZB - 1.4), 0.06, 6))
# the hull in its slings: an old steel fishing hull, half re-plated in primer, her old blue on the rest
HB, HD, HZ0, HZ1, HY = 1.75, 2.0, -5.2, 2.6, 1.1


def lift_hull(u, v):
    z = HZ0 + (HZ1 - HZ0) * u
    t = u
    hb = HB * min(1.0, math.sin(min(1.0, (1 - t) * 1.8 + 0.12) * math.pi / 2) ** 0.7)
    phi = (v - 0.5) * math.pi
    return (hb * math.sin(phi) - 0.7, HY + HD * (1 - math.cos(phi)) - (1 - abs(2 * v - 1)) ** 4 * 0.2, z)


oldblue = mat("#3F5E7A", "steel", 0.7, 0.35)
q.append(sheet("tl_hull_old", oldblue, lambda u, v: lift_hull(u * 0.55, v), 5, 6, 0.05))
q.append(sheet("tl_hull_new", primer, lambda u, v: lift_hull(0.55 + 0.45 * u, v), 4, 6, 0.05))
q.append(sheet("tl_hull_seam", c.dark, lambda u, v: (lambda p: (p[0] * 1.01 - 0.007, p[1], p[2]))(lift_hull(0.548 + 0.01 * u, v)), 1, 8, 0.02))
q.append(sheet("tl_hull_gap", c.opening, lambda u, v: (lambda p: (p[0] * 1.005, p[1], p[2]))(lift_hull(0.8 + 0.18 * u, 0.62 + 0.3 * v)), 3, 3, 0.02))
for k in range(4):
    u = 0.8 + 0.06 * k
    q.append(sheet("tl_hull_frame", primer, lambda a, b, u=u: (lambda p: (p[0] * 1.02, p[1], p[2]))(lift_hull(u + 0.008 * a, 0.62 + 0.3 * b)), 1, 3, 0.05))
q.append(sheet("tl_hull_deckline", c.dark, lambda u, v: (lift_hull(u, 0.0)[0] * (1 - 2 * v), HY + HD - 0.02, HZ0 + (HZ1 - HZ0) * u), 8, 1, 0.03))
for z in (-3.6, 1.0):                              # the slings
    pts = [(XL + 0.2, TOPY - 0.3, z)] + [lift_hull((z - HZ0) / (HZ1 - HZ0), v) for v in (0.0, 0.2, 0.5, 0.8, 1.0)] + [(XR - 0.2, TOPY - 0.3, z)]
    pts = [(p[0] * 1.04 if i not in (0, 6) else p[0], p[1] - (0.04 if i not in (0, 6) else 0), p[2]) for i, p in enumerate(pts)]
    q.append(strap("tl_sling", c.web, pts, 0.32, 0.02, (0, 0, 1)))
# the yard under her: trestles, a plank, the welding set's two bottles, a cable
q.append(box("tl_trestle", c.galv, (-0.7, 0.45, 0.4), (2.2, 0.08, 0.1)))
q.append(box("tl_plank", c.pallet, (-2.6, 0.95, -0.6), (0.35, 0.06, 4.0)))
for z in (-2.4, 1.2):
    q.append(box("tl_plank_trestle", c.galv, (-2.6, 0.45, z), (0.6, 0.9, 0.1)))
q.append(cyl("tl_bottle_o", c.drumblue, (1.2, 0.75, -6.9), 0.13, 1.5, 8))
q.append(cyl("tl_bottle_g", c.buoyred, (1.5, 0.75, -6.95), 0.13, 1.5, 8))
q.append(tube("tl_cable", c.rubber, [(1.35, 1.4, -6.9), (0.6, 0.1, -5.6), (-0.5, 0.1, -4.6), (-1.6, 1.4, -3.8)], 0.025, 4))
node("slipway", q)

done(args["out"], "Landmarks: mascot head, concrete lighthouse, petrol canopy, overpass, capsized boat, travel lift", "landmark_kit")
