# 石段だけ：名のある人を消して、登りの足だけを見る
A=/tmp/claude-0/s/678062605581/scratchpad/ato; L=/home/user/project_CLEF/choso/tools/light.sh; for s in 7 23; do rm -f $A/$1_$s*; HONMONO=1 HONPEN=$A/t_shima/choso/game timeout 110 $L node $A/t_shima/choso/tools/hajime31.mjs --byou 170 --kara 21 --tane $s --shinanai --kesu --out $A/$1_$s > $A/$1_$s.log 2>&1; done
