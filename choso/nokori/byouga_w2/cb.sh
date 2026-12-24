# 崖の試し焼き→撮影。PX=頭
cd /tmp/claude-0/s/678062605581/scratchpad/w2; C=/home/user/project_CLEF/choso; PY=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python
[ -n "$NOBAKE" ] || { [ -z "$KIT" ] || $PY $C/tools/pack_kit.py --out $PWD/wc; $PY $C/tools/pack_world.py --rect -1300,1750,-1030,2060 --out $PWD/wc; } 2>&1 | grep "部品 \|崖\|棚\|細かい\|rror" 
WORLD=$PWD/wc bash cliff.sh; cd t; ffmpeg -loglevel error -y -i ${PX}200.png -i ${PX}50.png -i ${PX}10.png -i ${PX}lit.png -i ${PX}n.png -i ${PX}w.png -filter_complex "xstack=inputs=6:layout=0_0|w0_0|0_h0|w0_h0|0_h0+h1|w0_h0+h1" -q:v 3 ${PX}.jpg
