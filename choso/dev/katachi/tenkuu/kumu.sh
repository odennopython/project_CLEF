#!/bin/bash
# 当て布を当てて組み立てる：kumu.sh <出力>　（神々の係の枝が手元に在れば、その持ち場も重ねて当てる）
set -e; H=$(dirname $(readlink -f "$0")); T=${TMPD:-/home/user/w}; rm -rf $T/moto; mkdir -p $T/moto/dev; cp -r $H/../../../tools $T/moto/tools; cp -r $H/../../{index.html,js,katachi,kumi.sh,shisan,vendor} $T/moto/dev/; python3 $H/ateru.py $T/moto/dev
[ "$OB" = 0 ] || sed -i 's/globalThis.OBORE9 ?? 0/globalThis.OBORE9 ?? 1/' $T/moto/dev/js/shio_kie.js; [ "${TM:-$OB}" = 0 ] || sed -i 's/globalThis.TAMA9 ?? 0/globalThis.TAMA9 ?? 1/' $T/moto/dev/js/shizuku_tama.js # 手元では出す。OB=0 で本体と同じ（出さない）。TM=0 で空の雫だけ出さない
bash $T/moto/dev/kumi.sh /home/user/odennopython/project_soul $1 | tail -2
