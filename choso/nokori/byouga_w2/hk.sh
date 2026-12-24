cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
timeout 200 node tomaru.cjs $PWD/kl7/game 40 > tomaru.log 2>&1; timeout 130 node yomi3.cjs $PWD/kl7/game > yomi3c.log 2>&1; timeout 260 node hikari.cjs $PWD/kl5/game $PWD/kl7/game > hikari.log 2>&1
