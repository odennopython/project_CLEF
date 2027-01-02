#!/bin/bash
# 式の控えを作り直して、遊びの最中に一本も組まない事まで確かめる：shiki_tsumu.sh <束ねない形>（25〜35 分）
#  束ねる直前に、出す版の js・vendor・assets で回す。式の文を一字でも変えたら、その式は控えから外れて、遊びの中で組まれる（壊れはしない）
#  出来た控えは choso/dev/shisan/assets/shiki.json（形の assets にも入れる）。終わりの番号 0＝合格（二回続けて 0 本。敵や印の出方は回ごとに違い、一回だけだと、出会わなかった式を見逃す：docs/88 §100）
set -e; F=$(cd "${1:?束ねない形}" && pwd); D=$(cd "$(dirname "$0")" && pwd); export NODE_PATH=${NODE_PATH:-$(npm root -g)} KARI=${KARI:-/tmp/shiki_kari}; export TARI=$KARI/tari.json; O=$D/../shisan/assets/shiki.json
[ -n "$TSUZUKI" ] || rm -rf "$KARI"; mkdir -p "$KARI" "$(dirname "$O")"; oku() { rm -f "$F/assets/shiki.json"; cp "$O" "$F/assets/shiki.json"; }
[ -n "$TSUZUKI" ] || node "$D/shiki_hikae.cjs" "$F" "$O" | tail -1; oku
T=0; for i in 1 2 3 4 5; do echo "通し $i"; if node "$D/shiki0.cjs" "$F" | tee "$KARI/tooshi$i.txt" | tail -1 | grep -q '^合格'; then T=$((T+1)); [ $T = 2 ] && { echo 合格; exit 0; }; continue; fi; T=0; tail -1 "$KARI/tooshi$i.txt"; TOJIRU=1 node "$D/shiki_hikae.cjs" "$F" "$O"; oku; done; echo 不合格; exit 1
