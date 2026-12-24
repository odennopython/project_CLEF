cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules; T=/home/user/project_CLEF/choso/tools; K=$1; G=$PWD/$K/game
case $2 in
 1) timeout 300 node $T/check_mem.cjs $G; timeout 280 node hairu_na3.cjs $G $PWD/hairu_$K;;
 2) bash ken1.sh $K touch stop;;
 3) bash ken1.sh $K gake1; timeout 270 node $T/check_first.cjs $G $PWD/first_$K 8397;;
esac; echo 終わり
