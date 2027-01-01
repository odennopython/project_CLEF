#!/bin/bash
# 短い見回り（版ごと、公開の前に。十五分以内）：mushi.sh <束ねない形> <出力の夾> [種=今日の日付]
#   段3（オーナーの端末と同じ負荷軽減）で：表の突き合わせ二つ、画面の総ざらい三つ（横・縦・字が特大）、鐘の画面、狼煙、体の粗い形の NaN、跳びの途中で切れた敵、指だけで遊ぶ役を二つ（各 遊び5分。種は日ごとに替わる）
#   前から知っている物（mushi/shitteiru.json。値は虫の番号か、誤って鳴る訳）は黙らせ、新しく鳴った物が在れば 1、道具が途中で止まったら 2 で終わる
#   束ねない形：kumi.sh で作った形の js・vendor・index.html を、dev の物に置き換えた写し（docs/115 §3）
M=$(dirname "$(readlink -f "$0")"); D=$M/mushi; R=$1; O=$2; T=${3:-$(date +%m%d)}; [ -d "$R/js" ] && [ ! -e "$R/js/all.js" ] && [ -n "$O" ] || { sed -n 2,5p "$0"; exit 2; }; mkdir -p "$O"; rm -f "$O"/m_*.txt; t0=$SECONDS
python3 "$D/oto.py" "$R/js" "$R/assets/audio/index.json" > "$O/m_oto.txt" 2>&1
( timeout 240 node $D/men.cjs "$R" "$O/yoko" > "$O/m_yoko.txt" 2>&1; GAMEN=390x664 timeout 240 node $D/men.cjs "$R" "$O/tate" > "$O/m_tate.txt" 2>&1; JI=1.5 timeout 240 node $D/men.cjs "$R" "$O/ji" > "$O/m_ji.txt" 2>&1 ) &
( timeout 120 node $D/hyo.cjs "$R" > "$O/m_hyo.txt" 2>&1; for i in 1 2; do EMA=0 timeout 560 node $D/mushi.cjs "$R" "$O" $T$i 300 "$([ $i = 1 ] && echo ashi_bell2,oto_b_q1 || echo shima_1,shio_whale)" > "$O/m_asobi$i.txt" 2>&1; done ) &
( cd "$M"; for k in kane_men ara_nan tobi_kire noroshi tobi_oriru; do TOI='&dan=3' timeout 240 node te.cjs "$R" $k "$O/$k" > "$O/te_$k.txt" 2>&1; grep -q 合格 "$O/te_$k.txt" && ! grep -q 不合格 "$O/te_$k.txt" && echo "終わり" > "$O/m_$k.txt" || { echo "■ 検査の不合格　$k"; echo 終わり; } > "$O/m_$k.txt"; done ) &
wait; python3 "$D/kuraberu.py" "$D/shitteiru.json" "$O"/m_*.txt; e=$?; grep -h "見えない割合" "$O"/m_asobi*.txt; echo "かかった時間 $(( (SECONDS - t0) / 60 ))分$(( (SECONDS - t0) % 60 ))秒"; exit $e
