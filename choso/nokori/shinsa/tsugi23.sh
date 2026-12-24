#!/bin/bash
# r33 の壊れ1（走っている物）が済んだら → r28/out の壊れ 1・2 → 浜の撮り直し（優先2）→ 成長 → 乳母 → r31 の通し → 干潟 → 父（優先1）
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
q(){ n=$1; m=$2; shift 2; for i in 1 2 3 4; do HEAVY_PRI=${PR:-1} HEAVY_MAX=$m tools/heavy.sh node "$@" > $S/$n.log 2>&1; e=$?; if grep -q "起動\|^版\|失敗" $S/$n.log; then echo "== $e $(date +%T)" >> $S/$n.log; break; fi; done; }
while kill -0 19120 2>/dev/null; do sleep 3; done; echo "== $(date +%T)" >> $S/ko/r33_1.log
PR=2; J=tools/review/jikki.cjs
q ko/r28_1 2300 $J $K/r28/out $S/ko/r28_1 --shu 壊 --bun 1 --niho --secs 2000 --saki ashi_bell1,shio_bell_cross,sake_tobira,shio_moat,@shio_lighthouse_nameplate
q ko/r28_2 2300 $J $K/r28/out $S/ko/r28_2 --shu 壊 --bun 2 --niho --secs 2000
q hama 1500 tools/review/hama10.cjs $K/r28/out $S/hama2
PR=1
q seichou 700 tools/review/seichou.cjs $K/r28/out $S/seichou
q hori_e 700 tools/review/hori_e.cjs $K/r28/out $S/hori_e
q toshi 1700 tools/review/michiyuki.cjs $K/r31/o $S/toshi --secs 1500
q hoshi 300 $S/hoshi.cjs $S/k25o
q chichi 500 tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400
