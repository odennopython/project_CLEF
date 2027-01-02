#!/bin/bash
# 式の控えの取り直しと確かめを、一本で（docs/88 §63・§100。70〜90 分）：hikae_torinaosi.sh <束ねない形> [作業の置き場]
#  ①形の js・vendor・assets を、いまの choso/dev と揃える（形の assets/shiki.json は作り直す）②取る・遊びの中で 0 本まで足す（shiki_tsumu.sh）③文が同じか・合わない控えで落ちないか（hikae_awanai.cjs）④同じ場面の画（te/hikae_onaji.js。違いの数は、控え無しの頁と並べて見る）⑤安全弁（hikae_ben.cjs）⑥回す間に js・vendor が変わっていないか
#  終わりの番号 0＝合格。控えは choso/dev/shisan/assets/shiki.json。出す時は js/shiki_hikae.js の TSUKERU を 1 に、前に出した事が在れば BAN を一つ上げる
F=$(cd "${1:?束ねない形}" && pwd); D=$(cd "$(dirname "$0")" && pwd); DEV=$D/..; W=${2:-/tmp/hikae_torinaosi}; mkdir -p "$W"; export NODE_PATH=${NODE_PATH:-$(npm root -g)}; NG=0; ut() { (cd "$DEV" && cat $(find js vendor -name '*.js' | sort) | sha1sum | cut -c1-12); }; dame() { echo "不合格：$1"; NG=1; }
rm -rf "$F/js" "$F/vendor"; rm -f "$F/index.html"; cp -r "$DEV/js" "$DEV/vendor" "$DEV/index.html" "$F/"; cp -r --remove-destination "$DEV/shisan/." "$F/"; U=$(ut); echo "形 $U　$(git -C "$DEV" log -1 --format=%h 2>/dev/null)"
if [ -z "$TORANAI" ]; then KARI="$W/kari" bash "$D/shiki_tsumu.sh" "$F" > "$W/tsumu.txt" 2>&1 || dame 取る; grep '^式\|^合格\|^不合格' "$W/tsumu.txt"; fi
node "$D/hikae_awanai.cjs" "$F" moji,shita,kagi,kowa,nai,ari > "$W/awanai.txt" 2>&1 || dame 合わない控え; cut -c1-200 "$W/awanai.txt"
for h in 1 0; do GAMEN=640x295 TOI="&dan=3&hikae=$h" node "$D/te.cjs" "$F" hikae_onaji > "$W/ga$h.txt" 2>&1 || dame 画; echo "画（控え $([ $h = 1 ] && echo 有り || echo 無し)）"; grep '控えとその場\|GL' "$W/ga$h.txt" | sed 's/同じ式で二度.*控えとその場/控えとその場/'; done
node "$D/hikae_ben.cjs" "$F" > "$W/ben.txt" 2>&1 || dame 安全弁; tail -1 "$W/ben.txt"; [ "$U" = "$(ut)" ] || dame "回す間に js が変わった"; cmp -s "$F/assets/shiki.json" "$DEV/shisan/assets/shiki.json" || dame 控えの写し; [ $NG = 0 ] && echo 全部合格; exit $NG
