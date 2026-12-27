"""SCRAP TIDE cast: the shared workshop (STYLE-GUIDE §14). Geometry, skeleton, skinning. Nobody's design lives here.

Front = -Y (=> +Z in three.js), left = +X, origin between the feet, T-pose bind. In the bind pose a palm faces down and
the thumb points forward, so anything held runs along Y through the fist, its top at -Y (the thumb side).
Colours are written straight into the 'Color' corner attribute (linear), so a person is one material and one draw.
"""
import math
import bmesh
import bpy
from mathutils import Matrix, Vector

TAU = math.tau
MX = "mixamorig:"


# ------------------------------------------------------------------ colour
def lin(h):
    if not isinstance(h, str):
        return h
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def mix(a, b, k):
    a, b = lin(a), lin(b)
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def shade(c, k):
    return tuple(min(1.0, x * k) for x in lin(c))


# ------------------------------------------------------------------ mesh primitives
def mesh(verts, faces, col):
    """col: one colour, or a list with one per face."""
    me = bpy.data.meshes.new("m")
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    at = me.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
    many = isinstance(col, list)
    for i, p in enumerate(me.polygons):
        c = lin(col[i] if many else col)
        for li in p.loop_indices:
            at.data[li].color = (*c, 1.0)
        p.use_smooth = True
    o = bpy.data.objects.new("m", me)
    bpy.context.scene.collection.objects.link(o)
    return o


def ring(z, rx, ry=None, cx=0.0, cy=0.0, n=16, sq=0.0, front=1.0, back=1.0, fold=None, tilt=0.0, rot=0.0):
    """A horizontal ring. sq squares it off; front/back scale its depth on either side; fold=(count, amount, phase)
    gathers cloth; tilt drops the front edge (metres of fall from back to front)."""
    ry = rx if ry is None else ry
    pts = []
    for i in range(n):
        a = rot + TAU * (i + 0.5) / n
        c, s = math.cos(a), math.sin(a)
        k = 1.0
        if fold:
            k += fold[1] * math.cos(fold[0] * a + fold[2])
        if sq:
            c = math.copysign(abs(c) ** (1 - sq), c)
            s = math.copysign(abs(s) ** (1 - sq), s)
        s *= front if s < 0 else back
        pts.append(Vector((cx + rx * c * k, cy + ry * s * k, z + tilt * s)))
    return pts


def loft(rings, col, caps=(True, True), bands=None):
    """Skin a stack of rings. bands: a colour per gap between rings (overrides col)."""
    n = len(rings[0])
    V = [p for r in rings for p in r]
    F, C = [], []
    for i in range(len(rings) - 1):
        for j in range(n):
            F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
            C.append(bands[i] if bands else col)
    if caps[0]:
        F.append(tuple(reversed(range(n))))
        C.append(bands[0] if bands else col)
    if caps[1]:
        F.append(tuple((len(rings) - 1) * n + j for j in range(n)))
        C.append(bands[-1] if bands else col)
    return mesh(V, F, C)


def shell(rings, col, inside=None, thick=0.02, bands=None):
    """Cloth with a thickness: the rings outside, turned under at the hem (rings[0]) and back up inside."""
    inner = []
    for r in rings:
        c = sum(r, Vector()) / len(r)
        inner.append([p + (Vector((c.x, c.y, p.z)) - p).normalized() * thick for p in r])
    stack = list(reversed(inner)) + rings
    ins = inside or shade(col, 0.55)
    m = len(rings)
    b = [ins] * (m - 1) + [col] + (bands or [col] * (m - 1))
    return loft(stack, col, caps=(True, True), bands=b)


def tube(pts, radii, col, n=8, flat=1.0, bands=None, caps=(True, True), up=(0, 0, 1)):
    """A tube through points (a rope, a strap, a horn, a strand of hair)."""
    pts = [Vector(p) for p in pts]
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * len(pts)
    rings = []
    ref = Vector(up)
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        u = ref - d * ref.dot(d)
        if u.length < 1e-3:
            u = Vector((1, 0, 0)) - d * d.x
        u.normalize()
        w = d.cross(u)
        rings.append([p + (w * math.cos(TAU * (j + 0.5) / n) + u * math.sin(TAU * (j + 0.5) / n) * flat) * radii[i] for j in range(n)])
    return loft(rings, col, caps=caps, bands=bands)


def ball(c, r, col, scale=(1, 1, 1), seg=10, rings=7):
    c = Vector(c)
    R = []
    for i in range(1, rings):
        a = math.pi * i / rings
        R.append([c + Vector((math.cos(TAU * j / seg) * math.sin(a) * r * scale[0], math.sin(TAU * j / seg) * math.sin(a) * r * scale[1], -math.cos(a) * r * scale[2])) for j in range(seg)])
    V = [p for x in R for p in x] + [c - Vector((0, 0, r * scale[2])), c + Vector((0, 0, r * scale[2]))]
    F = []
    for i in range(len(R) - 1):
        for j in range(seg):
            F.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    s, t = len(V) - 2, len(V) - 1
    for j in range(seg):
        F.append((s, (j + 1) % seg, j))
        F.append((t, (len(R) - 1) * seg + j, (len(R) - 1) * seg + (j + 1) % seg))
    return mesh(V, F, col)


def slab(size, c, col, bev=0.012, rot=(0, 0, 0), taper=0.0):
    """A box with its edges broken, so they catch light: every hard prop is made of these."""
    x, y, z = (s / 2 for s in size)
    b = min(bev, x * 0.9, y * 0.9, z * 0.9)

    def r(h, ix, iy, k):
        X, Y = (x - ix) * k, (y - iy) * k
        bb = min(b, X * 0.9, Y * 0.9)
        return [Vector(p) for p in ((X - bb, -Y, h), (X, -Y + bb, h), (X, Y - bb, h), (X - bb, Y, h), (-X + bb, Y, h), (-X, Y - bb, h), (-X, -Y + bb, h), (-X + bb, -Y, h))]
    k = 1 - taper
    o = loft([r(-z, b, b, 1), r(-z + b, 0, 0, 1), r(z - b, 0, 0, k), r(z, b, b, k)], col)
    return put(o, c, rot)


def disc(r, depth, c, col, axis="Z", n=14, r2=None, bev=0.006, rim=None):
    r2 = r if r2 is None else r2
    d = depth / 2
    b = min(bev, d * 0.9)
    o = loft([ring(-d, r - b, n=n), ring(-d + b, r, n=n), ring(d - b, r2, n=n), ring(d, r2 - b, n=n)], col, bands=[rim or col, rim or col, rim or col])
    return put(o, c, {"Z": (0, 0, 0), "X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0)}[axis])


def hoop(R, r, c, col, axis="Z", major=16, minor=6, arc=(0, 1), rot=(0, 0, 0), flat=1.0):
    a0, a1 = arc
    full = a1 - a0 >= 0.999
    k = major if full else major + 1
    V, F = [], []
    for i in range(k):
        a = TAU * (a0 + (a1 - a0) * i / major)
        for j in range(minor):
            b = TAU * (j + 0.5) / minor
            V.append(Vector(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * flat * math.sin(b))))
    for i in range(major):
        for j in range(minor):
            F.append((i * minor + j, ((i + 1) % k) * minor + j, ((i + 1) % k) * minor + (j + 1) % minor, i * minor + (j + 1) % minor))
    if not full:
        F.append(tuple(range(minor)))
        F.append(tuple(major * minor + j for j in reversed(range(minor))))
    o = mesh(V, F, col)
    put(o, (0, 0, 0), {"Z": (0, 0, 0), "X": (0, math.pi / 2, 0), "Y": (math.pi / 2, 0, 0)}[axis])
    return put(o, c, rot)


def plate(outline, depth, c, col, axis="Y", rot=(0, 0, 0)):
    """A flat cut shape: sheet metal, a road sign, a patch."""
    P = {"Y": lambda u, v, w: (u, w, v), "Z": lambda u, v, w: (u, v, w), "X": lambda u, v, w: (w, u, v)}[axis]
    n = len(outline)
    V = [P(u, v, -depth / 2) for u, v in outline] + [P(u, v, depth / 2) for u, v in outline]
    F = [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return put(mesh(V, F, col), c, rot)


def rev(profile, col, c=(0, 0, 0), n=18, sx=1.0, sy=1.0, wave=None, bands=None, rot=(0, 0, 0), caps=(True, True)):
    """A turned shape: [(radius, height)…]. wave(angle, radius) -> lift, for a brim that has been sat on."""
    R = []
    for r, z in profile:
        pts = []
        for i in range(n):
            a = TAU * (i + 0.5) / n
            pts.append(Vector((r * sx * math.cos(a), r * sy * math.sin(a), z + (wave(a, r) if wave else 0.0))))
        R.append(pts)
    return put(loft(R, col, bands=bands, caps=caps), c, rot)


def wrap(rows, col, n=16, thick=0.018, inside=None, bands=None):
    """Cloth that opens at the front: a cape, a hood, an unbuttoned coat. rows: (z, rx, ry, cy, gap°[, fold, front, back,
    lean]) from hem to top; gap is half the opening; fold gathers it (count, amount)."""
    O, I = [], []
    for r in rows:
        z, rx, ry, cy, gap = r[:5]
        fold = r[5] if len(r) > 5 else None
        fr, bk = (r[6] if len(r) > 6 else 1.0), (r[7] if len(r) > 7 else 1.0)
        fall = r[8] if len(r) > 8 else 0.0
        o, i_ = [], []
        for j in range(n + 1):
            a = math.radians(-90 + gap + (360 - 2 * gap) * j / n)
            k = 1 + (fold[1] * math.cos(fold[0] * (a + math.pi / 2)) if fold else 0.0)
            s, c = math.sin(a), math.cos(a)
            yy = s * (fr if s < 0 else bk)
            o.append(Vector((rx * c * k, cy + ry * yy * k, z + fall * yy)))
            i_.append(Vector(((rx * k - thick) * c, cy + (ry * k - thick) * yy, z + fall * yy)))
        O.append(o)
        I.append(i_)
    m, V, F, C = n + 1, [], [], []
    for r in O + I:
        V += r
    k = len(rows)
    ins = inside or shade(col, 0.55)
    at = lambda s, i, j: s * k * m + i * m + j  # noqa: E731
    for i in range(k - 1):
        b = bands[i] if bands else col
        for j in range(n):
            F.append((at(0, i, j), at(0, i, j + 1), at(0, i + 1, j + 1), at(0, i + 1, j)))
            C.append(b)
            F.append((at(1, i, j), at(1, i + 1, j), at(1, i + 1, j + 1), at(1, i, j + 1)))
            C.append(ins)
        for j in (0, n):
            F.append((at(0, i, j), at(0, i + 1, j), at(1, i + 1, j), at(1, i, j)))
            C.append(b)
    for i in (0, k - 1):
        for j in range(n):
            F.append((at(0, i, j), at(1, i, j), at(1, i, j + 1), at(0, i, j + 1)))
            C.append(bands[min(i, k - 2)] if bands else col)
    return mesh(V, F, C)


def put(o, c=(0, 0, 0), rot=(0, 0, 0)):
    M = Matrix.Translation(Vector(c)) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")
    o.data.transform(M)
    return o


def spin(o, rot, about):
    p = Vector(about)
    o.data.transform(Matrix.Translation(p) @ Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X") @ Matrix.Translation(-p))
    return o


def bend(o, fn):
    for v in o.data.vertices:
        v.co = fn(v.co.copy())
    return o


def tint(o, fn):
    """fn(co, colour) -> colour, per corner: a bleached shoulder, a wet hem."""
    at = o.data.color_attributes["Color"].data
    for l in o.data.loops:
        c = at[l.index].color
        at[l.index].color = (*lin(fn(o.data.vertices[l.vertex_index].co, tuple(c[:3]))), 1.0)
    return o


def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ a person's own skeleton
SK, PARTS, DANGLE = {}, [], {}


def skeleton(P):
    """The 22 Mixamo bones from a person's body numbers (metres), plus their dangles: loose things (a coat tail, a
    scarf, a plait) that hang from one extra bone each and are swung by the game (src/player/life.ts)."""
    hz, T = P["hip"], P["torso"]
    zs = [hz]
    for f in (0.10, 0.12, 0.12, 0.13):
        zs.append(zs[-1] + T * f / 0.47)
    hun = P.get("hunch", 0.0)

    def fy(z):
        return -hun * ((z - hz) / T) ** 2
    names = ["Hips", "Spine", "Spine1", "Spine2"]
    SK.clear()
    for i, nm in enumerate(names):
        SK[nm] = (Vector((0, fy(zs[i]), zs[i])), Vector((0, fy(zs[i + 1]), zs[i + 1])), names[i - 1] if i else None)
    nz0, nz1 = zs[4], zs[4] + P["neck"]
    ny1 = fy(zs[4]) - P.get("lean", 0.0)
    SK["Neck"] = (Vector((0, fy(zs[4]), nz0)), Vector((0, ny1, nz1)), "Spine2")
    SK["Head"] = (Vector((0, ny1, nz1)), Vector((0, ny1, nz1 + P["head"])), "Neck")
    sz = zs[3] + (zs[4] - zs[3]) * P.get("shoulder", 0.69)
    sy = fy(sz)
    x1 = P["clav"]
    xa, xf = x1 + P["upper"], x1 + P["upper"] + P["fore"]
    SK["LeftShoulder"] = (Vector((0.05, sy, sz)), Vector((x1, sy, sz)), "Spine2")
    SK["LeftArm"] = (Vector((x1, sy, sz)), Vector((xa, sy, sz)), "LeftShoulder")
    SK["LeftForeArm"] = (Vector((xa, sy, sz)), Vector((xf, sy, sz)), "LeftArm")
    SK["LeftHand"] = (Vector((xf, sy, sz)), Vector((xf + P["hand"], sy, sz)), "LeftForeArm")
    st, ank = P["stance"], 0.09
    kz = ank + (hz - 0.03 - ank) * P.get("knee", 0.5)
    SK["LeftUpLeg"] = (Vector((st, 0, hz - 0.03)), Vector((st, 0, kz)), "Hips")
    SK["LeftLeg"] = (Vector((st, 0, kz)), Vector((st, 0, ank)), "LeftUpLeg")
    SK["LeftFoot"] = (Vector((st, 0, ank)), Vector((st, -P["foot"] * 0.6, 0.03)), "LeftLeg")
    SK["LeftToeBase"] = (Vector((st, -P["foot"] * 0.6, 0.03)), Vector((st, -P["foot"], 0.03)), "LeftFoot")
    for k, (h, t, par) in list(SK.items()):
        if k.startswith("Left"):
            SK["Right" + k[4:]] = (Vector((-h.x, h.y, h.z)), Vector((-t.x, t.y, t.z)), par.replace("Left", "Right") if par.startswith("Left") else par)
    return SK


def dangle(name, parent, head, tail):
    """One loose bone. The game finds it by its name's prefix."""
    SK["dangle_" + name] = (Vector(head), Vector(tail), parent)
    return "dangle_" + name


def J(name, end=0):
    return SK[name][end].copy()


def part(how, *objs):
    """how: a bone name, or a function (co) -> {bone: weight}."""
    for o in objs:
        PARTS.append((o, how))
    return objs


# ------------------------------------------------------------------ skinning
def w_torso(co):
    """The trunk: a smooth hand-over from bone to bone up the spine, the shoulders following their own bones."""
    chain = ["Hips", "Spine", "Spine1", "Spine2", "Neck"]
    zs = [SK[b][0].z for b in chain]
    w = {}
    bl = 0.045
    k = [1.0] + [ss(z - bl, z + bl, co.z) for z in zs[1:]] + [0.0]
    for i, b in enumerate(chain):
        v = k[i] - k[i + 1]
        if v > 1e-3:
            w[b] = v
    sx = SK["LeftShoulder"][1].x
    s = ss(0.55 * sx, 1.05 * sx, abs(co.x)) * ss(zs[3] - 0.02, zs[3] + 0.08, co.z)
    if s > 0:
        side = "Left" if co.x > 0 else "Right"
        a = s * 0.45
        b = s * 0.35 * ss(0.85 * sx, 1.2 * sx, abs(co.x))
        w = {n: v * (1 - a - b) for n, v in w.items()}
        w[side + "Shoulder"] = a
        if b > 0:
            w[side + "Arm"] = b
    return w


def w_skirt(top, hem, dang=None, leg=0.55, loose=0.7, only=None):
    """Skirts and coat tails: ride the hips, give way to the nearer thigh in front, hang from a dangle bone behind."""
    def f(co):
        d = max(0.0, min(1.0, (top - co.z) / (top - hem)))
        side = "Left" if co.x > 0 else "Right"
        fr = ss(0.05, -0.08, co.y)
        lg = leg * d * ss(0.0, 0.1, abs(co.x)) * (0.45 + 0.55 * fr)
        dg = loose * d * (1 - fr * 0.85) if dang else 0.0
        t = lg + dg
        if t > 0.95:
            lg, dg = lg * 0.95 / t, dg * 0.95 / t
        w = {"Hips": 1 - lg - dg, side + "UpLeg": lg}
        if dang:
            w[dang] = dg
        return w
    return f


def w_hang(base, dang, top, hem, k=1.0):
    """A thing fixed at its top to `base` and loose at the end (top, hem: heights)."""
    def f(co):
        d = ss(top, hem, co.z) * k
        return {base: 1 - d, dang: d} if d < 1 else {dang: 1.0}
    return f


def w_limb(chain, blend=0.07):
    """Along a straight limb (arm: x, leg: z): each joint shares its skin over `blend` metres either side."""
    arm = "Arm" in chain[0] or "Shoulder" in chain[0]

    def pos(v):
        return abs(v.x) if arm else -v.z

    def f(co):
        s = pos(co)
        ks = [1.0]
        for b in chain[1:]:
            j = pos(SK[b][0])
            ks.append(ss(j - blend, j + blend, s))
        ks.append(0.0)
        return {b: ks[i] - ks[i + 1] for i, b in enumerate(chain) if ks[i] - ks[i + 1] > 1e-3}
    return f


def arm(side, stations, n=10):
    """One continuous sleeve/arm. stations: (u, r) or (u, r_vertical, r_depth, colour): u 0..1 shoulder to elbow,
    1..2 elbow to wrist. A station's colour paints the band after it."""
    sx = 1 if side == "Left" else -1
    a, b, c = J(side + "Arm"), J(side + "ForeArm"), J(side + "Hand")
    return _limb(stations, lambda u: a.lerp(b, u) if u <= 1 else b.lerp(c, u - 1), lambda p, ca, sa, rv, rd: p + Vector((0, ca * rd, sa * rv)), n,
                 w_limb([side + "Shoulder", side + "Arm", side + "ForeArm", side + "Hand"], 0.055), sx)


def leg(side, stations, n=10):
    """Hip to knee to ankle; a station's 5th value pushes its ring back (a calf, a seat)."""
    a, b, c = J(side + "UpLeg"), J(side + "Leg"), J(side + "Foot")
    chain = w_limb([side + "UpLeg", side + "Leg", side + "Foot"], 0.075)

    def w(co):
        k = ss(a.z - 0.06, a.z + 0.07, co.z)
        r = {b_: v * (1 - k) for b_, v in chain(co).items()}
        r["Hips"] = r.get("Hips", 0) + k
        return r
    return _limb(stations, lambda u: a.lerp(b, u) if u <= 1 else b.lerp(c, u - 1), lambda p, ca, sa, rv, rd: p + Vector((ca * rv, sa * rd, 0)), n, w, 1)


def _limb(st, at, place, n, w, sx):
    rings, bands = [], []
    for s in st:
        u, r, d = s[0], s[1], s[2] if len(s) > 2 and s[2] is not None else s[1]
        p = at(u)
        if len(s) > 4:
            p = p + Vector((0, s[4], 0))
        rings.append([place(p, math.cos(TAU * (j + 0.5) / n), math.sin(TAU * (j + 0.5) / n), r, d) for j in range(n)])
        bands.append(s[3])
    o = loft(rings, None, bands=bands[:-1])
    part(w, o)
    return o


# ------------------------------------------------------------------ hands, feet, heads
def hand(side, col, size=1.0, grip=False, cuff=None):
    """Broad working hands: a real palm, four fingers, a thumb. grip closes them round a shaft along Y."""
    sx = 1 if side == "Left" else -1
    h = J(side + "Hand")
    s = size * 0.105

    def P(x, y, z):
        return Vector((h.x + sx * x * s, h.y + y * s, h.z + z * s))

    def rr(x, y0, y1, z0, z1):
        ys, zs = (y0 + y1) / 2, (z0 + z1) / 2
        a, b = (y1 - y0) / 2, (z1 - z0) / 2
        return [P(x, ys + a * math.copysign(abs(math.cos(t)) ** 0.6, math.cos(t)), zs + b * math.copysign(abs(math.sin(t)) ** 0.6, math.sin(t))) for t in (TAU * (j + 0.5) / 8 for j in range(8))]
    objs = [loft([rr(-0.15, -0.33, 0.33, -0.26, 0.26), rr(0.2, -0.44, 0.42, -0.26, 0.24), rr(0.75, -0.5, 0.46, -0.24, 0.22), rr(0.95, -0.46, 0.44, -0.18, 0.18)], col)]
    for i in range(4):
        y = -0.36 + i * 0.245
        L = (0.86, 0.95, 0.9, 0.72)[i]
        if grip:
            pts = [P(0.85, y, 0.06), P(1.2, y, 0.02), P(1.26, y, -0.38), P(0.95, y, -0.62), P(0.66, y, -0.5)]
            r = [0.135 * s, 0.14 * s, 0.135 * s, 0.125 * s, 0.1 * s]
        else:
            pts = [P(0.85, y, 0.0), P(0.85 + L * 0.42, y * 1.05, -0.03), P(0.85 + L * 0.8, y * 1.05, -0.18), P(0.85 + L, y * 1.04, -0.34)]
            r = [0.13 * s, 0.13 * s, 0.115 * s, 0.08 * s]
        objs.append(tube(pts, r, col, n=5, up=(0, 1, 0)))
    if grip:
        objs.append(tube([P(0.15, -0.4, -0.05), P(0.5, -0.66, -0.3), P(0.9, -0.52, -0.62)], [0.17 * s, 0.155 * s, 0.11 * s], col, n=5))
    else:
        objs.append(tube([P(0.12, -0.36, -0.04), P(0.45, -0.68, -0.12), P(0.85, -0.82, -0.22)], [0.17 * s, 0.15 * s, 0.1 * s], col, n=5))
    part(side + "Hand", *objs)
    if cuff:
        x0 = J(side + "ForeArm").lerp(h, 0.7)
        part(w_limb([side + "ForeArm", side + "Hand"], 0.03), tube([x0, h + Vector((-sx * 0.02, 0, 0)), h + Vector((sx * 0.018, 0, 0))], [0.5 * s * 1.25, 0.5 * s * 1.1, 0.5 * s * 0.95], cuff, n=10))


def fist_at(side, size=1.0):
    """Where a shaft passes through a gripping hand (bind pose)."""
    sx = 1 if side == "Left" else -1
    s = size * 0.105
    return J(side + "Hand") + Vector((sx * 0.93 * s, 0, -0.27 * s))


def foot(side, col, sole="#231F1B", w=0.13, L=0.29, h=0.12, toe=0.85, heel=True, rot=0.0, cap=None):
    """A boot: heel, instep, a broad toe with some spring in it."""
    a = J(side + "Foot")
    toeb = J(side + "ToeBase")
    sx = 1 if side == "Left" else -1
    y0, y1 = a.y + 0.075, a.y + 0.075 - L

    def sec(t, hw, z1, z0=0.03, drop=0.0):
        y = y0 + (y1 - y0) * t
        cx = a.x + sx * 0.012 * t
        return [Vector((cx + hw * math.copysign(abs(math.cos(q)) ** 0.55, math.cos(q)), y, z0 + (z1 - z0) * (0.5 + 0.5 * math.copysign(abs(math.sin(q)) ** 0.6, math.sin(q))) + drop)) for q in (TAU * (j + 0.5) / 10 for j in range(10))]
    hw = w / 2
    up = loft([sec(0, hw * 0.62, h * 0.8), sec(0.08, hw * 0.86, h * 1.02), sec(0.36, hw * 0.88, h * 1.06), sec(0.58, hw * 0.98, h * 0.82), sec(0.82, hw * 1.02 * (0.6 + 0.4 * toe), h * 0.66), sec(0.96, hw * 0.82 * toe, h * 0.5), sec(1.0, hw * 0.5 * toe, h * 0.32)],
              col, bands=[col, col, col, col, cap or col, cap or col])

    def flat(t, k, z):
        y = y0 + 0.008 + (y1 - y0 - 0.016) * t
        return y, hw * k + 0.006, z
    prof = [(0.0, 0.62), (0.1, 0.9), (0.35, 0.84), (0.6, 1.0), (0.84, 1.0 * (0.6 + 0.4 * toe)), (1.0, 0.62 * toe)]
    V, F = [], []
    for t, k in prof:
        y, x, _ = flat(t, k, 0)
        z0 = 0.012 if (heel and 0.3 < t < 0.5) else 0.0
        for px, z in ((-x, z0), (x, z0), (x, 0.036), (-x, 0.036)):
            V.append((a.x + sx * 0.012 * t + px, y, z))
    m = len(prof)
    for i in range(m - 1):
        for j in range(4):
            F.append((i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j))
    F += [(3, 2, 1, 0), tuple((m - 1) * 4 + j for j in range(4))]
    so = mesh(V, F, sole)

    def wt(co):
        k = ss(toeb.y + 0.035, toeb.y - 0.035, co.y)
        r = {side + "Foot": 1 - k}
        if k > 0:
            r[side + "ToeBase"] = k
        up_ = ss(a.z - 0.01, a.z + 0.05, co.z)
        if up_ > 0:
            r = {b: v * (1 - 0.5 * up_) for b, v in r.items()}
            r[side + "Leg"] = 0.5 * up_
        return r
    part(wt, up, so)


def head(skin, w=1.0, jaw=1.0, chin=0.0, cheek=1.0, long=1.0, brow="#2A2018", brow_h=0.03, frown=0.0, eye=1.0, white="#EFE6D2", iris="#1E1512", nose=1.0,
         nose_w=1.0, mouth=0.0, mouth_c="#5B2B22", ear=1.0, age=0.0, blush=None, lids=0.0):
    """A sculpted head in the portraits' language: planes, a heavy brow, a wedge of a nose, eyes that read as one dark
    shape. Returns a frame (dict) so hats and hair can be fitted to it."""
    h0, H = J("Head"), (J("Head", 1) - J("Head")).length
    W = 0.112 * w * H / 0.30
    z = lambda t: h0.z + H * t  # noqa: E731
    y = h0.y
    n = 18
    dark = shade(skin, 0.8)
    # t, half width, front depth, back depth, squareness
    prof = [(-0.02, 0.40 * jaw, 0.62, 0.42, 0.2), (0.05, 0.62 * jaw, 0.86 + chin, 0.62, 0.3), (0.17, 0.80 * jaw, 0.90 + chin * 0.6, 0.82, 0.3), (0.31, 0.93 * (0.5 + 0.5 * cheek), 0.93, 0.95, 0.26),
            (0.43, 1.0 * cheek, 0.95, 1.04, 0.24), (0.53, 0.99, 0.93, 1.09, 0.24), (0.62, 1.0, 1.0, 1.1, 0.22), (0.74, 0.97, 0.96, 1.08, 0.16), (0.88, 0.80, 0.76, 0.92, 0.08), (0.965, 0.48, 0.44, 0.56, 0.0), (1.0, 0.16, 0.14, 0.18, 0.0)]
    rings = []
    for t, ww, f, b, sq in prof:
        r = ring(z(t), W * ww, W * 1.02, cy=y, n=n, sq=sq, front=f, back=b)
        for p in r:
            u = abs(p.x) / (W * ww)
            if p.y < y and abs(t - 0.5) < 0.09:  # the sockets, under the brow
                p.y += 0.16 * W * math.exp(-((u - 0.45) / 0.3) ** 2)
            if p.y < y and 0.1 < t < 0.4 and age:  # hollow cheeks
                p.y += 0.12 * age * W * math.exp(-((u - 0.75) / 0.25) ** 2)
        rings.append(r)
    skull = loft(rings, skin)
    if blush:
        tint(skull, lambda co, c: mix(c, blush, 0.55 * math.exp(-(((abs(co.x) - W * 0.6) / (W * 0.3)) ** 2 + ((co.z - z(0.36)) / (H * 0.09)) ** 2))) if co.y < y - W * 0.3 else c)
    fy = y - W * 1.0
    P = [skull]
    # nose: bridge, ridge, a broad base, its underside a plane of its own
    nl, nw = 0.36 * nose * W, 0.23 * nose_w * W
    a = [(-nw * 0.38, fy + 0.02, z(0.575)), (nw * 0.38, fy + 0.02, z(0.575)), (0, fy - nl * 0.28, z(0.56)), (-nw, fy + 0.02, z(0.33)), (nw, fy + 0.02, z(0.33)), (0, fy - nl, z(0.355)), (0, fy + 0.02, z(0.29))]
    P.append(mesh(a, [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2), (3, 5, 6), (5, 4, 6)], [skin, skin, skin, dark, dark]))
    # eyes: white almond, dark iris; the brow slab over them gives the expression
    ex, ez = W * 0.42, z(0.485)
    for s in (1, -1):
        P.append(ball((s * ex, fy + W * 0.17, ez), 0.2 * W * eye, white, scale=(1.0, 0.45, 0.62 * (1 - lids * 0.5)), seg=8, rings=5))
        P.append(ball((s * ex * 0.97, fy + W * 0.105, ez - lids * 0.004), 0.105 * W * eye, iris, scale=(1, 0.5, 1.05), seg=7, rings=5))
        if lids:
            P.append(slab((0.42 * W * eye, 0.05 * W, 0.12 * W), (s * ex, fy + W * 0.07, ez + 0.09 * W * eye), shade(skin, 0.86), bev=0.004))
        if brow:
            P.append(slab((0.56 * W, 0.17 * W, brow_h), (s * W * 0.42, fy + W * 0.07, z(0.6)), brow, bev=0.006, rot=(0, s * frown, -s * 0.12)))
        if ear:
            P.append(ball((s * W * 0.99, y + W * 0.12, z(0.44)), 0.21 * W * ear, skin, scale=(0.5, 0.75, 1.25), seg=7, rings=5))
    if mouth_c:
        P.append(slab((0.5 * W, 0.05 * W, 0.075 * W), (0, fy + W * 0.075, z(0.195)), mouth_c, bev=0.003, rot=(0, mouth, 0)))
    part("Head", *P)
    return dict(W=W, H=H, y=y, z=z, fy=fy, top=z(1.0))


SKULL = [(0.05, 0.62, 0.62), (0.17, 0.80, 0.82), (0.31, 0.93, 0.95), (0.43, 1.0, 1.04), (0.53, 0.99, 1.09), (0.62, 1.0, 1.1), (0.74, 0.97, 1.08), (0.88, 0.80, 0.92), (0.965, 0.48, 0.56), (1.0, 0.16, 0.18)]


def hair(f, col, rows, k=1.09, n=16):
    """Hair that lies on the skull: rows of (t, front) or (t, front, extra); front is how far forward of the ears it comes
    (-0.3 behind them .. 1 the brow), extra puffs it out. It follows the skull's own sections, so skin never shows through."""
    W, z = f["W"], f["z"]
    out = []
    for r in rows:
        t, fr, ex = (*r, 0.0)[:3]
        i = max(1, next((j for j, q in enumerate(SKULL) if q[0] >= t), len(SKULL) - 1))
        a, c = SKULL[i - 1], SKULL[i]
        u = max(0.0, min(1.0, (t - a[0]) / (c[0] - a[0])))
        w, b = a[1] + (c[1] - a[1]) * u, a[2] + (c[2] - a[2]) * u
        out.append(ring(z(t) + (0.012 if t > 0.9 else 0), W * w * k + W * ex, W * 1.02 * k + W * ex, cy=f["y"], n=n, sq=0.15, front=fr, back=b))
    return loft(out, col)


def neck(col, r=0.055, r2=None):
    a, b = J("Neck"), J("Neck", 1)
    r2 = r2 or r * 0.95
    n = 10
    rings = [ring(a.z - 0.05, r * 1.35, cy=a.y, n=n), ring(a.z + 0.01, r, cy=a.y - 0.003, n=n), ring(b.z + 0.03, r2, cy=b.y + 0.012, n=n)]
    part(lambda co: {"Spine2": 1 - ss(a.z - 0.05, a.z + 0.03, co.z), "Neck": ss(a.z - 0.05, a.z + 0.03, co.z)}, loft(rings, col))


def torso(rows, col, n=18, bands=None):
    """rows: (z, half width, depth, y offset, squareness, front, back)."""
    rings = []
    for r in rows:
        r = list(r) + [0.0, 0.2, 1.0, 1.0][len(r) - 3:]
        rings.append(ring(r[0], r[1], r[2], cy=r[3], n=n, sq=r[4], front=r[5], back=r[6]))
    o = loft(rings, col, bands=bands)
    part(w_torso, o)
    return o


def belly(z):
    """Where the spine line runs at a height (so clothes follow a stoop)."""
    hz, nz = SK["Hips"][0].z, SK["Neck"][0].z
    return SK["Neck"][0].y * (max(0.0, min(1.0, (z - hz) / (nz - hz)))) ** 2


# ------------------------------------------------------------------ assembly
def assemble(name, smooth=38):
    for o, how in PARTS:
        groups = {}
        fn = how if callable(how) else None
        for v in o.data.vertices:
            w = fn(v.co) if fn else {how: 1.0}
            w = sorted(((b, k) for b, k in w.items() if k > 0.004), key=lambda x: -x[1])[:4]
            s = sum(k for _, k in w)
            for b, k in w:
                g = groups.get(b) or o.vertex_groups.new(name=(b if b.startswith("dangle_") else MX + b))
                groups[b] = g
                g.add([v.index], k / s, "REPLACE")
    objs = [o for o, _ in PARTS]
    ctx = bpy.context
    for o in ctx.scene.objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    ctx.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = objs[0]
    o.name = o.data.name = name
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    bm.to_mesh(o.data)
    bm.free()
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(smooth))
    for d in o.data.color_attributes["Color"].data:  # a hair over 1.0 wraps to 0 when the export quantises it
        d.color = [min(0.998, max(0.0, k)) for k in d.color[:3]] + [1.0]
    o.data.color_attributes.active_color = o.data.color_attributes["Color"]
    return o


def armature(who, body):
    root = bpy.data.objects.new(who, None)
    bpy.context.scene.collection.objects.link(root)
    d = bpy.data.armatures.new("rig")
    arm_ = bpy.data.objects.new(who + "_rig", d)
    bpy.context.scene.collection.objects.link(arm_)
    arm_.parent = root
    arm_["mc_convention"] = "mixamo"
    for o in bpy.context.scene.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = arm_
    arm_.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    nm = lambda b: b if b.startswith("dangle_") else MX + b  # noqa: E731
    for k, (h, t, par) in SK.items():
        b = d.edit_bones.new(nm(k))
        b.head, b.tail, b.roll = h, t, 0
    for k, (h, t, par) in SK.items():
        if par:
            d.edit_bones[nm(k)].parent = d.edit_bones[nm(par)]
    bpy.ops.object.mode_set(mode="OBJECT")
    m = body.modifiers.new("Armature", "ARMATURE")
    m.object = arm_
    return root, arm_
