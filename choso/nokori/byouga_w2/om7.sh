cd /tmp/claude-0/s/678062605581/scratchpad/w2; export NODE_PATH=/opt/node22/lib/node_modules
# 1回目（名は「今」のまま列に居る）＝直した版の重さ。2回目＝見通しの筒
if [ "$1" = 今 ]; then TUBE=1 SECS=200 timeout 590 node om.cjs 直 $PWD/kc/game ⑥d,#8,#6,#7
elif [ "$1" = 直 ]; then TUBE=1 SKIP=天幕 SECS=130 timeout 595 node om.cjs 直 $PWD/kc/game ⑥d,#8,#6
else timeout 570 node om.cjs $1 $PWD/$2/game $3; fi
