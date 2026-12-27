"""The captain and the six people who can sign on. Seen mostly from behind and above, 20 to 45 px tall, against brown
decks: the outline, one big colour and the thing on their back do the talking."""
import math
from types import SimpleNamespace as NS
from mathutils import Vector
import body as b
from body import J, SK, arm, ball, disc, foot, hand, head, hoop, leg, loft, mix, neck, part, plate, put, rev, ring, shade, shell, slab, spin, ss, torso, tube, wrap
from moves import Clip, H, mirror

ORANGE, BLUE, RED, PINK, BLEACH = "#D9733A", "#5A9FBF", "#C2443A", "#D69A94", "#EDE6D6"  # style guide §5a accents
RUBBER, LEATHER, STEEL, ROPE = "#2B2A28", "#6B4A2E", "#9AA3A6", "#CDB98C"


def lv():
    return NS(hz=SK["Hips"][0].z, s1=SK["Spine1"][0].z, s2=SK["Spine2"][0].z, nz=SK["Neck"][0].z, ny=SK["Neck"][0].y, sh=SK["LeftArm"][0].x, sz=SK["LeftArm"][0].z)


def on_hip(z=None, w=0.2, out=1.0):
    """A hand on the left hip, elbow out."""
    z = z or SK["Hips"][0].z + 0.05
    return H("H", (w, -0.03, z), pole=(out, 0.55, 0.05), up=(0.15, 0.55, 0.8), fin=(-0.35, -0.85, -0.45))


# =================================================================== the captain
def captain_wear():
    """A wide T. The hat is the roof, the life vest is the armour, and the red scarf is the flag that says which way the
    wind is blowing. From behind, at the helm: hat, orange, white tape, red."""
    v = lv()
    skin, coat, coat2, trou, boots, hair = "#BC875C", "#C6AE82", "#A98F63", "#6A6154", "#84503A", "#3A2A20"
    torso([(v.hz - 0.09, 0.17, 0.125), (v.hz - 0.02, 0.187, 0.142), (v.hz + 0.10, 0.178, 0.137), (v.s2, 0.205, 0.15), (v.nz - 0.09, 0.222, 0.148), (v.nz - 0.03, 0.15, 0.115), (v.nz + 0.02, 0.085, 0.082)], coat,
          bands=[trou, trou, coat, coat, coat, coat])
    part("Hips", b.loft([ring(v.hz + 0.0, 0.196, 0.152, n=18, sq=0.2), ring(v.hz + 0.055, 0.192, 0.148, n=18, sq=0.2)], "#4A3322"), slab((0.075, 0.03, 0.062), (0, -0.155, v.hz + 0.028), STEEL))
    # the life vest: three fat quilts, white tape, a strap that has held through worse than this
    q = []
    z0, z1 = v.s1 - 0.045, v.nz - 0.03
    for i in range(3):
        a, c = z0 + (z1 - z0) * i / 3, z0 + (z1 - z0) * (i + 1) / 3
        k = (0.0, 0.012, 0.0)[i]
        w = (0.208, 0.222, 0.206)[i]
        q += [(a + 0.003, w + k, 0.178 + k, -0.006, 0.3), (a + 0.022, w + 0.034 + k, 0.216 + k, -0.006, 0.3), (c - 0.02, w + 0.032 + k, 0.214 + k, -0.006, 0.3), (c - 0.002, w - 0.002 + k, 0.176 + k, -0.006, 0.3)]
    q += [(v.nz + 0.005, 0.12, 0.12, 0.0, 0.1)]
    seam = shade(ORANGE, 0.62)
    torso(q, ORANGE, n=20, bands=[ORANGE, ORANGE, ORANGE, seam] * 3)
    zt = z0 + (z1 - z0) * 0.5
    part("Spine2", b.loft([ring(zt - 0.024, 0.27, 0.242, cy=-0.006, n=20, sq=0.28), ring(zt + 0.024, 0.27, 0.242, cy=-0.006, n=20, sq=0.28)], BLEACH),
         slab((0.022, 0.03, z1 - z0 - 0.02), (0, -0.218, (z0 + z1) / 2), seam), slab((0.08, 0.035, 0.062), (0, -0.252, zt), RUBBER))
    # a collar block behind the head, and the VHF clipped where a thumb finds it
    part("Spine2", b.put(wrap([(0, 0.165, 0.15, 0, 78), (0.05, 0.172, 0.158, 0, 70), (0.095, 0.155, 0.145, 0, 74)], ORANGE, n=12, thick=0.05), (0, 0.012, v.nz - 0.04)),
         slab((0.055, 0.04, 0.115), (0.125, -0.235, z1 - 0.075), "#22282B"), slab((0.04, 0.02, 0.03), (0.125, -0.262, z1 - 0.045), "#8FB4A8", bev=0.004),
         tube([(0.142, -0.235, z1 - 0.03), (0.146, -0.235, z1 + 0.11)], 0.007, "#22282B", n=5))
    neck(skin, 0.062)
    # the scarf, and its tail: the tail is loose
    part("Neck", b.loft([ring(v.nz - 0.012, 0.105, 0.1, n=14), ring(v.nz + 0.03, 0.118, 0.112, cy=-0.004, n=14), ring(v.nz + 0.066, 0.092, 0.09, n=14)], RED), ball((0.085, 0.085, v.nz + 0.028), 0.036, RED, seg=7, rings=5))
    tz = v.nz + 0.03
    d = b.dangle("scarf", "Spine2", (0.09, 0.15, tz), (0.1, 0.19, tz - 0.36))
    part(b.w_hang("Spine2", d, tz - 0.02, tz - 0.14),
         tube([(0.085, 0.1, tz), (0.095, 0.22, tz - 0.0), (0.1, 0.268, tz - 0.12), (0.115, 0.272, tz - 0.26), (0.1, 0.285, tz - 0.42)], [0.03, 0.036, 0.046, 0.054, 0.05], RED, n=6, flat=0.3, up=(0, 1, 0)),
         tube([(0.07, 0.1, tz), (0.05, 0.222, tz - 0.01), (0.035, 0.262, tz - 0.12), (0.04, 0.268, tz - 0.27)], [0.026, 0.03, 0.038, 0.04], shade(RED, 0.8), n=6, flat=0.3, up=(0, 1, 0)))
    # a tow rope worn bandolier-wise: over the left shoulder, a fat coil at the right hip
    part("Hips", *[hoop(0.105 - 0.006 * i, 0.02, (-0.215 - 0.012 * i, 0.03, v.hz - 0.06 + 0.012 * i), ROPE, axis="X", major=14, minor=6, rot=(0.12 * i, 0, 0.1)) for i in range(3)])
    f = head(skin, w=1.05, jaw=1.12, brow=hair, brow_h=0.034, nose=1.05, nose_w=1.1, frown=0.06, blush="#A9603F", mouth_c=None)
    W, z = f["W"], f["z"]
    # beard: a spade of it, and the moustache over
    part("Head", loft([ring(z(-0.13), W * 0.3, W * 0.28, cy=f["y"] - W * 0.62, n=12), ring(z(-0.03), W * 0.74, W * 0.62, cy=f["y"] - W * 0.42, n=12, sq=0.2), ring(z(0.12), W * 0.96, W * 0.78, cy=f["y"] - W * 0.28, n=12, sq=0.25),
                        ring(z(0.25), W * 1.03, W * 0.8, cy=f["y"] - W * 0.2, n=12, sq=0.25), ring(z(0.4), W * 1.03, W * 0.45, cy=f["y"] + W * 0.12, n=12, sq=0.2)], hair),
         slab((W * 1.0, W * 0.3, W * 0.2), (0, f["fy"] - W * 0.05, z(0.285)), shade(hair, 1.25), bev=0.012), slab((W * 0.34, 0.02, 0.012), (0, f["fy"] - W * 0.02, z(0.2)), "#6E2F26", bev=0.003))
    part("Head", loft([ring(z(0.05), W * 0.7, W * 0.5, cy=f["y"] + W * 0.75, n=12), ring(z(0.3), W * 1.03, W * 0.72, cy=f["y"] + W * 0.5, n=12), ring(z(0.72), W * 1.08, W * 0.8, cy=f["y"] + W * 0.42, n=12)], hair))
    # the hat: sailcloth, a brim that has been sat on, a pool-liner patch, goggles on the band
    hat, hd = "#DCC591", "#B99C64"
    hz, hy = z(0.76), f["y"] + 0.012
    wv = lambda a, r: (0.03 * math.cos(2 * a) + 0.008 * math.sin(3 * a + 1)) * ss(0.13, 0.4, r)  # noqa: E731
    part("Head", rev([(0.12, -0.012), (0.26, -0.026), (0.385, -0.024), (0.396, -0.012), (0.38, 0.0), (0.26, 0.006), (0.142, 0.014), (0.139, 0.05), (0.137, 0.052), (0.13, 0.11), (0.115, 0.148), (0.06, 0.156)], hat, (0, hy, hz), n=22, sy=1.02, wave=wv,
                      bands=[hd, hd, hd, hat, hat, hat, "#4A3322", hat, hat, hat, hat], rot=(-0.07, 0, 0)),
         b.bend(plate([(-0.055, -0.05), (0.06, -0.045), (0.05, 0.06), (-0.06, 0.05)], 0.008, (0.0, 0.0, 0.0), BLUE, axis="Z"), lambda c: c + Vector((0.2, hy + 0.13, hz + 0.004 + 0.02 * abs(c.x) * 5))))
    for s in (1, -1):
        part("Head", disc(0.036, 0.045, (s * 0.046, hy - 0.142, hz + 0.05), "#3A4A50", axis="Y", n=10), disc(0.027, 0.05, (s * 0.046, hy - 0.147, hz + 0.05), "#9CC3CB", axis="Y", n=10))
    for s in ("Left", "Right"):
        sx = 1 if s == "Left" else -1
        arm(s, [(-0.12, 0.08, 0.085, coat), (0.1, 0.088, 0.088, coat), (0.55, 0.076, 0.076, coat), (0.85, 0.072, 0.072, coat2), (0.98, 0.074, 0.074, coat2), (1.0, 0.052, 0.052, skin), (1.35, 0.056, 0.056, skin), (1.75, 0.042, 0.045, skin), (2.02, 0.036, 0.042, skin)])
        hand(s, LEATHER, 1.18, cuff="#7F5B3A")
        leg(s, [(-0.12, 0.098, 0.115, trou), (0.12, 0.108, 0.118, trou), (0.6, 0.092, 0.098, trou), (1.0, 0.08, 0.086, trou, -0.006), (1.28, 0.08, 0.09, trou, 0.01), (1.34, 0.088, 0.094, trou, 0.01), (1.36, 0.094, 0.1, boots, 0.008), (1.42, 0.084, 0.09, boots, 0.012), (1.85, 0.068, 0.078, boots, 0.006), (2.05, 0.064, 0.074, boots)])
        foot(s, boots, w=0.142, L=0.3, h=0.125, cap=shade(boots, 0.8))
        part(s + "Leg", slab((0.05, 0.05, 0.03), (J(s + "Leg").x + sx * 0.0, 0.1, b.J(s + "Leg").z - 0.12), shade(boots, 0.7)))


def captain_move():
    v = lv()
    brow = H("D", (-0.085, -0.265, J("Head").z + 0.235), pole=(-1, 0.1, -0.25), up=(0.1, 0.9, -0.3), fin=(0.95, -0.1, 0.05))
    vest = H("C", (0.115, -0.265, v.s2 + 0.075), pole=(0.9, 0.35, -0.5), up=(-0.2, -0.2, 1), fin=(-1, 0.05, 0.1))
    radio = H("C", (0.1, -0.33, v.nz + 0.02), pole=(0.8, 0.1, -0.9), up=(-0.5, 0.2, 0.8), fin=(-0.4, 0.4, 0.8))
    belt = mirror(on_hip(w=0.225))
    stand = dict(hip=(0.022, 0.0, -0.014), hipr=(0, -2.5, 5), sp=(-2, 4, -3), hd=(1, -2, -2), fl=(0.03, 0.01, 0, 12, 0), fr=(-0.05, -0.05, 0, -14, 0))
    other = dict(stand, hip=(-0.03, 0.0, -0.016), hipr=(0, 3, -4), sp=(-2, -4, 5), hd=(0, 2, 6))
    idle = Clip(10, [(0, stand), (1.6, dict(stand, hd=(0, 0, 14))), (3.0, dict(other, hd=(1, 1, -16))), (4.2, dict(other, hr=belt)), (6.6, dict(other, hr=belt, hd=(-3, 2, 24), sp=(-3, -3, 9))), (8.2, dict(stand, hr=belt, hd=(2, 0, -6))), (9.2, stand)], sway=0.5)
    gaze = dict(other, hr=brow, sp=(-4, -2, 0), hd=(-3, 0, 0))
    scan = Clip(6, [(0, stand), (0.75, gaze), (1.5, dict(gaze, hd=(-4, 0, 30), sp=(-4, -2, 10))), (2.5, dict(gaze, hd=(-4, 0, 30), sp=(-4, -2, 10))), (3.6, dict(gaze, hd=(-4, 0, -32), sp=(-4, -2, -10))), (4.7, dict(gaze, hd=(-4, 0, -32), sp=(-4, -2, -10))), (5.5, dict(stand, hd=(4, 0, 0)))], loop=False, step=3)
    seat = dict(hip=(0, 0.05, -0.43), hipr=(-6, 0, 0), sp=(8, 0, 0), fl=(0.05, -0.36, 0, 10, 0), fr=(-0.05, -0.36, 0, -10, 0),
                hl=H("W", (0.17, -0.3, 0.55), pole=(0.7, 0.5, -0.2), up=(-1, 0, 0.3), fin=(0, -1, -0.2)), hr=H("W", (-0.17, -0.3, 0.55), pole=(-0.7, 0.5, -0.2), up=(1, 0, 0.3), fin=(0, -1, -0.2)))
    sit = Clip(6, [(0, seat), (3, dict(seat, hd=(2, 0, 10)))], step=6)
    g = lambda x, y, z: H("W", (x, y, z), pole=(1 if x > 0 else -1, 0.6, 0.1), up=(0, -0.55, 0.85) if x > 0 else (0, 0.6, -0.8), fin=(-1 if x > 0 else 1, -0.2, -0.2))  # noqa: E731
    base = dict(fl=(0.06, -0.16, 0, 10, 0), fr=(-0.06, 0.1, 0, -28, 0), knee=0.25)
    dig = Clip(1.1, [(0, dict(base, hip=(0, 0.02, -0.1), hipr=(10, 0, -8), sp=(26, 0, -10), hd=(-10, 0, 0), hl=g(0.1, -0.44, 0.8), hr=g(-0.16, -0.26, 0.92))),
                     (0.36, dict(base, hip=(0.02, -0.06, -0.2), hipr=(20, 0, 6), sp=(40, 0, 6), hd=(-16, 0, 0), hl=g(0.06, -0.55, 0.62), hr=g(-0.14, -0.42, 0.74), ease="in")),
                     (0.78, dict(base, hip=(-0.02, 0.05, -0.05), hipr=(0, 0, -22), sp=(8, 0, -26), hd=(4, 0, 10), hl=g(-0.02, -0.46, 0.95), hr=g(-0.34, -0.1, 0.98), ease="out"))], breath=0, step=2)
    up = H("C", (-0.23, -0.1, v.sz + 0.55), pole=(-1, 0.1, -0.2), up=(0.4, 0.5, 0.2), fin=(0, 0, 1))
    pump = H("C", (-0.27, -0.16, v.sz + 0.36), pole=(-1, 0.2, -0.4), up=(0.4, 0.5, 0.2), fin=(0, 0, 1))
    cj = dict(hip=(0, 0, 0.0), sp=(-9, 3, 0), hd=(-14, 0, -8), hr=up, hl=on_hip(w=0.225), fl=(0.05, -0.02, 0, 12, 0), fr=(-0.06, 0.03, 0, -14, 0))
    cheer = Clip(1.6, [(0, dict(cj, hip=(0, 0, -0.05), hr=pump, sp=(-2, 3, 0), hd=(-6, 0, -8))), (0.28, dict(cj, hip=(0, 0, 0.012), ease="out")), (0.8, dict(cj, hip=(0, 0, -0.045), hr=pump, sp=(-2, 3, 0), hd=(-6, 0, -8))), (1.08, dict(cj, ease="out"))], step=2, breath=0)
    say = Clip(3.2, [(0, stand), (0.4, dict(stand, hr=H("C", (-0.3, -0.34, v.sz - 0.02), pole=(-0.7, 0.4, -0.9), up=(0.5, 0.2, 1), fin=(-0.2, -0.8, 0.5)), hd=(-3, 0, -6), sp=(-1, 2, -6))),
                     (1.1, dict(stand, hr=H("C", (-0.42, -0.36, v.sz + 0.06), pole=(-0.7, 0.4, -0.9), up=(0.3, 0.4, 1), fin=(-0.6, -0.7, 0.4)), hd=(-1, 0, 8), sp=(1, 3, -10))), (2.2, dict(stand, hr=belt, hd=(5, 0, 0)))], loop=False, step=3)
    return dict(Idle=idle, Look=scan, Sit=sit, Dig=dig, Cheer=cheer, Interact=say)


CAPTAIN = NS(BODY=dict(hip=0.87, torso=0.49, neck=0.06, head=0.325, clav=0.215, upper=0.275, fore=0.25, hand=0.12, stance=0.12, foot=0.29, hunch=0.015), wear=captain_wear, move=captain_move)


# =================================================================== Juno Vale, mechanic
def juno_wear():
    """Tall, lean, never still. A welding mask flipped up like a visor, a car battery on her back with its terminals
    showing, jumper cables, coveralls knotted at the waist, and a wrench as long as her arm."""
    v = lv()
    skin, vest, cov, cov2, hair = "#8A5639", "#EFE8D8", "#5B7F94", "#46687C", "#2B1E1C"
    torso([(v.hz + 0.02, 0.145, 0.105), (v.hz + 0.1, 0.134, 0.1), (v.s1 + 0.04, 0.128, 0.1), (v.s2 + 0.03, 0.15, 0.115, -0.006), (v.nz - 0.1, 0.162, 0.112), (v.nz - 0.045, 0.12, 0.09), (v.nz + 0.012, 0.07, 0.068)], vest)
    # an oil-black handprint nobody has asked about
    part("Spine1", plate([(-0.03, -0.03), (0.03, -0.03), (0.035, 0.02), (0, 0.045), (-0.035, 0.02)], 0.01, (0.05, -0.118, v.s2 + 0.0), "#3B4146"))
    part("Hips", loft([ring(v.hz - 0.12, 0.166, 0.13, n=16, sq=0.2), ring(v.hz - 0.03, 0.17, 0.132, n=16, sq=0.2), ring(v.hz + 0.05, 0.158, 0.122, n=16, sq=0.2)], cov))
    # the top half, tied round her waist: a fat roll and two loose sleeves
    part("Hips", hoop(0.158, 0.036, (0, 0.0, v.hz + 0.065), cov2, major=18, minor=7, flat=0.95), ball((0.05, -0.17, v.hz + 0.055), 0.05, cov2, scale=(1.2, 0.9, 1), seg=8, rings=6))
    d = b.dangle("sleeves", "Hips", (0.04, -0.17, v.hz + 0.05), (0.04, -0.19, v.hz - 0.3))
    hang = b.w_hang("Hips", d, v.hz + 0.02, v.hz - 0.1)
    part(hang, tube([(0.065, -0.17, v.hz + 0.06), (0.095, -0.205, v.hz - 0.04), (0.105, -0.2, v.hz - 0.16), (0.11, -0.195, v.hz - 0.29)], [0.03, 0.042, 0.046, 0.05], cov, n=8, flat=0.6, up=(0, 1, 0)),
         tube([(0.035, -0.17, v.hz + 0.05), (0.01, -0.205, v.hz - 0.05), (0.0, -0.2, v.hz - 0.15), (-0.01, -0.195, v.hz - 0.24)], [0.03, 0.04, 0.044, 0.046], shade(cov, 0.88), n=8, flat=0.6, up=(0, 1, 0)))
    neck(skin, 0.05)
    f = head(skin, w=0.94, jaw=0.86, cheek=1.0, brow="#1C1413", brow_h=0.022, frown=-0.05, nose=0.85, nose_w=1.05, eye=1.08, mouth=0.1, mouth_c="#6A2B28")
    W, z = f["W"], f["z"]
    # hair: a tight cap and one big puff behind the harness
    part("Head", b.hair(f, hair, [(0.3, -0.3), (0.5, -0.1), (0.66, 0.5), (0.8, 0.9), (0.93, 0.9), (1.0, 1)]),
         ball((0, f["y"] + W * 1.5, z(0.72)), 0.108, hair, scale=(1.12, 0.95, 1.05), seg=11, rings=8), hoop(0.05, 0.014, (0, f["y"] + W * 1.02, z(0.72)), RED, axis="Y", major=10, minor=5))
    # the welding mask, flipped up: hinged at her temples, its lens on the sky, one stripe she painted herself
    shell_, dark = "#B4BCBD", "#59656A"
    prof = []
    for t, w, dep in [(0.0, 0.10, 0.045), (0.03, 0.124, 0.08), (0.12, 0.134, 0.098), (0.22, 0.124, 0.098), (0.285, 0.092, 0.074), (0.31, 0.05, 0.04)]:
        prof.append([Vector((w * math.cos(q), -dep * math.sin(q), t)) for q in (math.pi * k / 9 for k in range(10))] + [Vector((w * k, 0.012, t)) for k in (-0.6, 0.0, 0.6)])
    mk = loft(prof, shell_)
    lens = slab((0.13, 0.03, 0.062), (0, -0.088, 0.13), "#2E3A40", bev=0.008)
    glass = slab((0.108, 0.03, 0.042), (0, -0.095, 0.13), "#C9803F", bev=0.004)
    st = slab((0.03, 0.012, 0.09), (0.0, -0.079, 0.235), RED, bev=0.003)
    for o in (mk, lens, glass, st):
        put(o, (0, 0, 0), (math.radians(68), 0, 0))
        put(o, (0, f["y"] - W * 0.42, z(0.94)))
    part("Head", mk, lens, glass, st, hoop(W * 1.12, 0.012, (0, f["y"] + 0.005, z(0.8)), dark, major=16, minor=5, flat=1.6), disc(0.03, 0.03, (W * 1.13, f["y"] - 0.01, z(0.8)), dark, axis="X", n=9), disc(0.03, 0.03, (-W * 1.13, f["y"] - 0.01, z(0.8)), dark, axis="X", n=9))
    # the battery: black case, yellow top, two fat terminals, webbing over both shoulders
    bz, by = (v.s2 + v.nz) / 2 - 0.05, 0.2
    part("Spine2", slab((0.3, 0.17, 0.2), (0, by, bz), "#30383C", bev=0.014), slab((0.31, 0.18, 0.055), (0, by, bz + 0.105), "#E2B93F", bev=0.012), slab((0.2, 0.012, 0.09), (0, by + 0.09, bz - 0.01), BLEACH, bev=0.003),
         plate([(-0.012, 0.035), (0.028, 0.035), (0.008, 0.006), (0.026, 0.006), (-0.02, -0.04), (-0.004, -0.006), (-0.026, -0.006)], 0.01, (0, by + 0.098, bz - 0.01), "#30383C"),
         disc(0.03, 0.05, (0.09, by, bz + 0.155), RED, n=9), disc(0.03, 0.05, (-0.09, by, bz + 0.155), "#1E2224", n=9))
    for s in (1, -1):
        part("Spine2", tube([(s * 0.095, by - 0.07, bz + 0.09), (s * 0.1, 0.05, v.nz - 0.008), (s * 0.095, -0.06, v.nz - 0.03), (s * 0.1, -0.128, v.nz - 0.12), (s * 0.115, -0.115, v.s1 + 0.03), (s * 0.15, 0.03, v.s1 + 0.01), (s * 0.12, by - 0.06, bz - 0.06)], 0.021, "#3B3F40", n=5, flat=0.35, up=(0, 0, 1)))
    # jumper cables: from the posts, looped down her back
    dc = b.dangle("cables", "Spine2", (0, by + 0.09, bz + 0.12), (0, by + 0.12, bz - 0.28))
    wc = b.w_hang("Spine2", dc, bz + 0.1, bz - 0.06)
    part(wc, tube([(0.09, by, bz + 0.18), (0.15, by + 0.09, bz + 0.16), (0.17, by + 0.13, bz - 0.02), (0.11, by + 0.13, bz - 0.22), (0.03, by + 0.12, bz - 0.27)], 0.0165, RED, n=6),
         tube([(-0.09, by, bz + 0.18), (-0.15, by + 0.09, bz + 0.15), (-0.165, by + 0.13, bz - 0.02), (-0.12, by + 0.13, bz - 0.16), (-0.05, by + 0.12, bz - 0.21)], 0.0165, "#23282A", n=6),
         slab((0.036, 0.03, 0.09), (0.02, by + 0.12, bz - 0.31), RED, bev=0.006), slab((0.036, 0.03, 0.09), (-0.05, by + 0.12, bz - 0.25), "#23282A", bev=0.006))
    for s in ("Left", "Right"):
        arm(s, [(-0.08, 0.045, 0.055, skin), (0.02, 0.058, 0.06, skin), (0.3, 0.05, 0.053, skin), (0.8, 0.041, 0.043, skin), (1.05, 0.041, 0.044, skin), (1.3, 0.046, 0.047, skin), (1.7, 0.035, 0.038, skin), (2.0, 0.031, 0.035, skin)])
        hand(s, "#A9713C", 1.22, grip=s == "Right", cuff="#C08548")
        leg(s, [(-0.1, 0.09, 0.105, cov), (0.15, 0.098, 0.106, cov), (0.65, 0.084, 0.09, cov), (1.0, 0.076, 0.082, cov, -0.004), (1.4, 0.08, 0.088, cov, 0.008), (1.72, 0.088, 0.096, cov, 0.004), (1.74, 0.096, 0.104, "#A7BCC6", 0.004), (1.86, 0.094, 0.102, "#A7BCC6", 0.004), (1.87, 0.06, 0.066, "#A7BCC6")])
        foot(s, "#6B4630", w=0.128, L=0.275, h=0.135, cap="#8A8F8E")
    # the wrench: its head is at the thumb end, so it rides over her shoulder
    p = b.fist_at("Right", 1.22)
    part("RightHand", slab((0.034, 0.5, 0.05), (p.x, p.y - 0.17, p.z), "#A4AEB1", bev=0.01), slab((0.045, 0.11, 0.14), (p.x, p.y - 0.45, p.z + 0.01), "#B9C2C4", bev=0.014), slab((0.05, 0.08, 0.055), (p.x, p.y - 0.53, p.z + 0.062), "#B9C2C4", bev=0.01),
         slab((0.05, 0.07, 0.05), (p.x, p.y - 0.525, p.z - 0.045), "#B9C2C4", bev=0.01), disc(0.028, 0.055, (p.x, p.y - 0.42, p.z - 0.02), RED, axis="X", n=9), slab((0.04, 0.1, 0.056), (p.x, p.y + 0.06, p.z), RED, bev=0.01))


def juno_move():
    v = lv()
    rest = H("C", (-0.205, -0.2, v.sz - 0.075), pole=(-0.75, 0.1, -1), up=(0.12, 0.62, 0.78), fin=(0.35, -0.75, 0.55))  # the wrench over her shoulder
    tap = H("C", (-0.215, -0.225, v.sz - 0.11), pole=(-0.75, 0.1, -1), up=(0.1, 0.42, 0.9), fin=(0.35, -0.8, 0.45))
    hipL = on_hip(w=0.185, z=v.hz + 0.07)
    wipe = H("D", (0.06, -0.19, J("Head").z + 0.19), pole=(0.9, -0.1, -0.7), up=(-0.6, -0.4, 0.6), fin=(-0.8, 0.3, 0.35))
    a = dict(hip=(-0.035, 0, -0.018), hipr=(0, 6, 6), sp=(-1, -8, -4), hd=(-1, 4, 4), hr=rest, hl=hipL, fl=(0.045, -0.06, 0, 20, 0), fr=(-0.005, 0.01, 0, -8, 0))
    c = dict(a, hip=(0.03, 0, -0.018), hipr=(0, -6, -5), sp=(0, 8, 5), hd=(0, -4, -8), fl=(0.0, 0.01, 0, 8, 0), fr=(-0.05, -0.05, 0, -22, 0))
    hangL = H("C", (v.sh + 0.09, -0.05, v.hz - 0.03), pole=(0.6, 1, 0), up=(-0.2, -1, 0), fin=(0.02, -0.15, -1))
    idle = Clip(9, [(0, a), (0.9, a), (1.1, dict(a, hr=tap)), (1.32, dict(a, hr=rest)), (1.55, dict(a, hr=tap)), (1.8, dict(a, hr=rest)), (2.6, dict(a, hd=(3, 3, 26))), (3.8, dict(c, hl=hangL, hd=(8, -4, -4))), (4.7, dict(c, hl=wipe, hd=(7, 6, -10))), (5.05, dict(c, hl=H("D", (-0.045, -0.2, J("Head").z + 0.2), pole=(0.9, -0.1, -0.7), up=(-0.6, -0.4, 0.6), fin=(-0.8, 0.3, 0.35)), hd=(5, 8, -14))), (5.9, dict(c, hl=hangL, hd=(-6, -2, -22))), (7.4, dict(c, hl=hipL, hd=(-2, -4, -24)))], sway=0.35, periods=3)
    # at work: down on the planks with the wrench, two pulls and a look
    k = dict(hip=(0.0, 0.1, -0.44), hipr=(14, 0, -6), sp=(22, 0, -8), hd=(4, 0, 4), fl=(0.07, -0.2, 0, 14, 0), fr=(-0.05, 0.3, 0.05, -12, 52), knee=0.35, hl=H("W", (0.12, -0.44, 0.27), pole=(0.8, 0.3, 0.2), up=(-0.6, 0.2, 0.6), fin=(-0.3, -0.8, -0.5)))
    pull = lambda y, z, e="io", **o: dict(k, hr=H("W", (-0.17, y, z), pole=(-0.8, 0.6, 0.4), up=(0.35, -0.9, -0.25), fin=(0.5, 0.1, -0.8)), ease=e, **o)  # noqa: E731
    work = Clip(4.8, [(0, pull(-0.32, 0.36)), (0.5, pull(-0.14, 0.42, "in", sp=(15, 0, -20))), (0.95, pull(-0.32, 0.34)), (1.45, pull(-0.12, 0.42, "in", sp=(15, 0, -20))), (1.95, pull(-0.32, 0.34)), (2.45, pull(-0.12, 0.44, "in", sp=(14, 0, -22))), (3.1, pull(-0.26, 0.4, hd=(-16, 6, 20), sp=(12, 0, 0))), (4.0, pull(-0.26, 0.4, hd=(-14, -6, 24), sp=(12, 0, 0)))], step=3, breath=0.6)
    up = H("C", (-0.2, -0.2, v.sz + 0.42), pole=(-1, 0.1, -0.3), up=(-0.15, 0.1, 1), fin=(0.2, -0.9, 0.4))
    lo = H("C", (-0.24, -0.27, v.sz + 0.2), pole=(-1, 0.1, -0.5), up=(-0.1, -0.5, 1), fin=(0.2, -0.9, 0.1))
    cj = dict(a, hr=up, hl=H("C", (0.3, -0.12, v.sz + 0.1), pole=(0.9, 0.3, -0.6), up=(-0.3, 0.6, 0.7), fin=(0, -0.2, 1)), sp=(-8, 0, 0), hd=(-12, 0, 0), hip=(0, 0, 0.004))
    dn = dict(cj, hr=lo, hip=(0, 0, -0.06), sp=(0, 0, 0), hd=(-4, 0, 0))
    cheer = Clip(1.2, [(0, dn), (0.24, dict(cj, ease="out", hipr=(0, 6, 0))), (0.6, dn), (0.84, dict(cj, ease="out", hipr=(0, -6, 0)))], step=2, breath=0)
    say = Clip(3.0, [(0, a), (0.35, dict(a, hr=H("C", (-0.27, -0.33, v.sz - 0.06), pole=(-0.8, 0.3, -0.9), up=(-0.1, -0.75, 0.75), fin=(0.3, -0.6, -0.6)), hd=(2, 0, 0), sp=(3, -4, 8))), (0.7, dict(a, hr=H("C", (-0.27, -0.38, v.sz - 0.1), pole=(-0.8, 0.3, -0.9), up=(-0.1, -0.95, 0.4), fin=(0.3, -0.4, -0.8)), hd=(5, 0, 0), sp=(5, -4, 10))), (1.1, dict(a, hr=H("C", (-0.27, -0.33, v.sz - 0.04), pole=(-0.8, 0.3, -0.9), up=(-0.1, -0.7, 0.8), fin=(0.3, -0.6, -0.6)), hd=(-3, 8, 4), sp=(2, -4, 6))), (2.2, a)], loop=False, step=2)
    return dict(Idle=idle, Work=work, Brace=brace(hr=rest), Cheer=cheer, Interact=say)


def brace(hr=None, hl=None, low=0.13, wide=0.06):
    """Everyone aboard: feet apart, knees soft, weight low, an arm out for balance. Each keeps hold of their own thing."""
    v = lv()
    out = H("C", (v.sh + 0.26, -0.14, v.s2 - 0.08), pole=(0.5, 1, -0.4), up=(0.1, -0.7, 0.5), fin=(0.8, -0.5, -0.2))
    p = dict(hip=(0, 0.03, -low), hipr=(10, 0, 0), sp=(12, 0, 0), hd=(-14, 0, 0), fl=(0.07 + wide, -0.07, 0, 18, 0), fr=(-0.07 - wide, 0.07, 0, -26, 0), knee=0.45, hl=hl or out, hr=hr or mirror(out))
    return Clip(2.4, [(0, dict(p, hipr=(10, 3, 0), sp=(12, -6, 3))), (0.7, dict(p, hip=(0.03, 0.03, -low - 0.03), hipr=(12, -3, 0), sp=(12, 7, -3))), (1.5, dict(p, hip=(-0.03, 0.03, -low - 0.012), hipr=(9, 3, 0), sp=(14, -7, 5)))], step=3, breath=0.4)


JUNO = NS(BODY=dict(hip=0.93, torso=0.455, neck=0.075, head=0.295, clav=0.17, upper=0.28, fore=0.26, hand=0.115, stance=0.092, foot=0.27, hunch=0.03), wear=juno_wear, move=juno_move)


# =================================================================== Tomas Reyes, fisher
def tomas_wear():
    """A bent question mark in yellow oilskin. The sou'wester's long flap, the cord of trawl floats front and back, and a
    gaff taller than he is."""
    v = lv()
    skin, oil, oil2, wader, white = "#D3A07C", "#DDB446", "#B98F2E", "#4A544E", "#EDE7DA"
    y = v.ny
    torso([(v.hz - 0.04, 0.2, 0.17, 0.0), (v.hz + 0.1, 0.205, 0.172, -0.01), (v.s2, 0.218, 0.17, y * 0.42), (v.nz - 0.1, 0.225, 0.162, y * 0.74), (v.nz - 0.035, 0.165, 0.13, y * 0.9), (v.nz + 0.02, 0.1, 0.098, y)], oil)
    d = b.dangle("coat", "Hips", (0, 0.12, v.hz - 0.02), (0, 0.17, 0.4))
    hem = 0.4
    part(b.w_skirt(v.hz + 0.02, hem, d, leg=0.8, loose=0.5), shell([ring(hem, 0.3, 0.265, cy=0.01, n=22, sq=0.12, fold=(6, 0.055, 0.6)), ring(hem + 0.05, 0.292, 0.257, cy=0.008, n=22, sq=0.12, fold=(6, 0.05, 0.6)), ring((hem + v.hz) / 2, 0.258, 0.225, cy=0.004, n=22, sq=0.15, fold=(6, 0.028, 0.6)), ring(v.hz + 0.03, 0.212, 0.182, cy=0.0, n=22, sq=0.2)],
         oil, inside="#8F7230", thick=0.02, bands=[oil2, oil, oil]))
    # the storm flap down the front, brass toggles, a rope belt
    pts = [(0.03, -0.262, hem + 0.02), (0.03, -0.226, (hem + v.hz) / 2), (0.03, -0.185, v.hz + 0.02), (0.03, y * 0.42 - 0.178, v.s2), (0.03, y * 0.74 - 0.168, v.nz - 0.1)]
    part(lambda c: b.w_skirt(v.hz + 0.02, hem, None, leg=0.8)(c) if c.z < v.hz else b.w_torso(c), tube(pts, [0.03, 0.034, 0.032, 0.034, 0.03], oil2, n=6, flat=0.4, up=(0, 1, 0)))
    part("Hips", hoop(0.205, 0.019, (0, 0.0, v.hz + 0.035), ROPE, major=20, minor=6, flat=1.1), ball((-0.05, -0.19, v.hz + 0.03), 0.034, ROPE, seg=7, rings=5))
    part("Neck", b.put(wrap([(0, 0.13, 0.125, 0, 40), (0.05, 0.142, 0.136, 0, 46), (0.09, 0.132, 0.128, 0, 52)], oil, n=14, thick=0.022), (0, y, v.nz - 0.03)))
    neck(skin, 0.06)
    f = head(skin, w=1.0, jaw=0.95, brow=white, brow_h=0.04, frown=-0.12, nose=1.5, nose_w=1.35, eye=0.92, mouth_c=None, age=0.6, blush="#C4694C", ear=1.25)
    W, z = f["W"], f["z"]
    part("Head", loft([ring(z(-0.34), W * 0.22, W * 0.16, cy=f["y"] - W * 0.72, n=12), ring(z(-0.2), W * 0.6, W * 0.42, cy=f["y"] - W * 0.6, n=12), ring(z(-0.02), W * 0.88, W * 0.7, cy=f["y"] - W * 0.42, n=12, sq=0.2), ring(z(0.16), W * 1.02, W * 0.8, cy=f["y"] - W * 0.24, n=12, sq=0.2), ring(z(0.42), W * 1.05, W * 0.45, cy=f["y"] + W * 0.12, n=12, sq=0.2)], white),
         *[tube([(s * 0.004, f["fy"] - W * 0.16, z(0.3)), (s * W * 0.42, f["fy"] - W * 0.14, z(0.27)), (s * W * 0.85, f["fy"] + W * 0.1, z(0.17))], [0.024, 0.028, 0.012], "#F3EDE0", n=6) for s in (1, -1)])
    # the sou'wester
    top = z(0.74)
    wv = lambda a, r: -0.10 * ss(0.12, 0.3, r) * (0.5 + 0.5 * math.sin(a)) ** 1.6 + 0.035 * ss(0.12, 0.25, r) * max(0, -math.sin(a)) ** 2  # noqa: E731
    part("Head", rev([(0.118, -0.02), (0.2, -0.04), (0.255, -0.058), (0.262, -0.046), (0.2, -0.018), (0.136, 0.01), (0.134, 0.03), (0.128, 0.085), (0.095, 0.132), (0.03, 0.148)], oil, (0, f["y"] + 0.025, top), n=20, sx=0.98, sy=1.12, wave=wv, bands=["#8F7230", "#8F7230", oil2, oil, oil, oil2, oil, oil, oil]))
    # the float cord, over his left shoulder, front and back
    F = [(0.15, y - 0.02, v.nz + 0.008), (0.12, y * 0.85 - 0.165, v.nz - 0.075), (0.045, y * 0.55 - 0.205, v.s2 + 0.03), (-0.04, y * 0.25 - 0.21, v.s1 + 0.03), (-0.125, -0.175, v.hz + 0.12), (-0.195, -0.08, v.hz + 0.06)]
    K = [(0.12, y * 0.7 + 0.16, v.nz - 0.06), (0.05, y * 0.5 + 0.195, v.s2 + 0.05), (-0.03, y * 0.2 + 0.205, v.s1 + 0.05), (-0.115, 0.185, v.hz + 0.13), (-0.19, 0.09, v.hz + 0.06)]
    part(b.w_torso, tube(F, 0.01, "#6E6A58", n=5), tube([F[0]] + K, 0.01, "#6E6A58", n=5))
    for i, p in enumerate(F[1:5] + K[:4]):
        part("Spine2" if p[2] > v.s2 else "Spine1" if p[2] > v.s1 else "Spine", ball(p, 0.055, ORANGE if i % 4 != 2 else BLEACH, seg=9, rings=7))
    for s in ("Left", "Right"):
        arm(s, [(-0.12, 0.085, 0.1, oil), (0.08, 0.094, 0.1, oil), (0.5, 0.08, 0.084, oil), (0.95, 0.074, 0.08, oil), (1.2, 0.08, 0.084, oil), (1.72, 0.088, 0.09, oil2), (1.82, 0.086, 0.088, oil2), (1.825, 0.045, 0.05, skin), (2.02, 0.038, 0.044, skin)])
        hand(s, skin, 1.36, grip=s == "Right")
        leg(s, [(-0.05, 0.07, 0.075, wader), (0.4, 0.07, 0.074, wader), (1.0, 0.078, 0.08, wader), (1.4, 0.09, 0.096, wader, 0.008), (1.8, 0.082, 0.09, wader), (2.05, 0.07, 0.08, wader)])
        foot(s, wader, w=0.15, L=0.31, h=0.13, sole="#2B2A26")
    # the gaff stands on the deck: ash pole, a steel hook, a float so it floats
    p = b.fist_at("Right", 1.36)
    part("RightHand", tube([(p.x, p.y + GAFF, p.z), (p.x, p.y + 0.2, p.z), (p.x, p.y - 0.84, p.z)], [0.021, 0.025, 0.02], "#A07A4C", n=7), disc(0.03, 0.1, (p.x, p.y - 0.82, p.z), "#7E898C", axis="Y", n=8),
         tube([(p.x, p.y - 0.85, p.z), (p.x, p.y - 1.0, p.z), (p.x, p.y - 1.075, p.z + 0.06), (p.x, p.y - 1.03, p.z + 0.13), (p.x, p.y - 0.95, p.z + 0.125)], [0.018, 0.017, 0.016, 0.014, 0.004], "#A4AEB1", n=6), ball((p.x, p.y - 0.62, p.z + 0.055), 0.058, ORANGE, seg=9, rings=7), hoop(0.032, 0.01, (p.x, p.y - 0.62, p.z), ROPE, axis="Y", major=8, minor=4))


GAFF = 1.0


def tomas_move():
    v = lv()
    hold = H("W", (-0.37, -0.27, GAFF), pole=(-0.8, 0.7, -0.6), up=(0.03, 0.02, 1), fin=(0.45, -0.85, 0))
    line = H("C", (0.02, -0.33, v.s2 - 0.03), pole=(0.9, 0.35, -0.6), up=(-0.3, -0.3, 1), fin=(-1, -0.3, 0.1))
    tug = H("C", (0.07, -0.36, v.s2 + 0.07), pole=(0.9, 0.35, -0.4), up=(-0.3, -0.3, 1), fin=(-1, -0.2, 0.2))
    chin = H("D", (0.055, -0.225, J("Head").z - 0.03), pole=(0.8, 0.0, -1), up=(-0.4, -0.2, 0.9), fin=(-0.75, 0.5, 0.35))
    back = H("H", (0.11, 0.24, v.hz + 0.1), pole=(1, 0.5, 0.1), up=(0.2, -0.2, -1), fin=(-1, 0.1, 0.3))
    a = dict(hip=(-0.035, 0.0, -0.03), hipr=(0, 4, 5), sp=(4, -2, -8), hd=(-6, 0, 6), hr=hold, fl=(0.05, -0.05, 0, 24, 0), fr=(-0.02, 0.02, 0, -14, 0), hl=back, knee=0.4)
    c = dict(a, hip=(0.025, 0, -0.03), hipr=(0, -3, -2), sp=(6, 3, 2))
    idle = Clip(12, [(0, a), (1.8, dict(a, hd=(-10, 0, 22))), (3.2, dict(c, hl=line, hd=(10, 0, 0))), (3.7, dict(c, hl=tug, hd=(8, 3, -3))), (4.2, dict(c, hl=line, hd=(10, 0, 0))), (4.65, dict(c, hl=tug, hd=(6, 3, -4))), (5.4, dict(c, hl=line, hd=(4, 0, 2))), (6.6, dict(a, hl=chin, hd=(2, 3, 0))), (6.95, dict(a, hl=H("D", (0.05, -0.225, J("Head").z - 0.07), pole=(0.8, 0, -1), up=(-0.4, -0.2, 0.9), fin=(-0.75, 0.5, 0.35)), hd=(-1, 4, -4))), (7.3, dict(a, hl=chin, hd=(1, 3, -6))), (8.2, dict(a, hl=chin, hd=(-8, 0, -22))), (10, dict(a, hl=back, hd=(-9, 0, -18)))], sway=0.3, periods=3, lag=1.3)
    # hauling a handline over the side, hand over hand
    st = dict(hip=(0, 0.0, -0.06), hipr=(6, 0, 0), fl=(0.05, -0.12, 0, 14, 0), fr=(-0.05, 0.1, 0, -22, 0), knee=0.4)
    far = lambda s: H("C", (s * 0.06, -0.52, v.s1 - 0.1), pole=(s, 0.4, -0.4), up=(-s * 0.4, -0.1, 1), fin=(-s * 0.2, -1, -0.3))  # noqa: E731
    near = lambda s: H("C", (s * 0.13, -0.24, v.s2 + 0.03), pole=(s, 0.6, 0.0), up=(-s * 0.4, -0.1, 1), fin=(-s * 0.5, -0.9, 0))  # noqa: E731
    grip = dict(st, hr=hold)
    work = Clip(4.4, [(0, dict(grip, hl=far(1), sp=(18, 0, -14), hd=(4, 0, 6))), (0.7, dict(grip, hl=near(1), sp=(2, 0, 10), hd=(8, 0, -4), hip=(0, 0.05, -0.05))), (1.3, dict(grip, hl=far(1), sp=(18, 0, -14), hd=(4, 0, 6))), (2.0, dict(grip, hl=near(1), sp=(0, 0, 12), hd=(8, 0, -4), hip=(0, 0.06, -0.05))), (3.2, dict(grip, hl=near(1), sp=(2, 0, 6), hd=(-6, 0, 16)))], step=3, breath=0.7)
    up = H("C", (-0.33, -0.2, v.sz + 0.3), pole=(-1, 0.3, -0.6), up=(-0.12, -0.02, 1), fin=(0.4, -0.9, 0))
    dn_ = H("C", (-0.33, -0.24, v.sz + 0.1), pole=(-1, 0.3, -0.8), up=(-0.06, -0.06, 1), fin=(0.4, -0.9, 0))
    j = dict(a, hr=up, sp=(-8, 0, 0), hd=(-12, 0, 0), hip=(0, 0, -0.01), hl=H("C", (0.36, -0.14, v.sz + 0.02), pole=(0.6, 0.5, -0.9), up=(-0.2, 0.3, 1), fin=(0.6, -0.6, 0.5)))
    lo = dict(j, hr=dn_, sp=(2, 0, 0), hd=(-4, 0, 0), hip=(0, 0, -0.06), hl=H("C", (0.32, -0.2, v.sz - 0.14), pole=(0.6, 0.5, -0.9), up=(-0.2, 0.3, 1), fin=(0.6, -0.7, 0.2)))
    cheer = Clip(1.8, [(0, lo), (0.42, dict(j, ease="out")), (0.9, lo), (1.3, dict(j, ease="out"))], step=2, breath=0)
    say = Clip(3.6, [(0, a), (0.6, dict(a, hl=H("C", (0.3, -0.34, v.s2 + 0.02), pole=(0.6, 0.6, -0.9), up=(0.4, 0.1, 1), fin=(0.3, -0.9, 0.2)), hd=(-6, -5, -8), sp=(2, 2, -4))), (1.6, dict(a, hl=H("C", (0.42, -0.3, v.s2 + 0.09), pole=(0.6, 0.6, -0.9), up=(0.5, 0.3, 0.9), fin=(0.6, -0.8, 0.3)), hd=(-3, 6, 4), sp=(4, 4, 4))), (2.7, dict(a, hd=(2, 0, 0)))], loop=False, step=3)
    return dict(Idle=idle, Work=work, Brace=brace(hr=hold, low=0.08), Cheer=cheer, Interact=say)


TOMAS = NS(BODY=dict(hip=0.78, torso=0.5, neck=0.05, head=0.31, clav=0.21, upper=0.3, fore=0.28, hand=0.135, stance=0.125, foot=0.3, hunch=0.12, lean=0.045), wear=tomas_wear, move=tomas_move)


# =================================================================== Kai, lookout
def kai_wear():
    """A small orange tent with eyes. A life-raft canopy cut into a hooded cape, its reflective patches still on it, eleven
    marks inked down the back; rubber boots two sizes too big; the biggest binoculars in the Drift."""
    v = lv()
    skin, can, can2, under, boots, hair = "#C98F66", ORANGE, shade(ORANGE, 0.74), "#D8CDB4", "#5D93AC", "#2A2220"
    torso([(v.hz - 0.06, 0.13, 0.105), (v.hz + 0.06, 0.13, 0.1), (v.s2, 0.142, 0.105), (v.nz - 0.09, 0.15, 0.1), (v.nz - 0.03, 0.11, 0.085), (v.nz + 0.012, 0.062, 0.06)], under)
    part("Hips", loft([ring(v.hz - 0.12, 0.14, 0.115, n=14, sq=0.2), ring(v.hz + 0.02, 0.137, 0.11, n=14, sq=0.2)], "#6A6154"))
    neck(skin, 0.045)
    f = head(skin, w=1.0, jaw=0.86, cheek=1.02, brow=hair, brow_h=0.02, frown=-0.1, nose=0.75, nose_w=0.9, eye=1.25, mouth_c="#7A3B33")
    W, z = f["W"], f["z"]
    part("Head", b.hair(f, hair, [(0.3, -0.2), (0.5, 0.1), (0.66, 0.95), (0.82, 1.0), (0.94, 1.0), (1.0, 1)]),
         *[slab((W * 0.42, W * 0.2, W * 0.5), (x * W, f["fy"] + W * 0.05, z(0.68)), hair, bev=0.01, rot=(0.1, r_, 0)) for x, r_ in ((-0.55, 0.25), (-0.12, 0.1), (0.36, -0.2))])
    # the hood, peaked where the canopy's pole used to be
    hy = f["y"]
    part("Head", wrap([(z(-0.18), W * 1.35, W * 1.25, hy + 0.02, 62), (z(0.08), W * 1.42, W * 1.4, hy + 0.012, 54), (z(0.4), W * 1.42, W * 1.42, hy + 0.012, 47), (z(0.72), W * 1.3, W * 1.4, hy + 0.012, 40), (z(0.98), W * 0.98, W * 1.25, hy + 0.02, 34), (z(1.18), W * 0.55, W * 0.85, hy + 0.05, 20), (z(1.36), W * 0.13, W * 0.2, hy + 0.13, 0)], can, n=20, thick=0.022, inside=can2),
         b.bend(plate([(-0.055, -0.035), (0.055, -0.035), (0.05, 0.035), (-0.05, 0.035)], 0.008, (0, 0, 0), BLEACH), lambda c: Vector((c.x, hy + W * 1.42 + 0.018 - c.x * c.x * 3, z(0.5) + c.z))))
    # the cape
    d = b.dangle("cape", "Spine2", (0, 0.12, v.s2 + 0.05), (0, 0.24, v.hz - 0.24))
    hem = v.hz - 0.25
    rows = [(hem, 0.375, 0.335, 0.03, 34, (7, 0.05)), (hem + 0.045, 0.368, 0.328, 0.03, 33, (7, 0.046)), (v.hz, 0.315, 0.27, 0.02, 30, (7, 0.026)), (v.s2, 0.258, 0.205, 0.008, 26, (7, 0.008)), (v.nz - 0.06, 0.21, 0.158, 0.002, 22), (v.nz + 0.0, 0.142, 0.125, 0.0, 18), (v.nz + 0.045, 0.118, 0.112, 0.0, 24)]

    def wc(c):
        k = ss(v.s2 + 0.02, hem, c.z)
        bk = 0.35 + 0.65 * ss(-0.12, 0.12, c.y)
        t = b.w_torso(Vector((0, c.y, max(c.z, v.s1))))
        g = 0.88 * k * bk
        r = {n: w * (1 - g) for n, w in t.items()}
        r[d] = g
        return r
    part(wc, wrap(rows, can, n=26, thick=0.02, inside=can2, bands=[BLEACH, can, can, can, can, can]))
    # reflective tape and the tally of days
    T = [plate([(-0.085, -0.1), (0.085, -0.1), (0.075, 0.1), (-0.075, 0.1)], 0.01, (0, 0, 0), BLEACH)]
    for i in range(11):
        r_, c_ = divmod(i, 6)
        T.append(slab((0.009, 0.012, 0.06), (-0.055 + c_ * 0.022, 0.006, 0.04 - r_ * 0.085), "#33302C", bev=0.002, rot=(0, 0.08 * ((i * 7) % 3 - 1), 0)))
    for o in T:
        part(wc, put(o, (0, 0.264, v.s1 + 0.03), (-0.42, 0, 0)))
    for s in ("Left", "Right"):
        arm(s, [(-0.08, 0.05, 0.055, under), (0.1, 0.058, 0.058, under), (0.6, 0.052, 0.052, under), (1.0, 0.05, 0.05, under), (1.5, 0.054, 0.054, under), (1.7, 0.056, 0.056, can2), (1.8, 0.054, 0.054, can2), (1.81, 0.034, 0.036, skin), (2.02, 0.029, 0.033, skin)], n=8)
        hand(s, skin, 1.12, grip=True)
        leg(s, [(-0.1, 0.074, 0.088, "#6A6154"), (0.3, 0.083, 0.088, "#6A6154"), (0.62, 0.088, 0.092, "#6A6154"), (0.63, 0.05, 0.054, skin), (1.0, 0.044, 0.05, skin), (1.12, 0.046, 0.052, skin), (1.14, 0.082, 0.09, boots, 0.006), (1.2, 0.076, 0.084, boots, 0.006), (1.7, 0.068, 0.076, boots), (2.05, 0.066, 0.076, boots)])
        foot(s, boots, w=0.148, L=0.3, h=0.135, sole="#E3DAC4", toe=1.0)
    # the binoculars live in the right hand; the left comes up to meet them
    p = b.fist_at("Right", 1.12)
    G = "#363E42"
    for s in (0, 1):
        x = p.x - 0.005
        oy = p.y + 0.035 - s * 0.118
        part("RightHand", disc(0.05, 0.12, (x - 0.045, oy, p.z - 0.015), G, axis="X", n=11, r2=0.05), disc(0.034, 0.09, (x + 0.055, oy, p.z - 0.015), "#4B555A", axis="X", n=10), disc(0.052, 0.018, (x - 0.108, oy, p.z - 0.015), BLEACH, axis="X", n=11), disc(0.043, 0.006, (x - 0.119, oy, p.z - 0.015), "#9CC3CB", axis="X", n=11))
    part("RightHand", slab((0.07, 0.07, 0.045), (p.x - 0.01, p.y - 0.024, p.z - 0.01), G, bev=0.008))


def kai_move():
    v = lv()
    hz_ = J("Head").z
    # the glasses' barrels run along the fingers (bind -x); lenses out ahead of the eyes
    eyes = H("D", (-0.055, -0.2, hz_ + 0.125), pole=(-1, 0.2, -0.45), up=(1, 0, 0), fin=(0, -1, 0.02))
    eyesL = H("D", (0.115, -0.21, hz_ + 0.115), pole=(1, 0.2, -0.45), up=(-0.55, -0.1, 0.8), fin=(-0.35, -0.9, 0.2))
    chest = H("C", (-0.055, -0.26, v.s2 + 0.02), pole=(-1, 0.3, -0.5), up=(1, 0, 0.12), fin=(0.05, -0.9, -0.25))
    chestL = H("C", (0.115, -0.25, v.s2 + 0.012), pole=(1, 0.3, -0.5), up=(-0.55, -0.1, 0.8), fin=(-0.35, -0.9, 0.0))
    a = dict(hip=(0.012, 0, -0.03), hipr=(2, -2, 0), sp=(4, 2, 0), hd=(-2, 0, 0), hr=chest, hl=chestL, fl=(0.02, 0.0, 0, 4, 0), fr=(-0.02, 0.0, 0, 6, 0), knee=0.0)
    look = dict(a, hr=eyes, hl=eyesL, sp=(-3, 0, 0), hd=(-3, 0, 0), hip=(0, 0, -0.008))
    q = lambda yaw, **k: dict(look, sp=(-3, 0, yaw * 0.6), hd=(-3, 0, yaw * 0.4), hipr=(0, 0, yaw * 0.25), **k)  # noqa: E731
    idle = Clip(9, [(0, a), (0.55, dict(a, hd=(-3, 0, 34))), (1.3, dict(a, hd=(-3, 0, 34))), (1.6, dict(a, hd=(-4, 4, -26))), (2.5, dict(a, hd=(-4, 4, -26), hip=(-0.02, 0, -0.03))), (3.1, q(-30)), (4.0, q(-30)), (4.7, q(0)), (5.3, q(2)), (5.9, q(34)), (6.9, dict(q(34), hip=(0, -0.03, 0.0), sp=(6, 0, 20))), (7.6, dict(a, hd=(5, 0, 10))), (8.2, dict(a, hd=(-2, -6, 6)))], step=3, periods=4, lag=0.7)
    # on tiptoe, sweeping
    tip = lambda yaw: dict(q(yaw), hip=(0, -0.045, 0.045), fl=(0.0, 0.05, 0.055, 4, 34), fr=(0.0, 0.05, 0.055, -4, 34))  # noqa: E731
    work = Clip(6, [(0, q(-10)), (0.6, tip(-28)), (1.6, tip(-28)), (3.0, tip(26)), (4.0, tip(30)), (4.7, q(24))], step=3, lag=0.7)
    pt = H("C", (0.36, -0.42, v.sz + 0.06), pole=(0.6, 0.6, -0.8), up=(-0.2, 0.2, 1), fin=(0.6, -0.8, 0.1))
    up = lambda s, z: H("C", (s * 0.2, -0.1, v.sz + z), pole=(s, 0.1, -0.2), up=(-s * 0.4, 0.3, 0.4), fin=(0, 0, 1))  # noqa: E731
    hop = dict(a, hr=up(-1, 0.4), hl=up(1, 0.4), hip=(0, 0, 0.09), fl=(0.0, 0.03, 0.09, 4, 26), fr=(0.0, 0.03, 0.09, -4, 26), sp=(-6, 0, 0), hd=(-10, 0, 0))
    sq = dict(a, hr=up(-1, 0.2), hl=up(1, 0.2), hip=(0, 0.02, -0.12), sp=(10, 0, 0), hd=(-8, 0, 0), knee=0.2)
    cheer = Clip(1.0, [(0, sq), (0.26, dict(hop, ease="out")), (0.5, sq), (0.76, dict(hop, ease="out"))], step=2, breath=0)
    say = Clip(2.6, [(0, a), (0.25, dict(a, hl=pt, hd=(-2, 0, 24), sp=(4, 0, 10), hip=(0, -0.03, -0.05))), (0.45, dict(a, hl=H("C", (0.38, -0.46, v.sz + 0.1), pole=(0.6, 0.6, -0.8), up=(-0.2, 0.2, 1), fin=(0.6, -0.8, 0.14)), hd=(-3, 0, 22), sp=(6, 0, 12), hip=(0, -0.04, -0.05))), (1.3, dict(a, hl=pt, hd=(0, 0, -20), sp=(3, 0, 6))), (2.0, a)], loop=False, step=2, lag=0.6)
    return dict(Idle=idle, Work=work, Brace=brace(hr=chest, low=0.13), Cheer=cheer, Interact=say)


KAI = NS(BODY=dict(hip=0.735, torso=0.415, neck=0.055, head=0.305, clav=0.15, upper=0.235, fore=0.225, hand=0.105, stance=0.085, foot=0.29, hunch=0.01), wear=kai_wear, move=kai_move)


# =================================================================== Mara Okonkwo, navigator
def mara_wear():
    """The tallest on deck and she knows it. A white rig hard hat, a long coat of laminated charts belted at the waist, a
    quiver of rolled charts fanned over one shoulder, and a board she marks as she looks."""
    v = lv()
    skin, coat, coat2, chart, hair, trou = "#5E3D2D", "#8DB7C6", "#6993A6", "#EFE7D2", "#221A19", "#5B544A"
    torso([(v.hz - 0.02, 0.158, 0.125), (v.hz + 0.09, 0.128, 0.104), (v.s1 + 0.03, 0.13, 0.106), (v.s2 + 0.02, 0.165, 0.128, -0.006), (v.nz - 0.1, 0.182, 0.124), (v.nz - 0.04, 0.135, 0.1), (v.nz + 0.015, 0.075, 0.074)], coat)
    hem = 0.33
    d = b.dangle("coat", "Hips", (0, 0.1, v.hz), (0, 0.2, hem))
    rows = [(hem, 0.335, 0.32, 0.03, 13, (8, 0.05)), (hem + 0.06, 0.322, 0.305, 0.028, 12, (8, 0.045)), (0.62, 0.252, 0.235, 0.015, 9, (8, 0.028)), (v.hz - 0.04, 0.176, 0.148, 0.004, 5, (8, 0.008)), (v.hz + 0.09, 0.133, 0.109, 0.0, 3)]
    part(b.w_skirt(v.hz + 0.05, hem, d, leg=0.85, loose=0.5), wrap(rows, coat, n=30, thick=0.018, inside=coat2, bands=[chart, coat, coat, coat]))
    # chart panels let into the skirts: coastline, soundings, a course line in red
    for ry_, w_, h_ in ((0.0, 0.2, 0.29), (-0.95, 0.15, 0.26), (0.95, 0.15, 0.26)):
        x, y, zc = -math.sin(ry_) * 0.262, 0.018 + math.cos(ry_) * 0.25, 0.56
        P = [plate([(-w_ / 2, -h_ / 2), (w_ / 2, -h_ / 2), (w_ * 0.42, h_ / 2), (-w_ * 0.42, h_ / 2)], 0.008, (0, 0, 0), chart), plate([(-w_ * 0.4, h_ * 0.1), (-w_ * 0.05, h_ * 0.2), (w_ * 0.1, h_ * 0.42), (-w_ * 0.36, h_ * 0.42)], 0.016, (0, 0.002, 0), "#C9A66E"),
             tube([(-w_ * 0.38, 0.009, -h_ * 0.4), (-w_ * 0.1, 0.009, -h_ * 0.12), (w_ * 0.12, 0.009, -h_ * 0.2), (w_ * 0.36, 0.009, h_ * 0.12)], 0.006, RED, n=4)]
        for o in P:
            part(b.w_skirt(v.hz + 0.05, hem, d, leg=0.85, loose=0.5), put(o, (x, y, zc), (0.29, 0, ry_)))
    part("Spine", hoop(0.132, 0.022, (0, 0, v.hz + 0.09), LEATHER, major=20, minor=6, flat=1.4), slab((0.055, 0.03, 0.05), (0, -0.148, v.hz + 0.09), "#C9A14A", bev=0.008))
    part("Hips", slab((0.07, 0.06, 0.085), (0.155, 0.02, v.hz + 0.03), LEATHER, bev=0.012))
    part("Neck", put(wrap([(0, 0.1, 0.1, 0, 30), (0.055, 0.115, 0.112, 0, 40), (0.115, 0.128, 0.122, 0.008, 56)], coat, n=14, thick=0.016, inside=chart), (0, v.ny, v.nz - 0.03)))
    neck(skin, 0.048)
    f = head(skin, w=0.92, jaw=0.88, cheek=1.02, brow="#1C1414", brow_h=0.018, frown=-0.1, nose=0.95, nose_w=1.15, eye=1.05, lids=0.5, mouth_c="#8E3F38", ear=0.9)
    W, z = f["W"], f["z"]
    part("Head", b.hair(f, hair, [(0.2, -0.3), (0.42, -0.1), (0.6, 0.3), (0.74, 0.9), (0.86, 0.9)]))
    for s in (1, -1):
        part("Head", hoop(0.02, 0.006, (s * W * 1.1, f["y"] + 0.012, z(0.3)), "#C9A14A", axis="X", major=9, minor=4))
    # one long plait, brass at the end
    dp = b.dangle("plait", "Head", (0, f["y"] + W * 1.1, z(0.3)), (0, f["y"] + W * 1.35, z(0.3) - 0.42))
    pz = z(0.36)
    part(b.w_hang("Head", dp, pz, pz - 0.13), *[ball((0, f["y"] + W * (1.05 + 0.32 * ss(0, 5, i)), pz - 0.05 * i), 0.034 - 0.0018 * i, hair, scale=(1.05, 0.9, 0.95), seg=7, rings=5) for i in range(9)], disc(0.02, 0.045, (0, f["y"] + W * 1.38, pz - 0.455), "#C9A14A", n=7))
    # the hard hat: white, scuffed, a blue rig stripe, a lamp
    hy = f["y"] + 0.006
    t = z(0.7)
    part("Head", rev([(0.118, 0.0), (0.152, -0.004), (0.156, 0.008), (0.134, 0.02), (0.133, 0.06), (0.118, 0.108), (0.08, 0.142), (0.03, 0.153)], "#F2EDE0", (0, hy, t), n=20, sy=1.12, wave=lambda a, r_: -0.012 * max(0, -math.sin(a)) * ss(0.13, 0.15, r_), bands=["#BFB9A9", "#D8D2C2", "#F2EDE0", BLUE, "#F2EDE0", "#F2EDE0", "#F2EDE0"]),
         put(rev([(0.098, 0), (0.14, -0.006), (0.143, 0.004), (0.1, 0.016)], "#F2EDE0", (0, 0, 0), n=14, sx=0.86, sy=1.0), (0, hy - 0.078, t - 0.002), (0.16, 0, 0)),
         slab((0.03, 0.25, 0.02), (0, hy + 0.005, t + 0.142), "#D8D2C2", bev=0.008), disc(0.032, 0.035, (0, hy - 0.152, t + 0.06), "#59656A", axis="Y", n=10), disc(0.024, 0.04, (0, hy - 0.157, t + 0.06), "#F4E9B8", axis="Y", n=10))
    # the quiver: five rolls fanned over her right shoulder, orange end caps
    part("Spine2", tube([(-0.09, 0.15, v.s1 + 0.05), (-0.03, 0.165, v.s2 + 0.04), (0.02, 0.165, v.nz - 0.06)], [0.066, 0.076, 0.082], LEATHER, n=10, flat=0.72, up=(0, 1, 0)))
    for i, (dx, L, c) in enumerate(((-0.02, 0.36, chart), (0.075, 0.4, BLUE), (0.165, 0.35, chart), (0.265, 0.29, "#D8C89E"), (0.03, 0.46, "#D8C89E"))):
        p0 = Vector((-0.005 + dx * 0.1, 0.165 + 0.012 * (i % 2) - 0.02 * (i == 4), v.nz - 0.1))
        p1 = p0 + Vector((dx + 0.06, 0.02, 1)).normalized() * L
        cap = ORANGE if i in (1, 3) else RED if i == 4 else "#59656A"
        q = p0.lerp(p1, 0.88)
        part("Spine2", tube([p0, q], 0.03, c, n=8), tube([q, p1], 0.0345, cap, n=8))
    part("Spine2", tube([(-0.12, 0.13, v.s1 + 0.09), (-0.14, 0.0, v.s2 + 0.0), (-0.05, -0.13, v.s2 + 0.05), (0.07, -0.11, v.nz - 0.06), (0.095, 0.0, v.nz + 0.012), (0.06, 0.13, v.nz - 0.05)], 0.02, LEATHER, n=5, flat=0.35))
    for s in ("Left", "Right"):
        arm(s, [(-0.1, 0.062, 0.076, coat), (0.05, 0.075, 0.08, coat), (0.4, 0.062, 0.066, coat), (0.95, 0.052, 0.056, coat), (1.3, 0.055, 0.058, coat), (1.68, 0.06, 0.062, chart), (1.85, 0.06, 0.062, chart), (1.86, 0.03, 0.034, skin), (2.02, 0.028, 0.032, skin)])
        hand(s, skin, 1.08, grip=s == "Right")
        leg(s, [(-0.05, 0.062, 0.068, trou), (0.5, 0.058, 0.06, trou), (1.0, 0.056, 0.06, trou), (1.25, 0.062, 0.07, "#7A4A33", 0.008), (1.6, 0.056, 0.062, "#7A4A33", 0.004), (2.05, 0.054, 0.064, "#7A4A33")])
        foot(s, "#7A4A33", w=0.115, L=0.265, h=0.125, toe=0.75)
    # the board on her left forearm: a chart, clipped, with a course on it; a red grease pencil in the other hand
    fa, ha = J("LeftForeArm"), J("LeftHand")
    B = [slab((0.33, 0.235, 0.016), (0, 0, 0), "#8A6844", bev=0.005), slab((0.295, 0.2, 0.012), (0.004, 0, 0.01), chart, bev=0.002), slab((0.03, 0.09, 0.016), (0.15, 0, 0.014), STEEL, bev=0.005), plate([(-0.12, -0.08), (-0.03, -0.055), (0.0, 0.02), (-0.06, 0.08), (-0.13, 0.08)], 0.006, (0, 0, 0.018), "#C9A66E", axis="Z"),
         tube([(-0.05, -0.08, 0.02), (0.03, -0.03, 0.02), (0.06, 0.05, 0.02), (0.12, 0.075, 0.02)], 0.005, RED, n=4)]
    c0 = fa.lerp(ha, 0.92) + Vector((0.02, 0.0, 0.052))
    part("LeftHand", *[put(o, c0) for o in B])
    p = b.fist_at("Right", 1.08)
    part("RightHand", tube([(p.x, p.y + 0.02, p.z), (p.x - 0.01, p.y - 0.13, p.z + 0.01)], 0.011, RED, n=6), tube([(p.x - 0.01, p.y - 0.13, p.z + 0.01), (p.x - 0.012, p.y - 0.155, p.z + 0.012)], [0.01, 0.002], "#2B1E1C", n=6))


def mara_move():
    v = lv()
    # the board lies along her forearm across the waist, face up
    bd = H("C", (-0.02, -0.295, v.s1 + 0.06), pole=(1, 0.55, -0.25), up=(0.35, -0.55, -0.72), fin=(-0.92, -0.32, 0.05))
    bdu = H("C", (-0.02, -0.31, v.s2 + 0.0), pole=(1, 0.5, -0.45), up=(0.35, -0.5, -0.78), fin=(-0.92, -0.3, 0.1))
    mark = H("L", (J("LeftHand").x - 0.05, J("LeftHand").y + 0.1, J("LeftHand").z + 0.135), pole=None, up=None, fin=None)
    pen = H("C", (-0.075, -0.35, v.s2 + 0.035), pole=(-1, 0.4, -0.55), up=(0.3, -0.35, -0.9), fin=(0.75, -0.55, -0.1))
    pen2 = H("C", (-0.035, -0.375, v.s2 + 0.03), pole=(-1, 0.4, -0.55), up=(0.35, -0.3, -0.9), fin=(0.75, -0.55, -0.1))
    side = H("C", (-v.sh - 0.075, -0.03, v.hz - 0.035), pole=(-0.5, 1, 0), up=(0.2, -1, 0), fin=(-0.02, -0.12, -1))
    aim = H("D", (-0.03, -0.42, J("Head").z + 0.13), pole=(-0.8, 0.2, -0.8), up=(0, 0.15, 1), fin=(0.25, -0.95, 0))
    a = dict(hip=(-0.03, 0, -0.012), hipr=(0, 5, 6), sp=(-4, -6, -4), hd=(-5, 2, -4), hl=bd, hr=side, fl=(0.035, -0.07, 0, 18, 0), fr=(0.0, 0.0, 0, -6, 0))
    c = dict(a, hip=(0.0, 0, -0.012), hipr=(0, 1, 0), sp=(3, 0, 0), hl=bdu, hd=(19, 0, 2))
    idle = Clip(11, [(0, a), (1.4, dict(a, hd=(-7, 0, 24))), (2.8, dict(a, hd=(-7, 0, 22), hr=aim)), (3.9, dict(a, hd=(-7, -5, 20), hr=aim)), (4.9, dict(c, hr=pen)), (5.25, dict(c, hr=pen2)), (5.55, dict(c, hr=pen)), (5.95, dict(c, hr=pen2)), (6.4, dict(c, hr=pen)), (7.4, dict(c, hr=side, hd=(16, 0, -4))), (8.6, dict(a, hd=(-8, 0, -20))), (9.9, dict(a, hd=(-8, 0, -18)))], sway=0.25, periods=3)
    work = Clip(6, [(0, dict(c, hr=pen)), (0.35, dict(c, hr=pen2)), (0.7, dict(c, hr=pen)), (1.1, dict(c, hr=pen2, hd=(21, 0, 5))), (1.9, dict(a, hr=aim, hd=(-7, -5, 14))), (3.4, dict(a, hr=aim, hd=(-7, -5, -12), sp=(-4, -6, -12))), (4.4, dict(c, hr=pen)), (4.8, dict(c, hr=pen2)), (5.2, dict(c, hr=pen))], step=3)
    j = dict(a, hr=H("C", (-0.2, -0.12, v.sz + 0.44), pole=(-1, 0.1, -0.2), up=(0.2, 0.2, 1), fin=(0.1, -0.2, 1)), sp=(-8, 3, 0), hd=(-12, 0, -6))
    cheer = Clip(1.8, [(0, dict(j, hr=H("C", (-0.24, -0.18, v.sz + 0.24), pole=(-1, 0.1, -0.4), up=(0.2, 0.2, 1), fin=(0.1, -0.4, 1)), hip=(-0.02, 0, -0.045))), (0.4, dict(j, ease="out")), (0.9, dict(j, hr=H("C", (-0.24, -0.18, v.sz + 0.24), pole=(-1, 0.1, -0.4), up=(0.2, 0.2, 1), fin=(0.1, -0.4, 1)), hip=(-0.02, 0, -0.045))), (1.3, dict(j, ease="out"))], step=2, breath=0)
    say = Clip(3.2, [(0, a), (0.45, dict(a, hr=H("C", (-0.26, -0.36, v.sz - 0.04), pole=(-0.7, 0.5, -0.9), up=(0.1, -0.35, 0.9), fin=(0.1, -0.9, 0.3)), hd=(-8, 0, 10), sp=(0, -3, 10))), (0.8, dict(a, hr=H("C", (-0.23, -0.43, v.sz + 0.0), pole=(-0.7, 0.5, -0.9), up=(0.1, -0.2, 1), fin=(0.15, -0.95, 0.15)), hd=(-4, 0, 12), sp=(3, -3, 14))), (1.9, dict(a, hr=H("C", (-0.23, -0.43, v.sz - 0.03), pole=(-0.7, 0.5, -0.9), up=(0.1, -0.2, 1), fin=(0.15, -0.95, 0.1)), hd=(-8, 5, 12), sp=(1, -3, 12))), (2.7, a)], loop=False, step=3)
    return dict(Idle=idle, Work=work, Brace=brace(hl=bd, low=0.1), Cheer=cheer, Interact=say)


MARA = NS(BODY=dict(hip=0.96, torso=0.475, neck=0.09, head=0.295, clav=0.178, upper=0.285, fore=0.265, hand=0.115, stance=0.08, foot=0.265, hunch=-0.005, lean=-0.008), wear=mara_wear, move=mara_move)


# =================================================================== Bram Steele, salvager
def bram_wear():
    """The biggest man in the Drift, and the gentlest. An old diving dress with its copper corselet still bolted on, two
    fire extinguishers for air, hands like shovels, and a blue china cup he brought up whole."""
    v = lv()
    skin, suit, suit2, cop, cop2, glove = "#DDA67E", "#B0714A", "#8C5536", "#D08A4A", "#A5673A", "#5B4A3C"
    torso([(v.hz - 0.1, 0.24, 0.2), (v.hz + 0.02, 0.262, 0.222, -0.01), (v.s1, 0.286, 0.245, -0.022), (v.s2, 0.312, 0.24, -0.028), (v.nz - 0.13, 0.335, 0.215, -0.03), (v.nz - 0.05, 0.27, 0.175, -0.03), (v.nz + 0.02, 0.14, 0.13, v.ny)], suit, n=20)
    part(b.w_torso, loft([ring(v.hz + 0.035, 0.272, 0.231, cy=-0.012, n=20, sq=0.2), ring(v.hz + 0.1, 0.281, 0.24, cy=-0.016, n=20, sq=0.2)], "#4A3B30"), slab((0.1, 0.04, 0.085), (0, -0.262, v.hz + 0.066), STEEL))
    # lead weights on the belt
    for x, y, a in ((0.17, -0.205, -0.6), (-0.17, -0.205, 0.6), (0.26, -0.02, -1.5), (-0.26, -0.02, 1.5)):
        part("Hips", slab((0.09, 0.05, 0.12), (x, y, v.hz + 0.045), "#8B9698", bev=0.014, rot=(0, 0, -a)))
    # the corselet: a copper yoke with its bolts
    cy = v.ny * 0.92
    part("Spine2", rev([(0.262, -0.105), (0.3, -0.1), (0.292, -0.075), (0.22, 0.0), (0.172, 0.045), (0.168, 0.085), (0.188, 0.094), (0.186, 0.118), (0.15, 0.118), (0.145, 0.05)], cop, (0, cy, v.nz - 0.04), n=22, sx=1.06, sy=0.9, bands=[cop2, cop2, cop, cop, cop2, cop, cop, cop, "#59402C"], rot=(0.1, 0, 0)))
    for i in range(10):
        a = TAU_ * (i + 0.5) / 10
        part("Spine2", ball((0.268 * 1.06 * math.cos(a), cy + 0.268 * 0.9 * math.sin(a), v.nz - 0.105 - 0.02 * -math.sin(a) * -1), 0.022, "#E8C48A", seg=6, rings=5))
    neck(skin, 0.085)
    f = head(skin, w=1.12, jaw=1.2, cheek=1.02, brow="#3B332F", brow_h=0.036, frown=-0.16, nose=1.15, nose_w=1.5, eye=0.95, mouth_c=None, blush="#C46B50", ear=1.35)
    W, z = f["W"], f["z"]
    BD = "#443A35"
    part("Head", loft([ring(z(-0.2), W * 0.45, W * 0.35, cy=f["y"] - W * 0.6, n=14), ring(z(-0.08), W * 0.92, W * 0.72, cy=f["y"] - W * 0.4, n=14, sq=0.25), ring(z(0.1), W * 1.08, W * 0.88, cy=f["y"] - W * 0.22, n=14, sq=0.25), ring(z(0.25), W * 1.06, W * 0.84, cy=f["y"] - W * 0.16, n=14, sq=0.2), ring(z(0.44), W * 1.04, W * 0.4, cy=f["y"] + W * 0.15, n=14)], BD),
         slab((W * 1.15, W * 0.34, W * 0.24), (0, f["fy"] - W * 0.08, z(0.285)), shade(BD, 1.3), bev=0.014), slab((W * 0.36, 0.02, 0.013), (0, f["fy"] - W * 0.04, z(0.19)), "#7A3B33", bev=0.003), slab((W * 0.24, W * 0.1, W * 0.62), (W * 0.18, f["fy"] - W * 0.02, z(0.02)), "#B7AFA6", bev=0.01))
    # dive goggles shoved up on a bald head
    gz = z(0.82)
    part("Head", hoop(W * 1.0, 0.014, (0, f["y"] + 0.01, gz), "#33302C", major=18, minor=5, flat=1.7, rot=(0.12, 0, 0)))
    for s in (1, -1):
        part("Head", disc(0.042, 0.05, (s * 0.05, f["y"] - W * 0.98, gz + 0.008), cop, axis="Y", n=12), disc(0.032, 0.056, (s * 0.05, f["y"] - W * 1.0, gz + 0.008), "#9CC3CB", axis="Y", n=12))
    # air: two fire extinguishers, nozzles up, in a rope cradle
    for s in (1, -1):
        x, y, z0 = s * 0.098, 0.285, v.s1 - 0.01
        part("Spine2", rev([(0.05, 0), (0.082, 0.02), (0.084, 0.05), (0.084, 0.31), (0.07, 0.355), (0.034, 0.38), (0.03, 0.41)], RED, (x, y, z0), n=12, bands=[shade(RED, 0.7), RED, RED, RED, RED, "#33302C"]), slab((0.05, 0.08, 0.035), (x, y - 0.0, z0 + 0.43), "#33302C", bev=0.008), loft([ring(z0 + 0.15, 0.0865, 0.0865, cx=x, cy=y, n=12), ring(z0 + 0.24, 0.0865, 0.0865, cx=x, cy=y, n=12)], BLEACH))
    part("Spine2", slab((0.36, 0.045, 0.04), (0, 0.352, v.s1 + 0.07), ROPE, bev=0.012), slab((0.36, 0.045, 0.04), (0, 0.352, v.s2 + 0.15), ROPE, bev=0.012))
    part("Spine2", tube([(0.098, 0.285, v.s1 + 0.43), (0.19, 0.24, v.nz + 0.1), (0.235, 0.1, v.nz + 0.115), (0.235, -0.09, v.nz + 0.02), (0.18, -0.24, v.nz - 0.12), (0.1, -0.265, v.s2 + 0.04)], 0.022, "#3A3835", n=7), disc(0.045, 0.04, (0.1, -0.285, v.s2 + 0.03), cop, axis="Y", n=10))
    # a grapnel on a chain from the belt
    d = b.dangle("grapnel", "Hips", (-0.22, 0.17, v.hz + 0.03), (-0.24, 0.21, v.hz - 0.34))
    w = b.w_hang("Hips", d, v.hz + 0.03, v.hz - 0.06)
    gx, gy = -0.235, 0.215
    part(w, tube([(-0.215, 0.18, v.hz + 0.05), (gx, gy, v.hz - 0.03), (gx, gy, v.hz - 0.16)], 0.014, "#8B9698", n=5), hoop(0.026, 0.009, (gx, gy, v.hz - 0.175), "#8B9698", axis="X", major=8, minor=4), tube([(gx, gy, v.hz - 0.19), (gx, gy, v.hz - 0.34)], 0.017, "#59656A", n=6))
    for i in range(4):
        a = TAU_ * i / 4 + 0.4
        c, s_ = math.cos(a), math.sin(a)
        part(w, tube([(gx, gy, v.hz - 0.335), (gx + c * 0.05, gy + s_ * 0.05, v.hz - 0.35), (gx + c * 0.092, gy + s_ * 0.092, v.hz - 0.31), (gx + c * 0.098, gy + s_ * 0.098, v.hz - 0.265)], [0.014, 0.014, 0.012, 0.003], "#59656A", n=5))
    for s in ("Left", "Right"):
        arm(s, [(-0.14, 0.12, 0.13, suit), (0.05, 0.138, 0.138, suit), (0.4, 0.122, 0.122, suit), (0.85, 0.1, 0.104, suit), (1.05, 0.098, 0.102, suit), (1.35, 0.108, 0.11, suit), (1.66, 0.094, 0.098, cop), (1.74, 0.1, 0.104, cop), (1.82, 0.094, 0.098, glove), (2.04, 0.062, 0.072, glove)], n=12)
        hand(s, glove, 1.62)
        leg(s, [(-0.08, 0.13, 0.15, suit), (0.2, 0.142, 0.15, suit), (0.7, 0.122, 0.128, suit), (0.82, 0.13, 0.134, suit2), (1.12, 0.128, 0.132, suit2), (1.22, 0.112, 0.12, suit), (1.6, 0.112, 0.12, suit), (1.78, 0.104, 0.112, "#8B9698"), (1.9, 0.104, 0.112, "#5B4A3C"), (2.08, 0.095, 0.105, "#5B4A3C")], n=12)
        foot(s, "#5B4A3C", w=0.19, L=0.34, h=0.15, cap="#8B9698", toe=1.0)
    # the cup
    h = J("LeftHand")
    q = h + Vector((0.115, -0.02, -0.075))
    part("LeftHand", put(rev([(0.022, 0.0), (0.03, 0.004), (0.043, 0.03), (0.05, 0.066), (0.044, 0.066), (0.036, 0.03), (0.012, 0.012)], "#F1EEE4", (0, 0, 0), n=12, bands=["#F1EEE4", "#F1EEE4", BLUE, "#F1EEE4", "#D8D2C2", "#D8D2C2"]), q, (math.pi, 0, 0)), hoop(0.02, 0.006, (q.x + 0.055, q.y, q.z - 0.034), "#F1EEE4", axis="Y", major=8, minor=4))


TAU_ = math.tau


def bram_move():
    v = lv()
    cup = H("C", (0.08, -0.46, v.s2 - 0.06), pole=(1, 0.35, -0.5), up=(0.85, -0.35, 0.05), fin=(-0.35, -0.9, 0.0))
    cupn = H("C", (0.07, -0.42, v.s2 + 0.03), pole=(1, 0.35, -0.5), up=(0.85, -0.35, 0.05), fin=(-0.35, -0.9, 0.0))
    over = H("C", (-0.06, -0.43, v.s2 + 0.06), pole=(-1, 0.4, -0.3), up=(-0.4, -0.55, 0.5), fin=(0.8, -0.35, -0.45))
    over2 = H("C", (-0.035, -0.47, v.s2 + 0.045), pole=(-1, 0.4, -0.3), up=(-0.4, -0.55, 0.5), fin=(0.8, -0.35, -0.5))
    ape = H("C", (-v.sh - 0.165, -0.09, v.hz - 0.03), pole=(-0.7, 1, 0), up=(0.45, -0.9, 0), fin=(-0.04, -0.12, -1))
    nape = H("D", (-0.1, 0.13, J("Head").z + 0.05), pole=(-1, -0.3, 0.45), up=(0.0, 0.2, -1), fin=(0.95, 0.3, 0.1))
    a = dict(hip=(-0.03, 0, -0.03), hipr=(0, 3.5, 3), sp=(3, -5, -2), hd=(4, 0, 4), hr=ape, hl=cup, fl=(0.03, -0.03, 0, 20, 0), fr=(-0.03, 0.02, 0, -20, 0), knee=0.4)
    c = dict(a, hip=(0.03, 0, -0.03), hipr=(0, -3.5, -2), sp=(5, 5, 2))
    idle = Clip(12, [(0, a), (1.8, dict(a, hd=(-4, 0, 20))), (3.6, dict(c, hl=cupn, hd=(20, 0, 5))), (4.4, dict(c, hl=cupn, hr=over, hd=(21, 0, 4))), (4.8, dict(c, hl=cupn, hr=over2, hd=(21, 2, 2))), (5.2, dict(c, hl=cupn, hr=over, hd=(20, 0, 4))), (5.6, dict(c, hl=cupn, hr=over2, hd=(21, 2, 2))), (6.8, dict(c, hl=cupn, hd=(17, 5, 4))), (8.2, dict(a, hr=nape, hd=(8, -5, -14))), (9.2, dict(a, hr=nape, hd=(-2, -6, -22))), (10.6, dict(a, hd=(-3, 0, -12)))], sway=0.45, periods=3, lag=1.4)
    # heaving on a line: legs, back, breath
    g = lambda x, y, z_: H("C", (x, y, z_), pole=(1 if x > 0 else -1, 0.6, -0.3), up=(0, -0.2, 1), fin=(-0.3 if x > 0 else 0.3, -1, 0))  # noqa: E731
    level = H("W", (0.11, -0.42, v.s2 - 0.14), pole=(1, 0.35, -0.5), up=(0.85, -0.35, 0.05), fin=(-0.35, -0.9, 0.0))  # whatever his back is doing, the cup is not spilt
    reach = dict(hip=(0, -0.02, -0.12), hipr=(8, 0, 0), sp=(20, 0, 0), hd=(-14, 0, 0), hl=level, hr=g(-0.08, -0.6, v.s2), fl=(0.05, -0.16, 0, 16, 0), fr=(-0.06, 0.16, 0, -30, 0), knee=0.45)
    heave = dict(reach, hip=(0, 0.13, -0.18), hipr=(-6, 0, -6), sp=(-4, 0, -14), hd=(2, 0, 8), hr=g(-0.16, -0.33, v.s2 + 0.02), ease="in")
    work = Clip(4.6, [(0, reach), (0.9, heave), (1.5, reach), (2.4, heave), (3.4, dict(heave, hip=(0, 0.02, -0.05), sp=(6, 0, 0), hd=(8, 0, 0), ease="io"))], step=3)
    u = lambda z_: H("C", (-0.42, -0.14, v.sz + z_), pole=(-1, 0.2, -0.4), up=(0.6, 0.4, 0.3), fin=(-0.15, -0.1, 1))  # noqa: E731
    j = dict(a, hr=u(0.42), hl=H("C", (0.4, -0.3, v.sz + 0.18), pole=(1, 0.3, -0.7), up=(0.8, 0.3, 0.1), fin=(0.2, -0.9, 0.3)), sp=(-9, 0, 0), hd=(-14, 0, 0), hip=(0, 0, -0.005))
    lo = dict(j, hr=u(0.2), sp=(3, 0, 0), hd=(-4, 0, 0), hip=(0, 0, -0.1))
    cheer = Clip(1.8, [(0, lo), (0.42, dict(j, ease="out")), (0.9, lo), (1.32, dict(j, ease="out"))], step=2, breath=0)
    say = Clip(3.4, [(0, a), (0.6, dict(a, hr=H("C", (-0.1, -0.33, v.s2 + 0.1), pole=(-1, 0.4, -0.5), up=(0.2, -0.3, 1), fin=(0.9, 0.35, 0.1)), hd=(8, 5, 0), sp=(6, 0, 0))), (1.8, dict(a, hr=H("C", (-0.1, -0.335, v.s2 + 0.09), pole=(-1, 0.4, -0.5), up=(0.2, -0.3, 1), fin=(0.9, 0.35, 0.1)), hd=(-2, -4, 6), sp=(3, 0, 0))), (2.7, a)], loop=False, step=3)
    return dict(Idle=idle, Work=work, Brace=brace(hl=cup, low=0.12), Cheer=cheer, Interact=say)


BRAM = NS(BODY=dict(hip=0.83, torso=0.585, neck=0.05, head=0.305, clav=0.285, upper=0.31, fore=0.295, hand=0.155, stance=0.155, foot=0.33, hunch=0.075, lean=0.02), wear=bram_wear, move=bram_move)


# =================================================================== Ines Ferro, defender
def ines_wear():
    """A road sign with a person behind it. NO ENTRY on her arm, GIVE WAY on her back, cat's-eye studs on her shoulders,
    hair cropped white, feet wide. The armour used to be Rustfang's; the paint is hers."""
    v = lv()
    skin, vest, trou, pad, hair, dark = "#B67C55", "#59686F", "#7D7A70", "#E8E1D0", "#EFE6CC", "#363F43"
    torso([(v.hz - 0.09, 0.168, 0.13), (v.hz + 0.03, 0.168, 0.128), (v.hz + 0.12, 0.158, 0.122), (v.s2, 0.186, 0.138, -0.004), (v.nz - 0.09, 0.2, 0.135), (v.nz - 0.035, 0.145, 0.11), (v.nz + 0.015, 0.082, 0.08)], vest, bands=[trou, vest, vest, vest, vest, vest])
    part("Hips", hoop(0.166, 0.024, (0, 0, v.hz + 0.025), dark, major=20, minor=6, flat=1.3))
    # ribs of split tyre, laced
    for i in range(3):
        z_ = v.s1 + 0.01 + i * 0.058
        w = 0.176 + i * 0.01
        part(b.w_torso, loft([ring(z_, w + 0.012, 0.136 + i * 0.006, cy=-0.002, n=18, sq=0.25), ring(z_ + 0.02, w + 0.02, 0.144 + i * 0.006, cy=-0.002, n=18, sq=0.25), ring(z_ + 0.044, w + 0.014, 0.139 + i * 0.006, cy=-0.002, n=18, sq=0.25)], dark))
    # GIVE WAY, point down, filling her back
    T = lambda k: [(-0.2 * k, 0.115 * k + 0.03), (-0.175 * k, 0.16 * k + 0.03), (0.175 * k, 0.16 * k + 0.03), (0.2 * k, 0.115 * k + 0.03), (0.025 * k, -0.2 * k + 0.03), (-0.025 * k, -0.2 * k + 0.03)]  # noqa: E731
    bz = v.s2 + 0.045
    part("Spine2", plate(T(1.0), 0.018, (0, 0.17, bz), RED, rot=(0.05, 0, 0)), plate(T(0.66), 0.024, (0, 0.171, bz + 0.006), BLEACH, rot=(0.05, 0, 0)), plate(T(1.0), 0.004, (0, 0.158, bz), "#8B9698", rot=(0.05, 0, 0)))
    part("Neck", loft([ring(v.nz - 0.02, 0.105, 0.098, n=14), ring(v.nz + 0.035, 0.112, 0.106, cy=-0.004, n=14), ring(v.nz + 0.06, 0.088, 0.086, n=14)], "#D9B64A"))
    neck(skin, 0.055)
    f = head(skin, w=0.98, jaw=1.0, cheek=1.0, brow="#4A3528", brow_h=0.026, frown=0.2, nose=0.95, nose_w=1.05, eye=0.95, lids=0.45, mouth_c="#7A3B33")
    W, z = f["W"], f["z"]
    part("Head", b.hair(f, "#8A7358", [(0.26, -0.3), (0.42, -0.05), (0.56, 0.1), (0.7, 0.55), (0.84, 0.6)], k=1.05),
         loft([ring(z(0.76), W * 0.99, W * 1.0, cy=f["y"] + W * 0.05, n=14), ring(z(0.92), W * 0.96, W * 1.0, cy=f["y"] + W * 0.02, n=14), ring(z(1.06), W * 0.72, W * 0.82, cy=f["y"] - W * 0.02, n=14), ring(z(1.11), W * 0.38, W * 0.5, cy=f["y"] - W * 0.05, n=14)], hair),
         *[tube([(x * W, f["y"] - W * 0.75, z(0.95)), (x * W * 1.02, f["y"] - W * 1.08, z(1.08)), (x * W * 0.9 + 0.012, f["y"] - W * 1.02, z(1.2))], [0.03, 0.03, 0.008], hair, n=6) for x in (-0.5, -0.05, 0.4)],
         slab((0.008, 0.012, W * 0.95), (-W * 0.52, f["fy"] + W * 0.1, z(0.44)), "#E2B79A", bev=0.002, rot=(0, 0.25, 0)))
    # shoulders: kerb rubber with cat's-eyes
    for s, sx in (("Left", 1), ("Right", -1)):
        part(b.w_limb([s + "Shoulder", s + "Arm"], 0.05), *[put(rev([(0.088 - 0.006 * i, 0.0), (0.107 - 0.006 * i, 0.012), (0.1 - 0.006 * i, 0.045), (0.05, 0.075 - 0.01 * i)], dark, (0, 0, 0), n=12, caps=(True, True)), (sx * (v.sh + 0.005 + 0.052 * i), 0, v.sz + 0.018), (0, sx * (0.35 + 0.22 * i), 0)) for i in range(2)],
             ball((sx * (v.sh + 0.045), -0.085, v.sz + 0.045), 0.02, "#F1C24A", seg=7, rings=5), ball((sx * (v.sh + 0.045), 0.085, v.sz + 0.045), 0.02, "#F1C24A", seg=7, rings=5))
        arm(s, [(-0.1, 0.06, 0.07, skin), (0.05, 0.068, 0.072, skin), (0.4, 0.062, 0.066, skin), (0.8, 0.052, 0.056, skin), (0.98, 0.052, 0.056, pad), (1.1, 0.066, 0.068, pad), (1.6, 0.06, 0.062, pad), (1.75, 0.05, 0.053, dark), (2.02, 0.036, 0.042, dark)])
        hand(s, dark, 1.2, grip=True)
        leg(s, [(-0.1, 0.092, 0.108, trou), (0.15, 0.104, 0.112, trou), (0.7, 0.088, 0.094, trou), (0.86, 0.09, 0.1, pad), (1.05, 0.092, 0.106, pad), (1.14, 0.082, 0.098, pad), (1.2, 0.086, 0.1, pad), (1.7, 0.076, 0.09, pad), (1.72, 0.07, 0.078, dark), (2.05, 0.064, 0.074, dark)])
        foot(s, dark, w=0.138, L=0.285, h=0.13, cap="#59656A")
    # NO ENTRY, strapped to the left forearm, face out
    fa, ha = J("LeftForeArm"), J("LeftHand")
    c0 = fa.lerp(ha, 0.72)
    SH = [disc(0.262, 0.02, (0, 0, 0), BLEACH, n=26, bev=0.004), disc(0.24, 0.026, (0, 0, 0.002), RED, n=26, bev=0.004), slab((0.36, 0.085, 0.014), (0, 0, 0.013), BLEACH, bev=0.004), disc(0.262, 0.006, (0, 0, -0.012), "#8B9698", n=26, bev=0.002),
          *[ball((0.23 * math.cos(q), 0.23 * math.sin(q), 0.01), 0.013, "#8B9698", seg=6, rings=4) for q in (0.8, 2.35, 3.95, 5.5)], tube([(0.13, 0.17, 0.018), (0.02, 0.21, 0.018)], 0.007, "#8B9698", n=4)]
    for o in SH:
        part("LeftForeArm", put(o, (c0.x, c0.y, c0.z + 0.092)))
    part("LeftForeArm", slab((0.05, 0.13, 0.03), (c0.x - 0.06, c0.y, c0.z + 0.068), dark, bev=0.008), slab((0.05, 0.13, 0.03), (c0.x + 0.07, c0.y, c0.z + 0.068), dark, bev=0.008))
    # the harpoon: scaffold tube, a barbed head, red rag at the neck
    p = b.fist_at("Right", 1.2)
    part("RightHand", tube([(p.x, p.y + 0.62, p.z), (p.x, p.y - 0.78, p.z)], 0.019, "#A4AEB1", n=8), tube([(p.x, p.y + 0.62, p.z), (p.x, p.y + 0.5, p.z)], 0.024, dark, n=8), tube([(p.x, p.y - 0.2, p.z), (p.x, p.y - 0.08, p.z)], 0.024, dark, n=8),
         plate([(-0.012, 0.0), (-0.05, 0.02), (-0.052, 0.075), (-0.018, 0.09), (0, 0.2), (0.018, 0.09), (0.052, 0.075), (0.05, 0.02), (0.012, 0.0)], 0.016, (p.x, p.y - 0.76, p.z), "#D3DADA", axis="Z", rot=(0, 0, math.pi)))
    d = b.dangle("rag", "RightHand", (p.x, p.y - 0.7, p.z), (p.x, p.y - 0.7, p.z - 0.2))
    part(b.w_hang("RightHand", d, p.z - 0.01, p.z - 0.07), tube([(p.x, p.y - 0.7, p.z), (p.x, p.y - 0.7, p.z - 0.09), (p.x + 0.01, p.y - 0.69, p.z - 0.21)], [0.024, 0.034, 0.03], RED, n=6, flat=0.3, up=(1, 0, 0)))


def ines_move():
    v = lv()
    # shield across the body, spear upright by the right foot
    sh_ = H("C", (0.1, -0.31, v.s1 + 0.06), pole=(1, 0.05, -0.5), up=(-0.15, -0.25, 1), fin=(-0.75, -0.65, 0.1))
    shl = H("C", (0.25, -0.16, v.hz + 0.0), pole=(1, 0.5, 0.0), up=(-0.3, -0.9, 0.35), fin=(0.05, -0.35, -1))
    sp_ = H("W", (-0.365, -0.17, 0.655 + 0.04), pole=(-0.7, 1, 0.1), up=(-0.05, 0.03, 1), fin=(0.4, -0.9, -0.1))
    spu = H("W", (-0.365, -0.17, 0.655 + 0.12), pole=(-0.7, 1, 0.1), up=(-0.05, 0.03, 1), fin=(0.4, -0.9, -0.1))
    a = dict(hip=(0, 0.01, -0.045), hipr=(0, 0, -10), sp=(2, 0, -4), hd=(0, 0, 12), hl=sh_, hr=sp_, fl=(0.045, -0.09, 0, 14, 0), fr=(-0.045, 0.07, 0, -36, 0), knee=0.35)
    c = dict(a, hip=(0.03, 0.01, -0.04), hipr=(0, -3, -8), sp=(1, 4, -4), hl=shl)
    idle = Clip(10, [(0, a), (1.6, dict(a, hd=(0, 0, 38))), (2.6, dict(a, hd=(0, 0, 36))), (3.2, dict(a, hd=(1, 0, -14))), (4.6, dict(c, hd=(0, 0, -16))), (5.4, dict(c, hd=(6, 16, -4))), (6.2, dict(c, hd=(8, -16, 6))), (7.0, dict(c, hd=(0, 0, 8))), (7.35, dict(c, hr=spu, hd=(0, 0, 10))), (7.5, dict(c, hr=sp_, hd=(1, 0, 10), ease="in")), (7.8, dict(c, hr=spu, hd=(0, 0, 10))), (7.95, dict(c, hr=sp_, hd=(1, 0, 10), ease="in")), (9.0, dict(a, hd=(0, 0, 4)))], sway=0.15, periods=3)
    lev = H("C", (-0.2, -0.05, v.sz - 0.02), pole=(-1, 0.5, 0.3), up=(0.1, -1, 0.05), fin=(0.3, 0.1, 1))
    thr = H("C", (-0.12, -0.5, v.sz - 0.02), pole=(-1, 0.3, -0.2), up=(0.02, -1, 0.0), fin=(0.3, 0.1, 1))
    g = dict(hip=(0, 0.04, -0.13), hipr=(6, 0, -34), sp=(6, 0, -8), hd=(0, 0, 40), hl=H("C", (0.18, -0.36, v.s2 + 0.02), pole=(1, 0.1, -0.6), up=(-0.2, -0.1, 1), fin=(-0.85, -0.5, 0.2)), hr=lev, fl=(0.03, -0.24, 0, 4, 0), fr=(-0.07, 0.17, 0, -60, 0), knee=0.4)
    t = dict(g, hip=(0, -0.09, -0.15), hipr=(10, 0, -6), sp=(12, 0, 14), hd=(-6, 0, -8), hr=thr, ease="in")
    work = Clip(3.6, [(0, g), (0.8, g), (1.02, t), (1.25, t), (1.8, dict(g, ease="out")), (2.6, dict(g, hd=(0, 0, 26)))], step=2, breath=0.6)
    j = dict(a, hr=H("C", (-0.3, -0.12, v.sz + 0.26), pole=(-1, 0.3, -0.6), up=(-0.1, -0.05, 1), fin=(0.4, -0.9, 0.1)), sp=(-5, 0, 0), hd=(-9, 0, 0), hip=(0, 0, -0.01))
    cheer = Clip(1.4, [(0, dict(a, hr=spu, hip=(0, 0, -0.06))), (0.3, dict(j, ease="out")), (0.72, dict(a, hr=sp_, hip=(0, 0, -0.07), ease="in")), (1.0, dict(j, ease="out"))], step=2, breath=0)
    say = Clip(2.4, [(0, a), (0.3, dict(a, hd=(12, 0, 2))), (0.6, dict(a, hd=(-4, 0, 2))), (1.1, dict(a, hl=H("C", (0.2, -0.4, v.s2 + 0.05), pole=(1, 0.1, -0.7), up=(-0.2, -0.2, 1), fin=(-0.6, -0.8, 0.2)), sp=(4, 0, -12), hd=(0, 0, 10))), (1.8, a)], loop=False, step=3)
    return dict(Idle=idle, Work=work, Brace=brace(hr=sp_, hl=sh_, low=0.1), Cheer=cheer, Interact=say)


INES = NS(BODY=dict(hip=0.85, torso=0.46, neck=0.06, head=0.3, clav=0.19, upper=0.265, fore=0.25, hand=0.12, stance=0.125, foot=0.285, hunch=0.015), wear=ines_wear, move=ines_move)

PEOPLE = {"captain": CAPTAIN, "juno": JUNO, "tomas": TOMAS, "kai": KAI, "mara": MARA, "bram": BRAM, "ines": INES}
