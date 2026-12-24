# 広場の手前から：mae＝今の本編、ato＝直し
A=/tmp/claude-0/s/678062605581/scratchpad/ato; L=/home/user/project_CLEF/choso/tools/light.sh; rm -f $A/hi_*; for s in 7 23 41 5 61 88; do for k in t_go; do HONMONO=1 HONPEN=$A/$k/choso/game $L node $A/$k/choso/tools/hajime30.mjs --byou 150 --kara 9 --tane $s --shinanai --out $A/hi_${k}_$s > $A/hi_${k}_$s.log 2>&1; done; done; echo OWARI > $A/hi.done
