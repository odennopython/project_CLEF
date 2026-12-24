A=/tmp/claude-0/s/678062605581/scratchpad/ato; cd $A
python3 - $1 > kane18.txt <<'P'
import json,random,sys
d=json.load(open('/home/user/project_CLEF/choso/game/assets/world/index.json')); random.seed(int(sys.argv[1]))
B=dict(shio='salt',ashi='ashi_orusu',oto='oto_mizukagami',kuro='kuro_kagura',sake='sake_uro',shimo='shimo_shigure')
S={s['id']:s['region'] for s in d['sites']}
for r,b in B.items():
    L=[k for k in d['bells'] if S.get(k.get('site',k['id']),k['id'].split('_')[0])==r]
    for k in random.sample(L,min(3,len(L))): print(b,f"{k['x']+2:.0f},{k['z']+2:.0f}",k['name'])
P
wc -l kane18.txt; export HONMONO=1 HONPEN=$A/t_x/choso/game; L=/home/user/project_CLEF/choso/tools/light.sh; rm -f k18_*.txt
run1() { while read i b p n; do $L node t_x/choso/tools/check_toushi.mjs --nushi boss_$b --kara $p > k18_$i.txt 2>&1 < /dev/null; echo "$b $p $n｜$(grep '^×' k18_$i.txt | cut -c1-230)｜$(tail -1 k18_$i.txt | cut -c1-60)"; done; }
nl -ba kane18.txt | awk 'NR%2' | run1 & nl -ba kane18.txt | awk 'NR%2==0' | run1 & wait
