#!/bin/bash
# 一件ずつ：始めた直後（前・後）→ 煙の測り（後の版）
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
for v in b3 b6; do HEAVY_PRI=1 HEAVY_MAX=900 tools/heavy.sh node tools/review/jikki.cjs $S/$v/game $S/h$v --shu 始 > $S/h$v.log 2>&1; echo "== $v $? $(date +%T)" >> $S/h$v.log; done
for i in 1 2 3 4 5; do HEAVY_PRI=1 HEAVY_MAX=560 tools/heavy.sh node tools/review/kemuri.cjs $S/b6/game $S/kemuri.json --only gas,fog,fold,breath,dune,walker,gust,vent --e $S/kemuri --secs 430 >> $S/kemuri.log 2>&1; echo "== $i $?" >> $S/kemuri.log; tail -n2 $S/kemuri.log | grep -q 続きあり || break; done
