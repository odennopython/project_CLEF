import json,numpy as np,collections
from scipy.ndimage import distance_transform_edt
d=np.load('k.npz');h=d['h'][::2,::2];r=d['reg'][::2,::2];ox,oz=d['o'];g=np.hypot(*np.gradient(h,4));W=(h>-1.15)&(g<1)&(r==3);A=W.sum()*16e-6
R=json.load(open('/home/user/project_CLEF/choso/design/regions/kuro.json'));S=R['sites']
def dist(P):
    m=np.ones(W.shape,bool)
    for x,z in P: m[int(round((z-oz)/4)),int(round((x-ox)/4))]=0
    return distance_transform_edt(m)*4
D=dist([(s['x'],s['z']) for s in S]);v=D[W]; F=[(s,f) for s in S for f in s['foes'] if not f['k'].startswith('boss')]; B=[f['k'] for s in S for f in s['foes'] if f['k'].startswith('boss')]
inr=lambda x,z:r[int((z-oz)/4),int((x-ox)/4)]==3
print('面積%.2f 拠点%d(地方内%d) %.1f/km2 中央%.0f 95%%%.0f 最大%.0f'%(A,len(S),sum(inr(s['x'],s['z']) for s in S),len(S)/A,np.median(v),np.percentile(v,95),v.max())); i=np.unravel_index(np.where(W,D,0).argmax(),D.shape); print('最遠',i[1]*4+ox,i[0]*4+oz)
Df=dist([(s['x']+f['x'],s['z']+f['z']) for s,f in F]); print('敵',len(F),'%.1f/km2'%(len(F)/A),len({f['k'] for _,f in F}),'種 主',len(set(B)),'名つき',[f['named'] for _,f in F if f.get('named')],'敵まで95%% %.0f'%np.percentile(Df[W],95))
print(collections.Counter(s['kind'] for s in S)); print(collections.Counter(f['k'] for _,f in F)); print('部品',sum(len(s['build']) for s in S),'潮',np.mean([bool(s['tide']) for s in S]))
ars=json.load(open('/home/user/project_CLEF/choso/design/arsenal/weapons.json'))['items']; have={i['id'][7:] for s in S for i in s['items'] if i['kind']=='weapon'}; print('未配置',[ (w['id'],w['source']) for w in ars if w.get('region')=='kuro' and w['id'] not in have])
print('部品の少ない所',[(s['id'],len(s['build'])) for s in S if len(s['build'])<({'dungeon':30,'field':10,'boss':10}.get(s['kind'],3))]); q=[i for s in S for i in s['items'] if i['kind'] in('weapon','charm','flask')]; print('芯',len(q),'secret内',sum(1 for s in S if s['kind']=='secret' for i in s['items'] if i['kind'] in('weapon','charm','flask')))
import sys
if 'far' in sys.argv:
    from scipy.ndimage import distance_transform_edt as E
    P=[(s['x'],s['z']) for s in S]; T=E(~(d['path']<.4))*2; sea=E(d['h']>2.75)*2
    for k in range(14):
        D=np.where(W,dist(P),0); 
        # 60m以上の塊の重心に近い所を選ぶ
        from scipy.ndimage import uniform_filter
        q=uniform_filter(np.where(W,np.maximum(D-45,0),0),25); q=np.where(W&(D>55),q,0); i=np.unravel_index(q.argmax(),q.shape); x,z=int(i[1]*4+ox),int(i[0]*4+oz); a,b=int((z-oz)/2),int((x-ox)/2); H=d['h']; gz,gx=np.gradient(H[a-4:a+5,b-4:b+5],2); near=sorted((round(float(np.hypot(s['x']-x,s['z']-z))),s['name']) for s in S)[:3]
        P.append((x,z)); v=dist(P)[W]; print(x,z,'h%.1f'%H[a,b],'傾%.2f'%np.hypot(gx.mean(),gz.mean()),'海%d'%sea[a,b],'D%d'%D[i],near,'→ 中央%.1f'%np.median(v),'最大%.0f'%v.max())
