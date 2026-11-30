#!/usr/bin/env bash
# Concept blockouts (docs/reforged/reopened/): build one through MeshCraft and render review views. Nothing is delivered.
#   creative/3d-reforged/concepts/run_concept.sh trimaran        (RENDER=0 to build only)
set -uo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$D/../../.." && pwd)"; n="$1"
M="env GITCRAFT_ROOT=$R bash $HOME/.gitcraft/runtime/scripts/mcp.sh meshcraft --call"
# MeshCraft calls run under the source-integrity guard: only this concept's own .blend (and its scratch copy) may change
G() { node "$R/scripts/source-integrity.mjs" guard --allow "$B" -- "$@"; }
B="$D/source/concept_$n.blend"
printf '{"path":"%s","args":{"out":"%s"}}' "$D/concept_$n.py" "$B" > "$D/logs/args_$n.json"
G bash -c "$M run_script @$D/logs/args_$n.json 2>/dev/null | tail -1 > $D/logs/build_$n.json" || exit 3
python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); r=d.get("result") or {}; o=r.get("stdout","") if isinstance(r,dict) else ""; print([l for l in o.splitlines() if l.startswith("{")][-1:] if d.get("ok") else (d.get("error"), str(d)[-2500:]))' "$D/logs/build_$n.json"
[[ "${RENDER:-1}" == 0 ]] && exit 0
# render from a scratch copy: MeshCraft saves the scene after run_script, and the review rig must not land in the source
RB="$D/source/.render_$n.blend"; cp "$B" "$RB"
python3 -I -c 'import json,sys,os; D,n,B=sys.argv[1:4]; a=json.loads(os.environ.get("VIEWS") or "{}"); a={"out_dir":f"{D}/previews/{n}","size":900,"base":["concept_"],"variants":{"concept":[]},"views":[["quarter",35,18],["side",90,6],["stern",215,22],["front",-20,10]],"target":[0,2.6,0],"dist":float(os.environ.get("DIST",24)),**a}; json.dump({"path":f"{D}/../render_views.py","blend":B,"args":a},open(f"{D}/logs/args_render_{n}.json","w"))' "$D" "$n" "$RB"
G bash -c "$M run_script @$D/logs/args_render_$n.json 2>/dev/null | tail -1 > $D/logs/render_$n.json" || exit 3
python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); print(d.get("ok"), (d.get("result") or {}).get("stdout","")[-300:] if d.get("ok") else str(d)[-1500:])' "$D/logs/render_$n.json"
rm -f "$RB" "$RB"1
