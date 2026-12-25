# 束A：便13d・水鏡の南・籠・忘れ鐘・雪の鐘・北の山・釜底の棚。元は本物の今。 bash tsutsumuA.sh
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; R=/home/user/project_CLEF/choso; . $R/tools/guard.sh; O=$S/watasu_A; guard cp $O; mkdir -p $O; T=$S/T21
: > $O/moto.txt; h(){ [ -f "$1" ] && md5sum < "$1" | cut -c1-32 || echo nashi; }
put(){ local rel=$1; [ "$(h $T/$rel)" = "$(h $R/$rel)" ] && return 0; mkdir -p $O/$(dirname $rel); cp $T/$rel $O/$rel; echo "$(h $R/$rel) $rel" >> $O/moto.txt; }
for f in $(cd $T/game/assets/world; ls *.bin *.json *.webp | grep -v "^k.json\|^dan.bin\|^inst2.bin\|^lo.bin\|^michi.bin"; ls gi/*); do put game/assets/world/$f; done
for f in env.bin env2.bin env.json kit.json $(cd $T/game/assets; ls kit/*.bin); do put game/assets/$f; done
for f in $(cd $T/design; find regions fine -maxdepth 1 -name '*.json' -o -maxdepth 1 -name '*.npz'; echo kit.json); do put design/$f; done
cp $S/tsuta/js_tsuta.py $S/tsuta/tsuta2.py $S/yuki/js_yuki.py $S/saka/soroeru.py $O/
cat > $O/ireru.sh <<'I'
#!/bin/bash
# 束A を本物へ入れる（統括が回す）。中身：便13d（岩の浮き・蔦・剥げた漆喰の縁・石垣の裾の染み）、水鏡の南の対の石段、東の渡しの籠、都の忘れ鐘の棚、雪の鐘と北の山三か所、釜底の棚。 bash ireru.sh /home/user/project_CLEF/choso
# 写す物は moto.txt。作った時の元と違う物が一つでもあれば、何も書かずに止まる。js は小さな直し（flora.js・geo-worker.js・engine.js・props.js）を、先に写しで試してから入れる。二度回しても同じ。入れた後に、道しるべの焼き直しが要る
set -e; O=$(cd "$(dirname "$0")" && pwd); R=$(cd "${1:?choso の道}" && pwd); export PY=${PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python}; [ -f "$R/game/assets/load.ver" ]
(cd "$O" && md5sum --quiet -c md5.txt); h(){ [ -f "$1" ] && md5sum < "$1" | cut -c1-32 || echo nashi; }
while read -r m f; do a=$(h "$R/$f"); [ "$a" = "$m" ] || [ "$a" = "$(h "$O/$f")" ] || { echo "元が変わっている：$f（何も書いていない）" >&2; exit 1; }; done < "$O/moto.txt"
js(){ python3 "$O/js_tsuta.py" "$1"; python3 "$O/tsuta2.py" "$1"; python3 "$O/js_yuki.py" "$1"; for j in flora geo-worker engine props; do node --check "$1/$j.js"; done; }
t=$(mktemp -d); cp "$R"/game/js/{flora,geo-worker,engine,props}.js "$t/"; js "$t"; js "$R/game/js"
while read -r m f; do mkdir -p "$(dirname "$R/$f")"; cp "$O/$f" "$R/$f.tA"; mv -f "$R/$f.tA" "$R/$f"; done < "$O/moto.txt"
cp "$O/soroeru.py" "$R/tools/soroeru.py"
cd "$R" && $PY tools/pack_kit.py | tail -1; bash tools/load_pack.sh "$R/game" | tail -2; node tools/load_fuda.mjs game
I
(cd $O; find . -type f ! -name md5.txt | sort | xargs md5sum > md5.txt); wc -l < $O/moto.txt; du -sh $O; cut -d' ' -f2 $O/moto.txt | sed 's#/[^/]*$##' | sort | uniq -c
