"""区画を kuro.json へ流し込む。python build.py 出力先（省けば design/regions/kuro.json）。何度流しても同じ結果になる。"""
import sys,json,math,os
from lib import *; import lib
for f in sorted(os.listdir(HERE)):
    if f[0]=='n' and f.endswith('.py'): __import__(f[:-3])
OUT=sys.argv[1] if len(sys.argv)>1 else C+'/design/regions/kuro.json'
R=json.load(open(C+'/design/regions/kuro.json')); D={s['id']:s for s in R['sites']}; NEWID=[]
KEEP_FOE=lambda f:f['k'].startswith('boss_') or f.get('named')
for i,t in SITES.items():
    o=D.get(i); t=dict(t); t.pop('_new'); t.pop('_at',None)
    if o is None: o=dict(id=i); R['sites'].append(o); NEWID.append(i); ox=oz=None
    else: ox,oz=o['x'],o['z']
    x,z=t.get('x',ox),t.get('z',oz); rel=lambda q:{**q,'x':round(q['x']-x,3),'z':round(q['z']-z,3)}
    for k in('build','items','foes','mech','lights','vignettes'): t[k]=[rel(q) for q in t[k]]
    for m in t['mech']:
        if 'p' in m: m['p']=[[round(p[0]-x,2),round(p[1]-z,2)]+p[2:] for p in m['p']]
    if 'ground' in t: t['ground']=[rel(q) for q in t['ground']]
    elif ox is not None: t['ground']=[{**q,'x':round(q['x']+ox-x,3),'z':round(q['z']+oz-z,3)} for q in o.get('ground',[])]
    mv=lambda q:{**q,'x':round(q['x']+ox-x,3),'z':round(q['z']+oz-z,3)}
    if ox is not None:
        t['foes']=[mv(f) for f in o['foes'] if KEEP_FOE(f)]+t['foes']; t['items']=[mv(q) for q in o['items'] if q['kind'] in('weapon','key')]+t['items']
        if o.get('bell'): t['bell']=mv(o['bell'])
        if o.get('arena'): t['arena']=mv(o['arena'])
    if not t['gates']: t['gates']=o.get('gates',[]) if ox is None or not o.get('gates') else [mv(q) for q in o['gates']]
    for n,q in enumerate(t['items']):
        if 'id' not in q: q['id']=f'{i}_v{n+1}'
    for n,q in enumerate(t['mech']): q['id']=f'{i}_m{n+1}'
    o.update(t); o.setdefault('landmark',None); o.setdefault('required',False)
    for k in('build','items','foes','mech','lights','vignettes'): o[k]=[{a:(round(b,3) if isinstance(b,float) else b) for a,b in q.items() if not(a=='s' and b==1)} for q in o[k]]
# 道の上に掛かった部品を、道の外へ寄せる（場面の形は変えず、掛かった物だけ）。敷く物・くぐる物・滑る板はそのまま
import numpy as np
KP=json.load(open(C+'/design/kit.json'))['modules']; KR=json.load(open(C+'/design/kit_requests/kuro.json'))['modules'] if os.path.exists(C+'/design/kit_requests/kuro.json') else {}
LOW={'boardwalk','jetty','rail','bones','campfire','branch_1','branch_2','branch_3','log_a','slab_a','arch','archb','gate','whale_rib','gantry','kai_michi','roof_ruin','ledge_stairs'}|{k for k,v in KR.items() if v['size'][1]<.4}
EN=dict(wallb=(6.9,2.4),pier=(2,2),stub=(2,2),house=(6.9,5.5),shrine=(3.2,2.2),grave=(.7,.2),spear=(.1,.1),axe=(.3,.1),sword=(.2,.1),anchor=(1.2,.8),rock2=(3.8,3.5)); WD={p['id']:p.get('w',2.4) for p in R['paths']}; LN=[]
for k,q in json.load(open(C+'/build/roads.json'))['roads'].items():
    X=np.array(q)[:,:2]; c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1],.7); LN.append((np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])],1.7 if k[0]=='r' else max(1.15,min(1.4,WD.get(k,2.4)/2))))
moved=[]
for i in SITES:
    s=next(q for q in R['sites'] if q['id']==i)
    for b in s['build']:
        if b['m'] in LOW or b.get('on'): continue
        k=KP.get(b['m']) or KR.get(b['m']); w,l=(k['size'][0],k['size'][2]) if k else EN.get(b['m'],(1.2,1.2)); w,l=w*b.get('s',1)/2,l*b.get('s',1)/2; ca,sa=math.cos(b.get('a',0)),math.sin(b.get('a',0)); x0,z0=b['x'],b['z']
        for _ in range(24):
            wx,wz=s['x']+b['x'],s['z']+b['z']; far=9; push=None
            for Q,need in LN:
                dx,dz=Q[:,0]-wx,Q[:,1]-wz; m=np.hypot(dx,dz)<9
                if not m.any(): continue
                dx,dz=dx[m],dz[m]; d=np.hypot(np.maximum(0,abs(dx*ca-dz*sa)-w),np.maximum(0,abs(dx*sa+dz*ca)-l)); j=int(d.argmin())
                if d[j]<need-.02 and need-d[j]<far+9 and (push is None or need-d[j]>push[0]): c=int(np.hypot(dx,dz).argmin()); push=(need-d[j],-dx[c],-dz[c],Q[m][c],Q)
            if push is None: break
            n=math.hypot(push[1],push[2])
            if n<.2: t=push[4]; e=int(np.hypot(t[:,0]-wx,t[:,1]-wz).argmin()); g=t[min(e+1,len(t)-1)]-t[max(e-1,0)]; push=(push[0],-g[1],g[0]); n=math.hypot(*g)
            b['x']=round(b['x']+push[1]/n*(push[0]*.8+.05),3); b['z']=round(b['z']+push[2]/n*(push[0]*.8+.05),3)
        h=math.hypot(b['x']-x0,b['z']-z0)
        if h>.01: moved.append((round(h,1),b['v'],b['m']))
print('道の外へ寄せた',len(moved),'うち2m超',[m for m in moved if m[0]>2])
# on=1：同じ場面の高い床（渡り・足場）の上へ載せる。高さは地面から計算する
import numpy as np
hw=np.load(C+'/build/world.npz')['h']
def H(x,z): u,v=(z+2560)/2,(x+2560)/2; i,j=int(u),int(v); a,b=u-i,v-j; return float((hw[i,j]*(1-b)+hw[i,j+1]*b)*(1-a)+(hw[i+1,j]*(1-b)+hw[i+1,j+1]*b)*a)
if os.environ.get('HGT'):
    q=np.load(os.environ['HGT']); a,b=[int(v+2560)//2 for v in q['o']]; n=q['h'].shape; hw=hw.copy(); hw[b:b+n[0],a:a+n[1]]=q['h']
KP=json.load(open(C+'/design/kit.json'))['modules']
for i in SITES:
    s=next(q for q in R['sites'] if q['id']==i)
    for b in s['build']:
        if not b.pop('on',0): continue
        d=max((q for q in s['build'] if q.get('v')==b['v'] and any(min(p['y0'],p['y1'])*q.get('s',1)>2 for p in KP.get(q['m'],{}).get('plat') or [])),key=lambda q:-math.hypot(q['x']-b['x'],q['z']-b['z'])); p=max(KP[d['m']]['plat'],key=lambda p:p['y0'])
        b['y']=round(H(s['x']+d['x'],s['z']+d['z'])-d.get('sink',0)+p['y0']*d.get('s',1)-H(s['x'],s['z']),3)
# 自然の石と草のうち、場面の物に掛かる物を外す
KM=json.load(open(C+'/design/kit.json'))['modules']; B=[(s['x']+b['x'],s['z']+b['z'],max((KM.get(b['m'],{}).get('size') or [1.6,1,1.6])[::2])/2*b.get('s',1)) for i in SITES for s in [D.get(i) or next(q for q in R['sites'] if q['id']==i)] for b in s['build']]+[(s['x']+q['x'],s['z']+q['z'],1.5) for i in SITES for s in [next(q for q in R['sites'] if q['id']==i)] for q in s['items']+s['foes']]
def hit(v): k=KM.get(v[0]); r=(max(k['size'][0],k['size'][2])/2 if k and k.get('size') else 1.2)*v[4]*.7; return any(abs(v[1]-a)<r+c+.4 and abs(v[2]-b)<r+c+.4 and math.hypot(v[1]-a,v[2]-b)<r+c*.8+.4 for a,b,c in B)
n0=len(R['scatter']); R['scatter']=[v for v in R['scatter'] if not hit(v)]
json.dump(R,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
nv=sum(len(t['vignettes']) for t in SITES.values()); print(len(SITES),'拠点（新',len(NEWID),'）',nv,'場面',sum(len(t['build']) for t in SITES.values()),'部品｜待ち',len(WANT),'種',sum(map(len,WANT.values())),'個｜物',sum(len(t['items']) for t in SITES.values()),'敵',sum(len(t['foes']) for t in SITES.values()),'｜石を外した',n0-len(R['scatter']))
json.dump({k:v for k,v in sorted(WANT.items())},open(HERE+'/want.json','w'),ensure_ascii=False,indent=0)
