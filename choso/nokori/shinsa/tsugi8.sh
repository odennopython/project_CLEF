#!/bin/bash
# 光の測り（待っている札はそのまま）→ r27 の壊れの検査 → r26 の壊れの検査 1・2 → 父の東側（公開中の版）。一件ずつ
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
while kill -0 19233 2>/dev/null; do sleep 2; done; echo "==" >> $S/hikari.log
HEAVY_PRI=2 HEAVY_MAX=900 tools/heavy.sh node tools/review/jikki.cjs /tmp/claude-0/s/678062605581/scratchpad/r27/o $S/ko/r27_1 --shu 壊 --bun 1 --niho --saki shima_2 --secs 600 > $S/ko/r27_1.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/r27_1.log
for b in 1 2; do HEAVY_PRI=2 HEAVY_MAX=1200 tools/heavy.sh node tools/review/jikki.cjs /tmp/claude-0/s/678062605581/scratchpad/r26/out $S/ko/r26_$b --shu 壊 --bun $b --niho --secs 800 > $S/ko/r26_$b.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/r26_$b.log; done
for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=500 tools/heavy.sh node tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400 > $S/chichi.log 2>&1; e=$?; echo "== $e" >> $S/chichi.log; [ $e = 75 ] || break; done
