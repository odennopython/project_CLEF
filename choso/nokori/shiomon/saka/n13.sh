# 便13d を、村の束の上へ（V42 は村の束が入った写し）
. /home/user/project_CLEF/choso/tools/guard.sh; set -e; S=/tmp/claude-0/s/678062605581/scratchpad/tomo; cd $S; PY=$S/../ven/bin/python; O=$S/watasu_13d; N=$S/saka/n13/out; guard cp $N; mkdir -p $N/kit; guard cp $O
$PY saka/norikae13d.py V42/game $N; $PY shikkui/fuchi.py V42/game/assets --out $N
: > $S/saka/n13/moto.txt; guard rm $O/kit; rm -rf /tmp/claude-0/s/678062605581/scratchpad/tomo/watasu_13d/kit; mkdir -p $O/kit; cp $N/inst.bin $N/kit.json $O/; cp $N/kit/*.bin $O/kit/
m(){ md5sum < V42/$1 | cut -c1-32; }; { for f in inst hlod eco perch; do echo "$(m game/assets/world/$f.bin) game/assets/world/$f.bin $f.bin"; done; echo "$(m game/assets/kit.json) game/assets/kit.json kit.json"; for f in $O/kit/*.bin; do b=$(basename $f); echo "$(m game/assets/kit/$b) game/assets/kit/$b kit/$b"; done; } > $O/moto.txt; sed -i "s/moto.txt の[0-9]*本/moto.txt の$(wc -l < $O/moto.txt)本/; s/を本物へ入れる（統括が回す）。 bash/を本物へ入れる（統括が回す）。村の束（watasu_mura）の後に。 bash/" $O/ireru.sh
(cd $O; find . -type f ! -name md5.txt | sort | xargs md5sum > md5.txt); cat $O/moto.txt | wc -l; du -sh $O; bash $O/ireru.sh $S/V42 2>&1 | tail -6
