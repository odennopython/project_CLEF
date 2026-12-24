A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; L=/home/user/project_CLEF/choso/tools/light.sh; export HONMONO=1 HONPEN=$A/kou3/choso/game; T=kou3/choso/tools/hajime30.mjs
for s in 7 23 41; do $L node $T --byou 420 --tane $s --out h_a$s.json > h_a$s.log 2>&1; done
$L node $T --byou 420 --tane 7 --shiru --yoke .8 --out h_s7.json > h_s7.log 2>&1
for s in 7 23; do $L node $T --byou 420 --tane $s --kara 17 --out h_b$s.json > h_b$s.log 2>&1; $L node $T --byou 300 --tane $s --kara 25 --out h_c$s.json > h_c$s.log 2>&1; done; echo OWARI > h30.done
