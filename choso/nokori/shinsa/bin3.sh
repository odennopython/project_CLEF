#!/bin/bash
# 便3：区間9枚と確認 → 世界30点 → 予備30点 → 連続画 → 満ち潮。bin3.sh <版>
S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; cd /home/user/project_CLEF; . choso/tools/guard.sh || exit 1; V=$1; T=$S/bin3t; [ -d $S/bin3/game ] || { mkdir -p $T $S/bin3; git archive $V choso/game | tar x -C $T; mv $T/choso/game $S/bin3/; guard rm $T; rm -rf $T; }; cd choso; mkdir -p $S/g3
python3 tools/check_empty.py $S/bin3/game > docs/stage/kara_3.txt
cat > $S/bin3in.sh <<I
cd /home/user/project_CLEF/choso; t0=\$(date +%s); node tools/review/hajime.cjs $S/bin3/game $S/g3/hajime; echo "目覚めおわり \$((\$(date +%s)-t0))"; K="node tools/review/karte.cjs $S/bin3/game $S/g3"; \$K --fight --secs 330; echo "戦いおわり \$((\$(date +%s)-t0))"; \$K --mix --pts $S/yobi8.json --secs \$((1770-\$(date +%s)+t0))
I
HEAVY_PRI=2 HEAVY_MAX=1800 setsid nohup tools/heavy.sh bash $S/bin3in.sh > $S/g3.log 2>&1 &
