#!/bin/bash
# 手元の組み立て：kumu.sh <project_soul の写し> <出力>　（写しに当て布を当ててから組む。本体のファイルは変えない）
set -e; H=$(dirname $(readlink -f "$0")); T=$(mktemp -d); mkdir -p $T/choso; cp -r $H/../../../dev $T/choso/dev; mkdir -p $T/choso/tools; cp $H/../../../tools/{pack_start,bundle}.mjs $T/choso/tools/; python3 $H/ateru.py $T/choso/dev >/dev/null; bash $T/choso/dev/kumi.sh "$1" "$2"; rm -rf $T
