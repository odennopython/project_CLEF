#!/bin/bash
# 一回の順番で、下彫りと撮影をまとめて済ませる： round.sh 名前 "彫る種類…" 列 幅 高 '[…]' [列 幅 高 '[…]' …]（順番待ちの列を短くするため）
R=$(cd $(dirname $0)/../../..; pwd); cd $R; N=$1; K=$2; shift 2; export R N K; PY=${CHOSO_PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python}; export PY
for try in 1 2 3; do HEAVY_MAX=${HEAVY_MAX:-580} tools/heavy.sh bash -c '[ -n "$K" ] && $PY -W ignore tools/bake_creatures.py $K --draft 2>&1 | grep -v "展開\|幾何"; [ $# -gt 0 ] && node tools/beasts/bench/run.js sheet $N "$@" 2>&1 | grep -v GL_; exit 0' _ "$@"; [ $? -eq 75 ] || break; done  # 75＝順番待ちが20分を超えた。並び直す
