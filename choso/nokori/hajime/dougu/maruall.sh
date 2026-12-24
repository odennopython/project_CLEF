A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; L=/home/user/project_CLEF/choso/tools/light.sh; export HONMONO=1 HONPEN=$A/t_x/choso/game
$L node t_x/choso/tools/check_michi.mjs t_x/choso/tools/honpen_sekai.mjs $HONPEN/assets/world/michi.bin > r_michi.txt 2>&1; cut -c1-900 r_michi.txt | grep "×\|司教"
