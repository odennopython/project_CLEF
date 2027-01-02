#!/bin/bash
# 当て布を当てて組み立てる：kumu.sh <出力>　（神々の係の枝が手元に在れば、その持ち場も重ねて当てる）
set -e; H=$(dirname $(readlink -f "$0")); T=${TMPD:-/home/user/w}; rm -rf $T/moto; mkdir -p $T/moto/dev; cp -r $H/../../../tools $T/moto/tools; cp -r $H/../../{index.html,js,katachi,kumi.sh,shisan,vendor} $T/moto/dev/; [ "$NA" = 1 ] || python3 $H/ateru.py $T/moto/dev # NA=1 で当て布なし（本体そのまま）
[ "$OB" != 0 ] || sed -i 's/globalThis.OBORE9 ?? 1/globalThis.OBORE9 ?? 0/' $T/moto/dev/js/shio_kie.js; [ "${TM:-0}" = 0 ] || sed -i 's/globalThis.TAMA9 ?? 0/globalThis.TAMA9 ?? 1/' $T/moto/dev/js/shizuku_tama.js # 新しい空の雫（TAMA9）は TM=1 の時だけ出す（既定は公開版と同じ。2027-01-02 まで既定で出ていて、公開版と違う雫を撮っていた）。OB=0 で大聖堂も消す
[ "$HM" != 1 ] || sed -i 's/globalThis.HANARE9 ?? 0/globalThis.HANARE9 ?? 1/' $T/moto/dev/js/shio_kie.js # HM=1 で鐘と拾い物の水を出す（docs/125 §8）
[ "$HI" != 1 ] || sed -i 's/globalThis.HAI9 ?? 0/globalThis.HAI9 ?? 1/' $T/moto/dev/js/shio_kie.js # HI=1 で鳴らずの浜の型を出す（docs/114）
[ "$ND" != 0 ] || sed -i 's/globalThis.NODO9 ?? 1/globalThis.NODO9 ?? 0/' $T/moto/dev/js/shio_kie.js # ND=0 で喉の天秤を消す（docs/113）
[ "$SM" != 1 ] || sed -i 's/globalThis.SHITA9 ?? 0/globalThis.SHITA9 ?? 1/' $T/moto/dev/js/shio_kie.js # SM=1 で都の下の街を出す（docs/118）
[ "$NR" != 1 ] || sed -i 's/globalThis.ZOUMI9 ?? 0/globalThis.ZOUMI9 ?? 1/' $T/moto/dev/js/shio_kie.js # NR=1 で巨像の石を登る水を出す（docs/121 §13）
[ "$MZ" != 1 ] || sed -i 's/globalThis.MIZU9 ?? 0/globalThis.MIZU9 ?? 1/' $T/moto/dev/js/shio_kie.js # MZ=1 で葬った跡の潮だまりを出す（docs/120）
[ "$MZ" != 0 ] || sed -i 's/globalThis.MIZU9 ?? 1/globalThis.MIZU9 ?? 0/' $T/moto/dev/js/shio_kie.js # 既定が 1 になった後、MZ=0 で前の形を組む
bash $T/moto/dev/kumi.sh /home/user/odennopython/project_soul $1 | tail -2
