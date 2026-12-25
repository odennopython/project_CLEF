# 村の小さな束を包む。元は本物
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; R=/home/user/project_CLEF/choso; . $R/tools/guard.sh; O=$S/watasu_mura; guard cp $O; mkdir -p $O; : > $O/moto.txt
h(){ [ -f "$1" ] && md5sum < "$1" | cut -c1-32 || echo nashi; }
cd $S/saka/out; for f in $(find assets -type f ! -name mura_soba.bin | sort); do [ "$(h $f)" = "$(h $R/game/$f)" ] && continue; mkdir -p $O/game/$(dirname $f); cp $f $O/game/$f; echo "$(h $R/game/$f) game/$f" >> $O/moto.txt; done
cd $S/saka; cp mura_sekkei.py mura_sekkei.json soroeru.py fine_naosu.py $O/
cat > $O/ireru.sh <<'I'
#!/bin/bash
# 村の束（石段の下の地面・浮いていた物・地面の種類の食い違い）を本物へ入れる（統括が回す）。 bash ireru.sh /home/user/project_CLEF/choso
# 写す物は moto.txt。作った時の元と違う物が一つでもあれば、何も書かずに止まる。設計（shima.json・fine/shima_mura.npz）と tools/fine.py には要る所だけを書く。二度回しても同じ
set -e; O=$(cd "$(dirname "$0")" && pwd); R=$(cd "${1:?choso の道}" && pwd); export PY=${PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python}; [ -f "$R/game/assets/load.ver" ]
(cd "$O" && md5sum --quiet -c md5.txt); h(){ [ -f "$1" ] && md5sum < "$1" | cut -c1-32 || echo nashi; }
while read -r m f; do a=$(h "$R/$f"); [ "$a" = "$m" ] || [ "$a" = "$(h "$O/$f")" ] || { echo "元が変わっている：$f（何も書いていない）" >&2; exit 1; }; done < "$O/moto.txt"
t=$(mktemp -d); mkdir -p "$t/design/regions" "$t/design/fine" "$t/tools"; cp "$R/design/regions/shima.json" "$t/design/regions/"; cp "$R/design/fine/shima_mura.npz" "$t/design/fine/"; cp "$R/design/kit.json" "$t/design/"; cp "$R/tools/fine.py" "$t/tools/"; $PY "$O/mura_sekkei.py" "$t" >/dev/null; $PY "$O/fine_naosu.py" "$t" >/dev/null      # 先に写しで合うか試す
$PY "$O/mura_sekkei.py" "$R"; $PY "$O/fine_naosu.py" "$R"
while read -r m f; do cp "$O/$f" "$R/$f.tm"; mv -f "$R/$f.tm" "$R/$f"; done < "$O/moto.txt"
cd "$R" && $PY tools/pack_kit.py | tail -1; bash tools/load_pack.sh "$R/game" | tail -2; node tools/load_fuda.mjs game
I
(cd $O; find . -type f ! -name md5.txt | sort | xargs md5sum > md5.txt); wc -l $O/moto.txt; du -sh $O
