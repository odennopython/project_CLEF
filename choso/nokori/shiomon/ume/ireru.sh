#!/bin/bash
# 大石段の踊り場の竪穴を石で埋める。 bash ireru.sh /home/user/project_CLEF/choso   （約2分。重い札は要らない。二度回しても同じ。TAMESU=1 で試しだけ）
# 今の本物を tomo/T35 へ写して焼き、穴が塞がった事を床の高さで確かめてから、変わった物だけを写す。焼く間に本物が変わったら、何も書かずに止まる
#  変わる物：inst.bin・inst2.bin・index.json・k.json と k/v_ume_*.bin・kit.json・kit/mura_ume.bin・load.ver・design の shima.json と kit.json。地面・遠い形・導きの道は変わらない（違ったら止まる）
set -eo pipefail; O=$(cd "$(dirname "$0")" && pwd); R=$(cd "${1:?choso の道}" && pwd); S=/tmp/claude-0/s/678062605581/scratchpad/tomo; T=$S/T35; PY=$S/../ven/bin/python; . $R/tools/guard.sh; (cd $O && md5sum --quiet -c md5.txt)
now(){ (cd $R; find game/assets/world game/assets/kit game/assets/kit.json game/assets/env.json game/js design/kit.json design/regions/shima.json -type f | LC_ALL=C sort | xargs md5sum | md5sum); }; a=$(now)
guard rm $T; rm -rf /tmp/claude-0/s/678062605581/scratchpad/tomo/T35; mkdir -p $T/game/assets $T/design/regions $T/tools; for d in kit world; do cp -rL $R/game/assets/$d $T/game/assets/$d; done; cp -rL $R/game/js $T/game/js; cp $R/design/kit.json $T/design/; cp $R/design/regions/*.json $T/design/regions/; ln -s $R/design/fine $T/design/fine; for f in $(ls $R/tools); do [ $f = node_modules ] || cp -r $R/tools/$f $T/tools/; done; for f in index.html vendor sw.js manifest.webmanifest; do ln -sfn $R/game/$f $T/game/$f; done; for f in $(ls $R/game/assets); do case $f in kit|world|kit.json|env*.bin|env.json|load.ver) ;; *) ln -sfn $R/game/assets/$f $T/game/assets/$f;; esac; done; cp -L $R/game/assets/kit.json $R/game/assets/env*.bin $R/game/assets/env.json $R/game/assets/load.ver $T/game/assets/
$PY $O/okuU.py $T; (cd $T && $PY tools/pack_kit.py | tail -1 | cut -c1-120); for m in pack_lod pack_dan; do nice -n 5 node $T/tools/$m.mjs $T/game $T/game | tail -1 | cut -c1-120; done; nice -n 5 $PY $T/tools/split_world.py $T/game $T/game | tail -1; node $T/tools/load_fuda.mjs $T/game --kaku | tail -1
L=$(cd $T; find game/assets/world game/assets/kit game/assets/kit.json game/assets/env.bin game/assets/env2.bin game/assets/env.json game/assets/load.ver design/kit.json design/regions -type f ! -name '*.t' | LC_ALL=C sort | while read -r f; do cmp -s $T/$f $R/$f || echo $f; done)
ng=$(echo "$L" | grep -Ev '^(design/kit\.json|design/regions/shima\.json|game/assets/(kit\.json|load\.ver|kit/mura_ume\.bin|world/(index\.json|inst2?\.bin|k\.json|k/v_ume_(fuchi|oyabashira|san)\.bin)))$' || true); [ -z "$ng" ] || { echo "思っていない物が変わった（何も書いていない）：$ng" >&2; exit 1; }
if [ -z "$NASHI" ]; then (cd $R; HONPEN=$T/game $R/tools/light.sh node $O/ana2.mjs $T/ana.json >/dev/null); python3 - $T/ana.json <<'P'
import json,sys
G=json.load(open(sys.argv[1]))['from']['41'];x=lambda v:int((v+1160)*4);z=lambda v:int((v-1936)*4);bad=[(-1160+i*.25,1936+j*.25,G[j][i]) for j in range(z(1962.25),z(1964.75)+1) for i in range(x(-1144),x(-1139.5)+1) if G[j][i]<36.5]
print('踊り場の一番低い床',min(G[j][i] for j in range(z(1962.25),z(1964.75)+1) for i in range(x(-1144),x(-1139.5)+1)));sys.exit(f'まだ低い所が在る {bad[:5]}（何も書いていない）' if bad else 0)
P
fi
[ "$a" = "$(now)" ] || { echo '焼く間に本物が変わった（何も書いていない）' >&2; exit 1; }
[ -n "$TAMESU" ] && { echo "試しだけ。変わる物："; echo "$L"; exit 0; }
n=0; for f in $L; do mkdir -p $R/$(dirname $f); cp $T/$f $R/$f.tT; mv -f $R/$f.tT $R/$f; n=$((n+1)); done; node $R/tools/load_fuda.mjs $R/game | tail -1; echo "写した $n"
