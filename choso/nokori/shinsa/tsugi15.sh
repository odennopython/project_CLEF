#!/bin/bash
# 次の公開の候補 r28/out：壊れ 1・2 → 浜の10枚 → 成長の画 → 乳母。優先1、順に
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
q(){ n=$1; m=$2; shift 2; for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=$m tools/heavy.sh node "$@" > $S/$n.log 2>&1; e=$?; echo "== $e $(date +%T)" >> $S/$n.log; [ $e = 75 ] || break; done; }
q ko/r28_1 1900 tools/review/jikki.cjs $K/r28/out $S/ko/r28_1 --shu 壊 --bun 1 --niho --secs 1600 --saki ashi_bell1,shio_bell_cross,sake_tobira,shio_moat,@shio_lighthouse_nameplate
q ko/r28_2 1900 tools/review/jikki.cjs $K/r28/out $S/ko/r28_2 --shu 壊 --bun 2 --niho --secs 1600
q hama 700 tools/review/hama10.cjs $K/r28/out $S/hama
q seichou 500 tools/review/seichou.cjs $K/r28/out $S/seichou
q hori_e 500 tools/review/hori_e.cjs $K/r28/out $S/hori_e
