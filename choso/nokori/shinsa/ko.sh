#!/bin/bash
# 壊れの検査の試し：壊れが分かっている版（6f1eb07）→ 公開中と同じ中身（11a2b29）
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad/koukai
for q in 6f1eb07:1 11a2b29:1 6f1eb07:2 11a2b29:2; do v=${q%:*}; b=${q#*:}; HEAVY_PRI=2 HEAVY_MAX=600 tools/heavy.sh node tools/review/jikki.cjs $K/$v $S/ko/${v}_$b --shu 壊 --bun $b --secs 330 > $S/ko/${v}_$b.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/${v}_$b.log; done
