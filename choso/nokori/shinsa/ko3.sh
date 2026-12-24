#!/bin/bash
# 壊れの検査：次の便 r21/out の 1・2 → 公開中と同じ中身（通るはず）の 1。一件ずつ、二方
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
for q in r21/out:1 r21/out:2 koukai/11a2b29:1; do v=${q%:*}; b=${q#*:}; n=$(echo $v | sed 's#koukai/##; s#/out##')_$b; HEAVY_PRI=2 HEAVY_MAX=1100 tools/heavy.sh node tools/review/jikki.cjs $K/$v $S/ko/$n --shu 壊 --bun $b --niho --secs 700 > $S/ko/$n.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/$n.log; done
