#!/usr/bin/env bash
# Review renders of the reforged Trimaran (render_views.py) from a scratch copy of her source, under the source guard.
#   creative/3d-reforged/trimaran/render.sh [variants-json] [views-json] [out-subdir]
set -uo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$D/../../.." && pwd)"
B="$D/source/tb_scrap_trimaran.blend"; RB="$D/source/.render_tb_scrap_trimaran.blend"
cp "$B" "$RB"
BASE='["tb_scrap_trimaran_mesh","trimaran_wheel","trimaran_rudder"]'
VAR="${1:-{\"as-found\":[],\"fitted\":[\"up_\",\"mount_\",\"stage_\"]\}}"
VIEWS="${2:-[[\"quarter\",35,16],[\"side\",90,5],[\"stern\",205,20],[\"front\",-25,10],[\"top\",60,62]]}"
OUT="$D/previews/${3:-review}"
python3 -I -c 'import json,sys; D,RB,base,var,views,out=sys.argv[1:7]; json.dump({"path":D+"/../render_views.py","blend":RB,"args":{"out_dir":out,"size":1100,"samples":16,"base":json.loads(base),"variants":json.loads(var),"views":json.loads(views),"target":[0,2.4,-0.2],"dist":float(__import__("os").environ.get("DIST",23))}},open(D+"/logs/args_render.json","w"))' "$D" "$RB" "$BASE" "$VAR" "$VIEWS" "$OUT"
node "$R/scripts/source-integrity.mjs" guard -- bash -c "env GITCRAFT_ROOT=$R bash $HOME/.gitcraft/runtime/scripts/mcp.sh meshcraft --call run_script @$D/logs/args_render.json 2>/dev/null | tail -1 > $D/logs/render.json"
rm -f "$RB" "$RB"1
python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); print(d.get("ok"), (d.get("result") or {}).get("stdout","")[-200:] if d.get("ok") else str(d)[-1500:])' "$D/logs/render.json"
