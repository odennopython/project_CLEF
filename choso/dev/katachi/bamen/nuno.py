"""布（docs/81）：格子の点に重さと風を掛けて垂らし、出来た襞をそのまま形にする。細かく垂らしてから、要る三角の数まで間引く。
板に見えないための決まり：①留める幅を布の幅より狭くする（余りが襞になる）②縁を真っすぐ切らない ③厚みと縁の折り返しを付ける ④当て布か染めの境を一つ入れる"""
import os,sys,math
import numpy as np
T_=os.environ.get('CHOSO_TOOLS',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../tools')); sys.path.insert(0,T_)
import bake_kit as k
from bake_kit import A,rng,deci
pi=math.pi
def vn2(seed,f):
    """二次元の滑らかな雑音 -1..1"""
    g=np.random.default_rng(seed).uniform(-1,1,(64,64))
    def q(x,y):
        x=np.asarray(x,float)*f+17.3; y=np.asarray(y,float)*f+5.1; i=np.floor(x).astype(int); j=np.floor(y).astype(int); a=x-i; b=y-j; a=a*a*(3-2*a); b=b*b*(3-2*b); G=lambda u,v: g[u%64,v%64]
        return (G(i,j)*(1-a)+G(i+1,j)*a)*(1-b)+(G(i,j+1)*(1-a)+G(i+1,j+1)*a)*b
    return q
def tarasu(R,P0,keep,pin,wind=(0,0,.5),seed=0,steps=220,it=14,bend=.10,hit=None,damp=.985,g=9.8,dt=1/60,gust=.8,move=None):
    """R (n,m,2)：広げた時の座標　P0 (n,m,3)：始めの位置　keep (n-1,m-1)：残す升　pin (n,m)：留めた点。返す物は垂れた位置"""
    n,m=R.shape[:2]; live=np.zeros((n,m),bool)
    for a in(0,1):
        for b in(0,1): live[a:n-1+a,b:m-1+b]|=keep
    idx=np.arange(n*m).reshape(n,m); K2=np.zeros((n+1,m+1),bool); K2[1:-1,1:-1]=keep; C=[]
    eu=(K2[1:-1,:-1]|K2[1:-1,1:]); ev=(K2[:-1,1:-1]|K2[1:,1:-1])   # 升の縁だけを糸でつなぐ
    def put(a,b,s): 
        if len(a): C.append((a,b,np.linalg.norm(R.reshape(-1,2)[a]-R.reshape(-1,2)[b],axis=1),s))
    for o in(0,1):
        i,j=np.nonzero(eu); q=i%2==o; put(idx[i[q],j[q]],idx[i[q]+1,j[q]],1.); i,j=np.nonzero(ev); q=j%2==o; put(idx[i[q],j[q]],idx[i[q],j[q]+1],1.)
        i,j=np.nonzero(keep); q=(i%2)==o; put(idx[i[q],j[q]],idx[i[q]+1,j[q]+1],.35); put(idx[i[q]+1,j[q]],idx[i[q],j[q]+1],.35)
    for o in(0,1):
        i,j=np.nonzero(eu[:-1]&eu[1:]); q=(i//2)%2==o
        for e in(0,1): z=q&(i%2==e); put(idx[i[z],j[z]],idx[i[z]+2,j[z]],bend)
        i,j=np.nonzero(ev[:,:-1]&ev[:,1:]); q=(j//2)%2==o
        for e in(0,1): z=q&(j%2==e); put(idx[i[z],j[z]],idx[i[z],j[z]+2],bend)
    r=np.random.default_rng(seed); P=P0.reshape(-1,3).copy()+r.normal(0,.002,(n*m,3)); w=(live&~pin).reshape(-1).astype(float); P[w==0]=P0.reshape(-1,3)[w==0]; Q=P.copy(); W=A(wind,float); nz=vn2(seed+3,1.7)
    for t in range(steps):
        X=P.reshape(n,m,3); N=np.cross(np.gradient(X,axis=0),np.gradient(X,axis=1)); N=(N/np.maximum(np.linalg.norm(N,axis=-1),1e-9)[...,None]).reshape(-1,3); u=1+gust*nz(P[:,0]*.9+t*.012,P[:,1]*.9-t*.02); F=N*((N@W)*u)[:,None]*9+W*1.2*u[:,None]; F[:,1]-=g
        V=(P-Q)*damp; Q=P.copy(); P=P+(V+F*dt*dt)*w[:,None]
        if move: move(P.reshape(n,m,3),t/steps)
        for _ in range(it):
            for a,b,L0,s in C:
                d=P[b]-P[a]; l=np.sqrt((d*d).sum(1))+1e-9; sw=w[a]+w[b]; c=np.where(sw>0,(l-L0)/l/np.maximum(sw,1e-9)*s,0)[:,None]*d; P[a]+=c*w[a][:,None]; P[b]-=c*w[b][:,None]
            if hit: hit(P,w)
    return P.reshape(n,m,3)
def men(X,keep):
    """格子から一重の面へ"""
    n,m=X.shape[:2]; i,j=np.nonzero(keep); a=i*m+j; b=a+m; q=(i+j)%2==0; f=np.concatenate([np.stack([a,b,b+1],1)[q],np.stack([a,b+1,a+1],1)[q],np.stack([a,b,a+1],1)[~q],np.stack([b,b+1,a+1],1)[~q]]); u,v=np.unique(f,return_inverse=True); return X.reshape(-1,3)[u],v.reshape(-1,3),u
def atsumi(v,f,th,fuchi=0.):
    """一重の面に厚みを付ける。fuchi：縁だけ余計に膨らませる（折り返した縁）"""
    N=np.zeros_like(v); c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for j in range(3): np.add.at(N,f[:,j],c)
    N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]; e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); key=e[:,0].astype(np.int64)*len(v)+e[:,1]; rev=e[:,1].astype(np.int64)*len(v)+e[:,0]; b=e[~np.isin(key,rev)]; h=np.full(len(v),th/2); h[np.unique(b)]+=fuchi/2; o=len(v)
    return np.concatenate([v+N*h[:,None],v-N*h[:,None]]),np.concatenate([f,f[:,::-1]+o,np.stack([b[:,0],b[:,1]+o,b[:,1]],1),np.stack([b[:,0],b[:,0]+o,b[:,1]+o],1)])
def narasu(X,keep,n=3,seed=0,ara=.006):
    """格子の升で切った縁の段を、縁に沿って均す。その後で、ほつれの揺らぎを少しだけ戻す"""
    K=np.zeros((keep.shape[0]+2,keep.shape[1]+2),bool); K[1:-1,1:-1]=keep; nn,mm=X.shape[:2]; ix=np.arange(nn*mm).reshape(nn,mm); E=[]
    i,j=np.nonzero(K[:-1,1:-1]!=K[1:,1:-1]); E.append((ix[i,j],ix[i,j+1])); i,j=np.nonzero(K[1:-1,:-1]!=K[1:-1,1:]); E.append((ix[i,j],ix[i+1,j])); a=np.concatenate([e[0] for e in E]); b=np.concatenate([e[1] for e in E]); P=X.reshape(-1,3).copy(); c=np.bincount(np.r_[a,b],minlength=len(P)); q=c>0
    for _ in range(n):
        S=np.zeros_like(P); np.add.at(S,a,P[b]); np.add.at(S,b,P[a]); P[q]=P[q]*.4+.6*S[q]/c[q][:,None]
    P[q]+=np.random.default_rng(seed).normal(0,ara,(int(q.sum()),3))*A([1,1,.3]); return P.reshape(X.shape)
def nuu(m,X,keep,tris,mat,th=.007,fuchi=.004,bun=None):
    """垂れた格子を m へ。tris は一重の時の三角の数（出来上がりは約2倍と縁）。bun(i,j)->材の名：格子の升ごとに材を分ける"""
    if bun is None: L=[(mat,keep)]
    else: M=np.array([[bun(i,j) if keep[i,j] else '' for j in range(keep.shape[1])] for i in range(keep.shape[0])]); L=[(q,M==q) for q in sorted(set(M.ravel())-{''})]
    tot=sum(int(q.sum()) for _,q in L)
    for q,kp in L:
        if not kp.any(): continue
        v,f,_=men(X,kp); t=max(16,int(tris*kp.sum()/tot)); 
        if len(f)>t: v,f,_=deci(v,f,None,t)
        V,F=atsumi(v,f,th,fuchi); m.add(V,F,q)
def oru(m,X,sel,mat,up=.006,tris=60,side=-1):
    """当て布・襟：格子の一部を、面から少し浮かせて別の材で重ねる"""
    if not sel.any(): return
    N=np.cross(np.gradient(X,axis=0),np.gradient(X,axis=1)); N/=np.maximum(np.linalg.norm(N,axis=-1),1e-9)[...,None]; v,f,_=men(X+N*up*side,sel); 
    if len(f)>tris: v,f,_=deci(v,f,None,tris)
    V,F=atsumi(v,f,.005); m.add(V,F,mat)
def obi(m,X,W,H,L,w,mat,up=.008,n=9,side=-1):
    """帯：広げた布の上の折れ線 L [(x,y)…]（x は真ん中が 0）に沿って、幅 w*2 の帯を布の面に這わせる"""
    a,b=X.shape[0]-1,X.shape[1]-1; Nn=np.cross(np.gradient(X,axis=0),np.gradient(X,axis=1)); Nn/=np.maximum(np.linalg.norm(Nn,axis=-1),1e-9)[...,None]
    def at(G,p): u=np.clip((p[:,0]/W+.5)*a,0,a-1e-6); v=np.clip(p[:,1]/H*b,0,b-1e-6); i,j=u.astype(int),v.astype(int); f,g=(u-i)[:,None],(v-j)[:,None]; return (G[i,j]*(1-f)+G[i+1,j]*f)*(1-g)+(G[i,j+1]*(1-f)+G[i+1,j+1]*f)*g
    L=A(L,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; t=np.linspace(0,d[-1],n); C=np.stack([np.interp(t,d,L[:,k]) for k in(0,1)],1); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; Q=np.stack([-T[:,1],T[:,0]],1); P=[at(X,C+Q*w*s)+at(Nn,C+Q*w*s)*up*side for s in(-1,0,1)]; V=np.concatenate(P); F=[]
    for r in range(2):
        for i in range(n-1): p=r*n+i; F+=[(p,p+1,p+n+1),(p,p+n+1,p+n)]
    F=A(F); c=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]); F=F if c@(at(Nn,C[:1])[0]*side)>0 else F[:,::-1]; V,F=atsumi(V,F,.005); m.add(V,F,mat)
def grid(w,h,n,q): u=np.linspace(-w/2,w/2,n+1); v=np.linspace(0,h,q+1); return np.stack(np.meshgrid(u,v,indexing='ij'),-1)
def mid(R): c=(R[:-1,:-1]+R[1:,1:]+R[:-1,1:]+R[1:,:-1])/4; return c[...,0],c[...,1]
def fuku(m,kata,x,y,z=0,s=1.,mat='linen',eri=None,seed=1,tris=330,wind=(.1,0,.5),yaw=0,ts='burlap',res=.030,hang=None):
    """干した服。kata：'kosode' 竿を袖に通した着物／'momohiki' 二本の脚／'tenugui' 竿に掛けた手拭い／'sodenashi' 袖の無い子の服／'happi' 短い上着"""
    r=rng(seed); f=vn2(seed,5.); side=1
    if kata in('kosode','happi'):
        W,H=(1.30,1.08) if kata=='kosode' else (1.16,.74); W*=s; H*=s; R=grid(W,H,int(W/res),int(H/res)); X_,Y_=mid(R); b=(.31+.035*Y_/H)*s; so=(.40 if kata=='kosode' else .30)*s; ax=np.abs(X_)
        keep=(ax<b)&(Y_<H-.02+.035*f(X_,Y_*0))|(ax>=b-.01)&(Y_<so-.10*s*np.clip((ax-W/2+.10*s)/(.10*s),0,1)**2)&~((ax-b<.05*s)&(Y_>so-.03*s)); keep&=~((ax<.075*s*(1-Y_/(.24*s)))&(Y_<.24*s)); hole=(X_-.15*s)**2+(Y_-H*.72)**2<(.05*s*(1+.5*f(X_*2,Y_*2)))**2; keep&=~hole
        pw=.85; pin=np.zeros(R.shape[:2],bool); pin[:,0]=True; P0=np.stack([R[...,0]*pw,-R[...,1],0*R[...,0]],-1); P0[:,0,1]-=.016*np.abs(np.sin(R[:,0,0]*19+seed)); P0[:,0,2]=.020*np.sin(R[:,0,0]*27+seed)
    elif kata=='momohiki':
        W,H=.62*s,.98*s; R=grid(W,H,int(W/res),int(H/res)); X_,Y_=mid(R); c=.36*H; ax=np.abs(X_); keep=(ax<.21*s+.09*s*np.clip(Y_/c,0,1)-.06*s*np.clip((Y_-c)/(H-c),0,1))&~((Y_>c)&(ax<.018*s+.05*s*(Y_-c)/(H-c)))&(Y_<H-.02+.03*f(X_,Y_*0)-(X_>0)*.13*s)
        pin=np.zeros(R.shape[:2],bool); q=R[:,0,0]; pin[:,0]=np.isin(np.arange(len(q)),[np.argmin(abs(q-v)) for v in(-.20*s,-.03*s,.19*s)]); P0=np.stack([R[...,0]*.76,-R[...,1],0*R[...,0]],-1)
    elif kata=='tenugui':
        W,H=.33*s,1.62*s; R=grid(W,H,int(W/res),int(H/res)); X_,Y_=mid(R); keep=(Y_>.03*(1+f(X_*2,Y_*0)))&(Y_<H-.02+.03*f(X_*3,Y_*0+2)); t=R[...,1]-.60*H; pin=np.abs(t)<res*.7; P0=np.stack([R[...,0]*.90,-np.abs(t)+.02,np.where(t>0,.022,-.022)],-1); P0[pin]=np.stack([R[...,0]*.90,.022+0*t,0*t],-1)[pin]
    else:
        W,H=.40*s,.50*s; R=grid(W,H,int(W/res),int(H/res)); X_,Y_=mid(R); ax=np.abs(X_); keep=(ax<W/2-.05*s*(Y_<.18*s))&~((ax<.06*s)&(Y_<.09*s))&(Y_<H-.02+.03*f(X_*2,Y_*0)); pin=np.zeros(R.shape[:2],bool); q=R[:,0,0]; pin[:,0]=np.isin(np.arange(len(q)),[np.argmin(abs(q-v)) for v in(hang or (-.13*s,.13*s))]); P0=np.stack([R[...,0]*.90,-R[...,1],0*R[...,0]],-1)
    X=tarasu(R,P0,keep,pin,wind,seed); c,q=math.cos(yaw),math.sin(yaw); X=X@A([[c,0,-q],[0,1,0],[q,0,c]])+A([x,y,z]); X=narasu(X,keep,3,seed); nuu(m,X,keep,tris,mat)
    if kata in('kosode','happi'):   # 襟は首の両脇から胸の前で重なる。袖口と裾に帯、腰に当て布
        ec=eri or 'dyed'; Le=(.56 if kata=='kosode' else .60)*H; so2=(.40 if kata=='kosode' else .30)*s; O=lambda L,w,up=.008,n=9,sd=-1: obi(m,X,W,H,L,w,ec,up,n,sd); O([(.095*s,.015),(.055*s,.16*s),(-.02*s,Le*.78)],.030*s,.008); O([(-.095*s,.015),(-.055*s,.16*s),(.06*s,Le)],.030*s,.012,11); [O([(sd*.10*s,.015),(sd*.075*s,.10*s)],.030*s,.008,3,1) for sd in(-1,1)]
        [O([(sd*(W/2-.052*s),.012),(sd*(W/2-.058*s),so2-.075*s)],.020*s,.007,5) for sd in(-1,1)]; b9=(.31+.032)*s; O([(-b9+.02,H-.095*s),(b9-.02,H-.095*s)],.020*s,.007,13)
        a=(np.abs(X_+.17*s)<.070*s)&(np.abs(Y_-H*.72)<.065*s)&keep; oru(m,X,a,ts,.005,14)
    elif kata=='momohiki': oru(m,X,keep&(Y_<.05*s),eri or 'burlap',.006,24); oru(m,X,keep&(Y_<.05*s),eri or 'burlap',.006,24,1); oru(m,X,keep&(np.abs(X_+.19*s)<.06*s)&(np.abs(Y_-.62*H)<.06*s),ts,.005,12)
    elif kata=='tenugui': [obi(m,X,W,H,[(-W/2+.02,H*q),(W/2-.02,H*q)],w9*s,eri or 'dyed',.006,6) for q,w9 in((.92,.020),(.87,.009),(.08,.020),(.13,.009))]
    return X,keep
def yogore(seed=0,lo=.62,yb=None,mats=('linen','burlap','dyed')):
    """染み：布の点だけ、雑音と裾の近さで暗くする（finish の tone へ渡す）"""
    a,b=vn2(seed,2.3),vn2(seed+1,7.)
    def t(P_,N,I,iv,names):
        c=np.zeros(len(P_),bool)
        for j,n in enumerate(names):
            if n in mats: c[iv.reshape(-1,3)[I==j].ravel()]=True
        n=a(P_[:,0]+P_[:,2]*.7,P_[:,1])*.6+b(P_[:,0]-P_[:,2],P_[:,1])*.4; q=1-(1-lo)*np.clip((n-.05)*3,0,1)
        if yb: q*=1-.35*np.clip((yb-P_[:,1])/.25,0,1)
        return np.where(c,q,1.)
    return t
