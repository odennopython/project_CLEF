"""窓の中だけの密度（拠点・敵・品・扉まで）。本番の値は tools/density.py・audit_world.py"""
from terr import *; import json
from collections import Counter
from scipy.ndimage import distance_transform_edt
J=json.load(open(R+'design/regions/oto.json')); h=np.load('t_final.npy'); reg=np.load(R+'build/world.npz')['reg'][W].argmax(-1); g=np.hypot(*np.gradient(h,2)); lab=(reg==2)
for ti,wl in(('low',-.55),('high',2.75)):
    walk=((h>wl-.35)&(g<=1.25)&lab)[::2,::2]; m=np.ones(walk.shape,bool); S=np.ones(walk.shape,bool)
    for s in J['sites']:
        for k,o in enumerate([dict(x=0,z=0)]+s['foes']+s['items']+s.get('gates',[])):
            if o.get('tide',ti)!=ti: continue
            i,j=int(round((s['z']+o['z']-Z0)/4)),int(round((s['x']+o['x']-X0)/4)); i=min(max(i,0),m.shape[0]-1); j=min(max(j,0),m.shape[1]-1); m[i,j]=0; S[i,j]&=k!=0
    d=distance_transform_edt(m)*4; d2=distance_transform_edt(S)*4; A=walk.sum()*16/1e6; print(ti,'歩ける %.2f km2'%A,'物まで 中央%.0f 95%%%.0f 最大%.0f'%(np.median(d[walk]),np.percentile(d[walk],95),d[walk].max()),'拠点の中心まで %.0f/%.0f/%.0f'%(np.median(d2[walk]),np.percentile(d2[walk],95),d2[walk].max()))
F=[f for s in J['sites'] for f in s['foes']]; k=Counter(f['k'] for f in F); print('拠点/km2 %.1f'%(len(J['sites'])/A),'敵 %.0f/km2'%(sum(v for a,v in k.items() if not a.startswith('boss'))/A),'種',len([a for a in k if not a.startswith('boss')]),'主',len([a for a in k if a.startswith('boss')]),'名のある強敵',sum('named' in f for f in F),'鐘',sum('bell' in s for s in J['sites']),'種類',Counter(s['kind'] for s in J['sites'])); print(k.most_common())
print('avoids の番号',len({a for s in J['sites'] for a in s['avoids']}),'beats 無し',[s['id'] for s in J['sites'] if len(s.get('beats',[]))!=3])
en=Counter(b['m'] for s in J['sites'] for b in s['build']); print('入れる建物',sum(en[m] for m in('cityhouse_a','cityhouse_c','house','sunken_hall','foundry','lighthouse','tent','reedhut','tower','ship_broken')),'入れない家',en['cityhouse_b'],'部品の種類',len(en))
