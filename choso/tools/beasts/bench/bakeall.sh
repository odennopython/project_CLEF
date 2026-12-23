#!/bin/bash
# 一種ずつ、順番待ちに並べて焼く： bakeall.sh 名前… → build/bake.log
R=$(cd $(dirname $0)/../../..; pwd); cd $R; mkdir -p build
for n in "$@"; do HEAVY_MAX=290 tools/heavy.sh ${CHOSO_PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python} -W ignore tools/bake_creatures.py $n > build/bake_$n.log 2>&1; r=$?; echo "$(date +%T) $n 終了$r $(tail -n 1 build/bake_$n.log | cut -c1-120)" >> build/bake.log; done
