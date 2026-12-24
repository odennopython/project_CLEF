#!/bin/bash
cd /tmp/claude-0/s/678062605581/scratchpad/foes; ./ck.sh moves > ck4.log 2>&1; ./ck.sh high > ck5.log 2>&1; ./ck.sh jobs chichi haha > ck6.log 2>&1
cd /home/user/project_CLEF/choso; node tools/check_fight.mjs mura_ami mura_kan mura_kagi mura_haha mura_chichi 2>&1 | grep -v "^[├┌└]" | cut -c1-200 > /tmp/claude-0/s/678062605581/scratchpad/foes/ck8.log
