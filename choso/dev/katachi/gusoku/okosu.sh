#!/bin/bash
# 番を起こし直す：okosu.sh（KU：組み立て、S：記録の置き場）
pkill -f gusoku/ban.cjs; sleep 1; pkill -9 -f gusoku/ban.cjs; for i in 1 2 3 4 5 6 7 8; do curl -s -o /dev/null localhost:8123 || break; sleep .5; done; rm -f /tmp/gu_ban /tmp/gu_hiraku; H=$(dirname $(readlink -f "$0")); DPR=${DPR:-1} nohup node $H/ban.cjs $KU > $S/ban.log 2>&1 & echo $! > /tmp/gu_pid; for i in $(seq 90); do [ -f /tmp/gu_ban ] && break; sleep .5; done; ls /tmp/gu_ban
