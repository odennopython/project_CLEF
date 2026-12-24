#!/bin/bash
# r29 の後：通し（公開中 aa4c782）→ 成長の画（r28/out）→ r28/out の壊れ 1・2 → 干潟 → 父の東側。一件ずつ、優先1
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
while ! grep -q "^==" $S/ko/aa4_2.log 2>/dev/null; do sleep 3; done
q(){ n=$1; m=$2; shift 2; for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=$m tools/heavy.sh node "$@" > $S/$n.log 2>&1; e=$?; echo "== $e $(date +%T)" >> $S/$n.log; [ $e = 75 ] || break; done; }
q toshi 900 tools/review/michiyuki.cjs $K/koukai/7480b1e $S/toshi --secs 760
q seichou 500 tools/review/seichou.cjs $K/r28/out $S/seichou
q hori_e 500 tools/review/hori_e.cjs $K/r28/out $S/hori_e
q ko/r28_1 1800 tools/review/jikki.cjs $K/r28/out $S/ko/r28_1 --shu 壊 --bun 1 --niho --secs 1500 --saki ashi_bell1,shio_bell_cross,sake_tobira,shio_moat,@shio_lighthouse_nameplate
q ko/r28_2 1800 tools/review/jikki.cjs $K/r28/out $S/ko/r28_2 --shu 壊 --bun 2 --niho --secs 1500
q hoshi 300 $S/hoshi.cjs $S/k25o
q chichi 500 tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400
