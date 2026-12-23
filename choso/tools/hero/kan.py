"""忘れ村の棺屋。前半は、作りかけの棺の板が塩で体に貼りつき、立った棺が鋸を引いているように見える。板の継ぎ目から左の目だけが覗く。
部品：crust_1 顔の前の板／crust_2 背の板／crust_3 右の脇板／crust_4 左の脇板。道具：noko 大鋸、ita 棺の蓋板"""
import os; os.environ.setdefault("CHOSO_WHO","kan")
import mura, kagi; from mura import *; from kagi import hose, boots
if WHO=='kan': CFG.update(salt=0.,saltk=.55,water=.34,wet=.8,wool=f3(.050,.040,.030),woolf=f3(.105,.090,.070),linen=f3(.060,.056,.050),linenf=f3(.125,.118,.105),quilt=f3(.052,.048,.042),stubble=1.15,worry=.1,grey=.4,net=1,pack=1,aomin=dict(apron=.40,jack=.25))
TEX=1408; PACK=True; VAR=None
def body_clothes(K,b,T):
    G=merge_w(b['W'],b['names']); B=BONES.index; vb,qb=b['v'],b['q']; sv=smooth(vb,qb,70); nr=nz(smooth(normals(sv,qb),qb,10)); X,Y,Z_=sv.T; tR,_=T['armR'].at(sv); tL,_=T['armL'].at(sv); aR=G[:,B('armR')]+G[:,B('foreR')]; aL=G[:,B('armL')]+G[:,B('foreL')]
    fc=np.minimum(Y-.985,1.535-Y); fc=np.where(Y>1.40,np.minimum(fc,np.hypot(X,(Z_+.012)*(1-.25*(Z_>0)))-.082),fc); fc=np.where(aL>.35,np.minimum(fc,(.17+.02*np.sin(X*90)-tL)*T['armL'].L),fc); fc=np.where(aR>.35,np.minimum(fc,(.16+.02*np.sin(Y*90)-tR)*T['armR'].L),fc); fc=np.where((G[:,B('head')]>.35)|(G[:,[B(a+n) for a in('fore','hand') for n in 'LR']].sum(1)>.10),-.01,fc)
    th=.0110+.020*g(Y-1.10,.08)+.0042*(1-np.abs(fbm(sv*V(1,.7,1),10,3,38)))+.0018*fbm(sv,26,3,3)+.0045*np.sin(Y*50+3*noise(sv,8,4))*g(Y-1.12,.08); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); organic(K,'jack','linen',x,qq,1500,GG,angle=1.25)
    ring(K,'jhem',T['tor'],ty(.90),ty(1.03),lambda u,v,t,f:.030-.008*v+.004*np.sin(f*9+v),skirt_w2,17,3,mat='linen',rims=('v0',),roll=dict(v0=.0020),t=.0026,lip=.010,disp=lambda u,v,S,T_,X:.0010*fbm(X,45,3,5))
    # 胸からの革の前掛け
    J=next(d for d in K.p if d['name']=='jack'); JH=next(d for d in K.p if d['name']=='jhem'); HO=next(d for d in K.p if d['name']=='hose'); V_=np.concatenate([J['hv'],JH['hv'],HO['hv']]); V_=V_[V_[:,2]>-.02]; tr=cKDTree(V_[:,:2]*V(1,1,0)[:2]); nv,nu=60,44; Gd=np.zeros((nv,nu,3)); vv=np.linspace(0,1,nv); uu=np.linspace(-1,1,nu)
    for j,t in enumerate(vv):
        y=1.385-.905*t; wd=.115+.085*ss(.16,.34,t)+.030*t
        for i,u in enumerate(uu): x_=u*wd; I=tr.query_ball_point([x_,y+.012*np.cos(u*2)*(t<.05)],.020); z=V_[I][:,2].max() if I else np.nan; Gd[j,i]=[x_,y,z]
    Z=Gd[...,2]; k=np.isnan(Z)
    from scipy.interpolate import NearestNDInterpolator; jj,ii=np.nonzero(~k); Z=np.where(k,NearestNDInterpolator(np.c_[jj,ii],Z[~k])(*np.meshgrid(np.arange(nv),np.arange(nu),indexing='ij')),Z)
    for j in range(1,nv): Z[j]=np.maximum(Z[j],Z[j-1]-.0065) # 腹の出た所から下は、張ったまま垂れる
    Z=gaussian_filter(Z,(2.0,2.4),mode='nearest')+.012-.030*np.abs(uu)[None]**3+.006*np.sin(uu*7+vv[:,None]*3)*vv[:,None]; Gd[...,2]=Z; sheet(K,'apron','leather',None,11,13,lambda P:(lambda a,W1,W2:W1*(1-a)+W2*a)(ss(1.06,.96,P[:,1])[:,None],mura._near(b,P),skirt_w2(P)),G=Gd,rims=('v0','u0','u1','v1'),roll=dict(v0=.0026,u0=.0020,u1=.0020,v1=.0024),t=.0040,lip=.012,disp=lambda u,v,S,T_,X:.0013*fbm(X,30,3,7)+.0006*fbm(X*V(1,.3,1),90,2,8))
    tt=T['tor']; from scipy.interpolate import CubicSpline
    for s in(1,-1): P=[Gd[1,-3 if s>0 else 2]+V(0,.0,.004),V(s*.100,1.470,.085),V(s*.098,1.530,.010),V(s*.080,1.500,-.075),tt.P(ty(1.36),np.pi-s*.25,.03),tt.P(ty(1.16),np.pi+s*.45,.03),tt.P(ty(1.06),np.pi+s*1.0,.045)]; q=CubicSpline(np.arange(len(P)),np.array(P))(np.linspace(0,len(P)-1,34)); i=cKDTree(J['hv']).query(q)[1]; o=nz(q-V(0,1.3,-.01)*V(1,0,1)-V(0,1,0)*q[:,1:2]); q=np.where((((q-J['hv'][i])*o).sum(1)<.006)[:,None],J['hv'][i]+o*.007,q); q=gaussian_filter1d(q,1.2,axis=0,mode='nearest'); strap(K,f'apst{s}',q,nz(o),.026,lambda P:mura._near(b,P),t=.0032,nv=16,nu=2,edge=.0012)
    f=np.linspace(-np.pi,np.pi,31); p=tt.P(np.full(31,ty(1.045)),f,.048); p[:,2]+=.012*(p[:,2]>0); strap(K,'belt',p,nz(p*V(1,0,1)),.024,{'hips':1.},nv=18,t=.0032)
    c=tt.P(ty(1.02),1.25,.066); n=nz(c*V(1,0,1)); s=np.cross(V(0,1,0),n)
    for i,(dx,l,m) in enumerate(((-.026,.15,'wood'),(.0,.17,'wood'),(.026,.13,'wood'))): p=c+s*dx; tube(K,f'nomi{i}',m,[p+V(0,.055,0),p+V(0,.030,0),p-V(0,.02,0)],lambda q:.0105+.003*np.sin(q*np.pi),{'hips':1.},nl=3,nc=5,hc=12); tube(K,f'nomb{i}','steel',[p-V(0,.02,0),p-V(0,l,0)],.0065,{'hips':1.},nl=2,nc=4,hc=8,flat=.5)
def shell(K,b,T):
    I3=np.eye(3); H=b['H']; ex=H(.0335,1.5735,.12); ch={'chest':1.}; hd={'head':1.}
    def tag(i,f):
        n=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[n:]]
    zf=.205
    # 前の三枚：左目の前だけ継ぎ目が開く
    g0,g1=ex[0]-.0105,ex[0]+.0105
    for j,(x0,x1,y0,y1,tl) in enumerate(((-.225,-.098,1.27,1.93,.012),(-.094,g0,1.22,1.985,-.006),(g1,.225,1.30,1.95,.010))): tag(1,lambda:plank(K,f'c1p{j}',((x0+x1)/2,(y0+y1)/2,zf-.006*(j==1)),y1-y0,x1-x0,.021,rotv([0,0,1],tl)@rotv([1,0,0],-.03),hd,seed=j+1))
    tag(1,lambda:plank(K,'c1q',(.0,1.800,zf+.020),.062,.44,.020,rotv([0,0,1],-.05),hd,seed=5)); 
    for j,(x0,x1,y0,y1,tl) in enumerate(((-.225,-.080,1.02,1.96,-.008),(-.075,.080,.96,2.00,.004),(.085,.225,1.06,1.93,.012))): tag(2,lambda:plank(K,f'c2p{j}',((x0+x1)/2,(y0+y1)/2,-.225+.006*(j==1)),y1-y0,x1-x0,.022,rotv([0,0,1],tl),ch,seed=j+11))
    tag(2,lambda:plank(K,'c2q',(.0,1.300,-.250),.070,.45,.021,rotv([0,0,1],.04),ch,seed=15))
    for i,s in((3,-1),(4,1)):
        R=rotv([0,1,0],s*np.pi/2)
        for j,(z0,z1,y0,y1) in enumerate(((-.205,-.015,1.44,1.93),(-.010,.180,1.47,1.90))): tag(i,lambda:plank(K,f'c{i}p{j}',(s*.243,(y0+y1)/2,(z0+z1)/2),y1-y0,z1-z0,.021,rotv([0,0,1],-s*.03)@R,ch,seed=20+i*3+j))
    key=C+'shell_kan1.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(4)]
    else:
        from scipy.ndimage import zoom
        L=[]; q3=lambda P,a,r:(np.sqrt((((P-np.array(a,np.float32))/np.array(r,np.float32))**2).sum(-1))-1)*min(r)
        for blobs,lo,hi in(([((-.18,1.80,zf+.01),(.090,.10,.040)),((.12,1.36,zf+.01),(.10,.075,.035)),((-.06,1.31,zf+.012),(.09,.06,.035))],(-.31,1.20,.12),(.27,1.95,.29)),([((.13,1.72,-.24),(.11,.17,.05)),((-.08,1.20,-.24),(.13,.13,.055)),((.02,1.45,-.24),(.10,.14,.045))],(-.27,1.02,-.34),(.29,1.95,-.16)),([((-.25,1.60,.02),(.050,.14,.13)),((-.245,1.78,-.12),(.045,.10,.08)),((-.24,1.49,.10),(.05,.06,.09))],(-.35,1.38,-.25),(-.16,1.93,.24)),([((.25,1.57,-.06),(.045,.12,.11)),((.245,1.50,.08),(.045,.06,.09)),((.25,1.68,-.03),(.04,.07,.06))],(.16,1.38,-.24),(.34,1.83,.23))):
            F=Field(lo,hi,.0045); P=F.grid().astype(np.float32); d=None
            for a,r in blobs: e=q3(P,a,r); d=e if d is None else smin(d,e,.05)
            q=P[::2,::2,::2]; n=[zoom(fbm(q.reshape(-1,3).astype(float),f,3,s).reshape(q.shape[:3]),[a/c for a,c in zip(P.shape[:3],q.shape[:3])],order=1) for f,s in((15,81),(26,82))]; L.append(F.mesh(gaussian_filter(d-.016*n[0]-.008*(1-np.abs(n[1])),.7)))
        np.savez(key,**{f'v{i}':x for i,(x,_) in enumerate(L)},**{f'q{i}':x for i,(_,x) in enumerate(L)})
    for i,(v,q) in enumerate(L): e=np.hypot(v[:,0]-ex[0],v[:,1]-ex[1])<.03; W=np.zeros((len(v),len(BONES))); W[:,BONES.index('head' if i==0 else 'chest')]=1; organic(K,f'crust{i+1}','crust',v,q,(520,620,480,440)[i],W,angle=1.25); K.last()['part']=f'crust_{i+1}'
    S={i:next(d for d in K.p if d['name']==f'crust{i}') for i in range(1,5)}; tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]]
    for i,nm,p,ex_,n,sz,sd,big in((1,'cb1',V(-.19,1.80,.26),(.08,.10,.06),40,(.005,.026),131,.0185),(2,'cb2',V(.10,1.66,-.30),(.11,.14,.06),50,(.006,.028),132,.0200),(3,'cb3',V(-.30,1.60,.02),(.07,.13,.12),46,(.006,.028),133,.0200),(4,'cb4',V(.30,1.56,-.05),(.07,.10,.10),32,(.005,.024),134,.0185)): tag(i,lambda:colony(K,nm,[f'crust{i}'],at(i,p),ex_,n,sz,seed=sd,big=big))
    rg=np.random.default_rng(36)
    for i,(c,p,o,l,k) in enumerate(((1,V(-.17,1.72,.26),(-.2,0,1),.36,6),(2,V(-.05,1.30,-.30),(0,0,-1),.36,6),(3,V(-.30,1.60,.06),(-1,0,.2),.34,5))):
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',[f'crust{c}'],at(c,p+np.cross(V(0,1,0),nz(o))*.045*rg.normal(0,.7)),l*rg.uniform(.45,1.),rg.uniform(.0040,.0095),seed=810+i*10+q,out=o,n=14,nl=5,twist=.6,stiff=True))
    # 板を留める釘の頭と、棺を縛る縄
    for c,L_ in((1,[(-.20,1.80),(-.05,1.803),(.15,1.80),(.20,1.79)]),(2,[(-.18,1.30),(.0,1.30),(.18,1.31)])):
        for i,(x,y) in enumerate(L_): z=(zf+.032) if c==1 else -.262; tag(c,lambda:stud(K,f'st{c}{i}',V(x,y,z),V(0,0,1. if c==1 else -1.),.0085,.0050,hd if c==1 else ch,mat='steel'))
def noko(K):
    """大鋸：刃渡り 0.86m。原点は柄を握る所、+Y へ刃。歯は荒く、二か所欠け、刃に塩と錆"""
    hp={'hips':1.}; y0,y1=.12,.98
    def P(u,v): y=y0+(y1-y0)*v; w=.160-.075*v; x=-.045+w*u; return TO+np.stack([x,y,0*u],-1)
    def dp(u,v,S,T_,X): return .0006*fbm(X,30,3,3)-.0010*np.maximum(0,noise(X,70,4)-.45)
    for s in(1,-1):
        Ps=lambda u,v,s=s:P(u if s>0 else 1-u,v)+V(0,0,s*.0016); sheet(K,f'nk{s}','steel',Ps,4,7,hp,rims=ALL if s>0 else (),t=.0016,lip=.008,disp=dp)
    n=30; v=[];q=[];uv=[]
    for i in range(n):
        if i in(9,21): continue
        a=(i+.5)/n; y=y0+(y1-y0)*a; h=(y1-y0)/n; xe=-.045+.160-.075*a; tl=.024*(1+.12*np.sin(i*2.3)); z=.0016*(1 if i%2 else -1); o=len(v); v+=[TO+V(xe-.002,y-h*.5,.0014),TO+V(xe+tl,y-h*.18,z),TO+V(xe-.002,y+h*.5,.0014),TO+V(xe-.002,y-h*.5,-.0014),TO+V(xe-.002,y+h*.5,-.0014)]; q+=[[o,o+1,o+2,o+2],[o+3,o+4,o+1,o+1]]; uv+=[[(0,i*.03),(.024,i*.03+.01),(0,i*.03+.028),(0,i*.03+.028)],[(.03,i*.03),(.03,i*.03+.028),(.054,i*.03+.01),(.054,i*.03+.01)]]
    v=np.array(v); K.add('nkt','steel',v,q,uv,v,q,hp)
    tube(K,'nkh','wood',[TO+V(-.030,-.115,0),TO+V(-.022,-.075,0),TO,TO+V(.004,.070,0),TO+V(-.004,.135,0),TO+V(.020,.175,0)],lambda s:.0165+.004*np.cos(s*7)+.004*ss(.75,1,s),hp,nl=7,nc=6,hc=16,flat=.8); strand_rope(K,'nkr',[TO+V(-.002+.021*np.cos(x*2*np.pi),.045+.010*x,.017*np.sin(x*2*np.pi)) for x in np.linspace(0,3,26)],.0034,hp,nl=14)
def ita(K):
    """棺の蓋板：左手で盾のように持つ。原点は裏の横木の握り、板の面は +Z"""
    hp={'hips':1.}
    for j,(x,w,l,o) in enumerate(((-.115,.215,1.05,.02),(.108,.215,1.10,-.02))): plank(K,f'it{j}',TO+V(x,o,.060),l,w,.024,rotv([0,0,1],.006*(1-2*j)),hp,seed=40+j,taper=.10)
    for j,y in enumerate((.30,-.32)): plank(K,f'itq{j}',TO+V(0,y,.036),.060,.40,.024,np.eye(3),hp,seed=44+j)
    tube(K,'ith','wood',[TO+V(-.17,.0,.030),TO+V(-.10,0,.002),TO,TO+V(.10,0,.002),TO+V(.17,0,.030)],.0150,hp,nl=5,nc=5,hc=14); [stud(K,f'its{i}',TO+V(x,y,.0755),V(0,0,1.),.0085,.0050,hp,mat='steel') for i,(x,y) in enumerate(((-.17,.30),(-.05,.30),(.06,.30),(.17,.30),(-.17,-.32),(.0,-.32),(.17,-.32)))]
DN=dict(face=3.0,eyeball=2.6,hand=1.05,armskin=.50,hair=.6,hose=.16,jack=.20,jhem=.2,apron=.20,apst=.26,belt=.3,nom=.5,crust=.17,cb=.30,kb=.20,c1=.26,c2=.20,c3=.20,c4=.20,st=.5,boot=.30,shaft=.30,sole=.12,colr=.30,lace=.35,nk=.36,it=.20)
def make():
    b=pose_body(grip=P_['grip'],lv=2,slim=P_['slim']); K=Kit(b['J']); T=tubes(b); K.var='ax'; b['warp']=lambda v,G:v; head(K,b,3700); limbs(K,b,T,(-.10,-.10),-1,.12); print('体',flush=True); hose(K,b,T); boots(K,b,T); body_clothes(K,b,T); print('布',flush=True); K.var='x'; shell(K,b,T); print('殻',flush=True); tool(K,'noko',lambda:noko(K)); tool(K,'ita',lambda:ita(K)); K.var=None; K.cfg=CFG
    for d in K.p: k=max((k for k in DN if d['name'].startswith(k)),key=len,default=None); d['dens']=DN[k] if k else d['dens']*.3
    return K
