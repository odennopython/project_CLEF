#!/bin/bash
# 一件ずつ：戦いの画 → 煙の測り
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
HEAVY_PRI=1 HEAVY_MAX=400 tools/heavy.sh node $S/ta2.cjs $S/b3 $S/ta2 > $S/ta2.log 2>&1; echo "== $?" >> $S/ta2.log
for i in 1 2 3 1 2 3; do HEAVY_PRI=1 HEAVY_MAX=400 tools/heavy.sh node tools/review/kemuri.cjs $S/b3/game $S/kemuri.json --i $i/3 --e $S/kemuri --secs 300 >> $S/kemuri.log 2>&1; echo "== $i $?" >> $S/kemuri.log; done
