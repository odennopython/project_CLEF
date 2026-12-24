#!/bin/bash
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
while pgrep -f "shinsa/tsugi.sh" >/dev/null; do sleep 3; [ "$(grep -c '^==' $S/kemuri.log)" -ge 1 ] && break; done
HEAVY_PRI=1 HEAVY_MAX=400 tools/heavy.sh node $S/ta2.cjs $S/b3 $S/ta2 > $S/ta2.log 2>&1; echo "== $?" >> $S/ta2.log
