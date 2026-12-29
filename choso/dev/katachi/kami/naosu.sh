#!/bin/bash
# 直した物を手元の頁へ：組み直して開き直す（形だけなら naosu.sh <写し> <出力> -k）
H=$(dirname $(readlink -f "$0")); [ "$3" = -k ] && cp -r $H/../../shisan/assets/kami $2/assets/ || $H/kumu.sh $1 $2 | grep 束; rm -f /tmp/kami_ban; : > /tmp/kami_ban.log; touch /tmp/kami_hiraku; date +%s%N > /tmp/kami_hiraku; for i in $(seq 90); do [ -f /tmp/kami_ban ] && break; sleep .5; done; grep -av "GPU stall\|KHR_par\|UniformsUtils" /tmp/kami_ban.log
