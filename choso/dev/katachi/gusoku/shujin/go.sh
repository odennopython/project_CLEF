. $(dirname $(readlink -f $0))/kankyo; cd $T; CHOSO_RES=${RES:-2} timeout 580 python3 bake_hero.py shujin --geo --gb 9 2>&1 | grep -v WARN | tail -${N:-6}
V="${V:-[((0,1.0,0),15,2,3.6),((0,1.0,0),180,4,3.6),((0,1.0,0),90,4,3.6),((0,1.62,0.02),25,-2,1.15)]}"; python3 $K/mi.py shujin $S/hero/$1.png ${HI:-0} "$V" $2 2>&1 | grep -i error
