cd /tmp/claude-0/s/678062605581/scratchpad/foes
timeout 600 node ushio_kara.cjs $PWD/snk $PWD/t5 480 300 a boss_ashi_yaso boss_oldrek boss_kuro_kagura > t5/a.txt 2>&1
timeout 600 node ushio_kara.cjs $PWD/snk $PWD/t5 480 300 a boss_sake_uro boss_ashi_orusu boss_salt boss_shimo_shigure boss_oto_mizukagami > t5/b.txt 2>&1
timeout 200 node utsu_ita2.cjs $PWD/sn7 $PWD/t5 480 300 ita_mae > t5/ita1.txt 2>&1
timeout 200 node utsu_ita2.cjs $PWD/snk $PWD/t5 480 300 ita_ato > t5/ita2.txt 2>&1
