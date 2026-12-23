"""挟まる所の検査：立てる足もとなのに、つかむ壁が四方（8方向のうち7以上）の0.72m以内にある所を、世界全部で数える。 python wana.py <根> [--json 出力]
当たりは索引の kit（col）と置き物から。地形の立った面もつかむ壁に数える。「閉」は歩いて出られない袋、「開」は歩けば出られるのに、つかむ動きが塞ぐ所。道から30m以内を分けて出す"""
import json,sys,os,math,collections
import numpy as np
from scipy.ndimage import label
from scipy.spatial import cKDTree
_a=sys.argv[:]; HERE=os.path.dirname(os.path.abspath(__file__)); sys.argv=['x',_a[1]]; exec(open(HERE+'/ukimi.py').read().split('# 形\n')[0]); kit=I['kit']
rd=np.load(HERE+'/../../yama_src/sando.npz')['p']; J=json.load(open(HERE+'/../../../../build/roads.json')); P_=[rd]
for q in J['roads'].values():
    p=q.get('pts',q.get('p',q.get('line'))) if isinstance(q,dict) else q
    p=np.array([[a['x'],a['z']] if isinstance(a,dict) else [a[0],a[1]] for a in p],float)
    for a,b in zip(p,p[1:]): n=max(1,int(np.hypot(*(b-a))/4)); P_.append(a+(b-a)*np.linspace(0,1,n,endpoint=False)[:,None])
RT=cKDTree(np.concatenate(P_)); M_=Q.as_matrix()
# 当たりを世界へ
CB=[];NM=[]
for k,nm in enumerate(K):
    col=[c for c in (kit.get(nm,{}).get('col') or [])]
    if not col: continue
    ix=np.nonzero(kd==k)[0]; S=Sc[ix]; C=M_[ix,0,0]; D=M_[ix,0,2]; l=np.hypot(C,D)+1e-9; c,s=C/l,D/l
    for q in col:
        if q.get('thin') or q.get('noclimb'): continue
        j=np.ones(len(ix),bool) if not q.get('min') else S>=q['min']
        cx,cz=q.get('x',0)*S,q.get('z',0)*S; a=q.get('a',0); ca,sa=math.cos(a),math.sin(a); r=q.get('r',0)*S; w=(q.get('w',0) if not q.get('r') else q['r'])*S; L=(q.get('l',0) if not q.get('r') else q['r'])*S
        CB.append(np.stack([X[ix]+cx*c+cz*s,Z[ix]-cx*s+cz*c,Y[ix]+q.get('b',-3)*S,Y[ix]+q.get('h',9)*S,w,L,c*ca-s*sa,s*ca+c*sa,r,np.full(len(ix),k),np.arange(len(ix))*0+ix],-1)[j])
CB=np.concatenate(CB); R=np.where(CB[:,8]>0,CB[:,8],np.hypot(CB[:,4],CB[:,5])); print('当たり',len(CB))
T=24.; h=.2; n=int(T/h); BK=collections.defaultdict(list)
for i,(x,z,r) in enumerate(zip(CB[:,0],CB[:,1],R)):
    for a in range(int((x-r-1.2)//T),int((x+r+1.2)//T)+1):
        for b in range(int((z-r-1.2)//T),int((z+r+1.2)//T)+1): BK[a,b].append(i)
pad=6; N_=n+2*pad; di=[(math.sin(a*math.pi/4),math.cos(a*math.pi/4)) for a in range(8)]; out=[]
AT=[float(v) for v in _a[_a.index('--at')+1].split(',')] if '--at' in _a else None; MICHI='--zenbu' not in _a   # 既定は道から30m以内だけ
for (a,b),L in BK.items():
    if AT and max(abs((a+.5)*T-AT[0]),abs((b+.5)*T-AT[1]))>T: continue
    if MICHI and not AT and RT.query(((a+.5)*T,(b+.5)*T))[0]>30+T*.71: continue
    xs=a*T+(np.arange(N_)-pad+.5)*h; zs=b*T+(np.arange(N_)-pad+.5)*h; XX,ZZ=np.meshgrid(xs,zs); g=ground(XX.ravel(),ZZ.ravel()).reshape(XX.shape); grab=np.zeros(XX.shape,bool); block=grab.copy(); own=np.full(XX.shape,-1)
    for i in L:
        x,z,b0,t0,w,l,c,s,r,kk,ii=CB[i]; dx,dz=XX-x,ZZ-z
        if r>0: d=np.hypot(dx,dz); raw_=d<r; inf_=d<r+.36
        else: u,v=np.abs(dx*c-dz*s),np.abs(dx*s+dz*c); raw_=(u<w)&(v<l); inf_=np.hypot(np.maximum(u-w,0),np.maximum(v-l,0))<.36
        G=raw_&(t0>g+.45)&(b0<g+1.7);   # 低い物（手を突いて乗る動きが出る）も含める
        grab|=G; own[G]=ii; block|=inf_&(t0>g+.5)&(b0<g+1.7)
    if not grab.any(): continue
    cnt=np.zeros(XX.shape,int)
    for sx,sz in di:
        hit=np.zeros(XX.shape,bool)
        for r in(.42,.52,.62,.72):
            i,j=int(round(sz*r/h)),int(round(sx*r/h)); S_=np.roll(grab,(-i,-j),(0,1)); gg=np.roll(g,(-i,-j),(0,1)); hit|=S_|(gg>g+1.0)
        cnt+=hit
    gz_,gx_=np.gradient(g,h); m=(cnt>=7)&~block&~grab&(np.hypot(gx_,gz_)<.75);   # 立てない斜面は数えない
    m[:pad]=m[-pad:]=False; m[:,:pad]=m[:,-pad:]=False
    if not m.any(): continue
    fr,_=label(~block&~grab); sz_=np.bincount(fr.ravel()); lb,k=label(m,np.ones((3,3)))
    for q in range(1,k+1):
        i,j=np.nonzero(lb==q)
        if len(i)<2: continue
        f=fr[i[0],j[0]]; edge=np.unique(np.r_[fr[0],fr[-1],fr[:,0],fr[:,-1]]); cl=f not in edge and sz_[f]*h*h<6; ow=own[max(0,i.min()-4):i.max()+5,max(0,j.min()-4):j.max()+5]; o=collections.Counter(K[kd[int(v)]] for v in ow[ow>=0].ravel()); x,z=float(xs[int(j.mean())]),float(zs[int(i.mean())]); gy=float(g[i[0],j[0]])
        if gy<-1.8: continue   # 泳ぐ深さ
        out.append(dict(x=round(x,1),y=round(gy,1),z=round(z,1),広さ=round(len(i)*h*h,2),袋='閉' if cl else '開',道=round(float(RT.query((x,z))[0]),0),部品=[a for a,_ in o.most_common(3)]))
out.sort(key=lambda q:(q['道']>30,q['袋']!='開',q['道'])); nr=[q for q in out if q['道']<=30]
print('挟まる所',len(out),'開',sum(q['袋']=='開' for q in out),'｜道から30m以内',len(nr),'開',sum(q['袋']=='開' for q in nr))
print('部品ごと（開）',collections.Counter(q['部品'][0] for q in out if q['袋']=='開' and q['部品']).most_common(30)); print('部品ごと（閉）',collections.Counter(q['部品'][0] for q in out if q['袋']=='閉' and q['部品']).most_common(15))
for q in out[:20]: print(q)
if '--json' in _a: json.dump(out,open(_a[_a.index('--json')+1],'w'),ensure_ascii=False,indent=0)
