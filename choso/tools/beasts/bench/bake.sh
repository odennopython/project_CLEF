#!/bin/bash
# 獣を焼く： tools/beasts/bench/bake.sh 名前… [--draft]
R=$(cd $(dirname $0)/../../..; pwd); cd $R; HEAVY_MAX=${HEAVY_MAX:-420} tools/heavy.sh ${CHOSO_PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python} -W ignore tools/bake_creatures.py "$@" 2>&1 | tail -25
