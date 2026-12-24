A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; L=/home/user/project_CLEF/choso/tools/light.sh; export HONMONO=1 HONPEN=$A/kou3/choso/game; T=kou3/choso/tools/hajime30.mjs; rm -f h2_*
for q in "0 7" "0 23" "9 7" "9 23" "17 7" "17 23" "22 7" "22 23" "25 7" "33 7"; do set -- $q; $L node $T --byou 900 --kara $1 --tane $2 --out h2_$1_$2.json >/dev/null 2>&1; done; echo OWARI > h32.done
