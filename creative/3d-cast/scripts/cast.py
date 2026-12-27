"""SCRAP TIDE: the cast (docs/visual-audit/, STYLE-GUIDE §14). Authored for GITCRAFT MeshCraft `run_script`.

    run_script {"path": ".../creative/3d-cast/scripts/cast.py",
                "args": {"person": "captain", "script_dir": ".../creative/3d-cast/scripts", "out_dir": ".../creative/3d-cast/captain", "palette": ".../tidebreakers-waterworld-palette.json"}}

Sixteen people, each designed: their own body, outline, colour, kit and movement (crew.py, harbour.py, rustfang.py). What they share is only
what the game depends on: 22 Mixamo-named bones, one skinned mesh in vertex colours, and the workshop (body.py, moves.py).
"""
import json, os, sys, importlib

A = args  # noqa: F821
HERE = os.path.dirname(os.path.abspath(A.get("script_dir") or __file__))
HERE = A.get("script_dir", HERE)
sys.path.insert(0, HERE)
for m in ("body", "moves", "crew", "harbour", "rustfang"):
    sys.modules.pop(m, None)
import body, moves  # noqa: E402

bpy_ = bpy  # noqa: F821
WHO, OUT = A["person"], A["out_dir"]
kit.reset()  # noqa: F821
bpy_.context.scene.render.fps = moves.FPS

PEOPLE = {}
for m in ("crew", "harbour", "rustfang"):
    if os.path.exists(os.path.join(HERE, m + ".py")):
        PEOPLE.update(importlib.import_module(m).PEOPLE)
who = PEOPLE[WHO]
body.PARTS.clear()
body.skeleton(who.BODY)
who.wear()
moves.defaults()
clips = who.move()
mesh = body.assemble(WHO + "_mesh")
root, arm = body.armature(WHO, mesh)
miss = {n: round(moves.bake(arm, n, c), 3) for n, c in clips.items()}

# one material for everyone: the colours are in COLOR_0 (the game's toon ramp, weathering and rim apply on load)
M = kit.Materials(Palette.from_file(A["palette"]), {}, prefix="TBX")  # noqa: F821
M.add("cast", "#C8B898", rough=0.85)
mesh.data.materials.clear()
mesh.data.materials.append(M["cast"])
for p in mesh.data.polygons:
    p.material_index = 0
s = bpy_.context.scene
s["gitcraft_brief"] = json.dumps({"asset_id": f"tb_cast_{WHO}", "template": "run_script:cast", "params": {"person": WHO}, "palette": A["palette"], "out_dir": OUT})
s["gitcraft_result"] = json.dumps({"contract": {"ground": True, "clips": list(clips), "skeleton": "mixamo"}, "expect": {"base_z": 0.0}})
s["gitcraft_template"] = "run_script:cast"
os.makedirs(os.path.join(OUT, "source"), exist_ok=True)
blend = os.path.join(OUT, "source", f"tb_cast_{WHO}.blend")
bpy_.ops.wm.save_as_mainfile(filepath=blend, compress=True)
if A.get("preview"):
    bpy_.ops.export_scene.gltf(filepath=A["preview"], export_format="GLB", export_yup=True, export_apply=True, export_vertex_color="ACTIVE", export_all_vertex_colors=False,
                               export_materials="EXPORT", export_texcoords=False, export_animations=True, export_animation_mode="ACTIONS", export_merge_animation="ACTION", export_skins=True, export_extras=True)
tris = sum(len(p.vertices) - 2 for p in mesh.data.polygons)
top = max(v.co.z for v in mesh.data.vertices)
print(json.dumps({"who": WHO, "tris": tris, "height": round(top, 3), "bones": len(body.SK), "miss_m": miss}))
