#!/bin/bash
# py.sh 敵 段階… ：重い処理の順番待ちに従って一つずつ
S=/tmp/claude-0/s/678062605581/scratchpad; export FOE_OUT=$S/foes/t CHOSO_HERO=$S/hero PYTHONDONTWRITEBYTECODE=1 HEAVY_MAX=290
n=$1; shift; for a in "$@"; do for i in 1 2 3 4 5 6; do /home/user/project_CLEF/choso/tools/heavy.sh $S/ven/bin/python -W ignore /home/user/project_CLEF/choso/tools/foes/$n.py $a 2>&1 | grep -v "Fra:\|Saved\|^$\|Time:\|Baking map" > $S/foes/$n.log; cat $S/foes/$n.log >> $S/foes/$n.all; grep -q "rror" $S/foes/$n.log && { echo STOP >> $S/foes/$n.all; exit 1; }; tail -1 $S/foes/$n.log | grep -q "秒" && break; done; done; echo ALLDONE >> $S/foes/$n.all
