#!/bin/bash
# many.sh 敵 段階… を一度の順番で続けて回す（合計280秒まで。残りは次の順番で）
S=/tmp/claude-0/s/678062605581/scratchpad; export FOE_OUT=$S/foes/t CHOSO_HERO=$S/hero PYTHONDONTWRITEBYTECODE=1; n=$1; shift; t0=$SECONDS
while [ $# -gt 0 ]; do [ $((SECONDS-t0)) -gt 150 ] && { echo "$@" > $S/foes/$n.rest; exit 0; }
 $S/ven/bin/python -W ignore /home/user/project_CLEF/choso/tools/foes/$n.py $1 2>&1 | grep -v "Fra:\|Saved\|^$\|Time:\|Baking map" > $S/foes/$n.log; cat $S/foes/$n.log >> $S/foes/$n.all; grep -q "rror" $S/foes/$n.log && { echo STOP >> $S/foes/$n.all; echo > $S/foes/$n.rest; exit 0; }; shift; done; echo > $S/foes/$n.rest
