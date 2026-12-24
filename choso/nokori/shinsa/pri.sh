#!/bin/bash
# pri.sh <便> 命令… ：優先で走らせ、実際に動いた秒を足す。便ごとの持ち分（既定900、pmax_<便> で変わる）を超えたら普通の列へ
S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; cd /home/user/project_CLEF/choso; F=$S/pri_$1; M=$(cat $S/pmax_$1 2>/dev/null || echo 900); shift; u=$(cat $F 2>/dev/null || echo 0); left=$((M-u))
if [ $left -gt 60 ]; then HEAVY_PRI=1 HEAVY_MAX=$((left<600?left:600)) tools/heavy.sh $S/tick.sh $F "$@"; else echo "優先の持ち分を使い切った（$u 秒）。普通の列へ"; HEAVY_MAX=290 tools/heavy.sh "$@"; fi
