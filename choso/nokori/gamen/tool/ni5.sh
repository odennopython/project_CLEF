#!/bin/bash
cd /tmp/claude-0/s/678062605581/scratchpad/gamen; node tool/toru.cjs /home/user/project_CLEF/choso/game $PWD/kai4 ga/ato kizami > ga/log_kizami.log 2>&1; rm -f ga/q_*; timeout 120 node tool/seishi.cjs p_3.html ga/q_3.png > ga/q_3.log 2>&1
