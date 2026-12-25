#!/bin/bash
# 島の気になる物を本物へ入れる（入る物は na.txt：kani 蟹の棺・oto 砂の大戸・ie 吊り家・hashi 継ぎ足す梯子・hata こちらを見る畑）。 bash ireru.sh <choso の道> [--dake kani,oto,ie]
#  作った時の元（moto.txt）と違うファイルが一つでもあれば、何も書かずに止まる。既に入っていれば、同じ物をもう一度書く
#  foes.js・mech.js・game.js は、目印の所へ数行を書き足す（他の班の直しは消さない。目印が無ければ止まる）
#  --dake     拠点へ書き足す物を絞る（js は三つとも入る。拠点に無い物は作られない）
set -e; O=$(cd "$(dirname "$0")" && pwd); R=$(cd "${1:?choso の道}" && pwd); shift; DAKE=$(cat "$O/na.txt"); PY=${PY:-python3}
while [ $# -gt 0 ]; do case $1 in --dake) DAKE=$2; shift;; *) echo "知らない札 $1" >&2; exit 2;; esac; shift; done
[ -f "$R/game/assets/load.ver" ] || { echo "本編ではない：$R" >&2; exit 1; }
(cd "$O" && md5sum --quiet -c md5.txt); h(){ [ -f "$1" ] && md5sum < "$1" | cut -c1-32 || echo nashi; }
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT; tomaru(){ echo "$1（何も書いていない）" >&2; exit 1; }
while read -r m f; do a=$(h "$R/$f"); mkdir -p "$t/$(dirname "$f")"; cp "$O/ireru/$f" "$t/$f"
  [ "$a" = "$m" ] || [ "$a" = "$(h "$O/ireru/$f")" ] || tomaru "元が変わっている：$f"; done < "$O/moto.txt"
mkdir -p "$t/game/js"; cp "$R/game/js/foes.js" "$R/game/js/mech.js" "$R/game/js/game.js" "$t/game/js/"; $PY "$O/ate_js.py" "$t/game/js" "$(cat "$O/na.txt")" || tomaru "js へ書き足せない"; for f in foes mech game; do node --check --input-type=module < "$t/game/js/$f.js" || tomaru "書き足した $f.js が読めない"; done
S="game/assets/world/index.json design/regions/shima.json game/assets/arsenal/pick.json tools/arsenal/pick.py"
for f in $S; do mkdir -p "$t/$(dirname $f)"; cp "$R/$f" "$t/$f"; done; $PY "$O/sekkei.py" --dake "$DAKE" $(for f in $S; do echo "$t/$f"; done) >/dev/null || tomaru "拠点へ書き足せない"
(cd "$t" && find . -type f) | while read -r f; do mkdir -p "$(dirname "$R/$f")"; cp "$t/$f" "$R/$f.tm"; mv -f "$R/$f.tm" "$R/$f"; done
cd "$R"; echo "入った（$DAKE）。札を書き直す："; node tools/load_fuda.mjs game --kaku
