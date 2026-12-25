#!/bin/bash
# 鐘ごとの一覧：本土の鐘を一つずつ、光だけを頼りに、その地の主まで歩かせる（check_toushi.mjs を鐘の数だけ）
#  bash tools/kane_ichiran.sh <結果の置き場> [主の名の頭] [--chikaku "x,z x,z:半径 …"] [--mae 前の michi.bin] [--mitasu]　例：bash tools/kane_ichiran.sh /tmp/…/ka shimo
#  --chikaku：変わった所から 150m（または書いた半径）以内を通る道だけ。--mae：前の道と、通る升が違う道だけ（両方書けば、どちらかに当たる物）。--mitasu：満ち潮で始める
#  画なし・同時1本。137か所で 1時間ほど（混んでいる時は数時間）。途中で止めても、もう一度回せば済んだ鐘は飛ばす。道か光を変えたら、新しい置き場で始める
#  休ませる：touch <置き場>/tomare（消すと続く）　途中で見る：bash tools/kane_ichiran.sh <置き場> --miru
#  最後に一覧（○ × と遊んだ時間、15分を超えた鐘には「長い」）を出す。× の足取りは、出ている座標で check_toushi.mjs --nushi boss_… --kara x,z --ato 0.4
T=$(cd "$(dirname "$0")"; pwd); export HONMONO=1 HONPEN=${HONPEN:-$T/../game}; [ -n "$1" ] || { sed -n 2,7p "$0"; exit 1; }
mkdir -p "$1"; D=$(cd "$1"; pwd); shift; L=$T/light.sh; [ -x "$L" ] || L=/home/user/project_CLEF/choso/tools/light.sh; q=; C=; A=; X=; miru=
while [ $# -gt 0 ]; do case "$1" in --chikaku) C=$2; shift;; --mae) A=$2; shift;; --mitasu) X=--mitasu;; --miru) miru=1;; *) q=$1;; esac; shift; done
[ -s "$D/kane" ] || node "$T/kane_erabu.mjs" "$HONPEN" ${C:+--chikaku "$C"} ${A:+--mae "$A"} > "$D/kane"
f() { case "$1" in *"遊んだ時間"*) return 0;; esac; return 1; }
[ -n "$miru" ] || while read -r i b p n; do case "$b" in "$q"*) ;; *) continue;; esac
  [ -s "$D/$i.txt" ] && f "$(cat "$D/$i.txt")" && continue; while [ -e "$D/tomare" ]; do sleep 1; done
  for m in 1 2 3 4 5 6; do "$L" node "$T/check_toushi.mjs" --nushi "boss_$b" --kara "$p" $X > "$D/$i.txt" 2>&1 < /dev/null; f "$(cat "$D/$i.txt")" && break; done; done < "$D/kane" # 札の120秒で切れたら、六度まで
while read -r i b p n; do case "$b" in "$q"*) ;; *) continue;; esac; [ -s "$D/$i.txt" ] || { echo "・ $n（$p）$b まだ"; continue; }
  l=$(tail -1 "$D/$i.txt"); t=$(echo "$l" | grep -o '遊んだ時間 [0-9:]*'); m=${t#遊んだ時間 }; m=${m%%:*}; case "$l" in
    通った*) echo "○ $n（$p）$b $t$([ "${m:-0}" -ge 15 ] && echo '　長い')";; *遊んだ時間*) echo "× $n（$p）$b $t $(grep '^×' "$D/$i.txt" | head -1 | cut -c1-400)";; *) echo "… $n（$p）$b 途中";; esac; done < "$D/kane"
