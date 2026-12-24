#!/bin/bash
# r26 の残りの霜（村は撮り直し）→ 干潟の2件の正体 → 父の東側。一件ずつ
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
HEAVY_PRI=2 HEAVY_MAX=1000 tools/heavy.sh node tools/review/jikki.cjs /tmp/claude-0/s/678062605581/scratchpad/r26/out $S/ko/r26_3 --shu 壊 --bun 2 --niho --saki shimo_bell1 --secs 700 > $S/ko/r26_3.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/r26_3.log
for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=300 tools/heavy.sh node $S/hoshi.cjs $S/k25o > $S/hoshi.log 2>&1; e=$?; echo "== $e" >> $S/hoshi.log; [ $e = 75 ] || break; done
for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=500 tools/heavy.sh node tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400 > $S/chichi.log 2>&1; e=$?; echo "== $e" >> $S/chichi.log; [ $e = 75 ] || break; done
