"""Review renders of a reforged asset (MeshCraft run_script, with `blend`): Cycles on the CPU, vertex colours, a sea-blue
backdrop so the value step against open water is judged honestly. Renders a set of named variants (which nodes are
shown) from several angles, so the boat can be inspected as found and with everything fitted.

args: out_dir, size (default 900), variants {name: [node name prefixes to show besides the body]} (default: bare/all),
views [[name, azimuth_deg, elevation_deg], ...], target [x, y, z] (game), dist, ortho (bool), base [prefixes always shown]
"""
import math, os
import bpy
from mathutils import Vector

# MeshCraft saves the scene after run_script, so this rig (camera, sun, a sea plane, every material swapped) would be
# written into whatever .blend it opened. Render only a scratch copy: `.render_<name>.blend` beside the source (the
# runners make one), never a shipped source. scripts/source-integrity.mjs guards the rest.
if not os.path.basename(bpy.data.filepath).startswith(".render_"):
    raise SystemExit(f"render_views: refusing to render {bpy.data.filepath}: copy it to .render_<name>.blend first (MeshCraft would save over it)")
out = args["out_dir"]; os.makedirs(out, exist_ok=True)
size = int(args.get("size", 900))
s = bpy.context.scene
meshes = [o for o in s.objects if o.type == "MESH"]
base = args.get("base")   # name prefixes always shown; default: the asset body (and the skiff's rudder)
body = [o for o in meshes if (any(o.name.startswith(p) for p in base) if base is not None else (o.name.endswith("_mesh") or o.name == "skiff_rudder"))]
variants = args.get("variants") or {"bare": [], "all": [""]}
views = args.get("views") or [["quarter", 35, 22], ["side", 90, 8], ["stern", 200, 24], ["front", 0, 10], ["top", 90, 80], ["port", -70, 16]]
tx, ty, tz = args.get("target", [0, 0.9, 0])
target = Vector((tx, -tz, ty))
dist = float(args.get("dist", 7.5))

s.render.engine = "CYCLES"          # CPU: the sandbox has no GL
s.cycles.device = "CPU"; s.cycles.samples = int(args.get("samples", 12)); s.cycles.use_denoising = False
s.cycles.max_bounces = 2
vc = bpy.data.materials.new("review_vc"); vc.use_nodes = True
nt = vc.node_tree; nt.nodes.clear()
at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "Color"
bs = nt.nodes.new("ShaderNodeBsdfDiffuse"); om = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(at.outputs["Color"], bs.inputs["Color"]); nt.links.new(bs.outputs["BSDF"], om.inputs["Surface"])
for o in [o for o in s.objects if o.type == "MESH"]:
    o.data.materials.clear(); o.data.materials.append(vc)
sun = bpy.data.objects.new("review_sun", bpy.data.lights.new("review_sun", "SUN")); s.collection.objects.link(sun)
sun.data.energy = 3.2; sun.data.angle = 0.05; sun.rotation_euler = (math.radians(50), 0, math.radians(-35))
s.world = s.world or bpy.data.worlds.new("w")
s.render.film_transparent = False
s.world.use_nodes = True
bg = s.world.node_tree.nodes.get("Background"); bg.inputs[0].default_value = (0.42, 0.5, 0.56, 1); bg.inputs[1].default_value = 1.0
s.render.resolution_x = size; s.render.resolution_y = int(size * args.get("aspect", 0.75))
s.view_settings.view_transform = "Standard"
cam = bpy.data.objects.new("review_cam", bpy.data.cameras.new("review_cam")); s.collection.objects.link(cam); s.camera = cam
if args.get("ortho"):
    cam.data.type = "ORTHO"; cam.data.ortho_scale = float(args.get("ortho_scale", 6.5))
else:
    cam.data.lens = 60
# a waterline plane, so what is under water reads as under water
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
sea = bpy.context.active_object
ca = sea.data.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
for d in ca.data: d.color = (0.02, 0.12, 0.17, 1.0)
sea.data.materials.append(vc)
done = []
for vname, show in variants.items():
    for o in meshes:
        o.hide_render = not (o in body or any(o.name.startswith(p) for p in show))
    for name, az, el in views:
        a, e = math.radians(az), math.radians(el)
        # azimuth 0 = looking at the bow from ahead (game +z = blender -y), 90 = from starboard
        d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        cam.location = target + d * dist
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(out, f"{vname}_{name}.png")
        bpy.ops.render.render(write_still=True)
        done.append(s.render.filepath)
print({"rendered": len(done)})
