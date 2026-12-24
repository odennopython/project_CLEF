cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules; D=$PWD/${2}/game
case $1 in touch) timeout 280 node tl/check_touch.cjs $D 8353;; mem) timeout 280 node tl/check_mem.cjs $D;; stop) timeout 280 node tl/check_climb_stop.cjs $D;; *) PART=$1 timeout 400 node tl/check_climb.cjs $D;; esac; echo 終了 $?
