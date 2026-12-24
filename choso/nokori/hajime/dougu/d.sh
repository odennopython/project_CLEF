#!/bin/bash
# 三つの主へ、途中から
A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; L=/home/user/project_CLEF/choso/tools/light.sh; export HONMONO=1 HONPEN=$A/t_x/choso/game
node --check t_x/choso/game/js/michishirube.js || exit 1
D=t_x/choso/tools/check_toushi.mjs
$L node $D --nushi boss_sake_uro --kara 455,215 --ato .5 > d_uro.txt 2>&1 &
$L node $D --nushi boss_oto_mizukagami --kara -330,350 --ato .5 > d_mizu.txt 2>&1 & wait
for f in uro mizu; do echo "== $f"; grep -c 登 d_$f.txt; grep "落ちた" d_$f.txt | cut -c1-120; tail -2 d_$f.txt | cut -c1-300; done
