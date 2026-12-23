"""密度の検査：歩ける地面のどこに立っても、近くに意味のある物があるか。--map で空白地帯の地図。"""
import json,glob,os,sys,numpy as np
from collections import Counter
from scipy.ndimage import distance_transform_edt
R=os.path.dirname(os.path.abspath(__file__))+'/..'; w=np.load(R+'/build/world.npz'); st=4; q=st//2
h=w['h'][::q,::q]; reg=w['reg'][::q,::q].argmax(-1); names=['shio','ashi','oto','kuro','sake','shimo']; N=h.shape[0]; H=2560
low=np.kron(w['low'],np.ones((4//q if q<4 else 1,)*2))[:N,:N] if w['low'].shape[0]!=N else w['low']; low=low if low.shape==h.shape else np.full_like(h,-.55)
g=np.hypot(*np.gradient(h,st)); walk=(h>low-.6)&(g<1.0)
def dist(P):
    m=np.ones_like(walk)
    for x,z in P:
        i,j=int(round((z+H)/st)),int(round((x+H)/st))
        if 0<=i<N and 0<=j<N: m[i,j]=0
    return distance_transform_edt(m)*st if P else np.full(h.shape,9999.)
S=[];F=[];B=[];pieces=0;kinds=Counter();boss=set();ideas=[]
for f in sorted(glob.glob(R+'/design/regions/*.json')):
    d=json.load(open(f))
    for s in d.get('sites',[]):
        S.append((s['x'],s['z'])); pieces+=len(s.get('build',[])); ideas.append(s.get('idea',''))
        for e in s.get('foes',[]): (B if e['k'].startswith('boss') else F).append((s['x']+e['x'],s['z']+e['z'])); kinds[e['k']]+=1; boss|={e['k']} if e['k'].startswith('boss') else set()
ds=dist(S); df=dist(F); out={}
print(f'拠点 {len(S)}  敵 {len(F)}体 {len([k for k in kinds if not k.startswith("boss")])}種  ボス {len(boss)}体  置いた部品 {pieces}')
print(f'{"地方":6s} 歩ける km2  拠点/km2  敵/km2  次の拠点まで(中央/95%/最大)m  敵までの95%m')
for i,n in enumerate(names):
    m=walk&(reg==i); a=m.sum()*st*st/1e6
    if a<.01: continue
    c=lambda P:sum(1 for x,z in P if reg[min(N-1,int((z+H)/st)),min(N-1,int((x+H)/st))]==i)
    print(f'{n:6s} {a:6.2f} {c(S)/a:9.1f} {c(F)/a:8.1f}   {np.median(ds[m]):5.0f} /{np.percentile(ds[m],95):5.0f} /{ds[m].max():5.0f}   {np.percentile(df[m],95):6.0f}')
print('同じ仕掛けの文 重複',sum(v-1 for v in Counter(ideas).values() if v>1))
if '--map' in sys.argv:
    from PIL import Image
    t=np.clip(ds/400,0,1); c=np.stack([.15+.85*t,.75*(1-t)+.1,.2+0*t],-1)*np.where(walk,1,.25)[...,None]; c=np.where((h<low)[...,None],[.06,.09,.12],c); Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).resize((960,960)).save(R+'/build/density.png')
