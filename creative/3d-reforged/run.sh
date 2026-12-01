#!/usr/bin/env bash
# Reforged pass: build one asset through MeshCraft (one-shot --call mode, inside GITCRAFT's sandbox) and deliver it.
#   build (run_script) -> export three-web-toon -> validate (+Khronos) -> previews -> three.js engine check
#   -> meshopt delivery pass into public/models (creative/3d-reforged/deliver.mjs; needs the gltf-transform
#      packages its header lists, installed with --no-save)
# Usage: creative/3d-reforged/run.sh <asset folder> <asset id>      e.g. run.sh skiff tb_patchwork_skiff
#        PATCH=tb_finds_kit creative/3d-reforged/run.sh finds tb_finds_patch    (a world patch into a shipped kit)
#        SCENE=1 creative/3d-reforged/run.sh waverunner tb_waverunner           (a model drawn as a live scene: keeps normals)
#        JOIN=1 PATCH=tb_landmark_kit ... landmarks tb_landmark_patch             (a kit the game only flattens: one primitive per node)
#        NEW=trophy_sextant@trophy_spyglass PATCH=tb_fittings_kit ... sextant tb_sextant_patch   (a node the kit never had)
#        DRY=1 ...                                                              (build, export and check; deliver nothing)
set -uo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$D/../.." && pwd)"
n="$1"; aid="$2"; A="$D/$n"; mkdir -p "$A/logs" "$A/exports" "$A/previews"
M="env GITCRAFT_ROOT=$R bash $HOME/.gitcraft/runtime/scripts/mcp.sh meshcraft --call"
# every MeshCraft call runs under the source-integrity guard: it may write this asset's own .blend, and any other shipped
# source it touches is restored and the run fails (scripts/source-integrity.mjs)
call() { node "$R/scripts/source-integrity.mjs" guard --allow "$B" -- bash -c "$M $1 @$2 2>/dev/null | tail -1 > $3" || { echo "SOURCE GUARD: a shipped source was written and restored"; return 1; }; python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); sys.exit(0 if d.get("ok") else 1)' "$3"; }
B="$A/source/$aid.blend"; G="$A/exports/$aid.three-web-toon.glb"
printf '{"path":"%s","args":{"out":"%s"}}' "$A/build_$n.py" "$B" > "$A/logs/args_build.json"
call run_script "$A/logs/args_build.json" "$A/logs/build.json" || { echo "BUILD FAILED"; python3 -I -c 'import json,sys;d=json.load(open(sys.argv[1]));print(d.get("error"),d.get("trace","")[-2500:])' "$A/logs/build.json"; exit 1; }
python3 -I -c 'import json,sys;d=json.load(open(sys.argv[1]));print([l for l in d["result"]["stdout"].splitlines() if l.startswith("{")][-1][:300])' "$A/logs/build.json"
rm -f "$A/source/$aid.blend1"
[[ "${BUILD_ONLY:-}" ]] && exit 0
printf '{"blend":"%s","profiles":["three-web-toon"],"out_dir":"%s/exports"}' "$B" "$A" > "$A/logs/args_export.json"
call export_asset "$A/logs/args_export.json" "$A/logs/export.json" || { echo "EXPORT FAILED"; cat "$A/logs/export.json" | head -c 1500; exit 1; }
printf '{"blend":"%s","exports":["%s"],"profiles":["three-web-toon"]}' "$B" "$G" > "$A/logs/args_validate.json"
call validate_asset "$A/logs/args_validate.json" "$A/logs/validate.json" || echo "VALIDATE CALL FAILED"
printf '{"glb":"%s","out":"%s/previews/%s_engine_check.png","material":"game-toon","contract":{"root":"%s","ground":false}}' "$G" "$A" "$aid" "$aid" > "$A/logs/args_engine.json"
call engine_check "$A/logs/args_engine.json" "$A/logs/engine_check.json" || echo "ENGINE CHECK CALL FAILED"
python3 -I - "$A/logs" <<'PY'
import json, sys
L = sys.argv[1]
v = json.load(open(f"{L}/validate.json")).get("result", {})
e = json.load(open(f"{L}/engine_check.json")).get("result", {})
bad = [f'{c["level"]}:{c["check"]}:{c.get("detail") or c.get("message")}' for c in v.get("checks", []) if c.get("level") in ("warn", "fail")]
print(f'validate {v.get("summary")} {bad} | engine ok={e.get("ok")} tris={e.get("triangles")} vc={e.get("meshesWithVertexColor")}/{e.get("meshes")} {[c for c in e.get("checks", []) if c.get("level") != "pass"]}')
PY
[[ "${DRY:-}" ]] && exit 0   # DRY=1: build, export and check only; deliver nothing
if [[ "${PATCH:-}" ]]; then
  # a world patch: swap its nodes into the shipped kit by name (patch_kit.mjs), leaving the rest of the kit as it was
  (cd "$R" && node creative/3d-reforged/patch_kit.mjs "public/models/$PATCH.glb" "$G" "public/models/$PATCH.glb" ${JOIN:+--join} ${NEW:+--new=$NEW}) && ls -l "$R/public/models/$PATCH.glb"
elif [[ "${SCENE:-}" ]]; then
  # a model the game draws as a live scene graph (sceneModel: the vehicles) keeps its normals: the sloop's pass
  (cd "$R" && node creative/3d-sloop/compress_models.mjs "$G" "public/models/$aid.glb") && ls -l "$G" "$R/public/models/$aid.glb"
else
  (cd "$R" && node creative/3d-reforged/deliver.mjs "$G" "public/models/$aid.glb") && ls -l "$G" "$R/public/models/$aid.glb"
fi
