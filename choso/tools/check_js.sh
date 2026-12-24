#!/bin/bash
# js の構文を、モジュールとして確かめる：tools/check_js.sh [game のある所/game]（既定は本編）
# `node --check 名.js` は、同じ名の二重の宣言などを見逃して 0 を返す（2026-12-24 に実際に起きた）。必ずこれを使う
R=${1:-$(dirname "$0")/../game}; T=$(mktemp -d); trap 'rm -rf $T' EXIT; n=0; b=0
for f in $(find "$R/js" -name '*.js'); do n=$((n+1)); cp "$f" $T/x.mjs; e=$(node --check $T/x.mjs 2>&1) || { b=$((b+1)); echo "壊れている $f：$(echo "$e" | grep -m1 -E 'Error')"; }; done
echo "$n 個を確かめて、壊れ $b"
# 行の途中の // が後ろの命令を飲み込んでいないか（構文は正しいので、上では見つからない）
node "$(dirname "$0")/check_chuu.mjs" "$R" || b=$((b+1))
[ $b = 0 ]
