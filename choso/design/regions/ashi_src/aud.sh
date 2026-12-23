cd /tmp/claude-0/s/678062605581/scratchpad/ashi; C=/home/user/project_CLEF/choso; PY=../ven/bin/python
mkdir -p root/design/regions root/build root/tools; for f in world ontology kit foes bestiary; do cp $C/design/$f.json root/design/; done; ln -sfn $C/game root/game; cp ashi.json root/design/regions/ashi.json
$PY - <<'P'
import numpy as np,json,re
C='/home/user/project_CLEF/choso'
s=open(C+'/tools/audit_world.py').read()
s=re.sub(r"^FOES=\{(.*)\}$",lambda m:"FOES={"+m.group(1)+"}|{f['id'] for f in json.load(open('"+C+"/design/bestiary.json'))['foes']}|{'ashi_kawauso','ashi_tsubo','ashi_sao','ashi_doro'}",s,count=1,flags=re.M)
s=s.replace("f.get('k')!='diver'","f.get('k') not in('diver','eelbell','ashi_kawauso','waterrunner','leechrope')")
open('root/tools/audit_world.py','w').write(s)
w=np.load(C+'/build/world.npz'); np.savez('root/build/world.npz',h=np.load('h2.npy').astype('f4'),path=np.load('path1.npy').astype('f4'),reg=w['reg'],low=w['low'],high=w['high']); p=json.load(open(C+'/build/roads.json')); p['roads']={k:v for k,v in json.load(open('prof.json')).items() if k.startswith('r') or k.startswith('ashi')}; json.dump(p,open('root/build/roads.json','w'))
P
$PY root/tools/audit_world.py --only ashi > aud.log 2>&1; tail -2 aud.log; $PY rep.py; $PY dbg.py | tail -3
