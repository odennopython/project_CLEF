#!/bin/bash
# 導きの道（game/assets/world/michi.bin）を、今の世界で焼き直す：bash tools/yaku_michi.sh [出す michi.bin]
#  地形・家・塀・橋・池・主の所・鐘の所を変えた便で回す。静かな機械で 7分、混んでいる時は 15分ほど（light.sh の札を何度も取る）。終わったら tools/check_michi.mjs と tools/check_toushi.mjs
set -e; T=$(cd "$(dirname "$0")"; pwd); export HONMONO=1 HONPEN=${HONPEN:-$T/../game}; O=$(cd "$(dirname "${1:-$HONPEN/assets/world/michi.bin}")"; pwd)/$(basename "${1:-michi.bin}"); D=${YAKU_D:-$(mktemp -d)}; mkdir -p "$D"; [ -n "$YAKU_D" ] || trap 'rm -r "$D"' EXIT; # YAKU_D=<道> で測った物を残す（yaku_michi2.mjs の重みだけ変える時に、測り直さずに済む）
 L=$T/light.sh; [ -x "$L" ] || L=/home/user/project_CLEF/choso/tools/light.sh
"$L" node "$T/yaku_michi1.mjs" "$T/honpen_sekai.mjs" "$D/c"; python3 "$T/yaku_michi1b.py" "$D/c" || /tmp/claude-0/s/678062605581/scratchpad/ven/bin/python "$T/yaku_michi1b.py" "$D/c"
f() { for n in 1 2 3 4; do "$L" node "$T/yaku_michi1k.mjs" "$T/honpen_sekai.mjs" "$D/c" "$1,20" && return 0; done; return 1; } # 1回 120秒までの札なので、20 に分ける。混んで届かなければ、もう一度
if [ -n "$YAKU_HITOTSU" ]; then for k in $(seq 0 19); do f $k || exit 1; done; else # YAKU_HITOTSU=1 で、二つ並べずに1本ずつ
(for k in 0 2 4 6 8 10 12 14 16 18; do f $k || exit 1; done) & a=$!; (for k in 1 3 5 7 9 11 13 15 17 19; do f $k || exit 1; done) & b=$!; wait $a; wait $b; fi
[ "$(ls "$D"/c.k* | wc -l)" = 20 ] || { echo '測りが揃っていない。michi.bin は書いていない'; exit 1; }
node "$T/yaku_michi2.mjs" "$D/c" "$D/m"; cat "$D/m" > "$O.t"; mv "$O.t" "$O"; ls -l "$O"
# 主のまわりは、桟橋や狭い渡りを 10m の升が拾えないので、1m で測り直して重ねる（docs/112 九人目）。火の主（kuro_tatara）は、重ねると止まる鐘が出るので入れない
for a in "ashi_miya -2200 720 -1850 1060" "shio_lighthouse 380 1780 1100 2240" "shimo_fleet -100 -2150 560 -1540"; do node "$T/yaku_michi_chika.mjs" "$O" "$O.c" $a && mv "$O.c" "$O"; done
# 仕上げ：足場どうしを結ぶ線が、滑る坂・物・落ち込みに掛かる所を直す（docs/117 T-21。一本で 12分ほど、札の 120秒に収まらないので light.sh は通さない）。見るのは dev/dougu/te/sen_ataru.js（線）と te/mizu_aruku.js（水だけを見て歩く）
URA=0 node "$T/yaku_michi_naosu.mjs" "$O" "$O.n" && mv "$O.n" "$O"
# 部屋3 の場面に合わせて引き直した所（docs/123 ④）：葦の主への道を、剣士「引潮の無明」の輪の北へ回し、息を止める場面と舟の乗り場を通す
node "$T/yaku_michi_sen.mjs" "$O" "$O.n" 1 "-1725,1005 -1735,997 -1750,985 -1765,973 -1778,960 -1790,951 -1802,951 -1820,951 -1835,948 -1850,949 -1862,948 -1876,946 -1888,946 -1892,940 -1893,932 -1895,926 -1899,920 -1905,914 -1916,903 -1931,894 -1939,886 -1945,879" "-1844,916,28" && mv "$O.n" "$O"
