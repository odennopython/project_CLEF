#!/bin/bash
# 優先2：浜の10枚が済んだら r33/o の壊れ 1・2 → 公開中 d3743b5 の始めた所 → r28 の壊れ 1・2。以後は優先1
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
q(){ n=$1; m=$2; shift 2; for i in 1 2 3 4; do HEAVY_PRI=${PR:-1} HEAVY_MAX=$m tools/heavy.sh node "$@" > $S/$n.log 2>&1; e=$?; if grep -q "起動\|^版\|失敗" $S/$n.log; then echo "== $e $(date +%T)" >> $S/$n.log; break; fi; done; }
A="tools/review/jikki.cjs $K/r28/out $S/ko/r28_1 --shu 壊 --bun 1 --niho --secs 1600 --saki ashi_bell1,shio_bell_cross,sake_tobira,shio_moat,@shio_lighthouse_nameplate"
:
PR=2
J=tools/review/jikki.cjs
while kill -0 19120 2>/dev/null; do sleep 3; done; if grep -q "起動" $S/ko/r33_1.log; then echo "== $(date +%T)" >> $S/ko/r33_1.log; else q ko/r33_1 2300 $J $K/r33/o $S/ko/r33_1 --shu 壊 --bun 1 --niho --secs 1900 --deguchi; fi
q ko/r33_2 2300 $J $K/r33/o $S/ko/r33_2 --shu 壊 --bun 2 --niho --secs 2000 --deguchi --saki '#-1143.2:1941.2:-2.65:54,oto_b_m3,kuro_bell_susu,shimo_bell1'
q ko/d37_2 1500 $J $K/koukai/d3743b5 $S/ko/d37_2 --shu 壊 --bun 2 --niho --secs 1000 --saki '#-1143.2:1941.2:-2.65:54' --deguchi
q ko/d37_1 1200 $J $K/koukai/d3743b5 $S/ko/d37_1 --shu 壊 --bun 1 --niho --secs 900 --saki なし --deguchi
q hama 1500 tools/review/hama10.cjs $K/r28/out $S/hama2
q ko/r28_1 1900 $A
q ko/r28_2 1900 tools/review/jikki.cjs $K/r28/out $S/ko/r28_2 --shu 壊 --bun 2 --niho --secs 1600
PR=1
q seichou 500 tools/review/seichou.cjs $K/r28/out $S/seichou
q hori_e 500 tools/review/hori_e.cjs $K/r28/out $S/hori_e
q toshi 1700 tools/review/michiyuki.cjs $K/r31/o $S/toshi --secs 1500
q hoshi 300 $S/hoshi.cjs $S/k25o
q chichi 500 tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400
