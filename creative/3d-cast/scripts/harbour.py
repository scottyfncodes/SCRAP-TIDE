"""Driftholm. The four people behind the counters are the four faces on their cards (src/ui/portraits.ts), and the four
on the dock have work to do."""
import math
from types import SimpleNamespace as NS
from mathutils import Vector
import body as b
from body import J, SK, arm, ball, disc, foot, hand, head, hoop, leg, loft, neck, part, plate, put, rev, ring, shade, shell, slab, ss, torso, tube, wrap
from crew import BLEACH, BLUE, LEATHER, ORANGE, PINK, RED, ROPE, RUBBER, STEEL, lv, on_hip
from moves import Clip, H, mirror

TAU = math.tau
BRASS = "#C79A3E"


def side_hand(s=1, dx=0.08, z=None):
    v = lv()
    return H("C", (s * (v.sh + dx), -0.05, z if z is not None else SK["LeftArm"][0].z - (SK["LeftHand"][0] - SK["LeftArm"][0]).length * 0.95), pole=(s * 0.5, 1, 0), up=(-s * 0.25, -1, 0), fin=(-s * 0.04, -0.12, -1))


# =================================================================== Pip Farthing, trader
def pip_wear():
    """An egg in a bowler hat. A coat whose lining is a shop, a jar-lid monocle, and a pair of scales he trusts you not to
    watch too closely."""
    v = lv()
    skin, coat, coat2, waist, hat, white, trou = "#D09A73", "#74898C", "#52666A", "#CDA550", "#4F4658", "#F1ECDC", "#7B6A58"
    torso([(v.hz - 0.1, 0.2, 0.19, -0.02), (v.hz + 0.02, 0.262, 0.262, -0.035), (v.s1 + 0.02, 0.285, 0.29, -0.04), (v.s2 + 0.03, 0.26, 0.25, -0.03), (v.nz - 0.1, 0.215, 0.18, -0.012), (v.nz - 0.035, 0.15, 0.125), (v.nz + 0.02, 0.09, 0.088)], waist, n=20, bands=[trou, waist, waist, waist, waist, white])
    for i in range(4):
        z_ = v.hz + 0.03 + i * 0.09
        y_ = [-0.31, -0.336, -0.325, -0.262][i]
        part(b.w_torso, disc(0.017, 0.022, (0, y_, z_), BRASS, axis="Y", n=8))
    # the coat: open, wider than he is, tails to the knee, its lining hung with stock
    hem = 0.36
    d = b.dangle("coat", "Hips", (0, 0.2, v.hz + 0.02), (0, 0.3, hem))
    lining = "#A9674A"
    up_ = wrap([(v.hz + 0.01, 0.3, 0.3, -0.02, 40), (v.s1 + 0.02, 0.312, 0.312, -0.025, 37), (v.s2 + 0.03, 0.288, 0.272, -0.018, 33), (v.nz - 0.1, 0.242, 0.204, -0.004, 30), (v.nz - 0.03, 0.172, 0.146, 0.0, 34), (v.nz + 0.02, 0.118, 0.112, 0.0, 44)], coat, n=24, thick=0.02, inside=lining)
    part(b.w_torso, up_)
    part(b.w_skirt(v.hz + 0.03, hem, d, leg=0.3, loose=0.7), wrap([(hem, 0.37, 0.39, 0.015, 58, (5, 0.05)), (hem + 0.05, 0.362, 0.378, 0.01, 56, (5, 0.045)), (v.hz - 0.1, 0.325, 0.33, -0.01, 48, (5, 0.02)), (v.hz + 0.02, 0.3, 0.3, -0.02, 40)], coat, n=24, thick=0.02, inside=lining, bands=[coat2, coat, coat]))
    part(b.w_torso, plate([(-0.06, -0.05), (0.055, -0.045), (0.05, 0.05), (-0.05, 0.055)], 0.012, (0.08, 0.288, v.s1 + 0.0), "#C2693A", rot=(0, 0, 0)))
    for x, y_, z_, c, r_ in ((-0.262, -0.185, v.s2 + 0.0, BRASS, 0.03), (-0.285, -0.175, v.s1 - 0.01, "#D7DEDC", 0.026), (0.27, -0.185, v.s2 - 0.03, "#D7DEDC", 0.03), (0.285, -0.18, v.s1 - 0.05, BRASS, 0.024)):
        part(b.w_torso, disc(r_, 0.016, (x * 0.93, y_ - 0.035, z_), c, axis="Y", n=9), tube([(x * 0.93, y_ - 0.02, z_ + r_), (x * 0.93, y_ - 0.01, z_ + r_ + 0.06)], 0.005, STEEL, n=4))
    # wide lapels, a cream stock at the throat
    for s in (1, -1):
        part(b.w_torso, plate([(0, 0), (s * 0.07, 0.02), (s * 0.075, 0.12), (s * 0.02, 0.2), (0, 0.17)], 0.016, (s * 0.115, -0.235, v.s2 + 0.03), coat2, rot=(-0.42, 0, s * 0.35)))
    part("Neck", ball((0, v.ny - 0.085, v.nz + 0.01), 0.05, white, scale=(1.35, 0.7, 0.9), seg=9, rings=6))
    neck(skin, 0.062)
    f = head(skin, w=1.1, jaw=1.05, cheek=1.06, brow=white, brow_h=0.03, frown=-0.28, nose=1.0, nose_w=1.35, eye=1.1, mouth_c="#4A211B", mouth=0.0, blush="#D06A4E", ear=1.2)
    W, z = f["W"], f["z"]
    for s in (1, -1):
        part("Head", tube([(s * 0.01, f["fy"] - W * 0.18, z(0.3)), (s * W * 0.5, f["fy"] - W * 0.16, z(0.27)), (s * W * 1.02, f["fy"] + W * 0.12, z(0.24)), (s * W * 1.3, f["fy"] + W * 0.2, z(0.33))], [0.026, 0.034, 0.024, 0.006], white, n=7),
             ball((s * W * 1.0, f["y"] + W * 0.2, z(0.4)), 0.055, white, scale=(0.8, 1.2, 1.5), seg=8, rings=6))
    part("Head", ball((0, f["fy"] + W * 0.1, z(0.04)), 0.042, white, scale=(1, 0.8, 1.3), seg=8, rings=6))
    # the monocle: a jar lid on a wire, and the eye behind it twice the size
    mx = W * 0.44
    part("Head", hoop(0.045, 0.011, (mx, f["fy"] - W * 0.05, z(0.48)), BRASS, axis="Y", major=14, minor=5), ball((mx, f["fy"] - W * 0.02, z(0.48)), 0.038, "#DCEBE6", scale=(1, 0.25, 1), seg=10, rings=6), ball((mx * 0.98, f["fy"] - W * 0.09, z(0.48)), 0.017, "#2B1C15", scale=(1, 0.4, 1), seg=8, rings=5),
         tube([(mx + 0.04, f["fy"] - W * 0.03, z(0.44)), (W * 1.0, f["fy"] + W * 0.25, z(0.12)), (W * 0.9, f["y"] - 0.06, v.nz + 0.02)], 0.004, BRASS, n=4))
    # the bowler
    t = z(0.77)
    part("Head", rev([(0.125, -0.008), (0.195, 0.004), (0.203, 0.016), (0.19, 0.018), (0.142, 0.008), (0.14, 0.05), (0.14, 0.052), (0.134, 0.11), (0.1, 0.158), (0.04, 0.176)], hat, (0, f["y"] + 0.005, t), n=20, sy=1.12, wave=lambda a, r_: 0.022 * math.cos(2 * a) * ss(0.14, 0.2, r_), bands=[shade(hat, 0.7), shade(hat, 0.7), hat, hat, "#C08A86", "#C08A86", hat, hat, hat], rot=(-0.04, 0.07, 0)),
         ball((0.075, f["y"] - 0.09, t + 0.125), 0.03, shade(hat, 1.35), scale=(1, 0.6, 0.8), seg=7, rings=5))
    for s in ("Left", "Right"):
        arm(s, [(-0.12, 0.075, 0.09, coat), (0.08, 0.086, 0.092, coat), (0.5, 0.076, 0.08, coat), (1.0, 0.07, 0.074, coat), (1.6, 0.076, 0.08, coat2), (1.75, 0.076, 0.08, coat2), (1.76, 0.046, 0.05, white), (1.92, 0.046, 0.05, white), (1.93, 0.036, 0.042, skin), (2.03, 0.034, 0.04, skin)])
        hand(s, skin, 1.2, grip=s == "Left")
        leg(s, [(-0.05, 0.1, 0.12, trou), (0.5, 0.1, 0.108, trou), (1.0, 0.084, 0.09, trou), (1.6, 0.078, 0.084, trou), (1.75, 0.082, 0.088, trou), (1.76, 0.058, 0.064, "#E6DFCC"), (2.05, 0.056, 0.064, "#E6DFCC")])
        foot(s, "#4A3B35", w=0.13, L=0.275, h=0.11, toe=0.8, cap="#6B5648")
    # the scales: held by the ring, the beam level, the pans on their chains (loose)
    p = b.fist_at("Left", 1.2)
    top = p + Vector((0.02, 0, 0))
    d2 = b.dangle("scales", "LeftHand", tuple(top), (top.x + 0.3, top.y, top.z))

    def w2(co):
        k = ss(top.x + 0.01, top.x + 0.06, co.x)
        return {"LeftHand": 1 - k, d2: k}
    # (in the bind pose the hand points along +x, so 'down' for a hanging thing is +x)
    q = lambda x, y, z_=0.0: (top.x + x, top.y + y, top.z + z_)  # noqa: E731
    O = [tube([q(0, 0), q(0.09, 0)], 0.007, BRASS, n=5), tube([q(0.09, -0.17), q(0.075, 0), q(0.09, 0.17)], [0.008, 0.013, 0.008], BRASS, n=6), ball(q(0.075, 0), 0.02, BRASS, seg=7, rings=5)]
    for s in (1, -1):
        for a in range(3):
            c, s_ = math.cos(TAU * a / 3 + 0.4), math.sin(TAU * a / 3 + 0.4)
            O.append(tube([q(0.09, s * 0.165), q(0.255, s * 0.165 + 0.055 * c, 0.055 * s_)], 0.0035, BRASS, n=4))
        O.append(put(rev([(0.07, 0.0), (0.066, 0.012), (0.035, 0.026), (0.0101, 0.03)], BRASS, (0, 0, 0), n=12), q(0.25, s * 0.165), (0, math.pi / 2, 0)))
    O.append(put(slab((0.05, 0.05, 0.035), (0, 0, 0), "#C96F4A", bev=0.008), q(0.232, 0.165)))
    part(w2, *O)


def pip_move():
    v = lv()
    sc = H("C", (0.24, -0.42, v.s2 + 0.07), pole=(1, 0.2, -0.8), up=(-0.15, -1, 0.05), fin=(0.0, -0.03, -1))
    sch = H("C", (0.2, -0.45, v.nz + 0.03), pole=(1, 0.1, -0.7), up=(-0.15, -1, 0.05), fin=(0.0, -0.03, -1))
    belly = H("C", (-0.13, -0.36, v.s1 + 0.03), pole=(-1, 0.3, -0.3), up=(0.3, -0.1, 1), fin=(0.9, -0.3, -0.05))
    rub = H("C", (-0.3, -0.36, v.s2 + 0.06), pole=(-1, 0.3, -0.7), up=(0.3, -0.3, 1), fin=(0.1, -0.9, 0.35))
    mono = H("D", (0.105, -0.225, J("Head").z + 0.13), pole=(-1, -0.1, -0.8), up=(0.3, 0.2, 0.9), fin=(0.75, 0.5, 0.35))
    brim = H("D", (-0.13, -0.215, J("Head").z + 0.225), pole=(-1, 0.1, -0.3), up=(0.45, 0.6, 0.5), fin=(0.5, 0.35, 0.75))
    a = dict(hip=(0, 0.02, -0.016), hipr=(-3, 0, 0), sp=(-4, 0, 0), hd=(2, 0, 0), hl=sc, hr=belly, fl=(0.03, -0.01, 0, 26, 0), fr=(-0.03, -0.01, 0, -26, 0))
    toes = dict(a, hip=(0, -0.045, 0.02), hipr=(2, 0, 0), sp=(-7, 0, 0), fl=(0.03, 0.02, 0.035, 26, 22), fr=(-0.03, 0.02, 0.035, -26, 22), hd=(-3, 0, 0))
    idle = Clip(10, [(0, a), (0.7, toes), (1.3, a), (1.9, toes), (2.5, a), (3.5, dict(a, hr=mono, hl=sch, hd=(6, 6, 14), sp=(3, 0, 6))), (5.2, dict(a, hr=mono, hl=sch, hd=(8, 10, 16), sp=(6, 0, 8))), (6.2, dict(a, hr=rub, hd=(-3, -8, -8))), (6.45, dict(a, hr=H("C", (-0.3, -0.38, v.s2 + 0.08), pole=(-1, 0.3, -0.7), up=(0.5, -0.1, 1), fin=(0.0, -0.9, 0.5)), hd=(-3, -9, -8))), (6.7, dict(a, hr=rub, hd=(-2, -8, -8))), (6.95, dict(a, hr=H("C", (-0.3, -0.38, v.s2 + 0.08), pole=(-1, 0.3, -0.7), up=(0.5, -0.1, 1), fin=(0.0, -0.9, 0.5)), hd=(-3, -9, -8))), (8.0, a)], step=3, periods=4)
    say = Clip(3.4, [(0, a), (0.5, dict(a, hr=brim, hd=(-4, 0, 0))), (1.0, dict(a, hr=brim, hd=(26, 0, 0), sp=(20, 0, 0), hip=(0, 0.07, -0.03), hipr=(8, 0, 0))), (1.5, dict(a, hr=brim, hd=(22, 0, 0), sp=(19, 0, 0), hip=(0, 0.07, -0.03), hipr=(8, 0, 0))), (2.2, dict(a, hr=H("C", (-0.4, -0.38, v.s2 + 0.08), pole=(-0.8, 0.5, -0.8), up=(0.3, 0.3, 0.9), fin=(-0.4, -0.8, 0.3)), hd=(-7, 6, 0), sp=(-6, 0, -6))), (2.9, a)], loop=False, step=3)
    return dict(Idle=idle, Interact=say)


PIP = NS(BODY=dict(hip=0.655, torso=0.5, neck=0.035, head=0.325, clav=0.185, upper=0.235, fore=0.22, hand=0.115, stance=0.105, foot=0.265, hunch=0.01), wear=pip_wear, move=pip_move)


# =================================================================== Marlo Keelhart, shipwright
def marlo_wear():
    """Built like a bollard. The welding mask stands up off his brow like a tower, the beard is a wall, a scrap of road
    sign is bolted to one shoulder, and the arms stay folded until he has seen your hull."""
    v = lv()
    skin, shirt, apron, trou, rust, grey, steel = "#96633F", "#5E7480", "#A9713F", "#4E5557", "#B25A30", "#CFC5AE", "#8D999B"
    torso([(v.hz - 0.1, 0.215, 0.175), (v.hz + 0.04, 0.226, 0.182, -0.006), (v.s1, 0.24, 0.192, -0.014), (v.s2, 0.27, 0.196, -0.016), (v.nz - 0.12, 0.302, 0.18, -0.014), (v.nz - 0.04, 0.235, 0.15, -0.014), (v.nz + 0.02, 0.12, 0.115, v.ny)], shirt, n=20, bands=[trou, shirt, shirt, shirt, shirt, shirt])
    # the apron: hide, chest to shin, pocket full of oakum irons
    pts = [(v.nz - 0.13, 0.135, -0.203), (v.s2, 0.165, -0.222), (v.s1, 0.195, -0.216), (v.hz + 0.02, 0.215, -0.2)]
    V, F = [], []
    m = 7
    for z_, w, y_ in pts:
        for j in range(m):
            u = -1 + 2 * j / (m - 1)
            V.append((u * w, y_ + 0.05 * abs(u) ** 2.4, z_))
    for i in range(len(pts) - 1):
        for j in range(m - 1):
            F.append((i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j))

    def thick(V, F, t):
        n = len(V)
        V2 = V + [(x, y + t, z) for x, y, z in V]
        F2 = F + [tuple(n + k for k in reversed(f)) for f in F]
        rows = n // m
        rim = [j for j in range(m)] + [m * i + m - 1 for i in range(1, rows)] + [(rows - 1) * m + j for j in range(m - 2, -1, -1)] + [m * i for i in range(rows - 2, 0, -1)]
        for a, c in zip(rim, rim[1:] + rim[:1]):
            F2.append((a, c, n + c, n + a))
        return V2, F2
    part(b.w_torso, b.mesh(*thick(V, F, 0.016), apron))
    hem = 0.33
    d = b.dangle("apron", "Hips", (0, -0.2, v.hz), (0, -0.24, hem))
    V = []
    pts = [(v.hz + 0.03, 0.216, -0.202), (v.hz - 0.12, 0.228, -0.218), (0.5, 0.232, -0.232), (hem, 0.226, -0.24)]
    for z_, w, y_ in pts:
        for j in range(m):
            u = -1 + 2 * j / (m - 1)
            V.append((u * w, y_ + 0.06 * abs(u) ** 2.2 + 0.006 * math.cos(u * 7), z_))

    def wa(co):
        k = max(0, min(1, (v.hz + 0.02 - co.z) / (v.hz - hem)))
        s = "Left" if co.x > 0 else "Right"
        g = 0.6 * k * ss(0, 0.12, abs(co.x))
        return {"Hips": max(0.02, 1 - g - 0.35 * k), s + "UpLeg": g, d: 0.35 * k}
    part(wa, b.mesh(*thick(V, F, 0.016), apron))
    part(b.w_torso, hoop(0.236, 0.019, (0, -0.004, v.hz + 0.06), LEATHER, major=20, minor=5, flat=1.5), slab((0.15, 0.03, 0.1), (0.05, -0.237, v.s1 + 0.03), shade(apron, 0.8), bev=0.008), *[tube([(x, -0.245, v.s1 + 0.03), (x + 0.004, -0.25, v.s1 + 0.12)], 0.009, c, n=5) for x, c in ((0.0, STEEL), (0.05, "#C2443A"), (0.095, STEEL))])
    for s in (1, -1):
        part("Spine2", tube([(s * 0.125, -0.2, v.nz - 0.13), (s * 0.13, -0.1, v.nz - 0.028), (s * 0.1, 0.09, v.nz - 0.02), (s * 0.02, 0.19, v.s2 + 0.06)], 0.02, LEATHER, n=5, flat=0.35))
    neck(skin, 0.085)
    f = head(skin, w=1.12, jaw=1.16, cheek=1.0, brow="#2C1B14", brow_h=0.042, frown=0.32, nose=1.15, nose_w=1.35, eye=0.85, lids=0.6, mouth_c=None, ear=1.15)
    W, z = f["W"], f["z"]
    part("Head", loft([ring(z(-0.42), W * 0.35, W * 0.26, cy=f["y"] - W * 0.78, n=14), ring(z(-0.28), W * 0.92, W * 0.62, cy=f["y"] - W * 0.62, n=14, sq=0.25), ring(z(-0.05), W * 1.22, W * 0.88, cy=f["y"] - W * 0.4, n=14, sq=0.3), ring(z(0.16), W * 1.2, W * 0.92, cy=f["y"] - W * 0.24, n=14, sq=0.3), ring(z(0.3), W * 1.1, W * 0.86, cy=f["y"] - W * 0.17, n=14, sq=0.25), ring(z(0.46), W * 1.04, W * 0.4, cy=f["y"] + W * 0.12, n=14)], rust),
         slab((W * 1.25, W * 0.36, W * 0.27), (0, f["fy"] - W * 0.12, z(0.285)), shade(rust, 1.18), bev=0.016), slab((W * 0.42, 0.02, 0.012), (0, f["fy"] - W * 0.1, z(0.165)), "#2A1410", bev=0.003, rot=(0, 0, 0)))
    for s in (1, -1):
        part("Head", slab((W * 0.2, W * 0.5, W * 0.75), (s * W * 1.1, f["y"] - W * 0.3, z(0.2)), grey, bev=0.012), tube([(s * W * 0.55, f["fy"] - W * 0.12, z(0.02)), (s * W * 0.4, f["fy"] - W * 0.08, z(-0.3))], [0.02, 0.008], grey, n=5))
    # the mask, up
    t = z(0.66)
    part("Head", loft([ring(t - 0.005, W * 1.16, W * 1.2, cy=f["y"] - W * 0.02, n=16, sq=0.3), ring(t + 0.05, W * 1.2, W * 1.26, cy=f["y"] - W * 0.04, n=16, sq=0.35), ring(t + 0.17, W * 1.32, W * 1.24, cy=f["y"] - W * 0.08, n=16, sq=0.4), ring(t + 0.215, W * 1.12, W * 1.02, cy=f["y"] - W * 0.08, n=16, sq=0.4), ring(t + 0.225, W * 0.8, W * 0.75, cy=f["y"] - W * 0.08, n=16, sq=0.4)], steel, bands=[shade(steel, 0.7), steel, steel, shade(steel, 1.1)]),
         slab((W * 1.75, 0.03, 0.1), (0, f["y"] - W * 1.29, t + 0.11), "#26343A", bev=0.01), slab((W * 1.5, 0.03, 0.068), (0, f["y"] - W * 1.34, t + 0.11), "#4F8792", bev=0.008), plate([(-0.035, -0.03), (0.01, -0.03), (0.04, 0.03), (-0.005, 0.03)], 0.006, (-0.045, f["y"] - W * 1.34 - 0.017, t + 0.11), "#9CC3CB"))
    for s in (1, -1):
        part("Head", disc(0.03, 0.03, (s * W * 1.23, f["y"] + 0.01, t + 0.03), "#CDD3D0", axis="X", n=10))
    # the road-sign pauldron
    part(b.w_limb(["LeftShoulder", "LeftArm"], 0.05), put(rev([(0.13, 0), (0.158, 0.006), (0.15, 0.03), (0.09, 0.07), (0.03, 0.084)], "#B8493C", (0, 0, 0), n=8, bands=["#5E6B6F", "#B8493C", BLEACH, "#B8493C"]), (v.sh + 0.03, -0.004, v.sz + 0.065), (0.0, 0.42, 0)), *[ball((v.sh + 0.06 + 0.02, s * 0.1, v.sz + 0.075), 0.013, "#CDD3D0", seg=6, rings=4) for s in (1, -1)])
    # a ship's maul slung across his back
    part("Spine2", tube([(-0.25, 0.235, v.hz + 0.0), (0.16, 0.235, v.nz + 0.06)], 0.02, "#8A6844", n=7), put(slab((0.13, 0.13, 0.27), (0, 0, 0), "#A07A4C", bev=0.02), (0.19, 0.245, v.nz + 0.09), (0, 0.72 + math.pi / 2, 0)), put(slab((0.138, 0.138, 0.04), (0, 0, 0.1), "#59656A", bev=0.008), (0.19, 0.245, v.nz + 0.09), (0, 0.72 + math.pi / 2, 0)), put(slab((0.138, 0.138, 0.04), (0, 0, -0.1), "#59656A", bev=0.008), (0.19, 0.245, v.nz + 0.09), (0, 0.72 + math.pi / 2, 0)))
    for s in ("Left", "Right"):
        arm(s, [(-0.12, 0.105, 0.115, shirt), (0.05, 0.118, 0.122, shirt), (0.45, 0.106, 0.108, shirt), (0.82, 0.096, 0.1, shade(shirt, 0.82)), (0.92, 0.096, 0.1, shade(shirt, 0.82)), (0.93, 0.07, 0.074, skin), (1.3, 0.08, 0.082, skin), (1.75, 0.055, 0.06, skin), (2.02, 0.047, 0.055, skin)], n=11)
        hand(s, skin, 1.5)
        leg(s, [(-0.08, 0.112, 0.13, trou), (0.2, 0.12, 0.128, trou), (0.9, 0.098, 0.104, trou), (1.4, 0.098, 0.106, trou, 0.006), (1.6, 0.096, 0.104, trou), (1.62, 0.09, 0.098, "#5B4A3C"), (2.06, 0.08, 0.092, "#5B4A3C")])
        foot(s, "#5B4A3C", w=0.165, L=0.32, h=0.14, cap="#8B9698")


def marlo_move():
    v = lv()
    y0 = -0.29
    fl_ = H("C", (-0.13, y0 - 0.035, v.s2 + 0.035), pole=(1, -0.25, -0.75), up=(-0.1, 0.25, 1), fin=(-0.95, 0.25, 0.1))
    fr_ = H("C", (0.115, y0, v.s2 - 0.005), pole=(-1, -0.25, -0.75), up=(0.15, 0.25, 1), fin=(0.9, 0.35, 0.2))
    tap_ = H("C", (0.115, y0, v.s2 + 0.006), pole=(-1, -0.25, -0.75), up=(0.15, 0.4, 1), fin=(0.9, 0.2, 0.4))
    beard = H("D", (-0.045, -0.27, J("Head").z - 0.09), pole=(-1, -0.1, -0.8), up=(0.35, 0.1, 0.9), fin=(0.7, 0.4, 0.5))
    beard2 = H("D", (-0.035, -0.285, J("Head").z - 0.17), pole=(-1, -0.1, -0.8), up=(0.35, 0.0, 0.9), fin=(0.8, 0.4, 0.2))
    a = dict(hip=(0, 0.015, -0.02), hipr=(-2, 0, 0), sp=(-4, 0, 0), hd=(6, 0, 0), hl=fl_, hr=fr_, fl=(0.03, -0.02, 0, 22, 0), fr=(-0.03, -0.02, 0, -22, 0))
    c = dict(a, hip=(0.035, 0.015, -0.024), hipr=(-2, -4, -4), sp=(-4, 5, 2))
    up_ = dict(c, hr=beard, hd=(-16, 0, 22), sp=(-6, 4, 8))
    idle = Clip(12, [(0, a), (1.5, dict(a, hd=(4, 0, -18))), (2.6, dict(a, hd=(4, 0, -18))), (3.6, dict(c, hd=(5, 0, 10))), (4.0, dict(c, hr=tap_, hd=(5, 0, 10))), (4.2, dict(c, hd=(5, 0, 10))), (4.4, dict(c, hr=tap_, hd=(5, 0, 10))), (4.6, dict(c, hd=(5, 0, 10))), (5.8, up_), (6.6, dict(up_, hr=beard2)), (7.1, up_), (7.9, dict(up_, hr=beard2, hd=(-14, 0, 10))), (8.6, dict(up_, hd=(2, 0, -12))), (9.0, dict(up_, hd=(2, 0, 12))), (9.4, dict(up_, hd=(4, 0, -8))), (10.6, a)], step=3, periods=3, lag=1.2)
    chop = lambda z_, y_: H("C", (-0.17, y_, z_), pole=(-1, 0.4, -0.6), up=(0.2, 0.15, 1), fin=(0.25, -0.95, 0.05))  # noqa: E731
    say = Clip(3.0, [(0, a), (0.35, dict(a, hd=(-7, 0, 0))), (0.75, dict(a, hr=chop(v.s2 + 0.14, -0.4), hd=(0, 0, 4), sp=(0, 0, 4))), (1.0, dict(a, hr=chop(v.s2 - 0.02, -0.45), hd=(7, 0, 4), sp=(4, 0, 6), ease="in")), (1.35, dict(a, hr=chop(v.s2 + 0.1, -0.4), hd=(0, 0, 4), sp=(0, 0, 4))), (1.6, dict(a, hr=chop(v.s2 - 0.02, -0.45), hd=(7, 0, 4), sp=(4, 0, 6), ease="in")), (2.4, a)], loop=False, step=2)
    return dict(Idle=idle, Interact=say)


MARLO = NS(BODY=dict(hip=0.8, torso=0.555, neck=0.035, head=0.31, clav=0.265, upper=0.29, fore=0.27, hand=0.145, stance=0.145, foot=0.31, hunch=0.04, lean=0.01), wear=marlo_wear, move=marlo_move)


# =================================================================== Old Wren, cartographer
def wren_wear():
    """A candle of a woman: narrow, straight, wrapped in one long blue shawl, white hair in a knot with a brass divider
    through it. The lantern is taller than she is. She does not fidget."""
    v = lv()
    skin, shawl, shawl2, robe, white = "#C79A73", "#79A9BF", "#527F94", "#A39C8C", "#F1ECDF"
    torso([(v.hz - 0.06, 0.15, 0.125), (v.hz + 0.08, 0.135, 0.11), (v.s2, 0.142, 0.115, v.ny * 0.4), (v.nz - 0.08, 0.15, 0.11, v.ny * 0.8), (v.nz - 0.02, 0.1, 0.085, v.ny), (v.nz + 0.015, 0.06, 0.06, v.ny)], robe)
    hem = 0.05
    d = b.dangle("robe", "Hips", (0, 0.08, v.hz), (0, 0.16, hem))
    part(b.w_skirt(v.hz + 0.03, hem, d, leg=0.5, loose=0.55), shell([ring(hem, 0.225, 0.22, cy=0.015, n=22, fold=(7, 0.06, 0.4)), ring(hem + 0.05, 0.218, 0.212, cy=0.013, n=22, fold=(7, 0.055, 0.4)), ring(0.45, 0.185, 0.17, cy=0.006, n=22, fold=(7, 0.035, 0.4)), ring(v.hz + 0.03, 0.142, 0.118, n=22)], robe, inside=shade(robe, 0.5), bands=["#7B6F5E", robe, robe]))
    # the shawl: over both shoulders, crossed in front, a long point down her back
    d2 = b.dangle("shawl", "Spine2", (0, 0.13, v.s2 + 0.02), (0, 0.2, 0.52))
    ny = v.ny
    rows = [(0.70, 0.225, 0.2, 0.012, 42, (6, 0.05), 1, 1, -0.17), (0.75, 0.226, 0.198, 0.01, 38, (6, 0.045), 1, 1, -0.16), (v.s1, 0.225, 0.185, 0.0, 27, (6, 0.02), 1, 1, -0.08), (v.s2 + 0.04, 0.215, 0.17, ny * 0.5, 14, (6, 0.01), 1, 1, -0.03), (v.nz - 0.05, 0.178, 0.148, ny * 0.85, 8), (v.nz + 0.01, 0.112, 0.11, ny, 8), (v.nz + 0.045, 0.092, 0.095, ny, 16)]

    def ws(co):
        k = ss(v.s2, 0.6, co.z)
        t = b.w_torso(Vector((0, 0, max(co.z, v.s1))))
        g = 0.8 * k * (0.3 + 0.7 * ss(-0.1, 0.1, co.y))
        r = {n: w * (1 - g) for n, w in t.items()}
        r[d2] = g
        return r
    part(ws, wrap(rows, shawl, n=26, thick=0.018, inside=shawl2, bands=[BLEACH, shawl, shawl, shawl, shawl, shawl2]))
    part("Spine2", disc(0.03, 0.02, (0.02, ny - 0.15, v.nz - 0.055), BRASS, axis="Y", n=12), disc(0.018, 0.026, (0.02, ny - 0.155, v.nz - 0.055), "#7FB8AE", axis="Y", n=10))
    neck(skin, 0.044)
    f = head(skin, w=0.88, jaw=0.86, chin=0.04, cheek=1.02, brow="#EDE7DA", brow_h=0.018, frown=-0.22, nose=1.25, nose_w=0.85, eye=0.95, lids=0.9, mouth=-0.12, mouth_c="#8E4F42", age=1.0)
    W, z = f["W"], f["z"]
    part("Head", b.hair(f, white, [(0.24, -0.3), (0.45, 0.0, 0.03), (0.64, 0.55, 0.05), (0.78, 1.0, 0.05), (0.93, 1.0, 0.03), (1.02, 1, 0.1)]),
         ball((0, f["y"] + W * 0.25, z(1.17)), 0.062, white, scale=(1, 1, 0.95), seg=10, rings=7), hoop(0.036, 0.013, (0, f["y"] + W * 0.22, z(1.04)), shawl2, major=10, minor=5))
    # the divider, pushed through the knot
    p0, p1 = Vector((-0.115, f["y"] + W * 0.05, z(1.29))), Vector((0.105, f["y"] + W * 0.5, z(1.05)))
    part("Head", tube([p0, p0.lerp(p1, 0.5), p1], [0.011, 0.011, 0.003], BRASS, n=5), tube([p0, p0.lerp(p1, 0.5) + Vector((0.0, 0.0, 0.028)), p1 + Vector((0.0, 0.0, 0.055))], [0.011, 0.01, 0.003], BRASS, n=5), ball(p0, 0.018, BRASS, seg=7, rings=5), ball((W * 1.02, f["y"] + 0.012, z(0.28)), 0.014, "#7FB8AE", seg=7, rings=5))
    for s in ("Left", "Right"):
        arm(s, [(-0.1, 0.045, 0.055, robe), (0.1, 0.055, 0.058, robe), (0.7, 0.048, 0.052, robe), (1.2, 0.055, 0.06, robe), (1.78, 0.072, 0.082, robe), (1.86, 0.072, 0.082, shade(robe, 0.7)), (1.87, 0.027, 0.03, skin), (2.02, 0.025, 0.029, skin)], n=9)
        hand(s, skin, 1.04, grip=s == "Right")
        leg(s, [(0.0, 0.06, 0.065, robe), (1.0, 0.05, 0.055, robe), (2.05, 0.045, 0.052, "#5B4A3C")], n=8)
        foot(s, "#5B4A3C", w=0.1, L=0.235, h=0.09, toe=0.8)
    # the lantern staff: driftwood with a crook, a ship's lamp (loose) under it
    p = b.fist_at("Right", 1.04)
    G = 1.03
    part("RightHand", tube([(p.x, p.y + G, p.z), (p.x + 0.012, p.y + 0.5, p.z), (p.x - 0.006, p.y, p.z), (p.x, p.y - 0.6, p.z), (p.x - 0.03, p.y - 0.84, p.z), (p.x - 0.12, p.y - 0.93, p.z), (p.x - 0.2, p.y - 0.89, p.z)], [0.018, 0.02, 0.018, 0.018, 0.017, 0.016, 0.012], "#9C7C55", n=7))
    hx, hy = p.x - 0.19, p.y - 0.89
    d3 = b.dangle("lantern", "RightHand", (hx, hy, p.z), (hx, hy + 0.3, p.z))
    L = [tube([(0, 0, 0.0), (0, 0, -0.05)], 0.005, STEEL, n=4), rev([(0.05, -0.24), (0.056, -0.225), (0.056, -0.205), (0.044, -0.2)], "#5C6A6D", n=10), rev([(0.043, -0.2), (0.052, -0.165), (0.043, -0.125)], "#FFE3A0", n=10), rev([(0.045, -0.125), (0.06, -0.115), (0.034, -0.075), (0.016, -0.05)], "#5C6A6D", n=10)] + [tube([(0.055 * math.cos(q), 0.055 * math.sin(q), -0.21), (0.055 * math.cos(q), 0.055 * math.sin(q), -0.115)], 0.004, "#5C6A6D", n=4) for q in (0.8, 2.37, 3.94, 5.5)]
    for o in L:  # held upright, 'down' is +y in the bind pose
        part(d3, put(o, (hx, hy, p.z), (math.pi / 2, 0, 0)))


def wren_move():
    v = lv()
    st = H("W", (-0.32, -0.2, 1.03), pole=(-0.7, 0.9, -0.6), up=(0.02, 0.0, 1), fin=(0.5, -0.8, 0))
    hi = H("W", (-0.3, -0.3, 1.2), pole=(-0.8, 0.7, -0.7), up=(0.05, -0.1, 1), fin=(0.45, -0.85, 0))
    fold = H("C", (0.0, -0.225, v.s1 + 0.0), pole=(1, 0.6, -0.4), up=(-0.2, -0.25, 1), fin=(-0.95, -0.15, 0.0))
    pt = H("C", (0.16, -0.43, v.s2 + 0.09), pole=(0.8, 0.5, -0.9), up=(-0.5, 0.0, 0.9), fin=(0.1, -1, 0.15))
    a = dict(hip=(0, 0, -0.008), sp=(2, 0, 0), hd=(-4, 0, 0), hr=st, hl=fold, fl=(0.0, 0, 0, 8, 0), fr=(0.0, 0, 0, -8, 0))
    idle = Clip(14, [(0, a), (2.8, dict(a, hd=(-6, 0, 26))), (4.6, dict(a, hd=(-6, 0, 26))), (6.8, dict(a, hr=hi, hd=(-9, 2, -10), sp=(-1, 0, -5))), (8.8, dict(a, hr=hi, hd=(-9, -2, -20), sp=(-1, 0, -9))), (10.6, dict(a, hd=(4, 6, 0))), (12, dict(a, hd=(3, 6, 0)))], step=6, periods=3, lag=1.5)
    say = Clip(3.6, [(0, a), (0.8, dict(a, hl=pt, hd=(-2, 7, -4), sp=(4, 0, -4))), (1.6, dict(a, hl=H("C", (0.24, -0.41, v.s2 + 0.12), pole=(0.8, 0.5, -0.9), up=(-0.5, 0.0, 0.9), fin=(0.35, -0.9, 0.2)), hd=(-4, 8, 10), sp=(4, 0, 4))), (2.6, dict(a, hd=(8, 0, 0)))], loop=False, step=4)
    return dict(Idle=idle, Interact=say)


WREN = NS(BODY=dict(hip=0.8, torso=0.44, neck=0.07, head=0.295, clav=0.135, upper=0.25, fore=0.235, hand=0.1, stance=0.07, foot=0.235, hunch=0.045, lean=0.015), wear=wren_wear, move=wren_move)


# =================================================================== Odessa Brightly, paint and curios
def odessa_wear():
    """An entrance, standing still. A headwrap as tall as her opinion of herself, skirts sewn from other people's flags,
    hoops made of washers, and a brush she conducts with."""
    v = lv()
    skin, wrap_, wrap2, top_, sash = "#6E4433", "#9A6A92", "#7B4F74", "#E7D9BD", "#C2443A"
    torso([(v.hz + 0.0, 0.142, 0.118), (v.hz + 0.09, 0.122, 0.104), (v.s1 + 0.03, 0.13, 0.112, -0.006), (v.s2 + 0.03, 0.172, 0.142, -0.016), (v.nz - 0.1, 0.17, 0.122, -0.006), (v.nz - 0.045, 0.12, 0.095), (v.nz + 0.015, 0.066, 0.065)], top_)
    part(b.w_torso, *[b.tint(ball(c, r_, top_, scale=(1, 0.35, 1), seg=6, rings=4), lambda co, k, cc=cc: cc) for c, r_, cc in (((0.07, -0.146, v.s2 + 0.03), 0.02, b.lin(BLUE)), ((-0.05, -0.15, v.s2 + 0.05), 0.015, b.lin(RED)), ((0.02, -0.142, v.s1 + 0.05), 0.017, b.lin("#E2B93F")))])
    hem = 0.045
    d = b.dangle("skirt", "Hips", (0, 0.1, v.hz), (0, 0.3, hem))
    flags = [PINK, "#EFE3C8", wrap_, "#D9A441", BLUE, PINK, "#EFE3C8", sash]
    n = 32
    rings = [ring(hem, 0.43, 0.41, cy=0.03, n=n, fold=(8, 0.055, 0.2)), ring(hem + 0.07, 0.42, 0.4, cy=0.028, n=n, fold=(8, 0.052, 0.2)), ring(0.32, 0.345, 0.325, cy=0.018, n=n, fold=(8, 0.045, 0.2)), ring(0.6, 0.255, 0.235, cy=0.008, n=n, fold=(8, 0.028, 0.2)), ring(v.hz - 0.03, 0.17, 0.145, n=n, fold=(8, 0.01, 0.2)), ring(v.hz + 0.06, 0.134, 0.114, n=n)]
    sk = shell(rings, wrap_, inside="#5B3A50", bands=[wrap2, wrap_, wrap_, wrap_, wrap_])
    at = sk.data.color_attributes["Color"].data
    for p in sk.data.polygons:  # each gore is a flag
        c = p.center
        r_ = math.hypot(c.x, c.y - 0.02)
        if p.normal.x * c.x + p.normal.y * (c.y - 0.02) > 0 and r_ > 0.1 and c.z < v.hz + 0.05:
            i = int(((math.atan2(c.y - 0.02, c.x) / TAU) % 1) * 8)
            col = b.lin(flags[i])
            if hem < c.z < hem + 0.07:
                col = shade(col, 0.7)
            for li in p.loop_indices:
                at[li].color = (*col, 1)
    part(b.w_skirt(v.hz + 0.05, hem, d, leg=0.45, loose=0.55), sk)
    d2 = b.dangle("sash", "Hips", (0.13, 0.05, v.hz + 0.06), (0.2, 0.1, v.hz - 0.4))
    part("Spine", hoop(0.128, 0.03, (0, 0, v.hz + 0.09), sash, major=18, minor=6, flat=1.5))
    part(b.w_hang("Hips", d2, v.hz + 0.05, v.hz - 0.08), tube([(0.13, -0.02, v.hz + 0.08), (0.2, 0.0, v.hz - 0.02), (0.255, 0.01, v.hz - 0.2), (0.3, 0.01, v.hz - 0.4)], [0.03, 0.04, 0.05, 0.055], sash, n=6, flat=0.3, up=(1, 0, 0)))
    neck(skin, 0.045)
    part("Neck", *[hoop(0.056 + 0.004 * i, 0.009, (0, v.ny - 0.003, v.nz + 0.025 + 0.018 * (2 - i)), BRASS, major=12, minor=5) for i in range(3)])
    f = head(skin, w=0.93, jaw=0.88, cheek=1.05, brow="#1C1210", brow_h=0.018, frown=-0.16, nose=0.9, nose_w=1.1, eye=1.15, lids=0.6, mouth=0.05, mouth_c="#C2443A", ear=0.9)
    W, z = f["W"], f["z"]
    part("Head", slab((W * 0.42, 0.012, 0.018), (-W * 0.68, f["fy"] + W * 0.16, z(0.34)), RED, bev=0.004, rot=(0, 0.35, -0.5)), *[slab((W * 0.4, 0.012, 0.012), (s * W * 0.42, f["fy"] + W * 0.06, z(0.545)), BLUE, bev=0.003) for s in (1, -1)])
    for s in (1, -1):
        part("Head", hoop(0.05, 0.0085, (s * W * 1.1, f["y"] + 0.015, z(0.13)), BRASS, axis="X", major=14, minor=5))
    # the headwrap: three great turns and a knot, leaning back
    y = f["y"]
    R = [ring(z(0.56), W * 1.02, W * 1.08, cy=y + W * 0.14, n=16), ring(z(0.68), W * 1.24, W * 1.3, cy=y + W * 0.1, n=16), ring(z(0.86), W * 1.3, W * 1.34, cy=y + W * 0.18, n=16), ring(z(0.93), W * 1.18, W * 1.2, cy=y + W * 0.24, n=16), ring(z(1.06), W * 1.34, W * 1.34, cy=y + W * 0.34, n=16), ring(z(1.22), W * 1.24, W * 1.22, cy=y + W * 0.46, n=16), ring(z(1.29), W * 1.06, W * 1.04, cy=y + W * 0.52, n=16), ring(z(1.42), W * 1.1, W * 1.04, cy=y + W * 0.62, n=16), ring(z(1.56), W * 0.72, W * 0.7, cy=y + W * 0.72, n=16), ring(z(1.6), W * 0.3, W * 0.3, cy=y + W * 0.74, n=16)]
    part("Head", loft([[Vector((p.x, p.y, p.z + 0.16 * (p.y - y) * (1 if i > 0 else 0.4) + 0.05 * p.x * (-1) ** i)) for p in r] for i, r in enumerate(R)], wrap_, bands=[wrap2, wrap_, wrap_, PINK, wrap_, wrap_, wrap2, wrap_, wrap_]),
         ball((-W * 0.5, y - W * 0.95, z(0.98)), 0.045, PINK, scale=(1.2, 0.8, 1), seg=8, rings=6), plate([(-0.05, 0), (0.0, -0.02), (0.05, 0.0), (0.03, 0.09), (-0.03, 0.09)], 0.02, (-W * 0.7, y - W * 0.95, z(1.02)), PINK, rot=(0.2, -0.5, 0.2)))
    for s in ("Left", "Right"):
        arm(s, [(-0.08, 0.05, 0.06, top_), (0.05, 0.07, 0.075, top_), (0.35, 0.082, 0.084, top_), (0.7, 0.088, 0.09, top_), (0.74, 0.05, 0.052, PINK), (0.8, 0.044, 0.046, skin), (1.3, 0.042, 0.043, skin), (1.8, 0.03, 0.034, skin), (2.02, 0.027, 0.031, skin)])
        for i in range(3):
            q = J(s + "ForeArm").lerp(J(s + "Hand"), 0.72 + 0.09 * i)
            part(s + "ForeArm", hoop(0.04, 0.008, tuple(q), (BRASS, BLUE, BRASS)[i], axis="X", major=10, minor=4))
        hand(s, skin, 1.08, grip=s == "Right")
        leg(s, [(0.0, 0.07, 0.075, wrap2), (1.0, 0.055, 0.06, wrap2), (2.05, 0.048, 0.055, "#7A4A33")], n=8)
        foot(s, "#7A4A33", w=0.105, L=0.25, h=0.095, toe=0.7)
    p = b.fist_at("Right", 1.08)
    part("RightHand", tube([(p.x, p.y + 0.09, p.z), (p.x, p.y - 0.25, p.z), (p.x, p.y - 0.3, p.z)], [0.007, 0.012, 0.014], "#B98F5A", n=6), disc(0.02, 0.05, (p.x, p.y - 0.32, p.z), "#C9CFCD", axis="Y", n=8), tube([(p.x, p.y - 0.345, p.z), (p.x, p.y - 0.385, p.z), (p.x, p.y - 0.46, p.z)], [0.02, 0.03, 0.004], "#D9A441", n=7))


def odessa_move():
    v = lv()
    hipL = on_hip(w=0.165, z=v.hz + 0.09)
    cig = H("C", (-0.3, -0.25, v.sz + 0.0), pole=(-0.6, 0.3, -1), up=(-0.35, 0.05, 1), fin=(0.1, -0.8, 0.5))
    fl_ = H("C", (-0.44, -0.2, v.sz + 0.2), pole=(-0.6, 0.3, -1), up=(-0.8, 0.0, 0.7), fin=(-0.4, -0.5, 0.8))
    dn = H("C", (-0.08, -0.43, v.s2 + 0.06), pole=(-1, 0.3, -0.7), up=(0.35, -0.75, 0.6), fin=(0.5, -0.6, -0.4))
    a = dict(hip=(0.04, 0, -0.018), hipr=(0, -7, -10), sp=(-4, 10, 6), hd=(-7, -5, 6), hl=hipL, hr=cig, fl=(0.0, 0.0, 0, 6, 0), fr=(-0.04, -0.09, 0, -24, 0))
    c = dict(a, hip=(-0.035, 0, -0.018), hipr=(0, 6, 8), sp=(-5, -9, -4), hd=(-8, 5, -8), fl=(0.05, -0.08, 0, 24, 0), fr=(0.0, 0.0, 0, -6, 0))
    dab = lambda dx, dz: H("C", (-0.1 + dx, -0.47, v.sz - 0.04 + dz), pole=(-1, 0.3, -0.7), up=(0.2, -0.85, 0.5), fin=(0.55, -0.4, 0.3))  # noqa: E731
    idle = Clip(11, [(0, a), (1.7, dict(a, hd=(-8, 4, 24))), (2.9, dict(a, hr=dab(0, 0.06), hd=(0, 8, 0), sp=(2, 8, 0))), (3.2, dict(a, hr=dab(0.05, 0.0), hd=(0, 8, 0), sp=(2, 8, 2))), (3.5, dict(a, hr=dab(-0.02, 0.09), hd=(-1, 8, 0), sp=(2, 8, 0))), (3.85, dict(a, hr=dab(0.06, 0.04), hd=(0, 9, 2), sp=(2, 8, 2))), (4.9, dict(c, hr=fl_, hd=(-12, 9, -14))), (6.3, dict(c, hr=cig, hd=(-9, 3, -22))), (7.8, dict(c, hr=cig, hd=(-4, -8, 6))), (9.4, dict(a, hr=dn, hd=(4, -5, 4)))], step=3, periods=3, lag=1.25)
    bow = H("C", (-0.46, -0.24, v.s2 + 0.05), pole=(-0.5, 0.8, -0.4), up=(-0.4, -0.6, 0.6), fin=(-0.8, -0.5, 0.1))
    say = Clip(3.6, [(0, a), (0.55, dict(a, hr=H("C", (-0.34, -0.2, v.sz + 0.4), pole=(-1, 0.2, -0.4), up=(-0.2, 0.3, 1), fin=(0.1, -0.2, 1)), hl=H("C", (0.42, -0.2, v.sz + 0.12), pole=(0.6, 0.4, -1), up=(0.0, 0.5, 0.8), fin=(0.7, -0.4, 0.6)), sp=(-9, 0, 0), hd=(-12, 0, 0))), (1.5, dict(c, hr=bow, hl=H("C", (0.04, -0.2, v.s2 + 0.07), pole=(1, 0.4, -0.6), up=(-0.2, 0, 1), fin=(-0.95, 0.1, 0.1)), sp=(22, 0, 6), hd=(-8, 4, 0), hip=(0, 0.07, -0.05))), (2.0, dict(c, hr=bow, hl=H("C", (0.04, -0.2, v.s2 + 0.07), pole=(1, 0.4, -0.6), up=(-0.2, 0, 1), fin=(-0.95, 0.1, 0.1)), sp=(22, 0, 6), hd=(-10, 6, 0), hip=(0, 0.07, -0.05))), (3.0, a)], loop=False, step=3)
    return dict(Idle=idle, Interact=say)


ODESSA = NS(BODY=dict(hip=0.92, torso=0.45, neck=0.095, head=0.29, clav=0.165, upper=0.275, fore=0.255, hand=0.11, stance=0.085, foot=0.25, hunch=-0.005), wear=odessa_wear, move=odessa_move)


# =================================================================== the dockside
def docker_wear():
    """Whoever is carrying the fish. A blue crate on one shoulder, tails out of the top, a striped jersey with the sleeves
    long gone."""
    v = lv()
    skin, a1, a2, trou, cap = "#A9704B", "#EDE6D6", "#4C7F98", "#8D7B62", "#B8523A"
    rows = [(v.hz - 0.09, 0.172, 0.135)]
    N = 9
    for i in range(N + 1):
        t = i / N
        z_ = v.hz + 0.0 + (v.nz - 0.045 - v.hz) * t
        w = 0.178 + 0.058 * ss(0.25, 0.8, t) - 0.075 * ss(0.86, 1.0, t)
        rows.append((z_, w, 0.14 + 0.02 * ss(0.3, 0.75, t) - 0.03 * ss(0.85, 1, t), -0.004))
    rows.append((v.nz + 0.015, 0.09, 0.085, v.ny))
    torso(rows, a1, bands=[trou] + [a1 if i % 2 else a2 for i in range(N)] + [a1])
    part("Hips", hoop(0.176, 0.02, (0, 0, v.hz + 0.0), "#3B332C", major=18, minor=5, flat=1.4))
    d = b.dangle("rag", "Hips", (0.16, 0.08, v.hz), (0.17, 0.12, v.hz - 0.25))
    part(b.w_hang("Hips", d, v.hz, v.hz - 0.08), tube([(0.155, 0.06, v.hz + 0.01), (0.185, 0.1, v.hz - 0.08), (0.185, 0.11, v.hz - 0.24)], [0.03, 0.045, 0.05], BLEACH, n=6, flat=0.35, up=(1, 0, 0)))
    neck(skin, 0.064)
    f = head(skin, w=1.0, jaw=1.12, cheek=1.0, brow="#2A201B", brow_h=0.032, frown=-0.05, nose=1.1, nose_w=1.25, eye=1.0, mouth=0.0, mouth_c="#6A2F27", ear=1.2, blush="#A8573B")
    W, z = f["W"], f["z"]
    part("Head", loft([ring(z(-0.05), W * 0.55, W * 0.55, cy=f["y"] - W * 0.4, n=12), ring(z(0.1), W * 0.9, W * 0.78, cy=f["y"] - W * 0.24, n=12, sq=0.25), ring(z(0.26), W * 0.97, W * 0.6, cy=f["y"] - W * 0.06, n=12, sq=0.2)], "#4A3A30"), slab((W * 0.55, 0.02, 0.016), (0, f["fy"] - W * 0.06, z(0.19)), "#EFE6D2", bev=0.003),
         loft([ring(z(0.66), W * 1.1, W * 1.12, cy=f["y"] + W * 0.05, n=14), ring(z(0.76), W * 1.12, W * 1.14, cy=f["y"] + W * 0.05, n=14), ring(z(0.77), W * 1.05, W * 1.07, cy=f["y"] + W * 0.05, n=14), ring(z(0.95), W * 0.94, W * 0.98, cy=f["y"] + W * 0.08, n=14), ring(z(1.1), W * 0.5, W * 0.55, cy=f["y"] + W * 0.12, n=14)], cap, bands=[shade(cap, 0.72), cap, cap, cap]))
    for s in ("Left", "Right"):
        arm(s, [(-0.1, 0.075, 0.09, a2), (0.05, 0.088, 0.092, a1), (0.2, 0.09, 0.094, a2), (0.3, 0.088, 0.09, a2), (0.31, 0.074, 0.077, skin), (0.7, 0.068, 0.07, skin), (1.0, 0.058, 0.062, skin), (1.3, 0.068, 0.07, skin), (1.75, 0.047, 0.052, skin), (2.02, 0.04, 0.047, skin)])
        hand(s, skin, 1.32)
        leg(s, [(-0.1, 0.092, 0.11, trou), (0.2, 0.104, 0.112, trou), (1.0, 0.086, 0.092, trou), (1.5, 0.092, 0.1, trou), (1.52, 0.096, 0.104, shade(trou, 1.3)), (1.62, 0.094, 0.102, shade(trou, 1.3)), (1.63, 0.05, 0.056, skin), (2.05, 0.042, 0.05, skin)])
        foot(s, "#7A4A33", w=0.14, L=0.3, h=0.11)
    # the crate
    cx, cz = -0.27, v.nz + 0.19
    C = [slab((0.33, 0.52, 0.02), (0, 0, -0.12), shade(BLUE, 0.7), bev=0.005)]
    for sx in (1, -1):
        C += [slab((0.022, 0.52, 0.085), (sx * 0.155, 0, -0.075), BLUE, bev=0.006), slab((0.022, 0.52, 0.05), (sx * 0.16, 0, 0.055), BLUE, bev=0.006)]
    for sy in (1, -1):
        C += [slab((0.3, 0.022, 0.085), (0, sy * 0.25, -0.075), BLUE, bev=0.006), slab((0.3, 0.022, 0.05), (0, sy * 0.255, 0.055), BLUE, bev=0.006)] + [slab((0.03, 0.03, 0.2), (sx * 0.153, sy * 0.248, -0.02), shade(BLUE, 0.85), bev=0.006) for sx in (1, -1)]
    for i, (x, y, r_, c) in enumerate(((-0.07, -0.13, 0.3, "#C9D3D3"), (0.06, -0.05, -0.4, "#AEBCBF"), (-0.05, 0.05, 0.2, "#DDE3E0"), (0.07, 0.14, -0.15, "#C9D3D3"), (0.0, 0.19, 0.5, "#AEBCBF"))):
        fish = [ball((0, 0, 0.05), 0.05, c, scale=(0.7, 1, 2.3), seg=7, rings=6), plate([(-0.012, 0), (0.012, 0), (0.06, 0.075), (0, 0.045), (-0.06, 0.075)], 0.012, (0, 0, 0.155), shade(c, 0.85))]
        C += [put(o, (x, y, 0.0), (r_, r_ * 0.6, r_ * 3)) for o in fish]
    for o in C:
        part(lambda co: {"Spine2": 0.8, "RightShoulder": 0.2}, put(o, (cx, -0.02, cz), (0, 0.06, 0.05)))


def docker_move():
    v = lv()
    up_ = H("C", (-0.36, -0.27, v.nz + 0.2), pole=(-1, 0.1, -0.7), up=(0.1, 0.45, 0.9), fin=(0.35, 0.75, 0.35))
    low = side_hand(1)
    wipe = H("D", (0.07, -0.2, J("Head").z + 0.19), pole=(1, 0, -0.4), up=(-0.2, 0.1, 1), fin=(-0.9, 0.2, 0.1))
    a = dict(hip=(0.04, 0, -0.02), hipr=(0, -4, -4), sp=(2, 9, 2), hd=(0, 7, 6), hr=up_, hl=low, fl=(0.03, 0.01, 0, 14, 0), fr=(-0.04, -0.03, 0, -20, 0))
    c = dict(a, hip=(-0.03, 0, -0.024), hipr=(0, 3, 4), sp=(3, 3, -4), hd=(0, 9, 2))
    idle = Clip(9, [(0, a), (1.8, dict(a, hd=(-3, 6, 28))), (3.2, dict(c, hl=on_hip(w=0.2))), (4.4, dict(c, hl=on_hip(w=0.2), hd=(-4, 8, -8))), (4.75, dict(c, hl=on_hip(w=0.2), hip=(-0.03, 0, -0.075), sp=(5, 3, -4), hd=(2, 9, 0))), (4.98, dict(c, hl=on_hip(w=0.2), hip=(-0.02, 0, 0.0), sp=(0, 4, -4), hd=(-3, 9, 0), ease="out")), (5.3, dict(c, hl=on_hip(w=0.2))), (6.3, dict(a, hl=wipe, hd=(6, 8, -4))), (6.75, dict(a, hl=H("D", (-0.05, -0.205, J("Head").z + 0.19), pole=(1, 0, -0.4), up=(-0.2, 0.1, 1), fin=(-0.9, 0.2, 0.1)), hd=(6, 10, 4))), (7.7, a)], step=3, periods=3)
    say = Clip(2.4, [(0, a), (0.35, dict(a, hl=H("C", (0.33, -0.22, v.sz + 0.26), pole=(1, 0.3, -0.7), up=(-0.4, 0.5, 0.6), fin=(0, -0.1, 1)), hd=(-8, 4, 4))), (0.7, dict(a, hl=H("C", (0.4, -0.22, v.sz + 0.24), pole=(1, 0.3, -0.7), up=(-0.4, 0.5, 0.6), fin=(0.35, -0.1, 1)), hd=(-6, 4, 4))), (1.0, dict(a, hl=H("C", (0.31, -0.22, v.sz + 0.26), pole=(1, 0.3, -0.7), up=(-0.4, 0.5, 0.6), fin=(-0.2, -0.1, 1)), hd=(-7, 4, 4))), (1.7, a)], loop=False, step=2)
    return dict(Idle=idle, Interact=say)


DOCKER = NS(BODY=dict(hip=0.88, torso=0.52, neck=0.05, head=0.295, clav=0.225, upper=0.29, fore=0.27, hand=0.135, stance=0.115, foot=0.3, hunch=0.02), wear=docker_wear, move=docker_move)


def mender_wear():
    """Sitting on a crate since breakfast, under a heap of blue net. Red headscarf, an oatmeal jumper, and a needle that
    has not stopped once."""
    v = lv()
    skin, jum, jum2, trou, scarf, net = "#B98058", "#E4D7BA", "#C6B48F", "#6F6A60", RED, "#4F93B5"
    torso([(v.hz - 0.09, 0.2, 0.17), (v.hz + 0.03, 0.212, 0.18, -0.008), (v.s1, 0.21, 0.175, -0.012), (v.s2, 0.208, 0.168, v.ny * 0.5 - 0.01), (v.nz - 0.1, 0.205, 0.15, v.ny * 0.8), (v.nz - 0.03, 0.15, 0.122, v.ny), (v.nz + 0.02, 0.085, 0.085, v.ny)], jum, bands=[jum2, jum, jum, jum, jum, jum2])
    neck(skin, 0.055)
    f = head(skin, w=1.05, jaw=1.02, cheek=1.06, brow="#5B4A40", brow_h=0.022, frown=-0.08, nose=1.0, nose_w=1.2, eye=0.95, lids=0.6, mouth_c="#8E4438", age=0.3, blush="#C4694C")
    W, z = f["W"], f["z"]
    y = f["y"]
    part("Head", loft([ring(z(0.2), W * 0.8, W * 0.6, cy=y + W * 0.62, n=14), ring(z(0.45), W * 1.08, W * 0.92, cy=y + W * 0.3, n=14), ring(z(0.72), W * 1.09, W * 1.1, cy=y + W * 0.06, n=14), ring(z(0.92), W * 0.92, W * 0.98, cy=y + W * 0.08, n=14), ring(z(1.04), W * 0.5, W * 0.55, cy=y + W * 0.1, n=14)], scarf),
         tube([(0, y + W * 1.1, z(0.3)), (0.05, y + W * 1.35, z(0.18)), (0.075, y + W * 1.4, z(-0.05))], [0.035, 0.045, 0.03], scarf, n=6, flat=0.4), tube([(0, y + W * 1.1, z(0.3)), (-0.05, y + W * 1.35, z(0.14)), (-0.06, y + W * 1.38, z(-0.12))], [0.035, 0.042, 0.026], shade(scarf, 0.82), n=6, flat=0.4))
    for s in ("Left", "Right"):
        arm(s, [(-0.1, 0.08, 0.09, jum), (0.1, 0.094, 0.098, jum), (0.6, 0.084, 0.088, jum), (1.0, 0.074, 0.078, jum), (1.4, 0.078, 0.082, jum), (1.6, 0.08, 0.084, jum2), (1.74, 0.076, 0.08, jum2), (1.75, 0.042, 0.047, skin), (2.02, 0.036, 0.042, skin)])
        hand(s, skin, 1.22, grip=s == "Right")
        leg(s, [(-0.1, 0.1, 0.12, trou), (0.2, 0.11, 0.116, trou), (1.0, 0.09, 0.095, trou), (1.3, 0.086, 0.094, "#83503A"), (2.05, 0.066, 0.076, "#83503A")])
        foot(s, "#83503A", w=0.142, L=0.29, h=0.12)
    # the crate she sits on rides with the pelvis, so it is drawn where it will be when she sits
    dz = SEAT
    y0 = 0.06
    for i in range(4):
        part("Hips", slab((0.46, 0.4, 0.062), (0, y0, dz + 0.034 + i * 0.078), "#A98558" if i % 2 else "#93714A", bev=0.008))
    for sx in (1, -1):
        for sy in (1, -1):
            part("Hips", slab((0.045, 0.045, 0.31), (sx * 0.2, y0 + sy * 0.17, dz + 0.155), "#7B5C3A", bev=0.006))
    # the net: a heap over her knees and away across the planks (it does not move, so it hangs off the pelvis too)
    lap = [ring(dz + 0.01, 0.42, 0.3, cx=0.16, cy=-0.5, n=20, fold=(5, 0.12, 0.5)), ring(dz + 0.09, 0.38, 0.27, cx=0.13, cy=-0.48, n=20, fold=(5, 0.1, 0.5)), ring(dz + 0.24, 0.29, 0.2, cx=0.05, cy=-0.42, n=20, fold=(5, 0.07, 0.5)), ring(dz + 0.42, 0.24, 0.16, cx=0.02, cy=-0.33, n=20, fold=(5, 0.05, 0.5)), ring(dz + 0.5, 0.16, 0.1, cx=0.0, cy=-0.29, n=20)]
    o = loft(lap, net)
    at = o.data.color_attributes["Color"].data
    for p in o.data.polygons:
        if p.index % 2:
            for li in p.loop_indices:
                at[li].color = (*shade(net, 0.72), 1)
    part("Hips", o, *[ball((x, y_, dz + z_), 0.048, c, seg=8, rings=6) for x, y_, z_, c in ((0.5, -0.6, 0.05, ORANGE), (0.32, -0.76, 0.05, ORANGE), (-0.12, -0.74, 0.05, BLEACH), (0.42, -0.4, 0.13, ORANGE))],
         tube([(-0.2, -0.62, dz + 0.02), (0.1, -0.8, dz + 0.02), (0.45, -0.72, dz + 0.03), (0.6, -0.45, dz + 0.02)], 0.014, ROPE, n=5))
    p = b.fist_at("Right", 1.22)
    part("RightHand", plate([(-0.016, 0), (0.016, 0), (0.016, 0.14), (0, 0.18), (-0.016, 0.14)], 0.012, (p.x, p.y - 0.02, p.z), "#F0E3C4", axis="Z", rot=(0, 0, math.pi)))


SEAT = 0.44  # how far the pelvis comes down to sit


def mender_move():
    v = lv()
    sit = dict(hip=(0, 0, -SEAT), hipr=(-4, 0, 0), sp=(14, 0, 0), hd=(14, 0, 0), fl=(0.075, -0.34, 0, 16, 0), fr=(-0.075, -0.3, 0, -18, 0), knee=0.4)
    L0 = H("C", (0.115, -0.37, v.s1 + 0.0), pole=(1, 0.4, -0.5), up=(-0.4, -0.1, 0.9), fin=(-0.6, -0.8, 0))
    p1 = lambda x, y, z_, r_=0.0: H("C", (x, y, z_), pole=(-1, 0.4, -0.5), up=(0.45, -0.75 + r_, 0.3 + r_), fin=(0.6, -0.5, -0.3))  # noqa: E731
    dn, th, pl = p1(-0.05, -0.38, v.s1 - 0.0), p1(0.0, -0.42, v.s1 + 0.0), p1(-0.2, -0.36, v.s2 + 0.08, 0.5)
    K, t = [], 0.0
    for i in range(3):
        K += [(t, dict(sit, hl=L0, hr=dn)), (t + 0.45, dict(sit, hl=L0, hr=th, hd=(15, 0, 2))), (t + 1.1, dict(sit, hl=L0, hr=pl, hd=(11, 0, -8), sp=(12, 0, -5))), (t + 1.35, dict(sit, hl=L0, hr=pl, hd=(12, 0, -7), sp=(12, 0, -5)))]
        t += 1.8
    K += [(6.2, dict(sit, hl=L0, hr=dn, hd=(-10, 4, 20), sp=(7, 0, 6))), (7.8, dict(sit, hl=L0, hr=dn, hd=(-10, 4, 24), sp=(7, 0, 6)))]
    idle = Clip(9, K, step=3, periods=3)
    say = Clip(2.6, [(0, dict(sit, hl=L0, hr=dn)), (0.4, dict(sit, hl=L0, hr=H("C", (-0.27, -0.22, v.sz + 0.2), pole=(-1, 0.3, -0.7), up=(0.4, 0.3, 0.8), fin=(0, -0.2, 1)), hd=(-14, 0, 0), sp=(4, 0, 0))), (0.8, dict(sit, hl=L0, hr=H("C", (-0.33, -0.22, v.sz + 0.18), pole=(-1, 0.3, -0.7), up=(0.4, 0.3, 0.8), fin=(-0.35, -0.2, 1)), hd=(-14, 5, 0), sp=(4, 0, 0))), (1.2, dict(sit, hl=L0, hr=H("C", (-0.27, -0.22, v.sz + 0.2), pole=(-1, 0.3, -0.7), up=(0.4, 0.3, 0.8), fin=(0, -0.2, 1)), hd=(-14, 0, 0), sp=(4, 0, 0))), (2.0, dict(sit, hl=L0, hr=dn))], loop=False, step=2)
    return dict(Idle=idle, Interact=say)


MENDER = NS(BODY=dict(hip=0.8, torso=0.5, neck=0.045, head=0.3, clav=0.19, upper=0.265, fore=0.245, hand=0.12, stance=0.12, foot=0.285, hunch=0.05, lean=0.02), wear=mender_wear, move=mender_move)


def hawker_wear():
    """The morning's catch on her head and not a hand to spare for you. The basket never tilts; everything under it does."""
    v = lv()
    skin, top_, sk1, sk2, hair = "#6B4230", "#F0E6CF", "#D9A441", "#B8523A", "#1E1614"
    torso([(v.hz + 0.0, 0.15, 0.122), (v.hz + 0.1, 0.125, 0.104), (v.s1 + 0.03, 0.128, 0.106), (v.s2 + 0.03, 0.158, 0.13, -0.012), (v.nz - 0.1, 0.16, 0.115), (v.nz - 0.045, 0.115, 0.09), (v.nz + 0.015, 0.062, 0.06)], top_)
    hem = 0.16
    d = b.dangle("skirt", "Hips", (0, 0.1, v.hz), (0, 0.16, hem))
    R = []
    N = 7
    for i in range(N + 1):
        t = i / N
        R.append(ring(hem + (v.hz + 0.05 - hem) * t, 0.2 - 0.05 * ss(0.65, 1, t) + 0.012 * (1 - t), 0.185 - 0.06 * ss(0.6, 1, t), cy=0.01 * (1 - t), n=20, fold=(4, 0.05 * (1 - t), 0.9)))
    part(b.w_skirt(v.hz + 0.04, hem, d, leg=0.7, loose=0.4), shell(R, sk1, inside=shade(sk2, 0.5), bands=[sk2, sk1, sk2, sk1, sk1, sk2, sk1]))
    part("Hips", tube([(0.09, -0.115, v.hz + 0.04), (0.12, -0.17, v.hz - 0.06), (0.1, -0.19, v.hz - 0.3)], [0.035, 0.04, 0.05], sk2, n=6, flat=0.35, up=(0, 1, 0)))
    neck(skin, 0.045)
    f = head(skin, w=0.92, jaw=0.88, cheek=1.04, brow="#1A1210", brow_h=0.018, frown=-0.12, nose=0.85, nose_w=1.2, eye=1.1, mouth=0.0, mouth_c="#A8443A")
    W, z = f["W"], f["z"]
    y = f["y"]
    part("Head", b.hair(f, hair, [(0.24, -0.3), (0.46, -0.05), (0.64, 0.5), (0.78, 0.95), (0.93, 0.95)]), hoop(0.082, 0.032, (0, y, z(1.0)), BLUE, major=14, minor=6), *[hoop(0.022, 0.006, (s * W * 1.08, y + 0.01, z(0.27)), BRASS, axis="X", major=9, minor=4) for s in (1, -1)])
    bz = z(1.08)
    B = [rev([(0.09, 0.0), (0.15, 0.01), (0.205, 0.05), (0.232, 0.1), (0.24, 0.115), (0.222, 0.118), (0.19, 0.07), (0.05, 0.05)], "#B98F5A", (0, y, bz), n=20, bands=["#8A6844", "#B98F5A", "#A07A4C", "#D6B37C", "#D6B37C", "#8A6844", "#8A6844"])]
    for i in range(7):
        a = TAU * i / 7
        c = ("#C9D3D3", "#AEBCBF", "#DDE3E0")[i % 3]
        r_ = 0.115 if i else 0.0
        for o in (ball((0, 0, 0), 0.036, c, scale=(1, 3.1, 0.9), seg=7, rings=6), plate([(0, -0.01), (0.05, 0.05), (0, 0.03), (-0.05, 0.05)], 0.012, (0, 0.125, 0), shade(c, 0.85), axis="Z")):
            B.append(put(o, (r_ * math.cos(a), y + r_ * math.sin(a), bz + 0.105 + 0.018 * (i % 2)), (0.12, 0, a * 1.7)))
    B.append(tube([(0.16, y - 0.12, bz + 0.12), (0.22, y - 0.17, bz + 0.13), (0.27, y - 0.2, bz + 0.09)], [0.028, 0.03, 0.006], "#E08A5A", n=6))
    part("Head", *B)
    for s in ("Left", "Right"):
        arm(s, [(-0.08, 0.05, 0.06, top_), (0.05, 0.062, 0.066, top_), (0.3, 0.066, 0.068, top_), (0.32, 0.05, 0.052, skin), (0.8, 0.042, 0.044, skin), (1.3, 0.043, 0.044, skin), (1.8, 0.031, 0.035, skin), (2.02, 0.028, 0.032, skin)])
        hand(s, skin, 1.1)
        leg(s, [(0.0, 0.08, 0.085, sk2), (1.0, 0.058, 0.064, skin), (1.35, 0.056, 0.066, skin, 0.012), (2.05, 0.036, 0.044, skin)], n=9)
        foot(s, "#8A6844", w=0.11, L=0.26, h=0.075, toe=0.9)


def hawker_move():
    v = lv()
    hz_ = J("Head").z
    keep = H("D", (-0.235, -0.03, hz_ + 0.36), pole=(-1, 0.2, -0.3), up=(0.3, 0.6, 0.6), fin=(0.35, -0.1, 1))
    hipL = on_hip(w=0.175, z=v.hz + 0.08)

    def layer(t, ph, c):  # the hips roll, the basket does not
        s = math.sin(ph * 3)
        c["hip"][0] += 0.03 * s
        c["hipr"][1] += -6 * s
        c["hipr"][2] += 5 * math.cos(ph * 3)
        c["sp"][1] += 8 * s
        c["sp"][2] += -4 * math.cos(ph * 3)
        c["hd"][1] = -(c["hipr"][1] + c["sp"][1])
        c["hd"][0] = -(c["hipr"][0] + c["sp"][0])
    a = dict(hip=(0, 0, -0.024), hipr=(0, 0, 0), sp=(-2, 0, 0), hr=keep, hl=hipL, fl=(0.0, -0.02, 0, 10, 0), fr=(0.0, 0.02, 0, -12, 0))
    call = H("D", (0.085, -0.25, hz_ + 0.07), pole=(1, 0.1, -0.7), up=(-0.1, 0.5, 0.8), fin=(-0.25, 0.1, 1))
    idle = Clip(9, [(0, a), (2.0, dict(a, hd=(0, 0, 24))), (3.6, dict(a, hd=(0, 0, 20), hl=call)), (5.0, dict(a, hd=(0, 0, -8), hl=call)), (6.0, dict(a, hd=(0, 0, -24))), (7.6, dict(a, hd=(0, 0, -20)))], step=3, periods=3, layer=layer)
    say = Clip(2.8, [(0, a), (0.45, dict(a, hl=H("C", (0.34, -0.3, v.sz + 0.02), pole=(0.8, 0.4, -0.9), up=(0.1, 0.4, 0.8), fin=(0.4, -0.7, 0.6)), hip=(0, 0.02, -0.07), knee=0.3)), (1.2, dict(a, hl=H("C", (0.42, -0.28, v.sz - 0.06), pole=(0.8, 0.4, -0.9), up=(0.3, 0.4, 0.8), fin=(0.7, -0.6, 0.3)), hip=(0, 0.0, -0.03))), (2.1, a)], loop=False, step=3, layer=layer)
    return dict(Idle=idle, Interact=say)


HAWKER = NS(BODY=dict(hip=0.88, torso=0.44, neck=0.08, head=0.285, clav=0.158, upper=0.265, fore=0.245, hand=0.108, stance=0.085, foot=0.255), wear=hawker_wear, move=hawker_move)


def sprat_wear():
    """Nine years old and already an admiral. A hat folded from an old chart, a lifebuoy for a warship, a lath for a sword."""
    v = lv()
    skin, vest, sh, hair = "#CB9068", "#7BB0C6", "#8A7458", "#7A4A2E"
    torso([(v.hz - 0.05, 0.12, 0.1), (v.hz + 0.06, 0.122, 0.102), (v.s2, 0.13, 0.104), (v.nz - 0.07, 0.128, 0.09), (v.nz - 0.025, 0.09, 0.072), (v.nz + 0.012, 0.052, 0.052)], vest, n=14, bands=[sh, vest, BLEACH, vest, vest])
    # the lifebuoy: worn at the hip, too big, hitched up all day
    R = 0.2
    V = hoop(R, 0.066, (0, 0, v.hz + 0.08), BLEACH, major=24, minor=8, rot=(0.07, 0.05, 0))
    at = V.data.color_attributes["Color"].data
    for p in V.data.polygons:
        a = (math.atan2(p.center.y, p.center.x) / TAU) % 1
        if (a * 4 + 0.32) % 1 < 0.42:
            for li in p.loop_indices:
                at[li].color = (*b.lin(RED), 1)
    part(lambda co: {"Hips": 0.7, "Spine": 0.3}, V, hoop(R + 0.064, 0.009, (0, 0, v.hz + 0.08), ROPE, major=20, minor=4, rot=(0.07, 0.05, 0)))
    neck(skin, 0.038)
    f = head(skin, w=1.06, jaw=0.88, cheek=1.08, brow=hair, brow_h=0.018, frown=-0.12, nose=0.65, nose_w=0.95, eye=1.35, mouth=0.0, mouth_c="#7A3B33", blush="#D07A5C", ear=1.45)
    W, z = f["W"], f["z"]
    y = f["y"]
    part("Head", b.hair(f, hair, [(0.2, -0.25), (0.42, 0.0, 0.05), (0.62, 0.5, 0.06), (0.76, 0.98, 0.05), (0.92, 1.0, 0.05), (1.0, 1, 0.05)]), *[tube([(x * W, y - W * 0.8, z(0.86)), (x * W * 1.1, y - W * 1.08, z(0.66))], [0.026, 0.006], hair, n=5) for x in (-0.5, 0.0, 0.45)])
    # the paper hat
    P = "#F2E9D2"
    for s in (1, -1):
        part("Head", put(plate([(-0.19, 0.0), (0.19, 0.0), (0.165, 0.055), (0.02, 0.2), (-0.02, 0.2), (-0.165, 0.055)], 0.008, (0, 0, 0), P if s > 0 else shade(P, 0.86)), (0, y + s * 0.052, z(0.84)), (s * 0.27, 0, 0)))
        part("Head", put(plate([(-0.198, -0.012), (0.198, -0.012), (0.176, 0.055), (-0.176, 0.055)], 0.008, (0, 0, 0), BLUE if s < 0 else "#D8C89E"), (0, y + s * 0.066, z(0.84)), (s * 0.27, 0, 0)))
    for s in ("Left", "Right"):
        arm(s, [(-0.08, 0.036, 0.042, vest), (0.1, 0.044, 0.046, vest), (0.4, 0.046, 0.048, vest), (0.42, 0.034, 0.036, skin), (1.0, 0.029, 0.031, skin), (1.4, 0.03, 0.032, skin), (2.02, 0.024, 0.027, skin)], n=8)
        hand(s, skin, 0.92, grip=s == "Right")
        leg(s, [(-0.1, 0.066, 0.078, sh), (0.4, 0.074, 0.078, sh), (0.86, 0.074, 0.078, sh), (0.87, 0.038, 0.042, skin), (1.05, 0.036, 0.042, skin), (1.4, 0.036, 0.042, skin), (1.72, 0.032, 0.036, BLEACH if s == "Left" else skin), (2.05, 0.03, 0.036, BLEACH)], n=8)
        foot(s, "#B8523A" if s == "Left" else "#5F8FA6", w=0.1, L=0.215, h=0.1, toe=1.0, sole="#EFE6D2")
    p = b.fist_at("Right", 0.92)
    part("RightHand", slab((0.014, 0.52, 0.034), (p.x, p.y - 0.2, p.z), "#C9A66E", bev=0.004), slab((0.016, 0.03, 0.13), (p.x, p.y - 0.055, p.z), "#A98558", bev=0.004))


def sprat_move():
    v = lv()
    dn = H("C", (-0.23, -0.12, v.hz + 0.05), pole=(-0.6, 1, 0.1), up=(-0.35, -0.8, -0.25), fin=(0.1, -0.3, -1))
    hi = H("C", (-0.17, -0.16, v.sz + 0.27), pole=(-1, 0.1, -0.2), up=(-0.15, 0.0, 1), fin=(0.1, -0.7, 0.7))
    sl = H("C", (0.06, -0.33, v.s1 + 0.02), pole=(-1, 0.3, -0.2), up=(0.6, -0.7, -0.2), fin=(0.6, -0.3, -0.6))
    fw = H("C", (-0.12, -0.36, v.sz - 0.02), pole=(-1, 0.3, -0.6), up=(0.05, -1, 0.15), fin=(0.3, 0.1, -0.9))
    ringL = H("H", (0.25, -0.06, v.hz + 0.13), pole=(1, 0.6, 0.3), up=(-0.3, -0.7, 0.5), fin=(0.2, -0.3, -1))
    a = dict(hip=(0.015, 0, -0.016), hipr=(0, -3, 0), sp=(0, 4, 0), hd=(-6, 0, 0), hr=dn, hl=ringL, fl=(0.02, 0, 0, 10, 0), fr=(-0.02, -0.01, 0, 4, 0), knee=0.05)
    hop = dict(a, hip=(0, 0, 0.055), fl=(0.02, 0.02, 0.06, 10, 30), fr=(-0.02, 0.02, 0.06, -10, 30))
    lun = dict(a, hip=(0, -0.1, -0.09), hipr=(4, 0, 8), sp=(8, 0, 14), hd=(-8, 0, -10), hr=fw, fl=(0.0, 0.1, 0.01, 24, 12), fr=(-0.02, -0.2, 0, -6, 0), hl=H("C", (0.26, 0.12, v.sz + 0.02), pole=(0.6, 0.3, -1), up=(0, 0, 1), fin=(0.6, 0.6, 0.4)), knee=0.2)
    idle = Clip(8, [(0, a), (0.5, dict(a, hip=(0.01, 0, -0.05), knee=0.15)), (0.7, dict(a, hip=(0.015, 0, 0.004), hl=H("H", (0.25, -0.06, v.hz + 0.18), pole=(1, 0.6, 0.3), up=(-0.3, -0.7, 0.5), fin=(0.2, -0.3, -1)), ease="out")), (1.3, dict(a, hd=(-10, 0, 30))), (2.2, dict(a, hd=(-10, 0, 30))), (2.8, dict(a, hr=hi, hd=(-8, 0, 0), sp=(-4, 0, -8))), (3.05, dict(a, hr=sl, hd=(0, 0, 6), sp=(8, 0, 16), ease="in")), (3.5, dict(a, hr=hi, hd=(-6, 0, 0), sp=(-3, 0, -8))), (3.75, dict(lun, ease="out")), (4.4, lun), (5.0, dict(a, hd=(-4, 0, -20))), (5.9, dict(a, hd=(-12, 8, -24))), (6.6, dict(a, hd=(4, 0, 4)))], step=2, periods=4, lag=0.6)
    sal = H("D", (0.1, -0.16, J("Head").z + 0.21), pole=(1, 0.0, -0.1), up=(-0.2, 0.75, 0.1), fin=(-0.6, -0.15, 0.8))
    say = Clip(2.6, [(0, a), (0.18, dict(a, hip=(0, 0, -0.06), knee=0.2)), (0.4, dict(hop, hd=(-16, 0, 0), ease="out")), (0.62, dict(a, hip=(0, 0, -0.03), hl=sal, sp=(-6, 0, 0), hd=(-14, 0, 0), fl=(-0.02, 0, 0, 14, 0), fr=(0.02, 0, 0, -14, 0))), (1.7, dict(a, hip=(0, 0, -0.004), hl=sal, sp=(-7, 0, 0), hd=(-14, 0, 0), fl=(-0.02, 0, 0, 14, 0), fr=(0.02, 0, 0, -14, 0))), (2.1, a)], loop=False, step=2, lag=0.5)
    return dict(Idle=idle, Interact=say)


SPRAT = NS(BODY=dict(hip=0.53, torso=0.335, neck=0.045, head=0.285, clav=0.12, upper=0.185, fore=0.175, hand=0.085, stance=0.068, foot=0.21), wear=sprat_wear, move=sprat_move)

PEOPLE = {"pip": PIP, "marlo": MARLO, "wren": WREN, "odessa": ODESSA, "docker": DOCKER, "mender": MENDER, "hawker": HAWKER, "sprat": SPRAT}
