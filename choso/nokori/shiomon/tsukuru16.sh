# 塩門を T16 へ：細かい地面 → 地面だけ焼く → 置く。（道しるべは便の時に）
set -e;cd /tmp/claude-0/s/678062605581/scratchpad/tomo/shiomon;. /home/user/project_CLEF/choso/tools/guard.sh;PY=../../ven/bin/python;W=$PWD/../T16/game/assets/world;guard cp $W $PWD/../T16/game/assets/kit $PWD/../T16/game/assets/tex $PWD/../T16/design
$PY tochi.py;FINE_DIR=$PWD/fine nice -n 5 $PY ../togari/karui.py $PWD/yaki >karui.txt 2>&1;cp yaki/fine.bin yaki/height.bin yaki/shade.bin yaki/ground.bin $W/;cp ../B16/inst.bin ../B16/index.json $W/;cp ../B16/kit.json ../T16/game/assets/kit.json;cp fine/shio_shiomon.npz ../T16/design/fine/
cp kit/v_shiba_c.webp kit/v_shiba_n.webp ../T16/game/assets/tex/;$PY hako.py $PWD/../T16/game
