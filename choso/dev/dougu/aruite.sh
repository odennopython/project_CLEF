#!/bin/bash
# 主と名のある強敵の全部へ、近い鐘から歩いて近づいて始める検査（te/aruite_nushi.js）：aruite.sh <束ねない形> <出力の夾> [主,主…（無ければ全部。大きい者から）] [並べる数=4。一つで 2.5GB 使う。四つより多いと、記憶が足りずに頁が閉じる] [通り方 1,2,3,4,5]　○×の表は hyou.txt
D=$(dirname "$(readlink -f "$0")"); cd "$D"; R=$1; O=$2; mkdir -p "$O"; export TOI='&dan=3' R O HOU=$5
if [ -n "$3" ]; then KS=${3//,/ }; else A=$(node te.cjs "$R" aruite_nushi '?' | head -1); M="boss_oldrek boss_salt boss_ashi_orusu boss_ashi_yaso boss_oto_mizukagami boss_kuro_kagura boss_sake_uro boss_shimo_shigure boss_saigo boss_tk_mon boss_tk_shoku boss_tk_kami boss_tk_no boss_ro1 boss_ro2 boss_ro3 boss_ro4 boss_ro5 boss_ro6 boss_ro7 boss_ya1 boss_ya2 boss_ya3 boss_ya4 oo_oki oo_shimo oo_senjin oo_oishio oo_toudai_shio oo_toudai_ashi oo_toudai_oto oo_toudai_kuro oo_toudai_sake oo_toudai_shimo"; KS="$M $(for k in $A; do [[ " $M " == *" $k "* ]] || echo $k; done)"; fi
printf '%s\n' $KS | xargs -P ${4:-4} -I{} sh -c 'timeout 900 node te.cjs "$R" aruite_nushi {} $HOU > "$O/{}.txt" 2>&1 || echo "？ {} 時間の上限か、検査が止まった" >> "$O/{}.txt"'
for k in $KS; do cat "$O/$k.txt"; done | grep "^[○×？－]" > "$O/hyou.txt"; grep -c "^○" "$O/hyou.txt"; grep "^[×？]" "$O/hyou.txt" | cut -c1-500
