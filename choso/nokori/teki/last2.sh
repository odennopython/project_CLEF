#!/bin/bash
cd /home/user/project_CLEF/choso; node tools/check_fight.mjs | grep "mura_haha\|違反\|合格"; node tools/check_fight.mjs --self | tail -4; for c in moves motion water haha high chichi jobs; do echo $c; node tools/check_$c.mjs | grep "違反\|合格"; done
