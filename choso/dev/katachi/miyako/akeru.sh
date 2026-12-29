#!/bin/bash
# 頁を開き直す：akeru.sh <組んだ形> <口>…　（自分が開いた口だけを閉じて開く）
D=$(dirname $(readlink -f "$0")); R=$1; shift; for p in "$@"; do [ -f $TMPD/pid$p ] && kill $(cat $TMPD/pid$p) 2>/dev/null; done; sleep 1; for p in "$@"; do : > $TMPD/h$p.txt; (nohup node $D/hiraku.cjs $R $p "${HIKISU-&miyako}" > $TMPD/h$p.txt 2>&1 &); done; for i in $(seq 1 90); do n=0; for p in "$@"; do grep -q . $TMPD/h$p.txt && n=$((n+1)); done; [ $n = $# ] && break; sleep 1; done; for p in "$@"; do echo $p $(cat $TMPD/h$p.txt); grep -v 'GL Driver\|UniformsUtils\|parallel_shader\|TextureSource' $TMPD/log$p.txt | head -5; done
