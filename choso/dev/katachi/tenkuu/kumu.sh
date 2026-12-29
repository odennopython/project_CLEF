#!/bin/bash
# 当て布を当てて組み立てる：kumu.sh <出力>　（神々の係の枝が手元に在れば、その持ち場も重ねて当てる）
set -e; H=$(dirname $(readlink -f "$0")); T=${TMPD:-/home/user/w}; rm -rf $T/moto; mkdir -p $T/moto/dev; cp -r $H/../../../tools $T/moto/tools; cp -r $H/../../{index.html,js,kumi.sh,shisan,vendor} $T/moto/dev/; python3 $H/ateru.py $T/moto/dev
K=origin/claude/tenkuu-kami; if [ -z "$NOKAMI" ] && git -C $H rev-parse -q --verify $K >/dev/null; then L=$(git -C $H ls-tree -r --name-only --full-tree $K | grep -E '^choso/dev/(js/tenkuu/kami|katachi/kami/|shisan/assets/kami/)'); (cd $(git -C $H rev-parse --show-toplevel); git archive $K $L | tar xf - -C $T/moto --strip-components=1); python3 $T/moto/dev/katachi/kami/ateru.py $T/moto/dev | tail -1; fi
bash $T/moto/dev/kumi.sh /home/user/odennopython/project_soul $1 | tail -2
