#!/bin/bash
# 壊れの検査が済んだら：光の道しるべ（直した版）→ 父の東側（公開中 2b25efe。優先は1）
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
while ! grep -q "^==" $S/ko/r25_1.log 2>/dev/null; do sleep 3; done
HEAVY_PRI=2 HEAVY_MAX=400 tools/heavy.sh node $S/hikari.cjs $S/k25o $S/hikari > $S/hikari.log 2>&1; echo "== $?" >> $S/hikari.log
for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=500 tools/heavy.sh node tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400 > $S/chichi.log 2>&1; e=$?; echo "== $e" >> $S/chichi.log; [ $e = 75 ] || break; done
