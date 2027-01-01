#!/bin/bash
# 熟練者の通しを続けて回す（docs/117）：jukuren_tooshi.sh <口> <分> <覚え.json> <記録.txt> [画の置き場]
#  導きの道を進む → 気づかれたら「読みの型」で戦う → 45m 内の未踏の鐘・瓶が尽きた時と強化できる時の 90m 内の鐘で休み、体力と攻撃を交互に上げる → 死んだら続ける。
#  止まるのは：画が替わった（主・映像）・同じ所で三度進めない・頁の誤り・時間切れ。体力は足さず、場所は移さない
K=$1; FUN=$2; OB=$3; LOG=$4; D=$(dirname $(readlink -f "$0")); T() { timeout 170 node $D/jukuren_te.cjs $K "$1"; }; E0=$SECONDS; SUS=0; LV=0; kiroku() { echo "$(date +%H:%M) $1" >> $LOG; }
MIJIKA() { echo "$1" | grep '^\[' | tail -1 | grep -o '^\[[^]]*\] 命[0-9]* 息[0-9]* 瓶[0-9]* 名残[0-9]*' ; }
while [ $((SECONDS-E0)) -lt $((FUN*60)) ]; do
  J=$(T 'js (()=>{const g=__g,P=g.P,b=g.W.bells.filter(b=>Math.abs(b.y-P.pos.y)<30).map(b=>[Math.hypot(b.x-P.pos.x,b.z-P.pos.z),b.id,b.x.toFixed(1),b.z.toFixed(1),g.S.bells.includes(b.id)?1:0]).sort((a,b)=>a[0]-b[0])[0]||[999,"-",0,0,1],s=g.S.soul,lv=g.S.lv,n=lv.hp+lv.st+lv.at;return [g.mode,P.dead?1:0,P.flask,g.S.echo,b[0].toFixed(0),b[1],b[2],b[3],b[4],n,P.pos.x.toFixed(0),P.pos.z.toFixed(0),s&&s.p?Math.hypot(s.p.x-P.pos.x,s.p.z-P.pos.z).toFixed(0):"-",s&&s.p?s.p.x.toFixed(1):0,s&&s.p?s.p.z.toFixed(1):0,(P.hp/g.ctx.maxHp()*100).toFixed(0),((window.MOKU9?MOKUF9():g.GD9())||{}).name].join(" ")})()' | head -1); set -- $J
  [ -z "$J" ] && { kiroku "返事が無い"; sleep 5; continue; }
  if [ "$2" = 1 ]; then kiroku "死後 起き直し"; KYU=; SIN=0; T "ma 9; junbi; ma .5; nashi" > /dev/null; continue; fi
  [ "$1" != play ] && { kiroku "画が替わった：$J"; break; }
  if [ "${16}" -lt 62 ] && [ "$3" -gt 0 ]; then T "ikusa 6 $OB; osu 回復; ma 1.6; nashi" > /dev/null; continue; fi
  LIM=0; [ "$9" = 0 ] && LIM=45; { [ "$3" -le 1 ] || [ "$4" -gt $((180+${10}*95)) ]; } && LIM=90
  if [ "$5" -lt $LIM ] && [ "$KYU" != "$6" ]; then r=$(T "mawaru $7 $8 40; mita; nashi"); echo "$r" | head -1 | grep -q 着いた && r=$(T "mawaru $7 $8 5; osu 使う; ma 3; $(for n in 1 2 3; do [ $((LV%2)) = 0 ] && echo -n 'neru 345 132; ma .25; neru 345 252; ma .25; ' || echo -n 'neru 345 252; ma .25; neru 345 132; ma .25; neru 345 192; ma .25; '; done) mita; oku 立ち上がる; ma 1.2; mita; nashi"); LV=$((LV+1)); kiroku "鐘 $6：$(echo "$r" | head -1 | cut -c1-60) $(MIJIKA "$r")"; echo "$r" | grep -q '^\[rest' && KYU=$6; echo "$r" | grep -q '気づかれた\|傷を' || { echo "$r" | grep -q '^\[rest' || { [ "$SIP" = "$6" ] && SIN=$((SIN+1)) || { SIP=$6; SIN=1; }; [ $SIN -ge 3 ] && KYU=$6; }; continue; }; fi
  if [ "${13}" != - ] && [ "${13}" -lt 60 ] && [ "$NAG" != "${14}" ]; then r=$(T "mawaru ${14} ${15} 40; osu 使う; ma 1.5; mita; nashi"); kiroku "名残へ：$(echo "$r" | head -1 | cut -c1-60) $(MIJIKA "$r")"; echo "$r" | grep -q '気づかれた\|傷を' || { NAG=${14}; continue; }; fi
  r=$(T "kesu; michi 10; nashi"); a=$(echo "$r" | head -1 | sed 's/　目当て.*//' | cut -c1-80); echo "$r" | grep '■\|止まった' >> $LOG
  if echo "$a$r" | grep -q '気づかれた\|傷を受けた'; then r=$(T "ikusa 25 $OB; kiroku; nashi"); k=$(echo "$r" | grep -o '戦い.*' | head -1); w=$(echo "$r" | grep '^\[\|近く' | head -1); kiroku "戦 $10,${11},${12} $(echo "$a" | cut -c1-40) → $(MIJIKA "$r")　$(echo "$k" | grep -o '倒した.*' | cut -c1-120)　受 $(echo "$k" | grep -o ' −[0-9]* [^ ]*' | tr '\n' ' ' | cut -c1-260)"; echo "$r" | grep '■\|止まった' >> $LOG; SUS=0; echo "$k" | grep -q '倒した 　' && T 'michi 3; michi 3; nashi' > /dev/null # 見張られただけ（戦いにならない者）で立ち止まり続けない
  elif echo "$a" | grep -q '進めない'; then SUS=$((SUS+1)); kiroku "進めない $SUS ${11},${12}：$a"; X=$([ $((SUS%2)) = 1 ] && echo 70 || echo -70); T "bo 0 r; osu ジャンプ; ma .8; bo $X r; ma .9; bo 0 0; nashi" > /dev/null; if [ $SUS -ge 3 ]; then V=$(T 'js (()=>{const v=(window.MOKU9?MOKUF9():__g.GD9()).via;return v[0].toFixed(1)+" "+v[1].toFixed(1)})()' | head -1); r=$(T "mawaru $V 30; nashi" | head -1); kiroku "　回り込み：$r"; [ $SUS -ge 6 ] && { kiroku "止まる：六度進めない"; break; }; fi
  else SUS=0; echo "$r" | grep -q '替わった\|導きが無い' && { kiroku "画か導き：$a $(MIJIKA "$r")"; echo "$r" | grep -q 導きが無い && break; }; fi
done; kiroku "終わり $(T 'mita; nashi' | head -1 | cut -c1-200)"
