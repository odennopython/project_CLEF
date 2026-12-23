# 使い方: bash wd.sh x0,z0,x1,z1   自分の根（root/）で歩く密度を測る
cd /tmp/claude-0/s/678062605581/scratchpad/ashi; C=/home/user/project_CLEF/choso; PY=../ven/bin/python
for f in world kit bestiary; do cp $C/design/$f.json root/design/; done; cp ashi.json root/design/regions/ashi.json
$PY - <<'P'
import numpy as np,json,os
C='/home/user/project_CLEF/choso'; n='root/build/world.npz'
if not os.path.exists(n) or os.path.getmtime('h2.npy')>os.path.getmtime(n):
    w=np.load(C+'/build/world.npz'); np.savez(n,h=np.load('h2.npy').astype('f4'),path=np.load('path1.npy').astype('f4'),reg=w['reg'],low=w['low'],high=w['high'])
p=json.load(open(C+'/build/roads.json')); p['roads']={k:v for k,v in json.load(open('prof.json')).items() if k.startswith('r')}; json.dump(p,open('root/build/roads.json','w'))
P
$PY $C/tools/walk_density.py --root $PWD/root --only ashi --box $1
