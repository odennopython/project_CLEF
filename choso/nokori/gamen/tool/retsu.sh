#!/bin/bash
# 優先の列に、一件ずつ並ぶ（待ちの上限を超えたら、並び直す）
export HEAVY_PRI=1 HEAVY_MAX=${HEAVY_MAX:-360} NODE_PATH=/opt/node22/lib/node_modules
for i in 1 2 3 4; do /home/user/project_CLEF/choso/tools/heavy.sh "$@"; r=$?; [ $r = 75 ] || exit $r; done
