#!/bin/bash
# r26 の 2 が済んだら：干潟の2件の正体（優先1）→ 父の東側（優先1）
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
while ! grep -q "^==" $S/ko/r26_2.log 2>/dev/null; do sleep 2; done; sleep 2; p=$(pgrep -f "^bash .*shinsa/tsugi8.sh"); c=$(pgrep -P $p); kill $p $c
for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=300 tools/heavy.sh node $S/hoshi.cjs $S/k25o > $S/hoshi.log 2>&1; e=$?; echo "== $e" >> $S/hoshi.log; [ $e = 75 ] || break; done
for i in 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=500 tools/heavy.sh node tools/review/karte.cjs $S/k25/game $S/chichi --fight --only ⑥戦東 --jikki --secs 400 > $S/chichi.log 2>&1; e=$?; echo "== $e" >> $S/chichi.log; [ $e = 75 ] || break; done
