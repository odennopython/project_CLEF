#!/bin/bash
# 自分の写し（snap）へ、本物の最新を写し、区画の土地と箱を入れて詰める。本物には触らない
S=/tmp/claude-0/s/678062605581/scratchpad/ashi; C=/home/user/project_CLEF/choso; W=$S/snap; PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python; set -e
for p in $W $W/game $W/game/js $W/design; do [ -L $p ] && { echo "中止：$p は近道"; exit 1; }; done; case "$(readlink -f $W/game)" in $C/*) exit 1;; esac
if [ "$1" != quick ]; then rm -rf $W/game/js $W/design/fine; mkdir -p $W/design/fine; cp -r $C/tools/. $W/tools/; cp -r $C/design/. $W/design/; cp -r $C/game/js $C/game/vendor $C/game/index.html $W/game/; cp -ru $C/game/assets/. $W/game/assets/; cp $C/game/assets/kit.json $W/game/assets/; mkdir -p $W/build; cp $S/w2/build/world.npz $S/w2/build/roads.json $W/build/; fi
cd $S/land; $PY region_edit.py $W; $PY patch_world.py $W; $PY - $W <<'P'
import numpy as np,sys; q=np.load('full.npz'); np.savez_compressed(sys.argv[1]+'/design/fine/ashi_kuchi.npz',h=q['H'],x0=-1760.,z0=830.,step=.5,kind=q['K'],wet=q['wet'])
P
$PY boxes.py $W; cd $W; $PY tools/pack_kit.py | tail -1; $PY tools/pack_world.py --rect -1760,830,-1250,1270 > $S/land/pw.log 2>&1; tail -5 $S/land/pw.log
