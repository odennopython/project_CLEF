#!/bin/bash
# r29/o（質感の直し）の壊れの検査 1・2 → 公開中 aa4c782 の始めた所だけ（船・村）。一件ずつ、優先2
cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; K=/tmp/claude-0/s/678062605581/scratchpad
r(){ HEAVY_PRI=2 HEAVY_MAX=1700 tools/heavy.sh node tools/review/jikki.cjs $K/$1 $S/ko/$2 --shu 壊 --bun $3 --niho --secs 1400 ${@:4} > $S/ko/$2.log 2>&1; echo "== $? $(date +%T)" >> $S/ko/$2.log; }
r r29/o r29_1 1; r r29/o r29_2 2; r koukai/aa4c782 aa4_1 1 --saki なし; r koukai/aa4c782 aa4_2 2 --saki なし
