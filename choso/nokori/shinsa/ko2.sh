#!/bin/bash
# 壊れの検査：試し2件（初めての人）→ 次の便 r21/out の 1 と 2。一件ずつ、二方
while ! grep -q "^==" /tmp/claude-0/s/678062605581/scratchpad/shinsa/ko/6f1eb07_1.log 2>/dev/null; do sleep 1; done; p=$(pgrep -f "^bash .*shinsa/ko.sh"); c=$(pgrep -P $p); kill $p $c
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
for q in koukai/11a2b29:1 r21/out:1 r21/out:2; do v=${q%:*}; b=${q#*:}; n=$(echo $v | sed 's#koukai/##; s#/out##')_$b; HEAVY_PRI=2 HEAVY_MAX=600 tools/heavy.sh node tools/review/jikki.cjs $K/$v $S/ko/$n --shu 壊 --bun $b --niho --secs 330 > $S/ko/$n.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/$n.log; done
