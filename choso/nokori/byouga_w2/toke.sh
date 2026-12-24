cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
timeout 420 node toke.cjs $PWD/kf/game > toke.log 2>&1; mkdir -p ten_go; timeout 400 node ../tenmetsu.cjs $PWD/kf/game $PWD/ten_go > tenmetsu_go.log 2>&1
