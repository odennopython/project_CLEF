cd /tmp/claude-0/s/678062605581/scratchpad/foes
timeout 330 node ushio_kara.cjs $PWD/snm $PWD/t5 480 300 f boss_kuro_kagura > t5/f1.txt 2>&1
timeout 620 node ushio_kara.cjs $PWD/snm $PWD/t5 480 300 f boss_shimo_shigure boss_oto_mizukagami boss_ashi_orusu > t5/f3.txt 2>&1
timeout 330 node ushio.cjs $PWD/snm $PWD/t5 844 390 f boss_sake_uro > t5/f2.txt 2>&1
