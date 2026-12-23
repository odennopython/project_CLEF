#!/bin/bash
# shot.sh 地方 区画：写しを作り、世界を彫って詰め、道を10mごとに撮る（区画に1回）
cd /tmp/claude-0/s/678062605581/scratchpad/outer; S=/home/user/project_CLEF/choso; PY=$PWD/../ven/bin/python
rm -rf snap; mkdir -p snap/build snap/tools; cp -r $S/game snap/game; cp -r $S/design snap/design; ln -f $S/build/gi_*.npz $S/build/gi_*.so snap/build/ 2>/dev/null; cp -r $S/tools/. snap/tools/; ln -f root/build/base_3370e32d97c6.npz snap/build/
cd snap; $PY tools/build_world.py | tail -3; $PY tools/pack_world.py | tail -4 || exit 1; cd ..
B=$($PY -c "import json;print(','.join(map(str,json.load(open('$S/design/regions/$1_src/$2/block.json'))['box'])))")
for k in 0 60; do node $S/tools/review/walk.cjs --box $B --snap $PWD/snap --out $PWD/shots_$2 --secs 260 --from $k 2>&1 | tail -4; done
