#!/bin/bash
# 当て布を当てて組み立てる：kumu.sh <出力>
set -e; H=$(dirname $(readlink -f "$0")); T=${TMPD:-/home/user/w}; rm -rf $T/moto; mkdir -p $T/moto/dev; cp -r $H/../../../tools $T/moto/tools; cp -r $H/../../{index.html,js,kumi.sh,shisan,vendor} $T/moto/dev/; python3 $H/ateru.py $T/moto/dev; [ -f $T/kami.py ] && python3 $T/kami.py $T/moto/dev; bash $T/moto/dev/kumi.sh /home/user/odennopython/project_soul $1 | tail -2
