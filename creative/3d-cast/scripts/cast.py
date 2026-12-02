"""SCRAP TIDE: the Reforged cast (C1, docs/visual-audit/, STYLE-GUIDE §14). Authored for GITCRAFT MeshCraft `run_script`.

    run_script {"path": ".../creative/3d-cast/scripts/cast.py",
                "args": {"person": "captain", "stage": "blockout", "out_dir": ".../creative/3d-cast/captain",
                         "palette": ".../creative/3d-waterworld/tidebreakers-waterworld-palette.json"}}

Every person is DESIGNED, not generated: their own proportions (`SKELETON` built from their own body numbers), their own
silhouette, kit and idle. The only shared parts are what the game depends on: the 22 Mixamo-named bones (so the
procedural gait, the helm IK, the shovel socket and every clip keep working), skinning, clip authoring and the bake.

Stages:
  blockout    massing on the rig: silhouette, proportions, kit and colour blocking, each person's idle, playable in the
              game behind ?cast=c1. Rigid parts with short blends at the joints.
  production  (after the blockout review) the same skeleton and clips, refined geometry.

Front = -Y (=> +Z in three.js). Origin between the feet. T-pose bind (arms along ±X), as MeshCraft's skeleton.
"""
import json, math, os, zlib, importlib
import bmesh
from mathutils import Matrix, Vector

A = args  # noqa: F821
PAL = Palette.from_file(A["palette"])  # noqa: F821
WHO = A["person"]
STAGE = A.get("stage", "blockout")
OUT = A["out_dir"]
bpy_ = bpy  # noqa: F821
B = importlib.import_module("engine.procedural.builders")
MX = B.MIXAMO
DOWN = B.ARMS_DOWN

kit.reset()  # noqa: F821
M = kit.Materials(PAL, {}, prefix="TBX")  # noqa: F821


def mat(hexcol):
    role = "c" + hexcol.lstrip("#").lower()
    if role not in M.mats:
        M.add(role, hexcol, rough=0.85)
    return M[role]


# ------------------------------------------------------------------ geometry helpers
def ring(n, rx, ry, z, cx=0.0, cy=0.0, a0=0.0, sq=0.0):
    pts = []
    for i in range(n):
        a = a0 + math.tau * i / n
        c, s = math.cos(a), math.sin(a)
        if sq:
            c = math.copysign(abs(c) ** (1 - sq), c)
            s = math.copysign(abs(s) ** (1 - sq), s)
        pts.append(Vector((cx + rx * c, cy + ry * s, z)))
    return pts


def loft(name, rings, material, smooth=False):
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(rings[0])
    for i in range(len(vs) - 1):
        for j in range(n):
            bm.faces.new((vs[i][j], vs[i][(j + 1) % n], vs[i + 1][(j + 1) % n], vs[i + 1][j]))
    bm.faces.new(list(reversed(vs[0])))
    bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy_.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy_.data.objects.new(name, me)
    bpy_.context.scene.collection.objects.link(o)
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = smooth
    return o


def tube(name, a, b, radii, material, n=7, flat=1.0):
    """A tapered limb from a to b (radii sampled along it). Few sides: the cut-plate facets read at phone size."""
    a, b = Vector(a), Vector(b)
    L = (b - a).length
    rings = [ring(n, r, r * flat, L * i / (len(radii) - 1), a0=math.pi / n) for i, r in enumerate(radii)]
    o = loft(name, rings, material)
    q = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    o.data.transform(Matrix.Translation(a) @ q.to_matrix().to_4x4())
    return o


def box(name, size, loc, material, rot=(0, 0, 0), taper=0.0):
    o = kit.box(name, size, loc, material, taper=taper)  # noqa: F821
    if any(rot):
        tf(o, rot, loc)
    return o


def cyl(name, r, depth, loc, material, axis="Z", n=8, r2=None, rot=(0, 0, 0)):
    o = kit.cylinder(name, r, depth, loc, axis=axis, verts=n, mat=material, r2=r2)  # noqa: F821
    if any(rot):
        tf(o, rot, loc)
    return o


def blob(name, r, loc, material, scale=(1, 1, 1), sub=1):
    return kit.ico(name, r, loc, material, sub=sub, scale=scale)  # noqa: F821


def tf(o, rot=(0, 0, 0), pivot=(0, 0, 0), move=(0, 0, 0)):
    p = Vector(pivot)
    R = Matrix.Translation(p) @ (Matrix.Rotation(rot[2], 4, "Z") @ Matrix.Rotation(rot[1], 4, "Y") @ Matrix.Rotation(rot[0], 4, "X")) @ Matrix.Translation(-p)
    o.data.transform(Matrix.Translation(Vector(move)) @ R)
    o.data.update()
    return o


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ each person's own skeleton
def skeleton(P):
    """The 22 Mixamo bones placed from a person's body numbers (metres):
    hip (hip-joint height), torso (hips to neck base), neck, head, clav (half shoulder width), upper, fore, hand,
    stance (hip-joint half width), foot, hunch (how far forward the neck base sits: a stoop), lean (head further on)."""
    hz, T = P["hip"], P["torso"]
    fr = [0.10, 0.12, 0.12, 0.13]
    zs = [hz]
    for f in fr:
        zs.append(zs[-1] + T * f / 0.47)
    hun = P.get("hunch", 0.0)
    fy = lambda z: -hun * ((z - hz) / T) ** 2  # noqa: E731
    names = ["Hips", "Spine", "Spine1", "Spine2"]
    SK = {}
    for i, nm in enumerate(names):
        SK[nm] = ((0, fy(zs[i]), zs[i]), (0, fy(zs[i + 1]), zs[i + 1]), names[i - 1] if i else None)
    nz0, nz1 = zs[4], zs[4] + P["neck"]
    ny1 = fy(zs[4]) - P.get("lean", 0.0) * 0.5
    SK["Neck"] = ((0, fy(zs[4]), nz0), (0, ny1, nz1), "Spine2")
    hy = ny1 - P.get("lean", 0.0) * 0.5
    SK["Head"] = ((0, ny1, nz1), (0, hy, nz1 + P["head"]), "Neck")
    sz = zs[3] + (zs[4] - zs[3]) * 0.69
    sy = fy(sz)
    x0, x1 = 0.05, P["clav"]
    xa = x1 + P["upper"]
    xf = xa + P["fore"]
    SK["LeftShoulder"] = ((x0, sy, sz), (x1, sy, sz), "Spine2")
    SK["LeftArm"] = ((x1, sy, sz), (xa, sy, sz), "LeftShoulder")
    SK["LeftForeArm"] = ((xa, sy, sz), (xf, sy, sz), "LeftArm")
    SK["LeftHand"] = ((xf, sy, sz), (xf + P["hand"], sy, sz), "LeftForeArm")
    st, ank = P["stance"], 0.09
    kz = ank + (hz - 0.03 - ank) * P.get("knee", 0.5)
    SK["LeftUpLeg"] = ((st, 0, hz - 0.03), (st, 0, kz), "Hips")
    SK["LeftLeg"] = ((st, 0, kz), (st, 0, ank), "LeftUpLeg")
    SK["LeftFoot"] = ((st, 0, ank), (st, -P["foot"] * 0.6, 0.03), "LeftLeg")
    SK["LeftToeBase"] = ((st, -P["foot"] * 0.6, 0.03), (st, -P["foot"], 0.03), "LeftFoot")
    for k, (h, t, par) in list(SK.items()):
        if k.startswith("Left"):
            SK["Right" + k[4:]] = ((-h[0], h[1], h[2]), (-t[0], t[1], t[2]), par.replace("Left", "Right") if par.startswith("Left") else par)
    return SK


# ------------------------------------------------------------------ skinning (rigid parts, short blends at joints)
PARTS = []  # (object, bone | "TORSO" | "SKIRT")
SK = {}
CHILD = {"LeftArm": "LeftForeArm", "LeftForeArm": "LeftHand", "LeftUpLeg": "LeftLeg", "LeftLeg": "LeftFoot",
         "RightArm": "RightForeArm", "RightForeArm": "RightHand", "RightUpLeg": "RightLeg", "RightLeg": "RightFoot",
         "Spine": "Spine1", "Spine1": "Spine2", "Neck": "Head", "LeftShoulder": "LeftArm", "RightShoulder": "RightArm"}


def part(bone, *objs):
    for o in objs:
        PARTS.append((o, bone))
    return objs


def J(name, end=0):
    """A joint position: the head (0) or tail (1) of a bone."""
    return Vector(SK[name][end])


def torso_bone(z):
    for nm in ("Spine2", "Spine1", "Spine"):
        if z >= SK[nm][0][2]:
            return nm if z < SK["Neck"][0][2] else "Neck"
    return "Hips"


def weights_for(co, bone):
    if bone == "TORSO":
        bone = torso_bone(co.z)
        if bone == "Spine2" and abs(co.x) > 0.6 * SK["LeftShoulder"][1][0]:
            side = ("Left" if co.x > 0 else "Right") + "Shoulder"
            return {"Spine2": 0.6, side: 0.4}
        return {bone: 1.0}
    if bone == "SKIRT":  # smock and coat tails: ride the hips, swing with the nearer thigh
        side = "LeftUpLeg" if co.x > 0 else "RightUpLeg"
        k = smoothstep(0.02, 0.14, abs(co.x)) * smoothstep(SK["Hips"][0][2], SK["LeftLeg"][0][2], co.z) * 0.6
        return {"Hips": 1 - k, side: k}
    h, t, par = SK[bone]
    h, t = Vector(h), Vector(t)
    d = t - h
    L = max(d.length, 1e-4)
    s = (co - h).dot(d / L)
    bl = 0.05
    w = {bone: 1.0}
    if par and par != "Hips" and s < bl and bone not in ("LeftUpLeg", "RightUpLeg"):
        k = 0.5 * (1 - max(0.0, s) / bl)
        w = {bone: 1 - k, par: k}
    ch = CHILD.get(bone)
    if ch and s > L - bl:
        k = min(0.5, 0.5 * (s - (L - bl)) / bl)
        w[bone] = w.get(bone, 1) - k
        w[ch] = k
    return w


def build_body():
    objs = []
    for o, bone in PARTS:
        groups = {}
        for v in o.data.vertices:
            for bn, wt in weights_for(o.matrix_world @ v.co, bone).items():
                if wt <= 0:
                    continue
                g = groups.get(bn) or o.vertex_groups.new(name=MX + bn)
                groups[bn] = g
                g.add([v.index], wt, "REPLACE")
        objs.append(o)
    body = kit.join(objs, WHO + "_mesh")  # noqa: F821
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    bm.to_mesh(body.data)
    bm.free()
    return body


# ------------------------------------------------------------------ shared body parts (cut-plate: flat planes, few sides)
def limb(bone, radii, material, flat=1.0, n=7, extend=0.0):
    h, t = J(bone), J(bone, 1)
    d = (t - h).normalized()
    return part(bone, tube(bone.lower(), h - d * extend, t + d * extend, radii, material, n=n, flat=flat))


def arm_side(side, sleeve, fore_mat, r_up, r_fore):
    s = side
    limb(s + "Arm", r_up, sleeve, flat=0.9)
    limb(s + "ForeArm", r_fore, fore_mat, flat=0.85)


def mitt(side, material, size=1.0):
    """A cut-plate hand: palm block, a finger slab and a thumb, big enough to read (style guide §14.2)."""
    h = J(side + "Hand")
    sx = 1 if side == "Left" else -1
    L = SK[side + "Hand"][1][0] - SK[side + "Hand"][0][0]
    palm = box("palm", (abs(L) * 0.75 * size, 0.05 * size, 0.09 * size), (h.x + sx * abs(L) * 0.35 * size, h.y, h.z), material)
    fing = box("fing", (abs(L) * 0.55 * size, 0.045 * size, 0.085 * size), (h.x + sx * abs(L) * 0.95 * size, h.y - 0.008, h.z - 0.006), material)
    thumb = box("thumb", (0.05 * size, 0.04 * size, 0.035 * size), (h.x + sx * 0.03 * size, h.y - 0.04 * size, h.z + 0.01), material, rot=(0, 0, sx * 0.5))
    part(side + "Hand", palm, fing, thumb)


def boot(side, material, size=(0.13, 0.27, 0.13), sole="#2A2622", shaft=0.0, shaft_mat=None):
    a = J(side + "Foot")
    sx = 1 if side == "Left" else -1
    w, L, h = size
    toe = J(side + "ToeBase", 1)
    cy = (a.y + 0.05 + toe.y) / 2
    b = box("boot", (w, L, h), (a.x + sx * 0.005, cy, h / 2 + 0.015), material, taper=0.08)
    s = box("sole", (w + 0.01, L + 0.01, 0.03), (a.x + sx * 0.005, cy, 0.015), mat(sole))
    part(side + "Foot", b, s)
    if shaft:
        part(side + "Leg", tube("shaft", (a.x, a.y, 0.05), (a.x, a.y, shaft), [w * 0.55, w * 0.58], shaft_mat or material))


def head_block(skin, hair=None, beard=None, brows="#2A2018", eyes="#1E1A16", jaw=1.0, width=1.0, nose=1.0):
    """A cut-plate head (portrait language): an eight-sided skull, a flat brow plane, a nose wedge, single dark eyes."""
    h0, h1 = J("Head"), J("Head", 1)
    H = (h1 - h0).length
    cz, cy = h0.z + H * 0.45, h0.y
    W = 0.105 * width * H / 0.29
    rings = [ring(8, W * 0.55 * jaw, W * 0.7, h0.z + H * 0.02, cy=cy - 0.005, a0=math.pi / 8),
             ring(8, W * 0.88, W * 0.95, h0.z + H * 0.30, cy=cy, a0=math.pi / 8),
             ring(8, W, W * 1.02, h0.z + H * 0.62, cy=cy + 0.005, a0=math.pi / 8),
             ring(8, W * 0.86, W * 0.9, h0.z + H * 0.86, cy=cy + 0.01, a0=math.pi / 8),
             ring(8, W * 0.45, W * 0.5, h0.z + H * 0.97, cy=cy + 0.01, a0=math.pi / 8)]
    skull = loft("skull", rings, skin)
    fz = cy - W * 1.0
    brow = box("brow", (W * 1.55, 0.03, 0.03), (0, fz + 0.005, h0.z + H * 0.6), mat(brows))
    nose_w = tube("nose", (0, fz - 0.005, h0.z + H * 0.57), (0, fz - 0.04 * nose, h0.z + H * 0.38), [0.018, 0.026 * nose], skin, n=4)
    eye_l = box("eye", (0.026, 0.012, 0.016), (W * 0.42, fz + 0.006, h0.z + H * 0.51), mat(eyes))
    eye_r = box("eye", (0.026, 0.012, 0.016), (-W * 0.42, fz + 0.006, h0.z + H * 0.51), mat(eyes))
    ears = [box("ear", (0.02, 0.04, 0.06), (s * W * 0.98, cy + 0.01, h0.z + H * 0.47), skin) for s in (1, -1)]
    part("Head", skull, brow, nose_w, eye_l, eye_r, *ears)
    if beard:
        part("Head", loft("beard", [ring(8, W * 0.62 * jaw, W * 0.55, h0.z - H * 0.08, cy=cy - W * 0.45, a0=math.pi / 8),
                                     ring(8, W * 0.95, W * 0.75, h0.z + H * 0.22, cy=cy - W * 0.3, a0=math.pi / 8),
                                     ring(8, W * 0.9, W * 0.6, h0.z + H * 0.42, cy=cy - W * 0.35, a0=math.pi / 8)], mat(beard)))
        part("Head", box("mouth", (0.05, 0.02, 0.012), (0, fz - 0.006, h0.z + H * 0.3), mat("#4A2A22")))
    else:
        part("Head", box("mouth", (0.045, 0.012, 0.01), (0, fz + 0.002, h0.z + H * 0.27), mat("#6A3A30")))
    return W, H


# ------------------------------------------------------------------ clips: shared, plus each person's own idle
LOC_K = 1.0
_loc0 = B._loc


def _loc(arm, bone, off, frame):  # hip translations in shared clips scale with this person's hip height
    return _loc0(arm, bone, tuple(c * LOC_K for c in off), frame)


B._loc = _loc
_rot = B._rot


def a_sit(arm):  # seated at a helm (the game poses the helm over Idle; this is the fallback)
    def pose(t, f):
        s = math.sin(t * 2 * math.pi)
        _loc(arm, "Hips", (0, 0.05, -0.45), f)
        for side in ("Left", "Right"):
            _rot(arm, side + "UpLeg", [("X", -82)], f)
            _rot(arm, side + "Leg", [("X", 78)], f)
        _rot(arm, "Spine1", [("X", 4 + 1.5 * s)], f)
        _rot(arm, "LeftArm", [("Y", DOWN - 10), ("X", -35)], f)
        _rot(arm, "LeftForeArm", [("Z", 50)], f)
        _rot(arm, "RightArm", [("Y", -DOWN + 15), ("X", -45)], f)
        _rot(arm, "RightForeArm", [("Z", -30)], f)
    return B._cycle(arm, "Sit", 80, pose, step=5)


def a_dig(arm):
    def pose(t, f):
        dn = max(0.0, math.sin(t * 2 * math.pi))
        _loc(arm, "Hips", (0, 0.02, -0.04 - 0.07 * dn), f)
        _rot(arm, "Spine", [("X", 14 + 16 * dn)], f)
        _rot(arm, "Spine1", [("X", 6 + 6 * dn)], f)
        _rot(arm, "Head", [("X", -8)], f)
        _rot(arm, "LeftUpLeg", [("X", -22 - 10 * dn)], f)
        _rot(arm, "LeftLeg", [("X", 28 + 18 * dn)], f)
        _rot(arm, "RightUpLeg", [("X", 10)], f)
        _rot(arm, "RightLeg", [("X", 14 + 12 * dn)], f)
        _rot(arm, "RightArm", [("Y", -DOWN - 6), ("X", -52 - 15 * dn)], f)
        _rot(arm, "RightForeArm", [("Z", -12)], f)
        _rot(arm, "LeftArm", [("Y", DOWN + 4), ("X", -74 - 15 * dn)], f)
        _rot(arm, "LeftForeArm", [("Z", 38)], f)
    return B._cycle(arm, "Dig", 30, pose, loop=True, step=3)


def a_cheer_people(arm, style):
    """Not the same Y for everyone: the captain punches one fist up, Tomas lifts his gaff, Juno shakes the wrench."""
    def pose(t, f):
        s = math.sin(t * 4 * math.pi)
        _loc(arm, "Hips", (0, 0, 0.04 * abs(s)), f)
        if style == "fist":
            _rot(arm, "RightArm", [("Y", -DOWN + 150 + 8 * s)], f)
            _rot(arm, "RightForeArm", [("Z", -20)], f)
            _rot(arm, "LeftArm", [("Y", DOWN - 10), ("X", -20)], f)
            _rot(arm, "LeftForeArm", [("Z", 70)], f)
            _rot(arm, "Head", [("X", -12)], f)
        elif style == "gaff":
            _rot(arm, "RightArm", [("Y", -DOWN + 120 + 10 * s), ("X", -20)], f)
            _rot(arm, "RightForeArm", [("Z", -10)], f)
            _rot(arm, "LeftArm", [("Y", DOWN - 30 - 10 * s)], f)
            _rot(arm, "Spine1", [("X", -6)], f)
        else:
            _rot(arm, "RightArm", [("Y", -DOWN + 110), ("X", -30)], f)
            _rot(arm, "RightForeArm", [("Z", -40 - 25 * s)], f)
            _rot(arm, "LeftArm", [("Y", DOWN - 20)], f)
            _rot(arm, "LeftForeArm", [("Z", 60)], f)
            _rot(arm, "Hips", [("Y", 8 * s)], f)
    return B._cycle(arm, "Cheer", 40, pose, step=4)


def a_idle_captain(arm):
    """The skipper scans the horizon: weight back on the heels, a hand up to shade the eyes, a slow look round."""
    def pose(t, f):
        s = math.sin(t * 2 * math.pi)
        up = smoothstep(0.25, 0.4, t) * (1 - smoothstep(0.7, 0.85, t))
        _loc(arm, "Hips", (0.012 * s, 0, -0.01), f)
        _rot(arm, "Spine1", [("X", -3 + 1.5 * s)], f)
        _rot(arm, "Head", [("Z", 22 * math.sin(t * 2 * math.pi + 0.4) * up + 6 * s), ("X", -4 * up)], f)
        _rot(arm, "LeftArm", [("Y", DOWN - 6), ("X", 6)], f)
        _rot(arm, "LeftForeArm", [("Z", 40)], f)  # hand on the hip
        _rot(arm, "RightArm", [("Y", -DOWN + (DOWN + 40) * up), ("X", -55 * up)], f)
        _rot(arm, "RightForeArm", [("Z", -12 - 120 * up)], f)
        _rot(arm, "LeftUpLeg", [("Y", -4)], f)
        _rot(arm, "RightUpLeg", [("Y", 4)], f)
    return B._cycle(arm, "Idle", 120, pose, step=6)


def a_idle_tomas(arm):
    """The old trawlerman leans on his gaff, checks a line through his fingers, scratches his beard."""
    def pose(t, f):
        s = math.sin(t * 2 * math.pi)
        tug = max(0.0, math.sin(t * 6 * math.pi)) * smoothstep(0.1, 0.2, t) * (1 - smoothstep(0.45, 0.55, t))
        scratch = smoothstep(0.62, 0.7, t) * (1 - smoothstep(0.85, 0.93, t))
        _loc(arm, "Hips", (0, -0.01, -0.02 + 0.005 * s), f)
        _rot(arm, "Spine", [("X", 4)], f)
        _rot(arm, "Spine1", [("X", 4 + 1.5 * s)], f)
        _rot(arm, "Head", [("X", -8 + 6 * tug), ("Z", 8 * s)], f)
        _rot(arm, "RightArm", [("Y", -DOWN + 6), ("X", -28)], f)  # on the gaff, planted just ahead
        _rot(arm, "RightForeArm", [("Z", -20)], f)
        _rot(arm, "LeftArm", [("Y", DOWN - 4 - 22 * scratch), ("X", -38 - 22 * scratch + 8 * tug)], f)  # the line at his chest
        _rot(arm, "LeftForeArm", [("Z", 75 + 45 * scratch + 12 * tug)], f)
        _rot(arm, "LeftUpLeg", [("X", -6)], f)
        _rot(arm, "LeftLeg", [("X", 10)], f)
    return B._cycle(arm, "Idle", 120, pose, step=6)


def a_idle_juno(arm):
    """The mechanic wipes her wrench, gives it a spin, glances up: never still."""
    def pose(t, f):
        s = math.sin(t * 2 * math.pi)
        wipe = math.sin(t * 8 * math.pi)
        spin = smoothstep(0.6, 0.66, t) * (1 - smoothstep(0.74, 0.8, t))
        _loc(arm, "Hips", (0.02, 0, -0.008), f)
        _rot(arm, "Hips", [("Y", -6), ("Z", 4)], f)  # weight on one hip
        _rot(arm, "Spine1", [("Z", -3), ("X", 3 * s)], f)
        _rot(arm, "Head", [("X", 12 - 18 * spin), ("Z", 6 * s)], f)
        _rot(arm, "RightArm", [("Y", -DOWN + 15), ("X", -40)], f)
        _rot(arm, "RightForeArm", [("Z", -75), ("Y", 140 * spin)], f)
        _rot(arm, "LeftArm", [("Y", DOWN - 18), ("X", -42 + 6 * wipe * (1 - spin))], f)
        _rot(arm, "LeftForeArm", [("Z", 80 + 10 * wipe * (1 - spin))], f)
        _rot(arm, "RightUpLeg", [("Y", 6), ("X", -4)], f)
    return B._cycle(arm, "Idle", 120, pose, step=6)


def rig(body, clips):
    root = kit.empty(WHO, (0, 0, 0), kind="ARROWS", size=0.3)  # noqa: F821
    arm_d = bpy_.data.armatures.new("rig")
    arm = bpy_.data.objects.new(WHO + "_rig", arm_d)
    bpy_.context.scene.collection.objects.link(arm)
    arm.parent = root
    arm["mc_convention"] = "mixamo"
    for o in bpy_.context.scene.objects:
        o.select_set(False)
    bpy_.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy_.ops.object.mode_set(mode="EDIT")
    for name, (h, t, par) in SK.items():
        b = arm_d.edit_bones.new(MX + name)
        b.head, b.tail, b.roll = h, t, 0
    for name, (h, t, par) in SK.items():
        if par:
            arm_d.edit_bones[MX + name].parent = arm_d.edit_bones[MX + par]
    bpy_.ops.object.mode_set(mode="OBJECT")
    mod = body.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    for name, fn in clips:
        fn(arm)
    return root, arm


# ------------------------------------------------------------------ the people
ORANGE, BLUE, RED, PINK, BLEACH = "#D9733A", "#5A9FBF", "#C2443A", "#D69A94", "#EDE6D6"  # style guide §5a accents


def captain():
    """The salvage skipper. Planted, barrel-chested, feet wide: the one who decides. Silhouette: a wide T, the
    sailcloth sun hat over a life vest worn as armour. Kit: a tow rope over the shoulder, a handheld VHF, deck boots."""
    P = dict(hip=0.84, torso=0.50, neck=0.06, head=0.31, clav=0.24, upper=0.27, fore=0.25, hand=0.12, stance=0.12, foot=0.27, hunch=0.0)
    return P, [("Idle", a_idle_captain), ("Walk", B.a_walk), ("Sit", a_sit), ("Dig", a_dig), ("Cheer", lambda a: a_cheer_people(a, "fist")), ("Interact", B.a_interact)]


def captain_wear():
    skin, jacket, trou, boots = mat("#B98458"), mat("#B9A27A"), mat("#5B5A52"), mat("#55603F")
    hz = SK["Hips"][0][2]
    s2 = SK["Spine2"][0][2]
    nz = SK["Neck"][0][2]
    sh = SK["LeftShoulder"][1][0]
    # body: a barrel of a torso in a sun-bleached canvas work jacket
    part("TORSO", loft("torso", [ring(8, 0.17, 0.12, hz - 0.04, a0=math.pi / 8, sq=0.2), ring(8, 0.18, 0.13, hz + 0.1, a0=math.pi / 8, sq=0.2),
                                ring(8, 0.2, 0.15, s2, cy=-0.01, a0=math.pi / 8, sq=0.25), ring(8, sh + 0.02, 0.13, nz - 0.05, a0=math.pi / 8, sq=0.35),
                                ring(8, 0.09, 0.08, nz + 0.02, a0=math.pi / 8)], jacket))
    part("Neck", tube("neck", J("Neck"), J("Neck", 1) + Vector((0, 0, 0.02)), [0.06, 0.055], skin, n=6))
    W, H = head_block(skin, beard="#3E2E22", brows="#2A2018", jaw=1.1, width=1.08)
    h0 = J("Head")
    # long dark hair at the back, the red scarf at the throat
    part("Head", box("hair", (W * 1.7, 0.08, H * 0.55), (0, h0.y + W * 0.75, h0.z + H * 0.3), mat("#2A2018")))
    part("Neck", loft("scarf", [ring(8, 0.1, 0.09, nz - 0.02, a0=math.pi / 8), ring(8, 0.09, 0.085, nz + 0.06, a0=math.pi / 8)], mat(RED)))
    # the hat: a wide disc of sailcloth with a pool-blue patch, goggles on the band (as in her portrait)
    top = h0.z + H * 0.82
    hat = mat("#CDB27E")
    part("Head", cyl("brim", 0.32, 0.025, (0, h0.y - 0.01, top), hat, n=12),
         cyl("crown", 0.13, 0.13, (0, h0.y, top + 0.07), hat, n=8, r2=0.115),
         cyl("band", 0.134, 0.035, (0, h0.y, top + 0.03), mat("#4A3A2A"), n=8),
         box("patch", (0.12, 0.1, 0.03), (0.19, h0.y - 0.12, top + 0.005), mat(BLUE)),
         cyl("gogL", 0.03, 0.035, (0.045, h0.y - 0.125, top + 0.035), mat("#3A4148"), axis="Y", n=8),
         cyl("gogR", 0.03, 0.035, (-0.045, h0.y - 0.125, top + 0.035), mat("#3A4148"), axis="Y", n=8),
         cyl("lensL", 0.022, 0.04, (0.045, h0.y - 0.13, top + 0.035), mat("#8FB4C0"), axis="Y", n=8),
         cyl("lensR", 0.022, 0.04, (-0.045, h0.y - 0.13, top + 0.035), mat("#8FB4C0"), axis="Y", n=8))
    # the life vest worn as armour: two foam blocks in front, one behind, a collar, bleach-white straps
    vest = mat(ORANGE)
    vz = (s2 + nz) / 2 - 0.02
    part("Spine2", box("vestL", (0.15, 0.1, 0.28), (0.085, -0.15, vz), vest), box("vestR", (0.15, 0.1, 0.28), (-0.085, -0.15, vz), vest),
         box("vestB", (0.34, 0.09, 0.3), (0, 0.15, vz + 0.01), vest),
         box("strap", (0.42, 0.29, 0.035), (0, 0, vz - 0.1), mat(BLEACH)))
    part("Neck", loft("collar", [ring(8, 0.14, 0.13, nz - 0.03, a0=math.pi / 8), ring(8, 0.13, 0.12, nz + 0.04, a0=math.pi / 8)], vest))
    # VHF handheld on the vest, aerial up
    part("Spine2", box("vhf", (0.05, 0.035, 0.11), (0.09, -0.215, vz + 0.05), mat("#1F2326")), cyl("aerial", 0.007, 0.09, (0.105, -0.215, vz + 0.15), mat("#1F2326"), n=4))
    # a tow rope over the left shoulder: a fat coil
    part("Spine2", kit.torus("rope", 0.16, 0.025, (0.07, -0.01, vz + 0.02), axis="Y", mat=mat("#C9B48A"), major=12, minor=5))  # noqa: F821
    # arms: jacket sleeves rolled to the elbow, bare forearms, work gloves
    for side in ("Left", "Right"):
        arm_side(side, jacket, skin, [0.07, 0.065, 0.058], [0.052, 0.05, 0.04])
        mitt(side, mat("#6B4A2E"), 1.25)
        limb(side + "UpLeg", [0.1, 0.09, 0.075], trou)
        limb(side + "Leg", [0.072, 0.07, 0.062], trou)
        boot(side, boots, size=(0.14, 0.3, 0.14), shaft=0.34, shaft_mat=boots)
    part("Hips", box("belt", (0.36, 0.26, 0.06), (0, 0, hz + 0.02), mat("#3B2A1C")))


def tomas():
    """The old trawlerman. Stooped, long arms, bow legs, big hands: forty years hauling nets. Silhouette: a bent
    question mark in faded oilskin under a sou'wester. Kit: a cord of orange trawl floats, chest waders, a heavy gaff."""
    P = dict(hip=0.8, torso=0.5, neck=0.06, head=0.3, clav=0.2, upper=0.29, fore=0.28, hand=0.14, stance=0.13, foot=0.28, hunch=0.13, lean=0.06)
    return P, [("Idle", a_idle_tomas), ("Walk", B.a_walk), ("Interact", B.a_interact), ("Attack", B.a_attack), ("Cheer", lambda a: a_cheer_people(a, "gaff"))]


def tomas_wear():
    skin, oil, wader = mat("#D19C79"), mat("#D2AE48"), mat("#2F3632")
    hz = SK["Hips"][0][2]
    s2, nz = SK["Spine2"][0][2], SK["Neck"][0][2]
    ny = SK["Neck"][0][1]
    sh = SK["LeftShoulder"][1][0]
    # the oilskin smock: a heavy trapezoid to mid-thigh, open at the throat over the wader bib
    part("TORSO", loft("smock", [ring(8, 0.17, 0.14, hz + 0.04, a0=math.pi / 8, sq=0.2), ring(8, 0.19, 0.16, s2, cy=ny * 0.4, a0=math.pi / 8, sq=0.25),
                                ring(8, sh + 0.03, 0.15, nz - 0.05, cy=ny * 0.8, a0=math.pi / 8, sq=0.3), ring(8, 0.1, 0.09, nz + 0.02, cy=ny, a0=math.pi / 8)], oil))
    part("SKIRT", loft("skirt", [ring(8, 0.24, 0.19, hz - 0.3, a0=math.pi / 8, sq=0.2), ring(8, 0.19, 0.155, hz + 0.06, a0=math.pi / 8, sq=0.2)], oil))
    part("Spine2", box("bib", (0.16, 0.04, 0.16), (0, ny * 0.8 - 0.14, nz - 0.1), wader))
    part("Neck", tube("neck", J("Neck"), J("Neck", 1) + Vector((0, 0, 0.02)), [0.058, 0.052], skin, n=6))
    W, H = head_block(skin, beard="#E7E1D3", brows="#E7E1D3", jaw=0.95, width=1.0, nose=1.3)
    h0 = J("Head")
    top = h0.z + H * 0.8
    # the sou'wester: a dome with the long brim falling behind, in the smock's yellow
    part("Head", cyl("crown", 0.125, 0.12, (0, h0.y + 0.01, top + 0.06), oil, n=8, r2=0.08),
         loft("brim", [ring(10, 0.2, 0.2, top - 0.01, cy=h0.y + 0.035, a0=math.pi / 10), ring(10, 0.22, 0.24, top - 0.05, cy=h0.y + 0.07, a0=math.pi / 10)], oil))
    # the float cord: six orange trawl floats across the chest, shoulder to hip
    a, b = Vector((0.15, ny * 0.8 - 0.17, nz - 0.03)), Vector((-0.16, -0.18, hz + 0.08))
    for i in range(6):
        p = a.lerp(b, i / 5)
        part("Spine2" if p.z > s2 else "Spine1", blob("float", 0.048, tuple(p), mat(ORANGE), scale=(1, 0.9, 1)))
    part("Spine2", tube("cord", tuple(a), tuple(b), [0.008, 0.008], mat("#3B3A33"), n=4))
    for side in ("Left", "Right"):
        arm_side(side, oil, oil, [0.075, 0.07, 0.065], [0.066, 0.064, 0.06])
        mitt(side, skin, 1.35)
        limb(side + "UpLeg", [0.1, 0.095, 0.08], wader)
        limb(side + "Leg", [0.08, 0.078, 0.07], wader)
        boot(side, wader, size=(0.14, 0.3, 0.12))
    # the gaff: an ash pole thick enough to read, a steel hook, a float tied on as a marker
    # (built along the arm line in the T-pose bind: with the arm hanging, that line stands upright; +x is up)
    h = J("RightHand")
    x = h.x - 0.08
    part("RightHand", tube("gaff", (x + 0.62, h.y - 0.02, h.z), (x - 0.82, h.y - 0.02, h.z), [0.022, 0.026], mat("#8A6A44"), n=6),
         kit.torus("hook", 0.07, 0.014, (x + 0.68, h.y - 0.08, h.z), axis="Z", mat=mat("#8C949C"), major=10, minor=4),  # noqa: F821
         blob("marker", 0.05, (x + 0.5, h.y - 0.02, h.z + 0.04), mat(ORANGE)))


def juno():
    """The mechanic. Lean and wiry, long legs, shoulders forward over whatever is open in front of her. Silhouette:
    a tall flat welding mask flipped up, a car battery on her back. Kit: jumper cables, a big wrench, coveralls tied
    off at the waist over a white vest."""
    P = dict(hip=0.9, torso=0.47, neck=0.08, head=0.28, clav=0.18, upper=0.28, fore=0.26, hand=0.11, stance=0.09, foot=0.26, hunch=0.04)
    return P, [("Idle", a_idle_juno), ("Walk", B.a_walk), ("Interact", B.a_interact), ("Attack", B.a_attack), ("Cheer", lambda a: a_cheer_people(a, "wrench"))]


def juno_wear():
    skin, cov, vest = mat("#7A4E33"), mat("#4D6B7A"), mat(BLEACH)
    hz = SK["Hips"][0][2]
    s2, nz = SK["Spine2"][0][2], SK["Neck"][0][2]
    ny = SK["Neck"][0][1]
    sh = SK["LeftShoulder"][1][0]
    part("TORSO", loft("vest", [ring(8, 0.15, 0.11, hz + 0.05, a0=math.pi / 8, sq=0.2), ring(8, 0.13, 0.1, s2 - 0.05, a0=math.pi / 8, sq=0.2),
                               ring(8, 0.16, 0.11, nz - 0.08, cy=ny * 0.6, a0=math.pi / 8, sq=0.3), ring(8, sh - 0.02, 0.1, nz - 0.03, cy=ny * 0.8, a0=math.pi / 8, sq=0.3),
                               ring(8, 0.075, 0.07, nz + 0.02, cy=ny, a0=math.pi / 8)], vest))
    # coveralls: legs and seat, the top half's sleeves knotted round the waist
    part("Hips", loft("seat", [ring(8, 0.165, 0.125, hz - 0.12, a0=math.pi / 8, sq=0.2), ring(8, 0.165, 0.125, hz + 0.08, a0=math.pi / 8, sq=0.2)], cov),
         box("knot", (0.13, 0.06, 0.08), (0.03, -0.14, hz + 0.05), cov), box("sleeveL", (0.06, 0.05, 0.22), (0.09, -0.15, hz - 0.08), cov, rot=(0, 0.2, 0)),
         box("sleeveR", (0.06, 0.05, 0.2), (-0.04, -0.15, hz - 0.07), cov, rot=(0, -0.25, 0)))
    part("Neck", tube("neck", J("Neck"), J("Neck", 1) + Vector((0, 0, 0.02)), [0.048, 0.044], skin, n=6))
    W, H = head_block(skin, brows="#151010", jaw=0.85, width=0.92)
    h0 = J("Head")
    hair = mat("#151010")
    part("Head", box("hairtop", (W * 1.9, W * 1.9, 0.05), (0, h0.y + 0.01, h0.z + H * 0.92), hair),
         tube("pony", (0, h0.y + W * 0.95, h0.z + H * 0.75), (0, h0.y + W * 1.1, h0.z + H * 0.15), [0.04, 0.03, 0.02], hair, n=5))
    # the welding mask flipped up: a tall flat shell standing above her head, its dark lens facing the sky
    mz = h0.z + H * 1.0
    shell = mat("#6E767C")
    part("Head", box("mask", (0.25, 0.27, 0.05), (0, h0.y - 0.06, mz + 0.02), shell, rot=(0.42, 0, 0), taper=0.12),
         box("chin", (0.23, 0.05, 0.08), (0, h0.y - 0.19, mz + 0.1), shell, rot=(0.42, 0, 0)),
         box("lens", (0.13, 0.06, 0.02), (0, h0.y - 0.09, mz + 0.06), mat("#B8642E"), rot=(0.42, 0, 0)),
         box("pivot", (W * 2.1, 0.04, 0.04), (0, h0.y + 0.0, h0.z + H * 0.66), mat("#2A2622")),
         box("harness", (W * 2.05, 0.03, 0.03), (0, h0.y, h0.z + H * 0.7), mat("#2A2622")))
    # the car battery on her back in a strap harness, cables coiled over the right shoulder, red and black
    bz = (s2 + nz) / 2
    part("Spine2", box("battery", (0.28, 0.17, 0.2), (0, 0.19, bz), mat("#1F2326")), box("label", (0.285, 0.172, 0.05), (0, 0.19, bz + 0.03), mat("#E5B53A")),
         box("posts", (0.2, 0.05, 0.03), (0, 0.19, bz + 0.115), mat("#8C949C")),
         box("strapL", (0.04, 0.32, 0.03), (0.09, 0.03, nz - 0.03), mat("#2A2622")), box("strapR", (0.04, 0.32, 0.03), (-0.09, 0.03, nz - 0.03), mat("#2A2622")),
         kit.torus("cableR", 0.12, 0.017, (-0.13, 0.0, nz - 0.08), axis="X", mat=mat(RED), major=12, minor=4),  # noqa: F821
         kit.torus("cableB", 0.1, 0.017, (-0.13, 0.03, nz - 0.1), axis="X", mat=mat("#1A1A1A"), major=12, minor=4))  # noqa: F821
    for side in ("Left", "Right"):
        arm_side(side, skin, skin, [0.05, 0.046, 0.04], [0.042, 0.04, 0.035])
        mitt(side, mat("#6B4A2E"), 1.3)
        part(side + "ForeArm", tube("cuff", J(side + "ForeArm") * 0.35 + J(side + "Hand") * 0.65, J(side + "Hand"), [0.055, 0.058], mat("#6B4A2E"), n=6))
        limb(side + "UpLeg", [0.082, 0.075, 0.064], cov)
        limb(side + "Leg", [0.062, 0.06, 0.052], cov)
        boot(side, mat("#5A3D26"), size=(0.12, 0.27, 0.13))
    # a wrench as long as her forearm
    h = J("RightHand")
    x = h.x - 0.08
    part("RightHand", box("wrench", (0.035, 0.42, 0.03), (x, h.y - 0.15, h.z), mat("#9AA3AD")),
         box("jaw", (0.06, 0.07, 0.035), (x, h.y - 0.37, h.z), mat("#9AA3AD")))


PEOPLE = {"captain": (captain, captain_wear), "tomas": (tomas, tomas_wear), "juno": (juno, juno_wear)}

# ------------------------------------------------------------------ build
spec, wear = PEOPLE[WHO]
P, CLIPS = spec()
SK.update(skeleton(P))
LOC_K = SK["Hips"][0][2] / B.SKELETON["Hips"][0][2]
wear()
body = build_body()
kit.shade(body, 30)  # noqa: F821  (flat facets: the cut-plate look; smooth only across very shallow angles)
root, arm = rig(body, CLIPS)
for o in bpy_.context.scene.objects:
    if o.type == "MESH":
        kit.bake_vertex_colors(o, M, jitter=0.015, seed=zlib.crc32(o.name.encode()) & 0xFFFF)  # noqa: F821
        keep = next(iter(M.mats.values()))
        o.data.materials.clear()
        o.data.materials.append(keep)
        for poly in o.data.polygons:
            poly.material_index = 0
s = bpy_.context.scene
names = [n for n, _ in CLIPS]
s["gitcraft_brief"] = json.dumps({"asset_id": f"tb_c1_{WHO}", "template": "run_script:cast", "params": {"person": WHO, "stage": STAGE}, "palette": A["palette"], "out_dir": OUT})
s["gitcraft_result"] = json.dumps({"contract": {"ground": True, "clips": names, "skeleton": "mixamo"}, "expect": {"base_z": 0.0}})
s["gitcraft_template"] = "run_script:cast"
os.makedirs(os.path.join(OUT, "source"), exist_ok=True)
blend = os.path.join(OUT, "source", f"tb_c1_{WHO}.blend")
bpy_.ops.wm.save_as_mainfile(filepath=blend, compress=True)
tris = sum(len(p.vertices) - 2 for o in s.objects if o.type == "MESH" for p in o.data.polygons)
top = max((o.matrix_world @ v.co).z for o in s.objects if o.type == "MESH" for v in o.data.vertices)
print(json.dumps({"blend": blend, "tris": tris, "clips": names, "height": round(top, 3), "hip_scale": round(LOC_K, 3)}))
