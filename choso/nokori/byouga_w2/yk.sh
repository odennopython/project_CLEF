cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules; G=$PWD/$1/game
timeout 220 node ../yomi.cjs $G > yomi_$1.log 2>&1; timeout 270 node /home/user/project_CLEF/choso/tools/check_first.cjs $G $PWD/first_$1 8397 > first_$1.log 2>&1
