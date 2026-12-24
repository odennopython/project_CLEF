# 公開の前の点検（一つの枠で順に）：ken1.sh <写し> 
cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules; K=$1; shift
for t in "$@"; do echo "== $t"; case $t in first) timeout 270 node /home/user/project_CLEF/choso/tools/check_first.cjs $PWD/$K/game $PWD/first_$K 8397;; *) bash tq.sh $t $K;; esac; done
