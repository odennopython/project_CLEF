#!/bin/bash
# 写しの世界を撮る。 shoot.sh pack ｜ VIEWS=aruku FROM=0 shoot.sh
set -eu
S=$(cd "$(dirname "$0")"&&pwd); C=/home/user/project_CLEF/choso; . $C/tools/guard.sh; W=${SAKE_W:-/tmp/claude-0/s/678062605581/scratchpad/outer/w}; PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python; O=${OUT:-/tmp/claude-0/s/678062605581/scratchpad/outer/shot}
guard cp "$W/game" "$W/design" "$W/build"
if [ "${1:-}" = pack ]; then (cd $S && $PY -W ignore put.py $W); cd $W; $PY tools/pack_kit.py | tail -1; $PY tools/pack_world.py --rect ${RECT:--1230,-1020,-880,-600} 2>&1 | tail -${TAIL:-22}; exit; fi
cd $S; node look.cjs $W $O/$VIEWS $S/views_$VIEWS.json ${FROM:-0} ${SECS:-55}
