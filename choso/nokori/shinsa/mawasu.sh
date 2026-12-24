#!/bin/bash
# 一件ずつ：公開中の版と公開前の形を、同じ場面で交互に
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
for v in 村 石畳 ⑥a ①b; do
 HEAVY_PRI=2 HEAVY_MAX=400 tools/heavy.sh node tools/review/jikki.cjs $K/koukai/6944477 $S/j69 --only $v --tasu 軽い設定の底:1.5:0.5:2:1 >> $S/j69.log 2>&1; echo "== 公開 $v $? $(date +%T)" >> $S/j69.log
 HEAVY_PRI=2 HEAVY_MAX=400 tools/heavy.sh node tools/review/jikki.cjs $K/r15/out $S/j15b --only $v --nuku 60枚の底 --tasu 軽い設定の底:2:0.7:2:1 >> $S/j15b.log 2>&1; echo "== r15 $v $? $(date +%T)" >> $S/j15b.log
done
