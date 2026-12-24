#!/bin/bash
cd /tmp/claude-0/s/678062605581/scratchpad/gamen; G=/home/user/project_CLEF/choso/game
one(){ tool/retsu.sh node tool/toru.cjs $G "$1" ga/$2 $3 > ga/$4.log 2>&1; }
while pgrep -f "game - ga/mae hitori" >/dev/null; do sleep 2; done
one $PWD/game ato hitori log_a1; one $PWD/game ato bell,item,shiro,cup log_a2; one - mae bell,item,shiro log_m2; one $PWD/game ato boss,calm,area log_a3; one - mae settings,cup,tomurai,dead log_m3
