#!/bin/bash
# 撮る： look.sh sheet 名前 列 幅 高 '[…]' ／ look.sh sim 名前 '{"k":…}'
R=$(cd $(dirname $0)/../../..; pwd); HEAVY_MAX=${HEAVY_MAX:-240} $R/tools/heavy.sh node $R/tools/beasts/bench/run.js "$@" 2>&1 | grep -v GL_
