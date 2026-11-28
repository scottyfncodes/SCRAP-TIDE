"""Reforged pass: custom-geometry helpers on top of the sloop kit (creative/3d-sloop/upgrades/_sloopkit.py).

The sloop kit gives boxes, cylinders and rods. These give the things salvage is actually made of: bent tube frames
(`tube`, `fillet`), pressed sheet panels cut to an outline (`panel`), lofted skins (`sheet`), turned shapes such as
tanks, drums and cones (`lathe`), corrugated sheet (`corrugated`), webbing (`strap`) and rings at any angle (`ring`).

Everything takes GAME coordinates (y up, z toward the bow, so +x is the PORT side; metres; y = 0 at the waterline).
(The sloop kit's notes call +x starboard. It is not: the frame is right-handed.)
"""
import math
import bpy, bmesh
from mathutils import Vector
from _sloopkit import g2b, mesh_obj, geo, prim, box, rod


def outward(o, weld=0.0004):
    """Weld coincident vertices and make the normals consistent, pointing out (the game rebuilds flat normals from
    the winding, and its weathering reads them: rust streaks run down faces, sun bleaches tops)."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    if weld: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free(); o.data.update()
    return o


def arc(cu, cv, r, a0, a1, n):
    """Points on a circle in a 2D outline (angles in degrees)."""
    return [(cu + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)), cv + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


def fillet(pts, rad, steps=3):
    """Round the corners of a polyline (a bent tube instead of a mitred one)."""
    out = [tuple(pts[0])]
    for i in range(1, len(pts) - 1):
        p0, p1, p2 = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[i + 1])
        a, b = p0 - p1, p2 - p1
        d = min(rad, a.length * 0.45, b.length * 0.45)
        A, B = p1 + a.normalized() * d, p1 + b.normalized() * d
        for k in range(steps + 1):
            t = k / steps
            out.append(tuple((1 - t) ** 2 * A + 2 * (1 - t) * t * p1 + t ** 2 * B))
    out.append(tuple(pts[-1]))
    return out


def tube(name, material, pts, r, n=6, r_end=None, spin=0.0):
    """A pipe swept along a polyline of game points, mitred at the bends and capped. `r_end` tapers it."""
    P = [g2b(*p) for p in pts]
    N = len(P)
    verts, faces, nrm = [], [], None
    for i, p in enumerate(P):
        tin = (P[i] - P[i - 1]).normalized() if i > 0 else None
        tout = (P[i + 1] - P[i]).normalized() if i < N - 1 else None
        t = tout if tin is None else tin if tout is None else (tin + tout).normalized()
        if nrm is None:
            up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
            nrm = (up - t * up.dot(t)).normalized()
        else:
            nrm = (nrm - t * nrm.dot(t)).normalized()
        b = t.cross(nrm)
        k = 1.0 if tin is None or tout is None else 1.0 / max(0.6, tin.dot(t))
        rr = (r if r_end is None else r + (r_end - r) * i / (N - 1)) * k
        for j in range(n):
            a = spin + 2 * math.pi * j / n
            verts.append(p + (nrm * math.cos(a) + b * math.sin(a)) * rr)
    for i in range(N - 1):
        for j in range(n):
            a, c = i * n + j, i * n + (j + 1) % n
            faces.append((a, c, c + n, a + n))
    faces.append(tuple(range(n))[::-1])
    faces.append(tuple(range((N - 1) * n, N * n)))
    return outward(mesh_obj(name, verts, faces, material), 0)


def panel(name, material, outline, to3d, t=0.03):
    """A pressed-sheet panel: one face cut to a 2D outline (wheel arches and all), placed by to3d(u, v) -> game
    point, `t` thick. Keep to3d planar so the face stays flat."""
    verts = [g2b(*to3d(u, v)) for u, v in outline]
    o = mesh_obj(name, verts, [tuple(range(len(verts)))], material)
    if t: geo.solidify(o, t)
    return outward(o, 0)


def sheet(name, material, fn, nu, nv, t=0.0):
    """A lofted skin: fn(u, v) -> game point over 0..1 x 0..1, nu x nv quads, optionally `t` thick."""
    verts = [g2b(*fn(i / nu, j / nv)) for i in range(nu + 1) for j in range(nv + 1)]
    faces = [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)]
    o = mesh_obj(name, verts, faces, material)
    if t: geo.solidify(o, t)
    return outward(o, 0)


def lathe(name, material, a, d, profile, n=12, arc=None, phase=0.0):
    """Turn a profile [(distance along the axis, radius), ...] about the axis from game point `a` along `d`.
    A radius of 0 closes the end. `arc` (degrees from 'up', toward -x for a fore-and-aft axis) turns only part of it."""
    A, D = g2b(*a), g2b(*d).normalized()
    up = Vector((0, 0, 1)) if abs(D.z) < 0.9 else Vector((1, 0, 0))
    U = (up - D * up.dot(D)).normalized()
    V = D.cross(U)
    full = arc is None
    a0, a1 = (0.0, 360.0) if full else arc
    m = n if full else n + 1
    verts, rings = [], []
    for s, r in profile:
        c = A + D * s
        if r <= 1e-6:
            rings.append([len(verts)]); verts.append(c)
            continue
        ring = []
        for k in range(m):
            ang = math.radians(a0 + (a1 - a0) * k / n) + phase
            ring.append(len(verts)); verts.append(c + (U * math.cos(ang) + V * math.sin(ang)) * r)
        rings.append(ring)
    faces = []
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(n):
            k2 = (k + 1) % m if full else k + 1
            if len(r0) == 1 and len(r1) == 1: continue
            if len(r0) == 1: faces.append((r0[0], r1[k], r1[k2]))
            elif len(r1) == 1: faces.append((r0[k], r1[0], r0[k2]))
            else: faces.append((r0[k], r1[k], r1[k2], r0[k2]))
    return outward(mesh_obj(name, verts, faces, material), 0)


def corrugated(name, material, origin, du, dv, w, h, pitch=0.09, amp=0.014, t=0.008):
    """Corrugated sheet: from game point `origin`, `w` along unit `du` (across the ribs) and `h` along unit `dv`."""
    O, DU, DV = Vector(origin), Vector(du).normalized(), Vector(dv).normalized()
    Nn = DU.cross(DV).normalized()
    n = max(2, int(round(w / (pitch / 2))))
    verts, faces = [], []
    for i in range(n + 1):
        off = amp if i % 2 else -amp
        for v in (0.0, h):
            p = O + DU * (w * i / n) + DV * v + Nn * off
            verts.append(g2b(p.x, p.y, p.z))
    for i in range(n):
        faces.append((i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1))
    o = mesh_obj(name, verts, faces, material)
    if t: geo.solidify(o, t)
    return outward(o, 0)


def strap(name, material, pts, width, t=0.008, across=(1, 0, 0)):
    """Flat webbing along a polyline of game points, `width` wide in the `across` direction."""
    A = Vector(across).normalized() * (width / 2)
    verts = []
    for p in pts:
        q = Vector(p)
        verts += [g2b(*(q - A)), g2b(*(q + A))]
    faces = [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(len(pts) - 1)]
    o = mesh_obj(name, verts, faces, material)
    geo.solidify(o, t)
    return outward(o, 0)


def ring(name, material, c, R, r, normal=(0, 1, 0), seg=14, mseg=5, a0=0.0, a1=360.0):
    """A torus (or an arc of one, a0..a1 degrees) about any axis: tyres, hoops, U-bolts, steering wheels."""
    Nn = g2b(*normal).normalized()
    up = Vector((0, 0, 1)) if abs(Nn.z) < 0.9 else Vector((1, 0, 0))
    U = (up - Nn * up.dot(Nn)).normalized()
    V = Nn.cross(U)
    C = g2b(*c)
    full = abs((a1 - a0) - 360.0) < 1e-6
    m = seg if full else seg + 1
    verts = []
    for i in range(m):
        a = math.radians(a0 + (a1 - a0) * i / seg)
        radial = U * math.cos(a) + V * math.sin(a)
        for j in range(mseg):
            b = 2 * math.pi * j / mseg
            verts.append(C + radial * (R + r * math.cos(b)) + Nn * (r * math.sin(b)))
    faces = []
    for i in range(seg):
        i2 = (i + 1) % m if full else i + 1
        for j in range(mseg):
            j2 = (j + 1) % mseg
            faces.append((i * mseg + j, i2 * mseg + j, i2 * mseg + j2, i * mseg + j2))
    if not full:
        faces.append(tuple(range(mseg))[::-1])
        faces.append(tuple(range(seg * mseg, m * mseg)))
    return outward(mesh_obj(name, verts, faces, material), 0)


def plate(name, material, outline, to3d, t=0.012):
    """Alias of panel for bolted-on plates and signs (thinner by default)."""
    return panel(name, material, outline, to3d, t)


def bolts(name, material, pts, s=0.03, n=(1, 0, 0)):
    """Bolt heads / rivets: small blocks at game points, proud along `n`."""
    N = Vector(n).normalized() * (s * 0.35)
    return [box(name, material, tuple(Vector(p) + N), (s, s, s)) for p in pts]
