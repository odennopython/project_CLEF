#!/bin/bash
cd /home/user/project_CLEF/choso; node tools/check_fight.mjs mura_haha mura_chichi | grep "mura_haha\|違反\|合格"; node tools/check_fight.mjs --self | tail -5; for c in moves haha high chichi jobs; do echo $c; node tools/check_$c.mjs | grep "違反\|合格"; done
