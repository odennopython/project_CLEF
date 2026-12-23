#!/bin/bash
# 島だけを、ほかの班の作業と切り離した写しで調べる。 run.sh [pack]
S=$(cd "$(dirname "$0")" && pwd); C=$S/../../..; W=${ISL_W:-/tmp/claude-0/s/678062605581/scratchpad/isl_w}; PY=${PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python}
$PY $S/build.py || exit 1; cp $S/../shima.json $W/design/regions/shima.json; cd $W
if [ "$1" = pack ]; then HEAVY_MAX=900 $C/tools/heavy.sh sh -c "$PY tools/build_world.py && $PY tools/pack_world.py" 2>&1 | tail -15; else $C/tools/heavy.sh $PY tools/build_world.py 2>&1 | tail -3; fi
HEAVY_MAX=500 $C/tools/heavy.sh $PY tools/audit_world.py --only shima 2>&1 | tail -5
grep -n "始まりの島\|止める（" build/audit.md | cut -c1-330
