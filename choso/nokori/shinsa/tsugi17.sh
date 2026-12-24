#!/bin/bash
# 待っている札 8771（r28 の壊れ1）はそのまま待ち、流れたら入れ直す。以後 壊れ2 → 浜 → 成長 → 乳母 → 通し → 干潟 → 父。優先1、順に。札が時間切れ・道具の書き替えで流れた時は入れ直す
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
q(){ n=$1; m=$2; shift 2; for i in 1 2 3 4; do HEAVY_PRI=1 HEAVY_MAX=$m tools/heavy.sh node "$@" > $S/$n.log 2>&1; e=$?; if grep -q "起動\|^版\|失敗" $S/$n.log; then echo "== $e $(date +%T)" >> $S/$n.log; break; fi; done; }
A="tools/review/jikki.cjs $K/r28/out $S/ko/r28_1 --shu 壊 --bun 1 --niho --secs 1600 --saki ashi_bell1,shio_bell_cross,sake_tobira,shio_moat,@shio_lighthouse_nameplate"
while kill -0 8771 2>/dev/null; do sleep 3; done; if grep -q "起動" $S/ko/r28_1.log; then echo "== $(date +%T)" >> $S/ko/r28_1.log; else q ko/r28_1 1900 $A; fi
q ko/r28_2 1900 tools/review/jikki.cjs $K/r28/out $S/ko/r28_2 --shu 壊 --bun 2 --niho --secs 1600
q hama 700 tools/review/hama10.cjs $K/r28/out $S/hama
q seichou 500 tools/review/seichou.cjs $K/r28/out $S/seichou
q hori_e 500 tools/review/hori_e.cjs $K/r28/out $S/hori_e
q toshi 1700 tools/review/michiyuki.cjs $K/r31/o $S/toshi --secs 1500
q hoshi 300 $S/hoshi.cjs $S/k25o
q chichi 500 tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400
