"""滑空の帆：難破船の帆布と鯨の骨で作った、たためる三角の凧。骨（関節）を持たない形だけの部品。
open … 開いた形。原点は横棒の中央（両手で握る所）、+Z が前（鼻先）、+Y が上、幅 2.6m"""
from armor import *
from forms import *
from mura import lathe
f3=lambda *a:np.array(a,np.float32)
CFG=dict(salt=.10,saltk=.75,water=-9.,wet=0.,linen=f3(.215,.195,.155),linenf=f3(.36,.34,.29),quilt=f3(.105,.058,.040),wool=f3(.13,.125,.11),woolf=f3(.24,.23,.20),pack=0,aomin=dict(ho=.55,tg=.5))
TEX=1024; VAR=None; PACK=False; HP={'hips':1.}
NOSE=V(0,.62,.72); TIP=V(1.30,.545,-.52); TAIL=V(0,.585,-.62) # 鼻先・翼の端・尾
def lead(t,s): # 前縁：鯨の肋骨の反り
    p=NOSE*(1-t)+TIP*V(s,1,1)*t; return p+V(s*.055*np.sin(np.pi*t),.085*np.sin(np.pi*t**.85),.060*np.sin(np.pi*t))
def keel(t): return NOSE*(1-t)+TAIL*t+V(0,.075*np.sin(np.pi*t),0)
def sail(s,u,v):
    """v: 前縁→後縁、u: 竜骨→翼端。骨の間で布が風をはらむ"""
    a=np.stack([keel(x*0+0.) for x in [0]])[0]; u=np.asarray(u,float); v=np.asarray(v,float); T_=np.clip(u,0,1); L=np.stack([lead(0.*T_+T_,s)[i] if 0 else 0*T_ for i in range(3)],-1)
    P0=(NOSE*(1-T_[...,None])+TIP*V(s,1,1)*T_[...,None])+np.stack([s*.055*np.sin(np.pi*T_),.085*np.sin(np.pi*np.maximum(T_,1e-6)**.85),.060*np.sin(np.pi*T_)],-1)
    te=TAIL*(1-T_[...,None])+(TIP*V(s,1,1)+V(-s*.02,0,-.03))*T_[...,None]; te=te+np.stack([0*T_,0*T_,.15*np.sin(np.pi*T_)+.022*np.sin(T_*23+s)+.012*np.sin(T_*61)],-1); k0=keel(0)
    # 根もと（u=0）は竜骨に沿う
    P=P0*(1-v[...,None])+te*v[...,None]; ky=.075*np.sin(np.pi*v)*(1-T_)**2; rib=np.abs(np.sin(np.pi*T_*3)); bel=.115*np.sin(np.pi*np.clip(v,0,1)**.8)*(.35+.65*rib**.6)*np.sin(np.pi*np.clip(T_*.90+.05,0,1))**.5; return P+np.stack([0*v,ky+bel,0*v],-1)
def rope_(K,n,pts,r=.0055,nl=8): strand_rope(K,n,np.array(pts),r,HP,nl=nl)
def lash(K,n,c,ax,r,k=4.,w=.045,rr=.0042,nl=16):
    ax=nz(ax); a=nz(np.cross(ax,V(.2,.9,.3))); b_=np.cross(ax,a); t=np.linspace(0,1,int(k*9)); strand_rope(K,n,[c+ax*(x-.5)*w+a*np.cos(x*k*2*np.pi)*r+b_*np.sin(x*k*2*np.pi)*r for x in t],rr,HP,nl=nl)
def bone(K,n,f,r0,r1,nl,seed,kn=.35):
    t=np.linspace(0,1,15); P=np.array([f(x) for x in t]); tube(K,n,'bone',P,lambda q:(r0+(r1-r0)*q)*(1+kn*np.exp(-((q-.015)/.030)**2)+kn*np.exp(-((q-.985)/.030)**2)),HP,nl=nl,nc=6,hc=18,flat=.72,disp=lambda s,fi,u:.0018*fbm(np.stack([np.cos(fi)*.03,np.sin(fi)*.03,s*.25],-1),45,3,seed)-.0016*np.maximum(0,noise(np.stack([np.cos(fi)*.03,np.sin(fi)*.03,s*.12],-1),110,seed+1)-.55)*3)
def opened(K):
    n0=len(K.p); cd=cloth_disp_=lambda seed:(lambda u,v,S,T_,X:.0030*fbm(X*V(1,.4,1.6),11,3,seed)+.0010*fbm(X,60,3,seed+1)+.0024*(np.exp(-((np.mod(u*3+.5,1)-.5)/.018)**2))+.0018*np.exp(-((v-.985)/.012)**2)+.0016*np.exp(-((v-.52-.02*np.sin(u*3))/.006)**2))
    for s in(1,-1):
        U=np.linspace(.012,1,13); W=np.array([0,.10,.24,.40,.56,.72,.87,1.]); sheet(K,f'ho{s}','linen',(lambda u,v,s=s:sail(s,.012+.988*u,v)),13,8,HP,V=W,rims=(),flip=(s<0),disp=cd(5+s),res=.004,dens=1.)
        # 継ぎ：濃い古布と、縫い目
        for j,(u0,u1,v0,v1) in enumerate(((.18,.36,.42,.70),(.60,.74,.20,.52)) if s>0 else ((.08,.24,.14,.38),(.44,.66,.55,.86))): sheet(K,f'tg{s}{j}','quilt' if (j+s)%3 else 'wool',(lambda u,v,s=s,u0=u0,u1=u1,v0=v0,v1=v1:sail(s,u0+(u1-u0)*(u+.05*np.sin(v*5)),v0+(v1-v0)*(v+.05*np.sin(u*6+1)))+V(0,.0042,0)),4,4,HP,rims=(),flip=(s<0),disp=lambda u,v,S,T_,X:.0016*fbm(X,30,3,9)+.0022*np.exp(-((np.minimum(np.minimum(S,S.max()-S),np.minimum(T_,T_.max()-T_))-.012)/.003)**2),res=.004,dens=1.2)
        bone(K,f'he{s}',lambda t,s=s:lead(t,s)+V(0,-.004,0),.0215,.0125,10,20+s)
        for j,t in enumerate((.34,.67)): a=sail(s,np.array(t),np.array(.02)); b_=sail(s,np.array(t),np.array(.96)); m=sail(s,np.array(t),np.array(.5)); bone(K,f'ob{s}{j}',(lambda q,a=a,b_=b_,m=m:a*(1-q)**2+(2*m-.5*a-.5*b_)*2*q*(1-q)+b_*q*q+V(0,-.012,0)),.0095,.0070,5,40+j,.2)
        for j,t in enumerate((.12,.46,.84)): c=lead(t,s); lash(K,f'sb{s}{j}',c,lead(min(t+.02,1),s)-lead(t-.02,s),.0245-.008*t,2.,.040,.0052,7)
        # 吊り綱：横棒の端から、前縁と竜骨へ
        e=V(s*.300,0,0); 
        for j,q in enumerate((lead(.42,s)+V(0,-.02,0),keel(.18)+V(0,-.02,0),keel(.80)+V(0,-.02,0))): rope_(K,f'tr{s}{j}',[e,e*.5+q*.5+V(0,-.006,0),q],.0050,5)
        lash(K,f'sc{s}',e,V(1,0,0),.0205,3.,.050,.0055,9)
    bone(K,'ry',lambda t:keel(t)+V(0,-.012,0),.0240,.0170,8,31); bone(K,'yk',lambda t:lead(.46,-1)*(1-t)+lead(.46,1)*t+V(0,-.020-.020*np.sin(np.pi*t),0),.0170,.0170,8,33,.25); lash(K,'sk0',keel(.42)+V(0,-.02,0),V(1,0,1),.034,2.,.05,.0065,7); lash(K,'sk1',NOSE+V(0,0,-.03),V(0,0,1),.036,3.,.075,.0068,8)
    bone(K,'bo',lambda t:V(-.355+.71*t,.010*np.sin(np.pi*t)-.005,0),.0165,.0165,8,35,.30)
    for s in(1,-1): lash(K,f'gr{s}',V(s*.165,.003,0),V(1,0,0),.0185,7.,.110,.0066,17)
    # 尾に下げた骨と貝の重り
    for i,(x,l) in enumerate(((-.03,.16),(.025,.22))): p=TAIL+V(x,-.01,-.01); rope_(K,f'od{i}',[p,p+V(0,-l*.5,-.03),p+V(.01,-l,-.05)],.0036,4)
    for d in K.p[n0:]: d['part']='open'
OF=V(4.,0,0)
def make():
    b=pose_body(lv=0); K=Kit(b['J']); opened(K); D=dict(ho=.55,tg=.8,hf=.6,he=1.1,ob=.8,ry=1.1,yk=1.,bo=1.6,bf=.9,gr=1.2,sf=1.,sh=1.)
    for d in K.p: k=max((k for k in D if d['name'].startswith(k)),key=len,default=None); d['dens']=D.get(k,.8)
    K.cfg=CFG; return K
CODE=dict(linen=0,bone=1,rope=2,leather=3,quilt=4,wool=5)
def vao(v,av,aq,n,rays=40,far=.35):
    """頂点ごとの遮蔽（画像を焼かずに、奥まった所を暗くする）"""
    from mathutils.bvhtree import BVHTree; bv=BVHTree.FromPolygons(av.tolist(),aq.tolist()); r=np.random.default_rng(3); d=nz(r.normal(size=(rays,3))); o=np.ones(len(v))
    for i,(p,m) in enumerate(zip(v,n)):
        D=np.where((d@m)[:,None]<0,-d,d); w=np.abs(D@m); s=0.
        for a,b in zip(D,w): h=bv.ray_cast(tuple(p+m*.004),tuple(a),far); s+=b*(1. if h[0] is None else (h[3]/far)**.6)
        o[i]=s/w.sum()
    return o
def export_vc(K,OUT):
    """画像を持たない書き出し：position f32×3, uv(m) f32×2, normal i8×4（4つ目は素材の番号）, tk u8×4（遮蔽・帆の横・帆の縦・乱数）, index u16"""
    import json; from tex import split; js={}; blob=b''; from scipy.spatial import cKDTree
    g_=np.linspace(0,1,241); U_,V_=np.meshgrid(g_,g_); T={s:cKDTree(sail(s,.012+.988*U_,V_).reshape(-1,3)) for s in(1,-1)}
    for part,org in(('open',V(0,0,0)),):
        D=[d for d in K.p if d['part']==part]; o=0; av=[];aq=[]
        for d in D: av.append(d['lv']); aq.append(d['lq']+o); o+=len(d['lv'])
        av=np.concatenate(av); aq=np.concatenate(aq); P=[];Uv=[];N=[];C=[];M_=[];I=[];b_=0; r=np.random.default_rng(1)
        for d in D:
            q=d['lq']; uf=np.asarray(d['luv']).reshape(-1,2); n=weld_normals(d['lv'],q); key=np.concatenate([q.reshape(-1,1),np.round(uf*4000).astype(int)],1); _,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); vi=q.ravel()[fi]; Q=inv.ravel().reshape(-1,4); p=d['lv'][vi]; t=split(p,Q)[0]; x=p[t]; t=t[np.linalg.norm(np.cross(x[:,1]-x[:,0],x[:,2]-x[:,0]),axis=1)>1e-10]
            a=vao(d["lv"],av,aq,n); u2=np.zeros((len(d['lv']),2)); nm=d['name']
            if nm.startswith(('ho','tg')): s=-1 if '-' in nm else 1; k=T[s].query(d['lv'])[1]; u2=np.stack([U_.ravel()[k],V_.ravel()[k]],1)
            c=np.round(np.clip(np.c_[a,u2,np.full(len(a),r.random())],0,1)*255).astype(np.uint8); P.append(p-org);Uv.append(uf[fi]);N.append(n[vi]);C.append(c[vi]);M_.append(np.full(len(p),CODE[d['mat']]));I.append(t+b_); b_+=len(p)
        P,Uv,N,C,M_,I=[np.concatenate(x) for x in(P,Uv,N,C,M_,I)]; assert len(P)<65536; n8=np.zeros((len(P),4),np.int8); n8[:,:3]=np.round(N*127); n8[:,3]=M_; js[part]=dict(o=len(blob),v=len(P),i=int(I.size),lo=[round(float(x),3) for x in P.min(0)],hi=[round(float(x),3) for x in P.max(0)]); blob+=P.astype('<f4').tobytes()+Uv.astype('<f4').tobytes()+n8.tobytes()+C.tobytes()+I.astype('<u2').tobytes(); blob+=b'\0'*(-len(blob)%4); print(part,'verts',len(P),'tris',len(I),js[part]['lo'],js[part]['hi'],'遮蔽',np.percentile(C[:,0],[5,50,95]))
    open(f'{OUT}/tako.bin','wb').write(blob); json.dump(js,open(f'{OUT}/tako.json','w')); print('tako',len(blob),'byte')
