#!/bin/bash
# b.sh 地方 区画の置き場：組む → 測る
cd /tmp/claude-0/s/678062605581/scratchpad/outer; S=/home/user/project_CLEF/choso; PY=../ven/bin/python; D=$S/design/regions/$1_src
$PY $S/design/regions/sake_src/block.py $D/$2 $1 --write | cut -c1-1800
B=$($PY -c "import json;print(','.join(map(str,json.load(open('$D/$2/block.json'))['box'])))"); $PY $S/tools/walk_density.py --root $PWD/root --only $1 --box $B
