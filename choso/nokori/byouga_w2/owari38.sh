cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
MIN=75000 MAX_=110000 timeout 280 node mem3.cjs /tmp/claude-0/s/678062605581/scratchpad/soul_rel /tmp/claude-0/s/678062605581/scratchpad/w2/kl38d_kou/game > m38e.log 2>&1
timeout 260 node /home/user/project_CLEF/choso/tools/check_sw.cjs /tmp/claude-0/s/678062605581/scratchpad/w2/kl38d_kou/game > sw38d.log 2>&1
timeout 260 node /home/user/project_CLEF/choso/tools/check_atoyomi.cjs /tmp/claude-0/s/678062605581/scratchpad/w2/kl38d_kou/game > ato38d.log 2>&1; echo 値 $? >> ato38d.log
