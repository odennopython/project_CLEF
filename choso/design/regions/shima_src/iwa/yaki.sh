#!/bin/bash
# 自分の写し w に、最新＋岩の直しを入れて焼き、歩き・登りの試験と撮影まで一度に。 yaki.sh [sync]
S=/tmp/claude-0/s/678062605581/scratchpad; C=/home/user/project_CLEF/choso; W=$S/iwa/w; PY=$S/ven/bin/python; D=$C/design/regions/shima_src/iwa; cd $S/iwa; . $C/tools/guard.sh || exit 1
guard cp $W/design $W/game $W/tools $W/build
if [ "$1" = sync ]; then cp -r $C/tools/. $W/tools/; cp -r $C/design/. $W/design/; cp -r $C/game/js/. $W/game/js/; cp $C/game/index.html $W/game/; cp -ru $C/game/assets/. $W/game/assets/; cp $C/game/assets/kit.json $W/game/assets/; fi
mkdir -p $W/design/regions/shima_src/bin; cp iwa.npz iwa.json $W/design/regions/shima_src/bin/; $PY $D/buhin.py $W | tail -1 && $PY $W/design/regions/shima_src/mura/boxes.py $W 2>&1 | tail -5 || exit 1
cd $W; $PY tools/pack_kit.py | tail -1; $PY tools/pack_world.py --rect -1190,1880,-1085,1975 > $S/iwa/pw.log 2>&1; tail -2 $S/iwa/pw.log; $PY tools/eco.py | tail -1
