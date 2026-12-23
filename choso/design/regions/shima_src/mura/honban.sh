#!/bin/bash
# 本物へ入れて焼く（ディレクターの許しがある時だけ）。 honban.sh       必ず tools/heavy.sh で包む
# honban.sh kit … 造形班の書き出し（bake_kit.py）が、私たちの mura_ の部品を部品表から消した時に、入れ直すだけ
S=$(cd "$(dirname "$0")"&&pwd); C=$(cd $S/../../../..&&pwd); PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python
B=${BACK:-/tmp/claude-0/s/678062605581/scratchpad/honban_mae}/$(date +%H%M%S); mkdir -p $B; cp $C/design/kit.json $C/design/regions/shima.json $B/; cp $C/game/assets/kit.json $B/assets_kit.json; cp $C/design/fine/shima_*.npz $B/; cp -r $C/game/assets/world $B/world; echo "控え $B"
cd $C; if [ "$1" = kit ]; then $PY $S/boxes.py $C kit && $PY tools/pack_kit.py; exit; fi
$PY $S/boxes.py $C && $PY tools/pack_kit.py && $PY tools/pack_world.py --rect -1300,1750,-1030,2230
