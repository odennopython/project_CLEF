# 細かい地面を描く → 地面だけ焼く → 試しの世界 T15 へ → 箱を置く → 道しるべをこの辺りだけ測り直す
set -e;cd /tmp/claude-0/s/678062605581/scratchpad/tomo/shiomon;. /home/user/project_CLEF/choso/tools/guard.sh;PY=../../ven/bin/python;W=$PWD/../T15/game/assets/world;guard cp $W
$PY tochi.py;FINE_DIR=$PWD/fine nice -n 5 $PY ../togari/karui.py $PWD/yaki >/dev/null 2>&1;cp yaki/*.bin $W/;cp ../T13/game/assets/world/inst.bin ../T13/game/assets/world/index.json $W/;$PY hako.py $PWD/../T15/game
mkdir -p mi;for e in w0 w1 w2 w3 e0 e1 e2 e3 p;do [ -s mi/m.$e ]||cp /tmp/claude-0/s/678062605581/scratchpad/r32/m1.$e mi/m.$e;done
export HONPEN=$PWD/../T15/game;T=/home/user/project_CLEF/choso/tools
nice -n 5 node $T/yaku_michi1.mjs $T/honpen_sekai.mjs mi/n 2>&1 | tail -1;cp mi/n.h mi/m.h;cp /tmp/claude-0/s/678062605581/scratchpad/r32/m1.json mi/m.json
nice -n 5 node mi_w.mjs $T/honpen_sekai.mjs mi/m;$PY mi_p.py;node mi/yaku_michi2.mjs mi/m mi/michi.bin | tail -2;cp mi/michi.bin $W/michi.bin
