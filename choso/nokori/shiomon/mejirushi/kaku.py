"""目印を設計（design/）へ書く。 python kaku.py <choso の写し> 名…   拠点の build・foes・items・mech・life と、kit.json の部品の表"""
import sys,os,json,math
H=os.path.dirname(os.path.abspath(__file__));D=os.path.abspath(sys.argv[1]);assert '/tomo/' in D+'/'
sys.path.insert(0,H);import okiba as OB
r=lambda v,n=3:round(float(v),n)
CH=sorted({OB.OKIBA[n]['site'].split('_')[0] for n in sys.argv[2:]});RG={c:(p,open(p).read()) for c in CH for p in [D+f'/design/regions/{c}.json']};RG={c:(p,raw,json.loads(raw)) for c,(p,raw) in RG.items()};SI={s['id']:s for *_,g in RG.values() for s in g['sites']};IX={s['id']:s for s in json.load(open(D+'/game/assets/world/index.json'))['sites']};MJ=json.load(open(H+'/kitc/meta.json'));kp=D+'/design/kit.json';kr=open(kp).read();K=json.loads(kr)
import numpy as np
for nm in sys.argv[2:]:
    O=OB.OKIBA[nm];s=SI[O['site']];y0=IX[O['site']]['y'];n0=len(s['build']);miss=[]
    for k,x,z,R in O['kill']:
        q=[b for b in s['build'] if (k=='*' or b['m']==k) and math.hypot(b['x']-x,b['z']-z)<R]
        if not q: miss.append((k,x,z))
        s['build']=[b for b in s['build'] if b not in q]
    s['build']=[b for b in s['build'] if b['m'] not in O['parts']]
    for n,x,y,z,a,rx,rz,*t in O['put'](s):
        b=dict(m=n,x=r(x),z=r(z),a=r(a,4),y=r(y-y0));rx and b.update(rx=r(rx,4));rz and b.update(rz=r(rz,4));t and t[0] and b.update(tide={4:'low',8:'high'}[t[0]]);s['build'].append(b)
    if 'site_' in O: O['site_'](s)
    for n in O['parts']: P=np.load(f'{H}/kitc/{n}.npz')['P'];m=MJ['part'][n];K['modules'][n]=dict(size=[r(v,1) for v in P.max(0)-P.min(0)],desc=m['desc'],col=m['col'],plat=m['plat'])
    print(nm,s['name'],'置き物',n0,'→',len(s['build']),'見つからない',miss,'仕掛け',len(s.get('mech') or []))
used={g_[0] for nm in sys.argv[2:] for n in OB.OKIBA[nm]['parts'] for g_ in json.loads(str(np.load(f'{H}/kitc/{n}.npz')['g']))}
K['materials'].update({k:v for k,v in MJ['mat'].items() if k in used})
for q,o,rw in(*((p,g,raw) for p,raw,g in RG.values()),(kp,K,kr)): t=q+'.t';json.dump(o,open(t,'w'),ensure_ascii=False,**(dict(indent=1) if rw[:4].count('\n') else dict(separators=(',',':'))));os.replace(t,q)
