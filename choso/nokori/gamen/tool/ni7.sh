#!/bin/bash
cd /tmp/claude-0/s/678062605581/scratchpad/gamen; G=/home/user/project_CLEF/choso/game; STILL=0 timeout 200 node tool/toru.cjs $G $PWD/kai4 ga/ato wataru > ga/log_wataru.log 2>&1; STILL=0 timeout 200 node tool/toru.cjs $G $PWD/kai4 ga/ato bugu > ga/log_bugu.log 2>&1
