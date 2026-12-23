#!/bin/bash
# 本焼きを、一回の順番の中で一種ずつ（別のプロセスで）続けて： bakeset.sh 名前…（8〜10種まで。結果は build/bake.log）
R=$(cd $(dirname $0)/../../..; pwd); cd $R; mkdir -p build; export PY=${CHOSO_PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python}
HEAVY_MAX=${HEAVY_MAX:-580} tools/heavy.sh bash -c 'for n in "$@"; do $PY -W ignore tools/bake_creatures.py $n > build/bake_$n.log 2>&1; echo "$(date +%T) $n 終了$? $(tail -n 1 build/bake_$n.log | cut -c1-120)" >> build/bake.log; done' _ "$@"
