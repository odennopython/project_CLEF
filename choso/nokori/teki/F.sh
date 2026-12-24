#!/bin/bash
# check_fight を三つに分けて回す（一回120秒の上限に収めるため。調べる種類は全部で変わらない）
cd /home/user/project_CLEF/choso; D=/tmp/claude-0/s/678062605581/scratchpad/foes
ALL=$(sed -n 's/x/x/p' /dev/null; node -e "import('/home/user/project_CLEF/choso/tools/foe_rig.mjs').then(m=>{console.log(Object.keys(m.COMBOS).join(' '));process.exit(0)})" 2>/dev/null | tail -1); set -- $ALL; echo "種類 $#"; i=0; for k in "$@"; do eval "g$((i%4))=\"\$g$((i%4)) $k\""; i=$((i+1)); done
for n in 0 1 2 3; do eval "a=\$g$n"; tools/light.sh node tools/check_fight.mjs $a > $D/c_fight$n.log 2>&1; echo "組$n:$a → $(grep '違反\|合格' $D/c_fight$n.log | head -6)"; done
