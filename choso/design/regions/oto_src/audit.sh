#!/bin/bash
# 自分の写しの上で検査を回す（本物の build には触れない）
cd /tmp/claude-0/s/678062605581/scratchpad/oto; C=/home/user/project_CLEF/choso
mkdir -p root/build root/design/regions root/game; cp $C/design/*.json root/design/; cp $C/design/regions/*.json root/design/regions/; ln -sfn $C/game/js root/game/js; ln -sfn $C/game/assets root/game/assets
../ven/bin/python - <<'P'
import numpy as np,json; from terr import *
J=json.load(open(R+'design/regions/oto.json')); t=T(); pr=json.load(open(R+'build/roads.json'))
for p in J['paths']: q,y=t.carve(p['p'],p['w'],p['slope']); pr['roads'][p['id']]=np.c_[q,y].round(1)[::4].tolist()
for s in J['sites']:
    for q in s.get('ground',[]): t.pad(s['x']+q['x'],s['z']+q['z'],q['r'],q['y'],q['e'],q.get('rect'),q.get('a',0.))
z=np.load(R+'build/world.npz'); d={k:z[k] for k in z.files}; d['h']=d['h'].copy(); d['h'][W]=t.h; d['path']=d['path'].copy(); d['path'][W]=np.maximum(d['path'][W],t.path); np.savez('root/build/world.npz',**d); json.dump(pr,open('root/build/roads.json','w'))
P
mkdir -p root/tools; cp $C/tools/{audit_world,density}.py root/tools/; $C/tools/heavy.sh ../ven/bin/python $C/tools/audit_world.py --root $PWD/root --only ${1:-oto,shio,shima} | tail -4; mkdir -p root/tools; cp $C/tools/density.py root/tools/; mkdir -p root/design/bosses; cp $C/design/bosses/*.json root/design/bosses/ 2>/dev/null; $C/tools/heavy.sh ../ven/bin/python root/tools/density.py --map | grep -E "拠点|oto|同じ"
