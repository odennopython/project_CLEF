"""忘れ村の網の女（家1の妻）。前半は、頭から肩へかぶさった網が塩で固まり、三角の天幕のように顔を隠す。割れると、手拭いをかぶった年配の女が出る。
部品：crust_1 顔の前／crust_2 後ろ／crust_3 左の肩から腕／道具 toami（開いた投網）・toami_taba（束ねた投網）。網針は右手に持ったまま"""
import os; os.environ["CHOSO_WHO"]="ami"
import mura, haha; from haha import *
from scipy.interpolate import CubicSpline
CFG.update(salt=0.,saltk=.60,water=.30,wet=.8,wool=f3(.085,.080,.070),woolf=f3(.17,.16,.14),linen=f3(.070,.040,.030),linenf=f3(.135,.090,.070),quilt=f3(.115,.112,.100),stubble=0.,pale=.30,worry=.55,scalp=1,grey=.65,net=1,pack=1,aomin=dict(hem=.45,apron=.45,jack=.20))
TEX=1408; PACK=True; VAR=None; SL=(.36,.36)
KN=[0]
def tenugui(K,b):
    """手拭い：額から頭を包み、後ろで結ぶ"""
    H=b['H']; v=next(d for d in K.p if d['name']=='face')['hv']; c=H(0,1.590,.0); q=v-c; tr=cKDTree(nz(q)); R=np.linalg.norm(q,axis=1); u,w=np.meshgrid(np.linspace(0,1,81),np.linspace(0,1,33)); a=(u*2-1)*np.pi; ab=np.abs(a)
    lo=np.where(ab<1.7,.50-.36*ss(.45,1.6,ab),.14-.70*ss(1.7,2.7,ab)); e=lo+(np.pi/2*.995-lo)*w; D=np.stack([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)],-1); r=np.sort(R[tr.query(D.reshape(-1,3),k=20)[1]],1)[:,-9:].mean(1).reshape(a.shape); r=gaussian_filter(r,(1.2,1.6),mode=('nearest','wrap')); r[-1]=r[-1].mean()
    G=c+D*(r+.0085+.0035*np.sin(a*5+3*w)*(1-w)+.0030*np.sin(e*26+2*np.cos(a))*ss(.1,.4,w)*ss(1,.7,w)+.006*g(ab-2.9,.35)*(1-w))[...,None]; G[:,-1]=G[:,0]
    KN[0]=(G[3,0].copy(),nz(D[3,0]*V(1,0,1)))
    sheet(K,'cloth','quilt',None,21,9,{'head':1.},G=G,closed=True,rims=('v0',),roll=dict(v0=.0026),t=.0030,lip=.012,disp=lambda u,v,S,T_,X:.0010*fbm(X*V(1,2,1),45,3,4))
    k,o=KN[0]; k=k+o*.006; sd=V(1,0,0); tube(K,'knotb','quilt',[k+sd*np.cos(x)*.022+V(0,1,0)*np.sin(x)*.012+o*(.004+.006*np.sin(2*x)) for x in np.linspace(0,2*np.pi,10,endpoint=False)],.0095,{'head':1.},nl=8,nc=5,closed=True,hc=14)
    for i,(s,l) in enumerate(((1,.13),(-1,.10))): p=np.array([k+sd*s*(.012+.030*t)+o*(.010+.012*np.sin(t*3))-V(0,l*t,0) for t in np.linspace(0,1,7)]); strap(K,f'tailb{i}',p[::-1],np.tile(nz(o),(7,1)),.036,{'head':1.},mat='quilt',t=.0026,nv=5,nu=2,edge=.0012)
def wear(K,b,T):
    tt=T['tor']; nm=('jack','obi')
    for s in(1,-1): # たすき：肩から脇へ回し、背で交差する細い紐
        P=[tt.P(ty(1.33),np.pi,.03),tt.P(ty(1.42),s*150*D2,.03),V(s*.095,1.505,-.040),V(s*.118,1.488,.020),V(s*.138,1.410,.055),V(s*.140,1.340,.020),V(s*.125,1.320,-.050),tt.P(ty(1.33),s*160*D2,.03),tt.P(ty(1.33),np.pi,.03)]
        q=CubicSpline(np.arange(len(P)),np.array(P))(np.linspace(0,len(P)-1,44)); p,n=onto(K,nm,q,.0070+.003*(s>0)); strap(K,f'tas{s}',p,n,.017,lambda X:mura._near(b,X),mat='quilt',t=.0030,nv=20,nu=2,edge=.0012)
    # 前掛け：膝下まで。濡れて重い
    v=np.linspace(0,1,46); a=np.linspace(-62,62,60)*D2; hem=next(d for d in K.p if d['name']=='hem0'); tr=cKDTree(hem['hv']); G_=np.zeros((46,60,3))
    for j,t in enumerate(v): y=1.060-.700*t*(1+.02*np.sin(a*9)); p=tt.P(np.full(60,ty(1.05)),a,.030); p=np.c_[p[:,0]*(1+.10*t),y,p[:,2]+.03*t]; q=hem['hv'][tr.query(p)[1]]; ou=nz(p*V(1,0,1)); r=((q-p)*ou).sum(1); G_[j]=p+ou*(np.maximum(r,-.006)+.013+.004*np.sin(a*13+t*5)*t)[:,None]
    G_=np.stack([gaussian_filter(G_[...,i],(1.6,1.4),mode='nearest') for i in range(3)],-1); sheet(K,'apron','wool',None,13,9,haha.skirt_w2_long,G=G_,rims=('u0','u1','v1'),roll=dict(u0=.0016,u1=.0016,v1=.0022),t=.0032,lip=.012,disp=cloth_disp(61))
    f=np.linspace(-np.pi,np.pi,31); p=tt.P(np.full(31,ty(1.075)),f,.034); strap(K,'aptie',p,nz(p*V(1,0,1)),.018,{'hips':.6,'spine':.4},mat='wool',t=.0028,nv=18,nu=2,edge=.0012)
def strands(K,b):
    rg=np.random.default_rng(8); H=b['H']
    for i in range(16): s=1 if i%2 else -1; a=rg.uniform(.75,2.2); p=H(s*.066*np.sin(min(a,1.57)),1.625-.03*rg.random(),.075*np.cos(a)+.012); weed(K,f'hair{i}',['face'],p,rg.uniform(.06,.17),rg.uniform(.0045,.0100),seed=900+i,out=(s*np.sin(a),.05,np.cos(a)),n=14,nl=5,twist=.2,mat='hair',stiff=True)
def tools_(K,b):
    """右手に網針、左手から流れる網"""
    c=b['K']['gripR']; d=b['K']['hdR']; ax=nz(V(0,0,1)*.92+d*.25); s=nz(np.cross(ax,d))
    def Pn(u,v): t=(v-.32)*.19; w=.0105*np.sqrt(np.clip(1-((v-.45)/.56)**4,0,1)); a=u*2*np.pi; return c+ax*t[...,None]+d*(np.cos(a)*w)[...,None]+s*(np.sin(a)*w*.28)[...,None]
    h_=np.array(.4); e=1e-2; fl=np.dot(np.cross(Pn(h_+e,h_)-Pn(h_-e,h_),Pn(h_,h_+e)-Pn(h_,h_-e)),Pn(h_,h_)-c-ax*(.08*.19))<0; sheet(K,'needle','wood',Pn,9,7,{'handR':1.},closed=True,rims=(),flip=fl,disp=lambda u,v,S,T_,X:.0004*fbm(X,90,2,3)-.0012*g(u-.25,.05)*(v>.55)*(v<.9))
def toami(K):
    """投網：開いた円い網。原点は手綱の結び目（網の頂）、−Y へ浅い傘の形に開く。縁に鉛の重り"""
    hp={'hips':1.}; R=1.15; y=lambda r:-.10-.42*(r/R)**1.5; rg=np.random.default_rng(3); jt=rg.normal(0,.03,(16,7)); pt=lambda a,r,i=0,k=0:TO+V(np.sin(a)*r,y(r),np.cos(a)*r)
    ra=(.05,.28,.50,.71,.90,1.05,R)
    for i in range(16): a=i/16*2*np.pi; tube(K,f'to0_{i}','rope',[pt(a+jt[i,k],r) for k,r in enumerate(ra)],.0028,hp,nl=5,nc=3,hc=7)
    for k,r in enumerate(ra[1:]): n=24; tube(K,f'to1_{k}','rope',[pt(q,r*(1-.045*np.abs(np.sin(q*8)))) for q in np.linspace(0,2*np.pi,48,endpoint=False)],.0030 if k<5 else .0062,hp,nl=n,nc=3,closed=True,hc=7)
    for i in range(16): a=(i+.5)/16*2*np.pi; p=pt(a,R*.962); d=nz(V(np.cos(a),0,-np.sin(a))); tube(K,f'to2_{i}','steel',[p-d*.030,p-d*.018,p+d*.018,p+d*.030],lambda s:.0125*np.sin(np.pi*np.clip(s*.86+.07,0,1))**.5,hp,nl=3,nc=4,hc=10)
    strand_rope(K,'to3',[TO+V(0,-.10,0),TO+V(.003,-.05,.002),TO],.0075,hp,nl=3)
def toami_taba(K):
    """たぐって束ねた投網：腕に掛けて持つ。原点は掴む所、−Y へ垂れる"""
    hp={'hips':1.}; rg=np.random.default_rng(6)
    for i in range(9): a=i/9*2*np.pi; r=.035+.012*(i%3); tube(K,f'tb0_{i}','rope',[TO+V(np.sin(a+.8*t)*r*(.4+1.5*t),-.62*t+.02,np.cos(a+.8*t)*r*(.4+1.5*t)) for t in np.linspace(0,1,8)],lambda s,i=i:.012*(1+.35*np.sin(s*19+i)),hp,nl=6,nc=4,hc=10,disp=lambda s,f,u:.0024*np.sin(f*5+s*160))
    for i in range(6): a=i/6*6.28; p=TO+V(np.sin(a+.8)*.075,-.60-.03*(i%2),np.cos(a+.8)*.075); tube(K,f'tb2_{i}','steel',[p,p-V(0,.05,0)],.011,hp,nl=3,nc=4,hc=10)
def shell(K,b,T):
    key=C+'shell_ami3.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(3)]
    else:
        from scipy.ndimage import zoom
        lo=pose_body(grip=P_['grip'],lv=1,slim=P_['slim'],pinch='L'); H=b['H']; F=Field((-.33,1.07,-.27),(.36,1.88,.27),.0040); P=F.grid().astype(np.float32); X,Y,Z_=P[...,0],P[...,1],P[...,2]; d0=F.solid(lo['v'],lo['q'],2)
        def nzf(f,s,o=3): q=P[::3,::3,::3]; n=fbm(q.reshape(-1,3).astype(float),f,o,s).reshape(q.shape[:3]); return zoom(n,[a/c for a,c in zip(P.shape[:3],n.shape)],order=1).astype(np.float32)
        n1,n2=nzf(12,61),nzf(5.5,62,2); rd=1-np.abs(nzf(20,63,2)); a=np.arctan2(X-.01,Z_+.02)
        # 天幕：頭頂から、肩より広く裾へ開く。襞は縦に走る
        t=np.clip((1.835-Y)/.52,0,1.3); r=np.hypot((X-.012-.03*t)/1.22,Z_+.020)-(.045+.215*t**.62); fold=np.sin(a*9+2.5*n2)*.014*t+np.sin(a*4+1+n1)*.012*t; out=np.maximum(r*.78-fold,Y-1.838); out=smin(out,d0-.022,.035)-(.010*n1+.009*(rd-.6))
        net=np.minimum(np.abs(np.sin((a*1.36+Y*13)*np.pi)),np.abs(np.sin((a*1.36-Y*13)*np.pi))); out=out-.0052*np.exp(-(net/.16)**2)+.0015 # 網の目が、塩の下から菱に浮く
        ic=zoom(np.repeat(fbm((P[::3,:1,::3]*np.array([24,0,24],np.float32)).reshape(-1,3).astype(float),1.,3,64).reshape(P[::3,:1,::3].shape[:3]),2,1),[P.shape[0]/len(P[::3]),P.shape[1]/2,P.shape[2]/P[:,:,::3].shape[2]],order=1).astype(np.float32)
        sh=np.maximum(out,-(out+.016+.004*n1)); sh=np.maximum(sh,-(d0-.010-.012*ss(1.56,1.48,Y))); sh=np.maximum(sh,1.225+.10*ic+.05*np.cos(a)-.05*np.sin(a)-Y)
        hole=(np.sqrt(((X-H(-.0335,1.572,0)[0]+.004)/.0185)**2+((Y-H(0,1.572,0)[1])/.0175)**2)-1)*.015; sh=np.where(Z_>.04,np.maximum(sh,-(hole+.0025*n1)),sh) # 前に、奥が暗い破れ目
        c1=Z_-.020+.050*n2+.015*n1; c3=-(X-.125-.06*n2+.10*(Y-1.45)); L=[F.mesh(gaussian_filter(np.maximum.reduce([sh]+q),.6)) for q in([-c1+.0012,-c3+.0012],[c1+.0012,-c3+.0012],[c3+.0012])]; np.savez(key,**{f'v{i}':x for i,(x,_) in enumerate(L)},**{f'q{i}':x for i,(_,x) in enumerate(L)})
    for i,(v,q) in enumerate(L): W=np.zeros((len(v),len(BONES))); h=ss(1.50,1.60,v[:,1])*(i<2); W[:,BONES.index('head')]=h; W[:,BONES.index('chest')]=1-h; organic(K,f'crust{i+1}','crust',v,q,(1450,1450,650)[i],W,angle=1.25); K.last()['part']=f'crust_{i+1}'
def on_shell(K,b):
    S={i:next(d for d in K.p if d['name']==f'crust{i}') for i in range(1,4)}; tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]]
    def tag(i,f):
        n=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[n:]]
    for i,nm,p,ex,n,sz,sd,big in((1,'cb1',V(-.12,1.42,.20),(.09,.09,.08),44,(.005,.023),81,.0175),(2,'cb2',V(.05,1.70,-.16),(.09,.08,.08),36,(.005,.023),82,.0175),(3,'cb3',V(.24,1.42,.02),(.08,.09,.10),36,(.005,.024),83,.0175)): tag(i,lambda:colony(K,nm,[f'crust{i}'],at(i,p),ex,n,sz,seed=sd,big=big))
    rg=np.random.default_rng(16)
    for i,(c,p,o,l,k) in enumerate(((1,V(.06,1.76,.12),(.3,.1,1),.34,6),(2,V(-.10,1.62,-.20),(-.3,0,-1),.32,6),(3,V(.22,1.46,.08),(1,0,.3),.22,4))):
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',[f'crust{c}'],at(c,p+np.cross(V(0,1,0),nz(o))*.035*rg.normal(0,.7)),l*rg.uniform(.45,1.),rg.uniform(.0035,.0080),seed=750+i*10+q,out=o,n=14,nl=5,twist=.6,stiff=False))
    for i,(c,a0) in enumerate(((1,.7),(2,2.6),(1,-.8))): # 縁綱が塩に埋まる
        p=np.array([at(c,V(np.sin(a0+t)*.26,1.36+.03*np.sin(t*4),np.cos(a0+t)*.22)) for t in np.linspace(-.6,.6,14)]); p=gaussian_filter1d(p,1.2,axis=0,mode='nearest'); tag(c,lambda:strand_rope(K,f'cr{i}',p,.0085,{'chest':1.},nl=8))
D_=dict(DENS,cloth=.40,knotb=.3,tailb=.3,tas=.3,apron=.15,aptie=.25,needle=.6,to0=.10,to1=.10,to2=.30,to3=.3,tb0=.18,tb2=.3,cr=.17,crust=.17)
def make():
    b=pose_body(grip=P_['grip'],lv=2,slim=P_['slim'],pinch='L'); b=narrow(b); K=Kit(b['J']); T=tubes(b); K.var='ax'; head(K,b); limbs(K,b,T,SL,.285); print('体',flush=True); robe(K,b,T,SL,.235,'am1'); wear(K,b,T); print('布',flush=True); tenugui(K,b); strands(K,b); tools_(K,b); K.var='x'; shell(K,b,T); print('殻',flush=True); on_shell(K,b); tool(K,'toami',lambda:toami(K)); tool(K,'toami_taba',lambda:toami_taba(K)); K.var=None; K.cfg=CFG
    for d in K.p: k=max((k for k in D_ if d['name'].startswith(k)),key=len,default=None); d['dens']=D_[k] if k else d['dens']*.3
    return K
