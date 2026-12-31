#!/bin/bash
# 短い見回り（公開の前に。十分以内）：mushi.sh <束ねない形> <出力の夾> [種=今日の日付]
#   画面の総ざらい（横・縦）と、指だけで遊ぶ役を二つ。前から知っている物（mushi/shitteiru.json）は除き、新しく鳴った物が在れば 1、道具が途中で止まったら 2 で終わる
#   束ねない形：kumi.sh で作った形の js と vendor を、dev の物に置き換えた写し
D=$(dirname "$(readlink -f "$0")")/mushi; R=$1; O=$2; T=${3:-$(date +%m%d)}; [ -d "$R/js" ] && [ -n "$O" ] || { sed -n 2,4p "$0"; exit 2; }; mkdir -p "$O"; rm -f "$O"/m_*.txt
( timeout 270 node $D/men.cjs "$R" "$O/yoko" > "$O/m_yoko.txt" 2>&1; GAMEN=390x664 timeout 270 node $D/men.cjs "$R" "$O/tate" > "$O/m_tate.txt" 2>&1 ) &
( for i in 1 2; do EMA=0 timeout 270 node $D/mushi.cjs "$R" "$O" $T$i 300 "$([ $i = 1 ] && echo ashi_bell2,oto_b_q1 || echo tk_dai,tk_u_naka)" > "$O/m_asobi$i.txt" 2>&1; done ) &
wait; python3 "$D/kuraberu.py" "$D/shitteiru.json" "$O"/m_*.txt
