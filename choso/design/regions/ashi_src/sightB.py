"""海側に何も見えない所へ、沈んだ森の縁（立ち枯れ・残骸・岩）を足す。貪欲法。sight.npz → offshore.json"""
import json,math,collections,sys,numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates
from post import rad
Z=np.load('sight.npz'); X,Y,hit=Z['X'],Z['Y'],Z['hit'].copy(); SZ=json.load(open('sizes.json')); hh=np.load('h2.npy'); H=lambda x,z:float(map_coordinates(hh,[[(z+2560)/2],[(x+2560)/2]],order=1,mode='nearest')[0]); S=json.load(open('ashi.json'))['sites']
L=[]
for k,v in json.load(open('prof.json')).items():
    a=np.array(v)[:,:2]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))]; t=np.arange(0,d[-1],2.); L.append(np.c_[np.interp(t,d,a[:,0]),np.interp(t,d,a[:,1])])
LT=cKDTree(np.vstack(L)); PT_=cKDTree(np.array([[q['x']+b['x'],q['z']+b['z']] for q in S for b in q['build']]))
nb=72; step=5; rng=np.random.default_rng(12)
def arc(v): t=''.join('1' if q else '0' for q in v); return 360 if '1' not in t else max(len(a) for a in (t+t).split('1'))*step
BS=np.array([[q['x'],q['z']] for q in S if q['kind'] in('boss','legacy','dungeon','bell')]); BR=np.array([max(24,q['r']+6) for q in S if q['kind'] in('boss','legacy','dungeon','bell')])
KD=[('pine_dead',.32),('mangrove',.34),('stack',.12),('hulk',.07),('whale_rib',.06),('giant_anchor',.04),('wreck',.05)]; out=[]; placed=[]
def bins(x,z,sz):
    d=np.maximum(np.hypot(X-x,Y-z),.5); az=np.degrees(np.arctan2(x-X,z-Y))%360; w=np.degrees(np.arctan(sz/d)); return d,np.floor((az-w)/step).astype(int),np.floor((az+w)/step).astype(int)
for it in range(400):
    a=np.array([arc(v) for v in hit]); bad=np.where(a>=25)[0]
    if len(bad)==0: break
    # 欠けている方角（25度以上続く所だけ）
    need=np.zeros_like(hit)
    for q in bad:
        v=np.r_[hit[q],hit[q]]; r=0
        for t in range(2*nb):
            r=0 if v[t] else r+1
            if r>=5: need[q,[(t-u)%nb for u in range(min(r,nb))]]=True
    q=bad[int(a[bad].argmax())]; miss=np.where(need[q])[0]; best=None
    # その点の欠けの中ほど
    v=need[q]; runs=[];t=0
    for c in range(40):
        b=int(rng.choice(miss)); D=float(rng.choice([26,38,52,70,95,125,160,200])); az=np.radians((b+.5)*step); x=X[q]+np.sin(az)*D+rng.uniform(-5,5); z=Y[q]+np.cos(az)*D+rng.uniform(-5,5)
        m=KD[int(rng.choice(len(KD),p=[p/sum(p for _,p in KD) for _,p in KD]))][0]; sc=float(rng.uniform(.85,1.3)); sz=SZ.get(m,4.)*sc
        if max(abs(x),abs(z))>2480 or D>sz*50: continue
        g=H(x,z)
        if g>2.6 or LT.query([x,z])[0]<9 or PT_.query([x,z])[0]<9 or (len(placed) and min(math.hypot(x-p[0],z-p[1]) for p in placed)<16) or (np.hypot(BS[:,0]-x,BS[:,1]-z)<BR).any(): continue
        if m in('wreck','hulk','whale_rib','giant_anchor') and g<-4: continue
        d,l,r=bins(x,z,sz); ok=d<=sz*52; sc_=0
        for e in bad:
            if ok[e]: sc_+=sum(need[e,u%nb] for u in range(l[e],r[e]+1))
        if best is None or sc_>best[0]: best=(sc_,x,z,m,sc,sz,g,l,r,ok)
    if not best or best[0]==0: continue
    _,x,z,m,sc,sz,g,l,r,ok=best; placed.append((x,z))
    for e in np.where(ok)[0]:
        for u in range(l[e],r[e]+1): hit[e,u%nb]=True
    out.append(dict(m=m,x=round(float(x),1),z=round(float(z),1),a=round(float(rng.uniform(0,6.28)),2),s=round(sc,2),g=round(g,2),rz=round(float(rng.normal(0,.07)),3)))
a=np.array([arc(v) for v in hit]); print('足した物',len(out),'残り',int((a>=30).sum()),collections.Counter(o['m'] for o in out)); json.dump(out,open('offshore.json','w'))
for q in np.where(a>=30)[0][:20]: print(X[q],Y[q],a[q])
