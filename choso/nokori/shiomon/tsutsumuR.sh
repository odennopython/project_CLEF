# r43 の束：砦・迷路・低い木と草・雪の台の角・大聖堂の板戸・最初の墓掘りの窪地・登りの段四つ・岩肌の印（忘れ鐘・籠の乗り場・塔の下の窪み）。 bash tsutsumuR.sh
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; R0=/home/user/project_CLEF/choso; . $R0/tools/guard.sh; M=$S/mejirushi; O=$S/watasu_r43; guard cp $O; mkdir -p $O/tane/kitc $O/tane/js $O/tane/tex/h
cp $M/hlod_kata.py $O/tane/; (md5sum < $R0/tools/hlod_kata.py; md5sum < $M/hlod_kata.py) | cut -c1-32 > $O/tane/hlod_moto.txt; cp $M/{okiba,kaku,oku,hlod_yaki,js_tenbin,js_kai,tobira,hori}.py $S/teiboku/js_teiboku.py $S/yuki/js_yuki.py $M/{js32,yaku32}.sh $M/tenbin.mjs $M/aruku.mjs $M/dan.mjs $O/tane/; cp $M/v_tokeshio_[cn].webp $O/tane/tex/; for k in c n; do cp $M/h_v_tokeshio_$k.webp $O/tane/tex/h/v_tokeshio_$k.webp; done; cp $M/kitc/{shio_{hakari,mukashi,toke,tsuji},dan}_*.npz $M/kitc/{tenbin,tsurube}.json $O/tane/kitc/
mkdir -p $O/tane/kubo/tane; cp $S/kubo/{awase,okuK}.py $S/kubo/ji.sh $S/kubo/hama_{moto,kubo}.npz $O/tane/kubo/; cp $S/kubo/tane/* $O/tane/kubo/tane/
cp $M/js/*.js $O/tane/js/; grep -q 'd.kiku ??' $O/tane/js/tenbin.js; grep -q kagami $O/tane/js/tenbin.js      # tenbin・nori は島の班の物に手を足した物。元は mejirushi/js
python3 - $M/kitc/meta.json $O/tane/kitc/meta.json <<'P'
import json,sys
a=json.load(open(sys.argv[1]));a['part']={k:v for k,v in a['part'].items() if k.startswith(('shio_hakari_','shio_mukashi_','shio_toke_','shio_tsuji_','dan_'))};a['mat']={k:v for k,v in a['mat'].items() if k in('v_shio_kabe','v_shio_ishi','v_tokeshio','v_tokeshio_ura','v_mukashi','v_mukashi_iwa','v_dan_kane','v_dan_kuro','v_dan_tsumi','v_dan_tana')};json.dump(a,open(sys.argv[2],'w'),ensure_ascii=False)
P
cat > $O/ireru.sh <<'I'
#!/bin/bash
# 塩税の砦（大天秤）・溶ける迷路（宙に残った昔の地面）・低い木と草の葉・雪の鐘の台の角を本物へ入れる（統括が回す）。大聖堂の板戸2枚も、いつも内へ開いた向きへ直す（水の戸と組。要らない時は TOBIRA= を付ける）。 # HEAVY_PRI=2 HEAVY_MAX=1800 tools/heavy.sh bash ireru.sh /home/user/project_CLEF/choso
# どの頭にも入る：今の本物を T32 へ写して、そこで焼き（約7分）、皿に乗る試しを通してから、変わった物だけを本物へ写す。焼く間に本物が変わったら、何も書かずに止まる。二度回しても同じ。入れた後に、道しるべの焼き直しが要る
set -eo pipefail; O=$(cd "$(dirname "$0")" && pwd); export TOBIRA=${TOBIRA-1}; export RR=$(cd "${1:?choso の道}" && pwd); S=/tmp/claude-0/s/678062605581/scratchpad/tomo; T=$S/T32; (cd $O && md5sum --quiet -c md5.txt); [ -f $RR/game/assets/load.ver ]
D="game/assets/world game/assets/kit game/assets/kit.json game/assets/hama_suna.bin game/assets/env.bin game/assets/env2.bin game/assets/env.json design"; now(){ (cd $RR; find $D -type f ! -name '*.t' | LC_ALL=C sort | xargs -d '\n' md5sum; md5sum game/js/mech.js) | md5sum; }
grep -q "^$(md5sum < $RR/tools/hlod_kata.py | cut -c1-32)$" $O/tane/hlod_moto.txt || { echo '元の hlod_kata.py が、作った時と違う（何も書いていない）' >&2; exit 1; }
a=$(now); bash $O/tane/yaku32.sh T32 toride meiro dan_kane dan_tana dan_kuro dan_michi | tail -4
r=$(cd $RR; HONPEN=$T/game timeout 300 node $O/tane/tenbin.mjs 2>&1 | tail -4); echo "$r" | cut -c1-160; echo "$r" | grep -q '^\[\]$'; echo "$r" | python3 -c "
import sys,re
t=sys.stdin.read();m=re.search(r'皿から荷降ろし場へ ([\d.]+)秒.*→ ([-\d.]+),([-\d.]+),([-\d.]+) 床 ([\d.]+)',t);assert m and float(m[1])<20 and abs(float(m[3])-float(m[5]))<.3,'皿から降りる試しが通らない'"
r=$(cd $RR; HONPEN=$T/game timeout 300 node $O/tane/aruku.mjs ido 2>&1 | tail -4); echo "$r" | cut -c1-200; echo "$r" | grep -q '^\[\]$'; echo "$r" | grep '立っている' | grep -q ',29\.[0-9],1199'
r=$(cd $RR; HONPEN=$T/game timeout 600 node $O/tane/dan.mjs 2>&1 | tail -14); echo "$r" | cut -c1-160; echo "$r" | grep -q '誤り \[\] だめ 0$'
r=$(cd $RR; HONPEN=$T/game timeout 300 node tools/asobu_hajime.mjs 2>&1 | tail -3); echo "$r" | cut -c1-160; echo "$r" | grep -q '^合格'
[ "$a" = "$(now)" ] || { echo '焼く間に本物が変わった（何も書いていない）' >&2; exit 1; }
[ -n "$TAMESU" ] && { echo 試しだけ; exit 0; }
n=0; cp $O/tane/hlod_kata.py $RR/tools/hlod_kata.py; cd $T; while read -r f; do cmp -s $T/$f $RR/$f && continue; mkdir -p $(dirname $RR/$f); cp $T/$f $RR/$f.tT; mv -f $RR/$f.tT $RR/$f; n=$((n+1)); done < <(find $D -type f ! -name '*.t' ! -name '*.n'); bash $O/tane/js32.sh $RR/game/js; for f in $(cd $O/tane/tex; ls *.webp h/*.webp); do cp $O/tane/tex/$f $RR/game/assets/tex/$f; done; echo "写した $n"
cp $T/game/assets/load.ver $RR/game/assets/load.ver; cd $RR; node tools/load_fuda.mjs game | tail -1
I
(cd $O; find . -type f ! -name md5.txt | LC_ALL=C sort | xargs md5sum > md5.txt); du -sh $O; ls $O/tane $O/tane/kitc
