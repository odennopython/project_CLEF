cd /home/user/project_CLEF/choso; S=/tmp/claude-0/s/678062605581/scratchpad/shinsa; P=/tmp/claude-0/s/678062605581/scratchpad/ven/bin/python
for j in j69 j15b; do nice $P -B tools/review/jikki.py han $S/$j --json $S/$j.json >/dev/null; python3 -c "
import json
for o in json.load(open('$S/$j.json'))['件']:
  if o['id']=='$1': print('$j',o['状態'],*[k+str(o[k]) for k in('描く画素','忠実さ','細かさ','質感の忠実さ','縁の偽物','縁の輪','網点の増え','色の段')])"; done
nice $P $S/band.py $1; nice $P $S/kiri.py $S/k_$1.png $2 $3 760 520 $S/j69/$1_ふだん.png $S/j15b/$1_ふだん.png $S/j69/$1_軽い設定の底.png $S/j15b/$1_軽い設定の底.png
