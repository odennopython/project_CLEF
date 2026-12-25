# 地面の便を、写しに焼く。 bash ji.sh <choso の写し（design と game が自分の物）>   約3分
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; K=$(cd "$(dirname "$0")" && pwd); T=$(cd "$1" && pwd); case $T in $S/T3[2-9]) ;; *) echo 写しの名が違う; exit 1;; esac; . /home/user/project_CLEF/choso/tools/guard.sh; PY=$S/../ven/bin/python; W=$T/game/assets/world; guard cp $W $T/design/fine; [ ! -L $T/design/fine ]
$PY $K/awase.py $T/design/fine $K/fine_$(basename $T); cp $K/fine_$(basename $T)/*.npz $T/design/fine/
D=$K/yaki_$(basename $T); mkdir -p $D; (cd $S/shiomon; FINE_DIR=$T/design/fine nice -n 5 $PY ../togari/karui.py $D > $D/log.txt 2>&1); (cd $S/saka; $PY fine_ishi.py $D/fine.bin $T/design/fine | tail -1)
cp $D/fine.bin $D/height.bin $D/shade.bin $D/ground.bin $W/
# 窪地：壁の部品（棺・根）と、墓掘りの置き場
$PY $K/okuK.py $T
