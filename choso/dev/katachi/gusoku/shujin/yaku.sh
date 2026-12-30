. $(dirname $(readlink -f $0))/kankyo; cd $T; X=${TEX:-2048}; L=$S/hero/log/y.txt; : > $L
pkill -f gusoku/ban.cjs; [ -z "$SKIPG" ] && CHOSO_RES=${RES:-1} python3 -u bake_hero.py shujin --geo --gb 10 >> $L 2>&1
[ -z "$SKIPP" ] && for j in $(seq 0 $((${AA:-1}-1))); do python3 -u bake_hero.py shujin --pass $j --tex $X --gb 11 >> $L 2>&1; done
python3 -u bake_hero.py shujin --mats --tex $X --aa ${AA:-1} --gb 11 >> $L 2>&1; echo OWARI >> $L
