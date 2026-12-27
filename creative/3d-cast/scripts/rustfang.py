"""Rustfang. One raider, drawn so that you know what is coming from two hundred metres: a hunched black wedge, a red
crest, and two amber lenses. Everything on them was taken off something else, and it all does a job."""
import math
from types import SimpleNamespace as NS
from mathutils import Vector
import body as b
from body import J, arm, ball, disc, foot, hand, head, hoop, leg, loft, neck, part, plate, put, rev, ring, shade, slab, ss, torso, tube, wrap
from crew import BLEACH, ORANGE, RED, ROPE, STEEL, lv
from moves import Clip, H

TAU = math.tau


def wear():
    v = lv()
    soot, soot2, trou, rust, tyre, skin = "#59453C", "#443630", "#4C4742", "#9C5230", "#2C3033", "#A67B5E"
    torso([(v.hz - 0.09, 0.185, 0.145), (v.hz + 0.03, 0.188, 0.148), (v.s1, 0.198, 0.158, v.ny * 0.2), (v.s2, 0.226, 0.168, v.ny * 0.5), (v.nz - 0.11, 0.25, 0.165, v.ny * 0.8), (v.nz - 0.035, 0.18, 0.135, v.ny * 0.95), (v.nz + 0.015, 0.095, 0.09, v.ny)], soot, bands=[trou, soot2, soot, soot, soot, soot])
    # a breastplate cut from a car door, the red still on it
    part("Spine2", b.bend(plate([(-0.16, -0.12), (0.1, -0.15), (0.17, -0.03), (0.165, 0.11), (0.05, 0.135), (-0.14, 0.12)], 0.02, (0, 0, 0), rust), lambda c: Vector((c.x, v.ny * 0.62 - 0.186 + c.y + 2.0 * c.x * c.x, v.s2 + 0.04 + c.z))),
         b.bend(slab((0.3, 0.012, 0.045), (0, -0.012, 0.03), BLEACH, bev=0.003), lambda c: Vector((c.x * 0.98, v.ny * 0.62 - 0.186 + c.y + 2.0 * c.x * c.x, v.s2 + 0.04 + c.z))))
    part("Hips", hoop(0.192, 0.026, (0, 0, v.hz + 0.02), tyre, major=18, minor=5, flat=1.5), slab((0.07, 0.03, 0.06), (0, -0.165, v.hz + 0.02), STEEL, bev=0.008))
    # loincoat: torn tarp, front and back
    hem = 0.44
    d = b.dangle("rags", "Hips", (0, 0.13, v.hz), (0, 0.2, hem))
    for y_, w, c, L in ((-0.17, 0.12, soot2, hem + 0.06), (0.16, 0.17, "#6B3A2A", hem)):
        o = plate([(-w, v.hz + 0.02), (w, v.hz + 0.02), (w * 1.15, L + 0.05), (w * 0.75, L), (w * 0.5, L + 0.08), (w * 0.1, L - 0.03), (-w * 0.3, L + 0.06), (-w * 0.7, L - 0.02), (-w * 1.15, L + 0.07)], 0.018, (0, 0, 0), c)
        s = 1 if y_ > 0 else -1
        o = b.bend(o, lambda c_, y_=y_, s=s: Vector((c_.x, y_ + c_.y + s * 0.1 * ss(v.hz, hem, c_.z) - s * 1.4 * c_.x * c_.x, c_.z)))
        part((lambda c_: b.w_skirt(v.hz + 0.03, hem, d, leg=0.6, loose=0.7)(c_)), o)
    neck(skin, 0.07)
    # the head: hood, gas mask, two amber lenses, the filter, the crest
    f = head(soot2, w=1.0, jaw=0.95, nose=0.3, nose_w=0.6, eye=0.6, mouth_c=None, brow=None, ear=0.2)
    W, z, y = f["W"], f["z"], f["y"]
    part("Head", loft([ring(z(-0.12), W * 1.02, W * 0.9, cy=y + W * 0.14, n=14), ring(z(0.3), W * 1.16, W * 1.16, cy=y + W * 0.1, n=14), ring(z(0.7), W * 1.16, W * 1.18, cy=y + W * 0.06, n=14), ring(z(0.95), W * 0.92, W * 0.98, cy=y + W * 0.06, n=14), ring(z(1.06), W * 0.45, W * 0.5, cy=y + W * 0.06, n=14)], soot2),
         b.bend(slab((W * 1.9, 0.05, W * 1.75), (0, 0, 0), "#B9AE97", bev=0.022), lambda c: Vector((c.x * (1 - 0.25 * ss(0, -0.09, c.z)), y - W * 1.16 + c.y + 3.6 * c.x * c.x, z(0.4) + c.z))),
         disc(0.044, 0.085, (0, y - W * 1.62, z(0.1)), "#6B7478", axis="Y", n=12), disc(0.05, 0.022, (0, y - W * 1.95, z(0.055)), RED, axis="Y", n=12))
    for s in (1, -1):
        part("Head", disc(0.045, 0.035, (s * W * 0.5, y - W * 1.24, z(0.52)), tyre, axis="Y", n=12), disc(0.034, 0.042, (s * W * 0.505, y - W * 1.265, z(0.52)), "#F0A63C", axis="Y", n=12),
             tube([(s * 0.035, y - W * 1.4, z(0.02)), (s * 0.12, y - W * 1.1, z(-0.3)), (s * 0.15, y + 0.02, v.nz - 0.02)], 0.017, tyre, n=6))
    # the crest: a yard broom, sawn in half
    for i in range(8):
        a = -0.62 + 1.95 * i / 7
        c, s_ = math.sin(a), math.cos(a)
        L = 0.13 + 0.035 * math.sin(i * 0.7) - 0.03 * (i == 7)
        p0 = Vector((0, y + 0.01 + c * W * 1.0, z(0.5) + s_ * W * 1.05))
        part("Head", put(slab((0.05, 0.062, L), (0, 0, L / 2), RED if i % 2 else shade(RED, 0.78), bev=0.007), p0, (-a, 0, 0)))
    part("Head", tube([(0, y + 0.01 + math.sin(a) * W * 1.08, z(0.5) + math.cos(a) * W * 1.13) for a in (-0.72, -0.3, 0.1, 0.5, 0.95, 1.42)], 0.028, "#7B5C3A", n=6, flat=0.8, up=(1, 0, 0)))
    # half a tyre on the left shoulder; the right one bare
    part(b.w_limb(["LeftShoulder", "LeftArm"], 0.05), *[put(hoop(0.125 - 0.022 * i, 0.034, (0, 0, 0), tyre if i % 2 == 0 else "#3D4246", major=16, minor=6, flat=1.4), (v.sh + 0.012 + 0.03 * i, 0, v.sz + 0.02 + 0.035 * i), (0, 0.5, 0)) for i in range(3)], put(disc(0.075, 0.02, (0, 0, 0), rust, n=10), (v.sh + 0.105, 0, v.sz + 0.115), (0, 0.5, 0)))
    # fuel on the back, because everything here runs on it
    jy, jz = v.ny * 0.6 + 0.27, v.s2 + 0.03
    part("Spine2", slab((0.27, 0.13, 0.32), (0, jy, jz), "#A8472F", bev=0.022), slab((0.2, 0.14, 0.024), (0, jy, jz + 0.03), shade("#A8472F", 0.72), bev=0.004, rot=(0, 0.75, 0)), slab((0.2, 0.14, 0.024), (0, jy, jz + 0.03), shade("#A8472F", 0.72), bev=0.004, rot=(0, -0.75, 0)), tube([(-0.09, jy, jz + 0.16), (-0.08, jy, jz + 0.21), (0.03, jy, jz + 0.21), (0.04, jy, jz + 0.16)], 0.015, "#7C3322", n=5), disc(0.032, 0.05, (0.095, jy, jz + 0.175), STEEL, n=9),
         slab((0.3, 0.025, 0.03), (0, jy - 0.055, jz - 0.12), ROPE, bev=0.006), slab((0.3, 0.025, 0.03), (0, jy - 0.055, jz + 0.12), ROPE, bev=0.006))
    for s in ("Left", "Right"):
        bare = s == "Right"
        c1 = skin if bare else soot
        arm(s, [(-0.12, 0.085, 0.1, soot), (0.06, 0.096, 0.1, soot), (0.24, 0.088, 0.09, soot2), (0.26, 0.076, 0.08, c1), (0.8, 0.064, 0.068, c1), (1.05, 0.062, 0.066, c1), (1.2, 0.074, 0.076, tyre), (1.75, 0.068, 0.07, tyre), (1.8, 0.058, 0.062, "#6B4630"), (2.03, 0.044, 0.05, "#6B4630")])
        hand(s, "#6B4630", 1.36, grip=True)
        leg(s, [(-0.08, 0.102, 0.12, trou), (0.2, 0.112, 0.12, trou), (0.8, 0.092, 0.098, trou), (0.9, 0.1, 0.108, rust if s == "Left" else tyre), (1.12, 0.1, 0.112, rust if s == "Left" else tyre), (1.2, 0.082, 0.092, trou), (1.4, 0.082, 0.092, "#3A3230"), (2.06, 0.076, 0.088, "#3A3230")])
        foot(s, "#3A3230", w=0.15, L=0.3, h=0.135, cap=STEEL)
    # the glaive: scaffold pole, a circular-saw blade bolted flat through its middle
    p = b.fist_at("Right", 1.36)
    part("RightHand", tube([(p.x, p.y + 0.56, p.z), (p.x, p.y - 0.62, p.z)], 0.021, "#7B7468", n=7), tube([(p.x, p.y - 0.06, p.z), (p.x, p.y + 0.06, p.z)], 0.027, ROPE, n=7), tube([(p.x, p.y + 0.3, p.z), (p.x, p.y + 0.46, p.z)], 0.027, ROPE, n=7))
    R = []
    for i in range(24):
        a = TAU * i / 24
        r = 0.172 if i % 2 else 0.142
        R.append((r * math.cos(a), r * math.sin(a)))
    part("RightHand", put(plate(R, 0.012, (0, 0, 0), "#A8AFAF"), (p.x, p.y - 0.68, p.z), (0, 0, math.pi / 2)), disc(0.05, 0.04, (p.x, p.y - 0.68, p.z), rust, axis="X", n=9), disc(0.1, 0.018, (p.x, p.y - 0.68, p.z), "#8A5236", axis="X", n=14))


def move():
    v = lv()
    # crouched, weight rolling heel to toe, glaive across the body in both hands
    r = H("C", (-0.23, -0.27, v.s1 + 0.0), pole=(-1, 0.6, -0.1), up=(0.72, -0.25, 0.62), fin=(0.35, -0.85, -0.5))
    l_ = H("C", (0.09, -0.36, v.s2 + 0.05), pole=(1, 0.5, -0.4), up=(0.65, -0.25, 0.7), fin=(-0.75, -0.65, 0.1))
    a = dict(hip=(-0.025, 0.02, -0.12), hipr=(8, 3, -14), sp=(12, -3, -6), hd=(-16, 0, 16), hr=r, hl=l_, fl=(0.05, -0.15, 0, 12, 0), fr=(-0.05, 0.13, 0, -42, 0), knee=0.45)
    c = dict(a, hip=(0.035, -0.02, -0.14), hipr=(8, -3, -8), sp=(13, 4, -4), hd=(-16, 3, 12))
    idle = Clip(4.8, [(0, a), (0.9, dict(c, hd=(-15, 6, -4))), (1.6, dict(c, hd=(-17, -8, 14))), (2.5, dict(a, hip=(-0.03, 0.03, -0.1), sp=(8, -4, -10), hd=(-14, 0, 22))), (3.3, dict(a, hip=(-0.02, 0.02, -0.15), sp=(16, 0, -4), hd=(-20, 0, 6))), (4.0, dict(c, hd=(-16, 5, 10)))], step=3, breath=1.5, lag=0.8)
    ru = H("C", (-0.3, 0.02, v.sz + 0.33), pole=(-1, 0.2, 0.0), up=(-0.25, 0.75, 0.5), fin=(0.5, -0.1, 0.8))
    lu = H("C", (-0.02, -0.16, v.sz + 0.27), pole=(1, 0.0, 0.1), up=(-0.25, 0.75, 0.5), fin=(-0.8, -0.1, 0.6))
    rs = H("C", (0.02, -0.47, v.s1 + 0.02), pole=(-1, 0.3, 0.2), up=(0.45, -0.85, -0.25), fin=(0.6, 0.1, -0.7))
    ls = H("C", (0.24, -0.34, v.s1 + 0.12), pole=(1, 0.5, 0.2), up=(0.45, -0.85, -0.25), fin=(-0.6, -0.3, -0.7))
    w = dict(a, hip=(0, 0.09, -0.1), hipr=(-4, 0, -26), sp=(-10, 0, -26), hd=(0, 0, 44), hr=ru, hl=lu)
    s = dict(a, hip=(0, -0.13, -0.2), hipr=(18, 0, 10), sp=(28, 0, 26), hd=(-24, 0, -20), hr=rs, hl=ls, ease="in")
    atk = Clip(1.5, [(0, a), (0.45, dict(w, ease="out")), (0.55, w), (0.72, s), (0.92, dict(s, hip=(0, -0.12, -0.22), ease="out")), (1.4, a)], loop=False, step=1, breath=0, lag=0.6)
    return dict(Idle=idle, Attack=atk)


PEOPLE = {"rustfang": NS(BODY=dict(hip=0.86, torso=0.5, neck=0.04, head=0.29, clav=0.235, upper=0.29, fore=0.27, hand=0.125, stance=0.14, foot=0.3, hunch=0.1, lean=0.05), wear=wear, move=move)}
