#!/bin/bash
# 区画だけの焼き直し（約1分）：tools/bake_area.sh 拠点id[,id…]　または　tools/bake_area.sh --rect x0,z0,x1,z1
# 部品を直していれば詰め直し、世界の置き物・細かい地面（design/fine）・影を全部、照り返しと遠景はその周りだけ計算する。中で heavy.sh を使うので、そのまま呼ぶ
# 地形そのもの（design/world.json・整地・道）を変えた時は、先に tools/heavy.sh python tools/build_world.py
cd "$(dirname "$0")/.."; PY=${PY:-python3}; $PY -c 'import scipy,PIL' 2>/dev/null || PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python
A="--site $1"; [ "$1" = --rect ] && A="--rect $2"; K=""; [ game/assets/kit.json -nt game/assets/world/k.json ] && K="$PY tools/pack_kit.py &&"
HEAVY_MAX=${HEAVY_MAX:-400} tools/heavy.sh bash -c "$K $PY tools/pack_world.py $A"
