#!/bin/bash
# 便2：世界12点（便1で撮った8点を含む）＋区間③④⑥⑧。bin2.sh <版>
S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; cd /home/user/project_CLEF; . choso/tools/guard.sh || exit 1; V=$1; T=$S/bin2t; [ -d $S/bin2/game ] || { mkdir -p $T $S/bin2; git archive $V choso/game | tar x -C $T; mv $T/choso/game $S/bin2/; guard rm $T; rm -rf $T; }; cd choso; mkdir -p $S/g2
python3 tools/check_empty.py $S/bin2/game > docs/stage/kara_2.txt
cat > $S/bin2in.sh <<I
cd /home/user/project_CLEF/choso; node tools/review/karte.cjs $S/bin2/game $S/g2 --only ③a,④b,⑥a,⑧b,ashi1,kuro1,oto1,shimo1,sake1,shio1,ashi2,oto2,山kuro,山shimo,shio3,kuro3 --secs 690
I
HEAVY_PRI=2 HEAVY_MAX=720 setsid nohup tools/heavy.sh bash $S/bin2in.sh > $S/g2.log 2>&1 &
cat > $S/bin2f.sh <<I
cd /home/user/project_CLEF/choso; node tools/review/karte.cjs $S/bin2/game $S/g2 --fight --secs 400
I
HEAVY_PRI=1 HEAVY_MAX=560 setsid nohup tools/heavy.sh bash $S/bin2f.sh > $S/g2f.log 2>&1 &
