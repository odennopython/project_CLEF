# 広場の手前から：mae＝今の本編、ato＝直し
A=/tmp/claude-0/s/678062605581/scratchpad/ato; L=/home/user/project_CLEF/choso/tools/light.sh; rm -f $A/hh_*; for s in 7 23 41; do for k in t_shima t_go; do HONMONO=1 HONPEN=$A/$k/choso/game $L node $A/$k/choso/tools/hajime30.mjs --byou 150 --kara 9 --tane $s --shinanai --out $A/hh_${k}_$s > $A/hh_${k}_$s.log 2>&1; done; done; echo OWARI > $A/hh.done
