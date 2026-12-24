#!/bin/bash
cd /tmp/claude-0/s/678062605581/scratchpad/gamen; G=/home/user/project_CLEF/choso/game
one(){ tool/retsu.sh node tool/toru.cjs $G "$1" ga/$2 $3 > ga/$4.log 2>&1; }
while pgrep -f "gamen/game ga/ato hitori" >/dev/null; do sleep 2; done
one $PWD/game ato bell,item,shiro,cup,boss,calm,area log_a2; one - mae bell,item,shiro,settings,cup,tomurai,dead log_m2
one $PWD/game ato hitori log_a4
tool/retsu.sh bash tool/ni2.sh
one $PWD/game ato item,shiro,boss,cup,area log_a5
