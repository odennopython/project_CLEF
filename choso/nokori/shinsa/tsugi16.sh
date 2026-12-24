#!/bin/bash
# 後ろ：干潟の2件 → 父の東側（公開中の版）
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
while ! grep -q "^==" $S/hori_e.log 2>/dev/null; do sleep 5; done
q(){ n=$1; m=$2; shift 2; for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=$m tools/heavy.sh node "$@" > $S/$n.log 2>&1; e=$?; echo "== $e $(date +%T)" >> $S/$n.log; [ $e = 75 ] || break; done; }
q hoshi 300 $S/hoshi.cjs $S/k25o
q chichi 500 tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400
