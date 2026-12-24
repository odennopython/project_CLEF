L=/home/user/project_CLEF/choso/tools/light.sh; cd /tmp/claude-0/s/678062605581/scratchpad/foes/aaa2; export HONPEN=$PWD/game
$L node tools/yomi_waza.mjs
for g in "hito" "kemono" "kemono2"; do SEC=90 $L node tools/check_miezu.mjs $g 2>&1 | tail -7; done
bash kage_all.sh > ../kage_ato.txt 2>&1; tail -1 ../kage_ato.txt; $L node tools/kage.mjs $(sed 's/lurelight //' iki.txt) > ../kage_iki_ato.txt 2>&1; tail -1 ../kage_iki_ato.txt; $L node tools/check_kemono.mjs | tail -1; $L node tools/check_jobs.mjs | tail -1; $L node tools/check_mure.mjs | tail -1; $L node tools/check_fight.mjs resident | tail -1; $L bash /home/user/project_CLEF/choso/tools/check_js.sh $PWD/game | tail -1
cd ../base_d4; cp ../aaa2/tools/kage.mjs tools/; $L node tools/kage.mjs 斧 槍 大男 槌 円匙 素手 灯 knight archer monk diver giant icehusk saltstatue nagare laundress > ../kage_mae.txt 2>&1; tail -1 ../kage_mae.txt; $L node tools/kage.mjs 斧 槍 槌 大男 --kamae ../t | grep 点; echo FIN
