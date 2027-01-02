#!/bin/bash
# 七人の主の葬る道（tools/check_nushi.mjs）を、いまの js で通す。束ねた組では game.js が無くて動かないので、束ねない写しを作る。
# nushi_ok.sh <組んだ置き場（assets を借りる）> <写しの置き場> [主の種…]
set -e; D=$(dirname "$(readlink -f "$0")")/..; C=$(readlink -f "$1"); mkdir -p "$2"; H=$(readlink -f "$2"); shift 2
ln -sfn "$C/assets" "$H/assets"; cp -r "$D/js" "$D/vendor" "$D/index.html" "$H/"; export HONPEN=$H; NG=0; L=("$@"); [ ${#L[@]} = 0 ] && L=(boss_salt boss_shimo_shigure boss_oto_mizukagami boss_ashi_yaso boss_kuro_kagura boss_sake_uro boss_ashi_orusu)
for k in "${L[@]}"; do o=$(bash "$D/../tools/light.sh" node "$D/../tools/check_nushi.mjs" "$k" 2>&1) && echo "$k 合格" || { NG=1; echo "$k 落ちた"; echo "$o" | grep '✗\|rror' || echo "$o" | tail -3; }; done; [ $NG = 0 ] && echo 合格 || echo 不合格; exit $NG
