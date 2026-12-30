. $(dirname $(readlink -f $0))/kankyo
V="${V:-[((0,1.62,0.02),25,-2,1.15),((0,1.35,0.0),-20,5,1.5),((0,1.4,0.0),165,8,1.9),((0,.75,0.0),25,0,1.9)]}"; python3 $K/mi.py shujin $S/hero/$1.png ${HI:-0} "$V" $2 2>&1 | grep -i "error"; true
