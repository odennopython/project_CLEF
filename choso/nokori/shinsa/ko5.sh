#!/bin/bash
# 壊れの検査：r25/o（光の道しるべの直し）。初めての人だけ、二方
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa
HEAVY_PRI=2 HEAVY_MAX=1100 tools/heavy.sh node tools/review/jikki.cjs /tmp/claude-0/s/678062605581/scratchpad/r25/o $S/ko/r25_1 --shu 壊 --bun 1 --niho --secs 700 > $S/ko/r25_1.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/r25_1.log
