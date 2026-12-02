#!/usr/bin/env bash
# Build one person of the Reforged cast end to end (C1, docs/visual-audit/, STYLE-GUIDE §14):
#   MeshCraft run_script (cast.py) -> export (three-web-toon) -> mobile pass -> validate -> public/models/tb_c1_<person>.glb
#
#   creative/3d-cast/scripts/build.sh captain [blockout|production]
#
# Needs Blender through MeshCraft (~/.gitcraft/runtime/scripts/install-3d.sh) and, for the mobile pass,
#   npm i --no-save @gltf-transform/core@4.1.0 @gltf-transform/functions@4.1.0 @gltf-transform/extensions@4.1.0
set -euo pipefail
WHO=$1
STAGE=${2:-blockout}
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
R=$ROOT/creative/3d-cast
MC=${MC:-"$HOME/.gitcraft/meshcraft/venv/bin/python $HOME/.gitcraft/runtime/meshcraft/server.py --call"}
D=$R/$WHO; mkdir -p "$D/logs"
call() { local tool=$1 name=$2 json=$3; echo "$json" > "$D/logs/args_$name.json"; $MC "$tool" "@$D/logs/args_$name.json" 2>"$D/logs/$name.err" | grep '^{' | tail -1 > "$D/logs/$name.json"
  grep -q '"ok": true' "$D/logs/$name.json" || { echo "$WHO: $tool failed"; tail -15 "$D/logs/$name.err"; head -c 1500 "$D/logs/$name.json"; exit 1; }; rm -f "$D/logs/$name.err"; }
call run_script run_script "{\"path\":\"$R/scripts/cast.py\",\"args\":{\"person\":\"$WHO\",\"stage\":\"$STAGE\",\"out_dir\":\"$D\",\"palette\":\"$ROOT/creative/3d-waterworld/tidebreakers-waterworld-palette.json\"}}"
call export_asset export "{\"blend\":\"$D/source/tb_c1_$WHO.blend\",\"profiles\":[\"three-web-toon\"]}"
node "$ROOT/creative/3d-characters/scripts/optimize_char_cheer.mjs" "$D/exports/tb_c1_$WHO.three-web-toon.glb" "$D/exports/tb_c1_$WHO.mobile.glb"
call validate_asset validate_mobile "{\"blend\":\"$D/source/tb_c1_$WHO.blend\",\"exports\":[\"$D/exports/tb_c1_$WHO.mobile.glb\"],\"profiles\":[\"three-web-toon\"]}"
cp "$D/exports/tb_c1_$WHO.mobile.glb" "$ROOT/public/models/tb_c1_$WHO.glb"
# record the intentional rebuild (scripts/source-integrity.mjs: shipped sources are hash-checked by npm test)
(cd "$ROOT" && node scripts/source-integrity.mjs update "creative/3d-cast/$WHO/source/tb_c1_$WHO.blend" "public/models/tb_c1_$WHO.glb")
python3 -c "import json; r=json.load(open('$D/logs/run_script.json'))['result']['stdout'].strip().splitlines()[-1]; v=json.load(open('$D/logs/validate_mobile.json'))['result']['checks']; print('$WHO', r, 'fails:', [c['check'] for c in v if c['level']=='fail'], 'warns:', [c['check'] for c in v if c['level']=='warn'])"
