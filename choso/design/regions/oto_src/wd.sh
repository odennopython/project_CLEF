#!/bin/bash
# 使い方: wd.sh 地方json box  … 私用の写しで歩く密度を測る（地形は t_final を使う）
cd /tmp/claude-0/s/678062605581/scratchpad/oto; C=/home/user/project_CLEF/choso; mkdir -p root/build root/design/regions root/design/bosses root/game root/tools
cp $C/design/*.json root/design/; cp $C/design/regions/*.json root/design/regions/; cp $C/design/bosses/*.json root/design/bosses/; cp $1 root/design/regions/oto.json
ln -sfn $C/game/js root/game/js; ln -sfn $C/game/assets root/game/assets
if [ "$3" = world ]; then ../ven/bin/python - $1 <<'P'
import numpy as np,json,sys; from terr import *
J=json.load(open(sys.argv[1])); t=T(); pr=json.load(open(R+'build/roads.json')); pr['roads']={k:v for k,v in pr['roads'].items() if not k.startswith('oto_')}
for p in J['paths']: q,y=t.carve(p['p'],p['w'],p['slope']); pr['roads'][p['id']]=np.c_[q,y].round(1)[::4].tolist()
for s in J['sites']:
    for q in s.get('ground',[]): t.pad(s['x']+q['x'],s['z']+q['z'],q['r'],q['y'],q['e'],q.get('rect'),q.get('a',0.))
np.save('t_b.npy',t.h); z=np.load(R+'build/world.npz'); d={k:z[k] for k in z.files}; print('本物の地形との差',np.abs(d['h'][W]-t.h).max(),(np.abs(d['h'][W]-t.h)>.3).mean()); d['h']=d['h'].copy(); d['h'][W]=t.h; np.savez('root/build/world.npz',**d); json.dump(pr,open('root/build/roads.json','w'))
P
fi
touch root/build/world.npz; ../ven/bin/python $C/tools/walk_density.py --root $PWD/root --only oto --box $2 > wd.out 2>&1; sed -n 3p wd.out; grep '×' wd.out | cut -c1-90; sed -n '/落とした理由/,$p' wd.out
