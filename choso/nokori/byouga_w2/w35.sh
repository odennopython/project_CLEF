cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
HEAVY_PRI=1 HEAVY_MAX=500 /home/user/project_CLEF/choso/tools/heavy.sh node kawaru.cjs /tmp/claude-0/s/678062605581/scratchpad/w2/kl35/game kl35 > kawaru35.log 2>&1
HEAVY_PRI=1 HEAVY_MAX=600 /home/user/project_CLEF/choso/tools/heavy.sh bash -c "node mushi.cjs /tmp/claude-0/s/678062605581/scratchpad/w2/kl34/game /tmp/claude-0/s/678062605581/scratchpad/w2/kl35/game" > mushi35.log 2>&1
HEAVY_PRI=1 HEAVY_MAX=600 /home/user/project_CLEF/choso/tools/heavy.sh bash -c "node sh.cjs /tmp/claude-0/s/678062605581/scratchpad/w2/kl35/game sh35.json > sh35.log; node sh.cjs /tmp/claude-0/s/678062605581/scratchpad/w2/kl36/game sh36.json > sh36.log" > /dev/null 2>&1
