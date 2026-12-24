A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; L=/home/user/project_CLEF/choso/tools/light.sh; export HONMONO=1 HONPEN=$A/t_x/choso/game; D=t_x/choso/tools/check_toushi.mjs
$L node $D > r_salt.txt 2>&1 &
i=0; for q in "ashi_orusu -1149,1700" "oto_mizukagami -764,1500" "kuro_kagura -764,1500" "sake_uro -764,1500" "shimo_shigure -1149,1700"; do set -- $q; $L node $D --nushi boss_$1 --kara $2 > r_$1.txt 2>&1 & done; wait
for b in salt ashi_orusu oto_mizukagami kuro_kagura sake_uro shimo_shigure; do echo "== $b"; grep "落ちた\|×\|札を押す 鐘\|小鐘\|避けた" r_$b.txt | cut -c1-260; tail -1 r_$b.txt; done
