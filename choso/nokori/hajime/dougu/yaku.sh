A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A; L=/home/user/project_CLEF/choso/tools/light.sh; export HONMONO=1 HONPEN=$A/t_x/choso/game
rm -f shima/chi3.[kmgas][0-9]*
f() { $L node watashi_michi6/tools/yaku_michi1k.mjs t_x/choso/tools/honpen_sekai.mjs shima/chi3 $1,10 || $L node watashi_michi6/tools/yaku_michi1k.mjs t_x/choso/tools/honpen_sekai.mjs shima/chi3 $1,10; }
(for k in 0 1 2 3 4; do f $k; done) & (for k in 5 6 7 8 9; do f $k; done) & wait; ls shima/chi3.k* | wc -l
node watashi_michi6/tools/yaku_michi2.mjs shima/chi3 watashi_michi6/michi.bin
