#!/bin/bash
# 手元の頁へ：naosu.sh <写し> <組み立て> [-k]　-k は形だけ（頁を開き直さない。同じ名を二度着る時は撮影の道具が読み直す）
H=$(dirname $(readlink -f "$0")); if [ "$3" = -k ]; then cp $H/../../shisan/assets/yoroi/*.{bin,json} $2/assets/yoroi/; exit; fi
bash $H/../../kumi.sh $1 $2 | grep 束; rm -f /tmp/gu_ban; date +%s%N > /tmp/gu_hiraku; for i in $(seq 100); do [ -f /tmp/gu_ban ] && break; sleep .5; done; [ -f /tmp/gu_ban ] && echo 開いた
