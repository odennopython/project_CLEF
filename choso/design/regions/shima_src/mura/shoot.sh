#!/bin/bash
# 箱を写しの世界へ入れて撮る。 shoot.sh [pack]
S=$(cd "$(dirname "$0")"&&pwd); C=$S/../../../..; W=${ISL_W:-/tmp/claude-0/s/678062605581/scratchpad/isl_w}; PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python; O=${OUT:-/tmp/claude-0/s/678062605581/scratchpad/box}
if [ "$1" = pack ]; then mkdir -p $W/design/fine; rm -f $W/design/fine/*; cp -r $C/tools/. $W/tools/; cp -r $C/design/. $W/design/; if [ -L "$W/game" ] || [ -L "$W/game/js" ] || [ "$(readlink -f "$W/game")" = /home/user/project_CLEF/choso/game ]; then echo "中止：$W/game は本物への近道" >&2; exit 1; fi; rm -rf $W/game/js; cp -r $C/game/js $C/game/vendor $C/game/index.html $W/game/; cp -ru $C/game/assets/. $W/game/assets/; cp $C/game/assets/kit.json $W/game/assets/; cp $C/build/world.npz $C/build/roads.json $W/build/; $PY $S/boxes.py $W || exit 1; (cd $W && $PY tools/pack_world.py 2>&1 | tail -6); fi
cd $S; for v in ${VIEWS:-a}; do node look2.cjs $W $O$v $S/views_$v.json ${FROM:-0} ${SECS:-200}; done
