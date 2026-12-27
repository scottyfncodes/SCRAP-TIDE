"""SCRAP TIDE cast: how people move (STYLE-GUIDE §14.5). A small pose-to-pose animator.

A clip is a list of key poses: where the pelvis is, how the back bends, where the head looks, where each foot stands and
what each hand is touching. Everything between is solved per frame: legs and arms by two-bone IK (a planted foot does not
slide when the weight shifts, a hand on a belt stays on the belt while the chest breathes), and the parts of the body
arrive one after another (the hips start, the back follows, the hands come last) instead of all at once.

Units: metres and degrees, in the bind pose's own space (front -Y, left +X, up +Z), so a hand target is written with the
same numbers as the geometry it touches. pitch + = forward/down, roll + = to their left, yaw + = turning to their left.
"""
import math
import bpy
from mathutils import Matrix, Quaternion, Vector
import body
from body import MX, SK

D = math.pi / 180
FPS = 30
LAG = dict(hip=0.0, hipr=0.02, sp=0.07, hd=-0.05, sh=0.08, hl=0.1, hr=0.1, fl=0.0, fr=0.0)
REST = {}


def rot(p=0.0, r=0.0, y=0.0):
    return Matrix.Rotation(y * D, 3, "Z") @ Matrix.Rotation(r * D, 3, "Y") @ Matrix.Rotation(p * D, 3, "X")


def H(frame, at, pole=None, up=None, fin=None):
    """A hand target: `at` moves with `frame` ('W' the ground, 'H' hips, 'C' chest, 'D' head, 'L'/'R' the other hand).
    pole: which way the elbow points; up: where the thumb points; fin: where the fingers point (None: along the arm)."""
    return dict(frame=frame, at=Vector(at), pole=Vector(pole) if pole else None, up=Vector(up) if up else None, fin=Vector(fin) if fin else None)


def mirror(h):
    m = lambda v: Vector((-v.x, v.y, v.z)) if v is not None else None  # noqa: E731
    return dict(frame={"L": "R", "R": "L"}.get(h["frame"], h["frame"]), at=m(h["at"]), pole=m(h["pole"]), up=m(h["up"]), fin=m(h["fin"]))


def smooth(t):
    return t * t * t * (t * (6 * t - 15) + 10)


EASE = {"io": smooth, "lin": lambda t: t, "out": lambda t: 1 - (1 - t) ** 3, "in": lambda t: t ** 3,
        "over": lambda t: 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2}


class Clip:
    def __init__(self, dur, keys, loop=True, breath=1.0, sway=0.0, step=4, periods=None, lag=1.0, layer=None):
        self.dur, self.loop, self.breath, self.sway, self.step, self.lag, self.layer = dur, loop, breath, sway, step, lag, layer
        self.keys = sorted(keys, key=lambda k: k[0])
        if loop and self.keys[-1][0] < dur - 1e-6:
            self.keys.append((dur, self.keys[0][1]))
        self.n_breath = periods or max(1, round(dur / 3.6))

    def find(self, t):
        if self.loop:
            t = t % self.dur
        t = max(0.0, min(self.dur, t))
        ks = self.keys
        for i in range(len(ks) - 1):
            if t <= ks[i + 1][0]:
                a, b = ks[i], ks[i + 1]
                span = b[0] - a[0]
                u = (t - a[0]) / span if span > 1e-6 else 1.0
                return a[1], b[1], EASE[b[1].get("ease", "io")](max(0.0, min(1.0, u)))
        return ks[-1][1], ks[-1][1], 1.0

    def num(self, t, ch, n):
        a, b, u = self.find(t - LAG[ch] * self.lag)
        d = REST.get(ch, (0.0,) * n)
        pa, pb = a.get(ch, d), b.get(ch, d)
        return [pa[i] + (pb[i] - pa[i]) * u for i in range(n)]


def solve(clip, t):
    """The whole body at time t: {bone: rotation in bind space}, hips offset."""
    G, POS, OUT = {}, {}, {}
    hip, hipr, sp, hd, sh = clip.num(t, "hip", 3), clip.num(t, "hipr", 3), clip.num(t, "sp", 3), clip.num(t, "hd", 3), clip.num(t, "sh", 2)
    ph = math.tau * t / clip.dur
    br = clip.breath * math.sin(ph * clip.n_breath)
    if clip.sway:  # the weight drifts from foot to foot and the shoulders answer it
        s = clip.sway * math.sin(ph + 0.7)
        hip[0] += 0.016 * s
        hipr[1] += -1.6 * s
        sp[1] += 2.4 * s
        hd[1] += -0.8 * s
        hd[2] += 2.0 * clip.sway * math.sin(ph * 2 + 0.3)
    sp[0] += -1.1 * br
    hd[0] += 0.7 * br
    hip[2] += 0.0025 * br
    sh[0] += 1.6 * br
    sh[1] += 1.6 * br
    if clip.layer:
        clip.layer(t, ph, dict(hip=hip, hipr=hipr, sp=sp, hd=hd, sh=sh))

    def place(b, R):
        h, _, par = SK[b]
        if par:
            G[b] = G[par] @ R
            POS[b] = POS[par] + G[par] @ (h - SK[par][0])
        else:
            G[b] = R
            POS[b] = h + Vector(hip)
        OUT[b] = R
    place("Hips", rot(*hipr))
    for b, k in (("Spine", 0.36), ("Spine1", 0.34), ("Spine2", 0.30)):
        place(b, rot(sp[0] * k, sp[1] * k, sp[2] * k))
    place("Neck", rot(hd[0] * 0.4, hd[1] * 0.45, hd[2] * 0.4))
    place("Head", rot(hd[0] * 0.6, hd[1] * 0.55, hd[2] * 0.6))

    def two(a, b, c, tgt, pole, rest_dir, rest_pole):
        """Aim a two-bone limb so its end reaches tgt with the joint toward `pole`; returns the two global rotations."""
        A = POS[a]
        la, lb = (SK[b][0] - SK[a][0]).length, (SK[c][0] - SK[b][0]).length
        v = tgt - A
        d = max(abs(la - lb) + 1e-3, min((la + lb) * 0.9985, v.length))
        u = v.normalized()
        x = (la * la - lb * lb + d * d) / (2 * d)
        h = math.sqrt(max(0.0, la * la - x * x))
        p = pole - u * pole.dot(u)
        p = p.normalized() if p.length > 1e-4 else Vector((0, 1, 0))
        joint = A + u * x + p * h
        end = A + u * d

        def basis(dirn):
            q = p - dirn * p.dot(dirn)
            q = q.normalized() if q.length > 1e-4 else dirn.orthogonal().normalized()
            m0 = Matrix((rest_dir, rest_pole, rest_dir.cross(rest_pole))).transposed()
            m1 = Matrix((dirn, q, dirn.cross(q))).transposed()
            return m1 @ m0.transposed()
        return basis((joint - A).normalized()), basis((end - joint).normalized()), end

    for side, sx in (("Left", 1), ("Right", -1)):
        ch = "fl" if sx > 0 else "fr"
        f = clip.num(t, ch, 5)
        ank = SK[side + "Foot"][0] + Vector(f[:3])
        a, b, c = side + "UpLeg", side + "Leg", side + "Foot"
        POS[a] = POS["Hips"] + G["Hips"] @ (SK[a][0] - SK["Hips"][0])
        knee = rot(0, 0, f[3] + sx * 8 + hipr[2] * 0.5) @ Vector((sx * clip_knee(clip, t, sx), -1, 0.0))
        g1, g2, end = two(a, b, c, ank, knee, Vector((0, 0, -1)), Vector((0, -1, 0)))
        OUT[a] = G["Hips"].transposed() @ g1
        OUT[b] = g1.transposed() @ g2
        gf = rot(0, 0, f[3]) @ rot(f[4], 0, 0)
        OUT[c] = g2.transposed() @ gf
        toe = -min(0.0, 0.0)
        OUT[side + "ToeBase"] = rot(-max(0.0, f[4]) * 0.8 + toe, 0, 0)

    # arms: the left first unless it holds on to the right
    def frame_of(fr):
        b = {"H": "Hips", "C": "Spine2", "D": "Head", "L": "LeftHand", "R": "RightHand"}.get(fr)
        if not b or b not in G:
            return Matrix.Identity(3), Vector(), Vector()
        return G[b], POS[b], SK[b][0]

    ends = {}
    order = ("Left", "Right")
    ka, kb, _ = clip.find(t)
    if any((k.get("hl") or {}).get("frame") == "R" for k in (ka, kb)):
        order = ("Right", "Left")
    for side in order:
        sx = 1 if side == "Left" else -1
        ch = "hl" if sx > 0 else "hr"
        ka, kb, u = clip.find(t - LAG[ch] * clip.lag)

        def target(k):
            q = k.get(ch) or REST[ch]
            R, p, r0 = frame_of(q["frame"])
            at = p + R @ (q["at"] - r0) if q["frame"] != "W" else q["at"].copy()
            pole = R @ (q["pole"] or Vector((sx * 0.45, 1.0, -0.35)))
            return at, pole.normalized(), (R @ q["up"]).normalized() if q["up"] else None, (R @ q["fin"]).normalized() if q["fin"] else None
        A, Bt = target(ka), target(kb)
        at, pole = A[0].lerp(Bt[0], u), A[1].lerp(Bt[1], u)
        # the shoulder lifts and reaches with the arm
        S, ar, fo, ha = side + "Shoulder", side + "Arm", side + "ForeArm", side + "Hand"
        base = POS["Spine2"] + G["Spine2"] @ (SK[ar][0] - SK["Spine2"][0])
        v = G["Spine2"].transposed() @ (at - base)
        reach = v.length / max(1e-3, (SK[ha][0] - SK[ar][0]).length)
        lift = max(0.0, v.normalized().z + 0.25) * 22 * min(1.0, reach) + sh[0 if sx > 0 else 1]
        fwd = max(0.0, -v.normalized().y) * 14 * max(0.0, reach - 0.45)
        place(S, rot(0, -sx * lift, -sx * fwd))
        POS[ar] = POS[S] + G[S] @ (SK[ar][0] - SK[S][0])
        g1, g2, end = two(ar, fo, ha, at, pole, Vector((sx, 0, 0)), Vector((0, 1, 0)))

        def hand_rot(tg):
            up, fin = tg[2], tg[3]
            along = g2 @ Vector((sx, 0, 0))
            if up is None and fin is None:
                return g2
            if fin is None:
                fin = along
            if up is None:
                up = g2 @ Vector((0, -1, 0))
            if tg[2] is not None:  # the thumb direction is kept exactly; the fingers follow as nearly as they can
                fin = fin - up * fin.dot(up)
                fin = fin.normalized() if fin.length > 1e-3 else up.orthogonal().normalized()
            else:
                up = (up - fin * up.dot(fin)).normalized()
            m0 = Matrix((Vector((sx, 0, 0)), Vector((0, -1, 0)), Vector((sx, 0, 0)).cross(Vector((0, -1, 0))))).transposed()
            m1 = Matrix((fin, up, fin.cross(up))).transposed()
            return m1 @ m0.transposed()
        gh = hand_rot(A).to_quaternion().slerp(hand_rot(Bt).to_quaternion(), u).to_matrix()
        # half of the wrist's twist belongs to the forearm
        rel = (g2.transposed() @ gh).to_quaternion()
        tw = 2 * math.atan2(rel.x, rel.w)
        tw = math.atan2(math.sin(tw), math.cos(tw))
        g2 = g2 @ Matrix.Rotation(max(-1.6, min(1.6, tw)) * 0.55, 3, "X")
        OUT[ar] = G[S].transposed() @ g1
        OUT[fo] = g1.transposed() @ g2
        OUT[ha] = g2.transposed() @ gh
        G[ha], POS[ha] = gh, end
        ends[side] = (at - end).length
    return OUT, Vector(hip), ends


def clip_knee(clip, t, sx):
    a, b, u = clip.find(t)
    d = REST.get("knee", 0.12)
    k = a.get("knee", d) * (1 - u) + b.get("knee", d) * u
    return k


def bake(arm, name, clip):
    act = bpy.data.actions.new(name)
    act["mc_loop"] = clip.loop
    act.use_fake_user = True
    arm.animation_data_create()
    arm.animation_data.action = act
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    n = round(clip.dur * FPS)
    last, miss = {}, 0.0
    frames = sorted(set(list(range(0, n + 1, clip.step)) + [n]))
    for f in frames:
        out, hip, ends = solve(clip, f / FPS)
        miss = max([miss] + list(ends.values()))
        for b, R in out.items():
            pb = arm.pose.bones[MX + b]
            B = pb.bone.matrix_local.to_3x3()
            q = (B.inverted() @ R @ B).to_quaternion()
            if b in last and last[b].dot(q) < 0:
                q.negate()
            last[b] = q.copy()
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=f, group=pb.name)
        pb = arm.pose.bones[MX + "Hips"]
        pb.location = pb.bone.matrix_local.to_3x3().inverted() @ hip
        pb.keyframe_insert("location", frame=f, group=pb.name)
    tr = arm.animation_data.nla_tracks.new()
    tr.name = name
    tr.strips.new(name, 0, act)
    tr.mute = True
    arm.animation_data.action = None
    return miss


def defaults(stance=0.02, toe=7.0):
    """This person's neutral stand: feet planted a little apart and toed out, hands hanging just ahead of the hips."""
    hz = SK["Hips"][0].z
    x = SK["LeftArm"][0].x
    L = (SK["LeftHand"][0] - SK["LeftArm"][0]).length
    z = SK["LeftArm"][0].z - L * 0.955
    hang = H("C", (x + 0.075, SK["LeftArm"][0].y - 0.045, z), pole=(0.5, 1, 0), up=(-0.25, -1, 0), fin=(-0.05, -0.12, -1))
    REST.clear()
    REST.update(hl=hang, hr=mirror(hang), fl=(stance, 0, 0, toe, 0), fr=(-stance, 0, 0, -toe, 0), hip=(0, 0, -0.012), hipr=(0, 0, 0), sp=(0, 0, 0), hd=(0, 0, 0), sh=(0, 0), knee=0.12)
    return REST
