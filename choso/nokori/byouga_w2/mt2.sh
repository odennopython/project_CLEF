cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
LIM=${LIM:-700} timeout ${TO:-880} node matome2.cjs $PWD/kp/game > mt2.log 2>&1
