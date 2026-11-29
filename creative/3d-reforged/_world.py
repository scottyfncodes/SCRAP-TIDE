"""Phase 2 (Physical World Reforged): shared setup for the world patches (docs/reforged/phase2).

A world patch rebuilds a few named nodes of an existing kit (tb_finds_kit, tb_flotsam_kit, ...) from salvage that the
player recognises, and `patch_kit.mjs` swaps them into the shipped GLB by name, leaving every other node of that kit
byte for byte as it was. So each node here keeps the contract of the one it replaces: its name, its origin (ground or
waterline contact, or a lid's hinge), its rough size and footprint, and any `__a` / `__b` tint parts.

Game coordinates throughout (y up, +z the object's front, metres). Every node is built about the origin; nodes overlap
in the .blend, which is fine: the game reads each one in its own space.

Colour comes from the object (STYLE-GUIDE §11): the red a toolbox was sold in, the white of a cool box, the blue of a
steel drum. Rust and grime only where water sits, and the game's weathering shader adds the rest.
"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "3d-sloop", "upgrades"))
sys.path.insert(0, HERE)
import _sloopkit
from _sloopkit import *  # noqa: F401,F403  (box, cyl, rod, sphere, torus, slab, sag, pivot, start, finish, mat, g2b ...)
from _forge import *  # noqa: F401,F403   (tube, fillet, panel, sheet, lathe, corrugated, strap, ring, plate, bolts, arc)
import bpy


class P:
    """Object-derived materials. Plastic roles use the approved sun-faded accents (STYLE-GUIDE §5a) where they fit."""


def palette():
    p = P()
    # painted and bare metal
    p.toolred = mat("#B23A2E", "steel", 0.55, 0.31)      # a mechanic's toolbox
    p.safe = mat("#33483F", "steel", 0.5, 0.32)          # an old safe's green enamel
    p.safe_gold = mat("#B89A55", "plain", 0.5)           # its pinstripe and maker's name
    p.drumblue = mat("#3E6A8C", "steel", 0.6, 0.33)      # a 200 L drum's factory blue
    p.buoyred = mat("#B4473B", "steel", 0.6, 0.34)       # navigation-buoy red, sun-faded
    p.galv = mat("#9AA3A0", "metal", 0.5, 0.6)
    p.alu = mat("#C3CAC7", "metal", 0.4, 0.61)
    p.steel = mat("#6F7F76", "metal", 0.55, 0.6)
    p.iron = mat("#4A4F57", "metal", 0.6, 0.7)
    p.chrome = mat("#D5D9D6", "metal", 0.3, 0.62)
    p.rust = mat("#A24B21", "metal", 0.85, 0.3)
    p.bronze = mat("#9A7A3C", "metal", 0.4, 0.82)
    # plastics and rubber. The `plastic` role is kept for the approved sun-faded accents (STYLE-GUIDE §5a); muted
    # plastics (a grey bin, an olive case, a cool box's liner) are plain object colours, not accents
    p.pool = mat("#5A9FBF", "plastic", 0.6)
    p.cone = mat("#D9733A", "plastic", 0.6)
    p.buoy = mat("#C2443A", "plastic", 0.6)
    p.pink = mat("#D69A94", "plastic", 0.7)
    p.bleach = mat("#EDE6D6", "plastic", 0.6)
    p.grey = mat("#8E979A", "plain", 0.7)              # a grey bulk bin
    p.olive = mat("#5D6447", "plain", 0.7)             # an equipment case
    p.liner = mat("#B9D3D6", "plain", 0.6)             # a cool box's ice-blue liner
    p.rubber = mat("#2E3033", "rubber", 0.95)
    p.dark = mat("#3E4A52", "plain", 0.8)
    p.opening = mat("#34404A", "plain", 0.9)
    # paper, cloth, rope, timber (salvage only)
    p.paper = mat("#DCCFAE", "cloth", 0.9)
    p.roadblue = mat("#4E7BA6", "cloth", 0.9)
    p.roadred = mat("#B5524A", "cloth", 0.9)
    p.rope = mat("#C9A46B", "cloth", 0.9)
    p.web = mat("#D8C7A0", "cloth", 0.9)
    p.net = mat("#3F5148", "cloth", 0.9)
    p.pallet = mat("#B49468", "wood", 0.85)
    p.pallet_dk = mat("#8C7253", "wood", 0.9)
    p.concrete = mat("#9C988D", "plain", 0.95)
    p.tile = mat("#C9C2B0", "plain", 0.8)
    p.tile2 = mat("#7F8F8A", "plain", 0.8)
    # the sea's own marks
    p.barnacle = mat("#A49A86", "plain", 0.95)
    p.algae = mat("#4E5E44", "plain", 0.95)             # a dark sea-green, never living green
    # interactive and lit
    p.gold = mat("#E5C65E", "plain", 0.45)               # the find inside: Sun Gold is for interactive things
    p.amber = mat("#D89A3A", "plain", 0.45)
    p.glow = mat("amber", "plain", 0.3, emit=2.0)        # emissive: joins the game's glow mesh
    p.lens = mat("#27425C", "plain", 0.2, 0.4)
    p.tint = mat("#E3D7BB", "plain", 0.6)               # placeholder for `__a` / `__b` parts (the game recolours them)
    return p


def squash(o, centre, sx, sy, sz):
    """Scale a part's mesh about a game point (sx, sy, sz along game x, y, z): a dome into a face shell."""
    C = g2b(*centre)
    for v in o.data.vertices:
        d = v.co - C
        v.co = C + type(d)((d.x * sx, d.y * sz, d.z * sy))  # blender (x, -z, y)
    o.data.update()
    return o


def node(name, parts, at=(0, 0, 0)):
    """One kit node: an empty named `name` at game point `at` (its origin: ground contact, waterline, or a hinge)."""
    return pivot(name, at, parts)


def done(out, title, kit_name):
    nodes = list(_sloopkit._state["pivots"])
    finish(out, title, tags=("world", kit_name), nodes=nodes)
    s = bpy.context.scene
    brief = json.loads(s["gitcraft_brief"])
    brief.update(tags=["scrap-tide", "world", "reforged", kit_name], frame=f"patch for tb_{kit_name} (game metres, +Z front, each node about its own origin)")
    s["gitcraft_brief"] = json.dumps(brief)
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
