# 便14 を渡す形に包む。元は「便13d が入った本物」
set -eo pipefail; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; R=/home/user/project_CLEF/choso; . $R/tools/guard.sh; O=$S/watasu_14; guard cp $O; mkdir -p $O; T=$S/T18; B=$S/V42
: > $O/moto.txt
h(){ [ -f "$1" ] && md5sum < "$1" | cut -c1-32 || echo nashi; }
put(){ local rel=$1 base=$2; [ "$(h $T/$rel)" = "$(h $base/$rel)" ] && return 0; mkdir -p $O/$(dirname $rel); cp $T/$rel $O/$rel; echo "$(h $base/$rel) $rel" >> $O/moto.txt; }
for f in $(cd $T/game/assets/world; ls *.bin *.json *.webp | grep -v "^k.json\|^dan.bin\|^inst2.bin\|^lo.bin\|^michi.bin"; ls gi/*); do put game/assets/world/$f $B; done
for f in $(cd $T/game/assets; ls kit/*.bin kit.json); do put game/assets/$f $B; done
for f in $(cd $T/game/assets; ls tex/*.webp); do put game/assets/$f $B; done
for f in $(cd $T/design; find regions fine -maxdepth 1 -name '*.json' -o -maxdepth 1 -name '*.npz'; echo kit.json); do put design/$f $S/V42; done
cp $S/../foes/si/watasu/D_shiomon.patch $O/; cp $S/shiomon/tools14/yaku_michi1b.py $O/
cat > $O/ireru.sh <<'I'
#!/bin/bash
# 便14（塩門の峠・水鏡の南の対の石段・都の忘れ鐘の棚・釜底の棚）を本物へ入れる（統括が回す）。便13d の後に。 bash ireru.sh /home/user/project_CLEF/choso
# 写す物は moto.txt。作った時の元と違う物が一つでもあれば、何も書かずに止まる。js は戦闘の班の差分（D_shiomon.patch）。入れた後に、道の焼き直し（tools/yaku_michi.sh）が要る
set -e; O=$(cd "$(dirname "$0")" && pwd); R=$(cd "${1:?choso の道}" && pwd); export PY=${PY:-/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python}; [ -f "$R/game/assets/load.ver" ]
(cd "$O" && md5sum --quiet -c md5.txt); h(){ [ -f "$1" ] && md5sum < "$1" | cut -c1-32 || echo nashi; }
while read -r m f; do a=$(h "$R/$f"); [ "$a" = "$m" ] || [ "$a" = "$(h "$O/$f")" ] || { echo "元が変わっている：$f（何も書いていない）" >&2; exit 1; }; done < "$O/moto.txt"
if (cd "$R" && patch -p2 -R -s -f --dry-run < "$O/D_shiomon.patch" >/dev/null 2>&1); then J=0; else (cd "$R" && patch -p2 -s -f --dry-run < "$O/D_shiomon.patch" >/dev/null) || { echo "js の差分が合わない（何も書いていない）" >&2; exit 1; }; J=1; fi
while read -r m f; do mkdir -p "$(dirname "$R/$f")"; cp "$O/$f" "$R/$f.t14"; mv -f "$R/$f.t14" "$R/$f"; done < "$O/moto.txt"
[ $J = 1 ] && (cd "$R" && patch -p2 -s < "$O/D_shiomon.patch"); cmp -s "$O/yaku_michi1b.py" "$R/tools/yaku_michi1b.py" || cp "$O/yaku_michi1b.py" "$R/tools/yaku_michi1b.py"
cd "$R" && $PY tools/half_tex.py | tail -1; $PY tools/pack_kit.py | tail -1; bash tools/load_pack.sh "$R/game" | tail -2; node tools/load_fuda.mjs game
I
(cd $O; find . -type f ! -name md5.txt | sort | xargs md5sum > md5.txt); wc -l $O/moto.txt; du -sh $O; cut -d' ' -f2 $O/moto.txt | sed 's#/[^/]*$##' | sort | uniq -c
