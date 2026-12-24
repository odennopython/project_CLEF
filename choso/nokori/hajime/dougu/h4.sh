A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A/ima; export HONMONO=1 HONPEN=/home/user/project_CLEF/choso/game; L=/home/user/project_CLEF/choso/tools/light.sh; rm -f $A/h4_*
for k in 0 12 24 34 44 58 62 70; do for s in 7 23; do $L node tools/hajime30.mjs --byou 900 --kara $k --tane $s --shinanai --out $A/h4_${k}_$s > $A/h4_${k}_$s.out 2>&1; done; done; echo OWARI > $A/h4.done
