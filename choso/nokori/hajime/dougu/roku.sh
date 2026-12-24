A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; L=/home/user/project_CLEF/choso/tools/light.sh; export HONMONO=1 HONPEN=$A/${1:-t_x}/choso/game; rm -f r_*.txt
for b in salt ashi_orusu oto_mizukagami kuro_kagura sake_uro shimo_shigure; do $L node $A/${1:-t_x}/choso/tools/check_toushi.mjs --nushi boss_$b > r_$b.txt 2>&1 & done
$L node $A/${1:-t_x}/choso/tools/check_michi.mjs $A/${1:-t_x}/choso/tools/honpen_sekai.mjs $HONPEN/assets/world/michi.bin > r_michi.txt 2>&1 & wait
for b in salt ashi_orusu oto_mizukagami kuro_kagura sake_uro shimo_shigure; do echo "== $b"; grep "落ちた\|×\|札を押す 鐘\|小鐘" r_$b.txt | cut -c1-260; tail -1 r_$b.txt; done; cat r_michi.txt | cut -c1-300
