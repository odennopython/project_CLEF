"""忘れ村の鐘直しの鍛冶。前半は、割れた鐘を頭からかぶり、腕は鉄屑と塩の塊。自分が継いだ継ぎ目が開いて、左の目だけが覗く。
部品：crust_1 鐘の前（継ぎ目の右）／crust_2 鐘の前（継ぎ目の左）／crust_3 鐘の後ろ／crust_4 打つ腕の鉄屑。道具：tsuchi 大槌、hasami 火鋏"""
import os; os.environ["CHOSO_WHO"]="kaji"
import mura, kagi, kan; from mura import *; from kagi import hose, boots; from kan import body_clothes
CFG.update(salt=0.,saltk=.50,water=.30,wet=.7,rust=.85,tarn=1.2,wool=f3(.045,.042,.038),woolf=f3(.10,.095,.085),linen=f3(.050,.040,.034),linenf=f3(.115,.098,.085),quilt=f3(.044,.040,.036),stubble=1.5,worry=-.3,grey=.75,scalp=1,net=1,soot=.8,pack=1,aomin=dict(apron=.40,jack=.25))
TEX=1408; PACK=True; VAR=None
def extras(K,b,T):
    """前腕の焼け焦げた巻き布と、左手だけの厚い革手袋"""
    for n,t0,t1 in(('R',.62,.93),('L',.60,.90)): ring(K,'maki'+n,T['arm'+n],t0,t1,lambda u,v,t,f:.0075+.0032*(1-np.mod(v*6+u,1))+.0016*np.sin(f*3),{'fore'+n:1.},15,5,mat='linen',rims=('v0','v1'),roll=dict(v0=.0016,v1=.0016),t=.0026,lip=.010,disp=lambda u,v,S,T_,X:.0010*fbm(X,60,3,5))
def bell(K,b):
    H=b['H']; hd={'head':1.}; ex=H(.0335,1.5735,.12); y0,y1=1.470,1.955
    from scipy.interpolate import PchipInterpolator as PC
    pr=PC([0,.03,.10,.35,.62,.80,.90,.96,1.],[.228,.226,.206,.186,.172,.158,.132,.085,.022]); yp=PC([0,.10,.35,.62,.80,.90,.96,1.],[0,.10,.36,.64,.83,.94,.985,1.])
    cr=lambda v:np.arctan2(ex[0],.18)+.055*np.sin(v*17+.6)+.035*np.sin(v*41)+.05*(v-.35); op=lambda v:.052*np.exp(-((yp(v)*(y1-y0)+y0-ex[1])/.085)**2)+.010+.030*ss(.25,0,v) # 継ぎ目（角度）と、開いた幅
    bk0=lambda v:np.pi*.52+.10*np.sin(v*13+1)+.05*np.sin(v*37); bk1=lambda v:-np.pi*.50+.10*np.sin(v*11+2)+.05*np.sin(v*31)
    def part(i,nm,a0,a1,nu):
        def P(u,v): a=a0(v)*(1-u)+a1(v)*u; r=pr(v)*(1+.012*np.cos(2*a)); lip_=.010*np.sin(a*3+1)*ss(.06,0,v); return np.stack([np.sin(a)*r,y0+(y1-y0)*yp(v)+lip_,.010+np.cos(a)*r*1.02],-1)
        def dp(u,v,S,T_,X):
            a=np.arctan2(X[...,0],X[...,2]-.010); y=(X[...,1]-y0)/(y1-y0); h=.0022*(g(y-.115,.010)+g(y-.145,.006)+g(y-.60,.008)+g(y-.63,.005)+g(y-.90,.006)); k=np.round((a+np.pi)/(np.pi/10)); da=(a+np.pi-k*np.pi/10)*.17
            for q in(.68,.745,.81): h=h+.0075*np.sqrt(np.clip(1-(da**2+((y-q)*.485)**2)/.0095**2,0,1)) # 乳（いぼ）の列
            h=h+.0010*g(np.mod(a+np.pi,np.pi/2)-np.pi/4,.02)*(y<.60)*(y>.15); return h+.0011*fbm(X,22,3,9)+.0005*fbm(X,90,2,10)-.0022*np.maximum(0,noise(X,55,11)-.5)
        V_=np.array([0,.05,.12,.25,.40,.55,.70,.82,.90,.96,1.]); d=sheet(K,nm,'brass',P,nu,len(V_),hd,V=V_,rims=('u0','u1','v0'),roll=dict(u0=.0030,u1=.0030,v0=.0070),t=.0150,lip=.018,disp=dp); d['part']=f'crust_{i}'
    part(1,'kane1',bk1,lambda v:cr(v)-op(v),11); part(2,'kane2',lambda v:cr(v)+op(v),bk0,7); part(3,'kane3',bk0,lambda v:bk1(v)+2*np.pi,11)
    # 鑞付けの盛り：継ぎ目の両側に残った、隠したはずの跡
    for i,s in((1,-1),(2,1)): v=np.linspace(.10,.88,18); a=cr(v)+s*(op(v)+.016); r=pr(v)+.010; tube(K,f'rou{i}','brass',np.stack([np.sin(a)*r,y0+(y1-y0)*yp(v),.010+np.cos(a)*r*1.02],1),lambda q:.0052+.0022*np.sin(q*47)+.0016*np.sin(q*113),hd,nl=10,nc=4,hc=10); K.last()['part']=f'crust_{i}'
    tube(K,'ryuzu','brass',[V(-.045,y1-.010,.010),V(-.040,y1+.040,.012),V(0,y1+.062,.010),V(.040,y1+.038,.008),V(.045,y1-.010,.010)],.0135,hd,nl=6,nc=5,hc=14); K.last()['part']='crust_3'
def shell(K,b,T):
    J=b['J']; bell(K,b); key=C+'shell_kaji1.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(2)]
    else:
        from scipy.ndimage import zoom
        lo=pose_body(grip=P_['grip'],lv=1,slim=P_['slim']); F=Field((-.56,1.02,-.20),(.34,1.62,.22),.0045); P=F.grid().astype(np.float32); X,Y,Z_=P[...,0],P[...,1],P[...,2]; d0=F.solid(lo['v'],lo['q'],2)
        def nzf(f,s,o=3): q=P[::3,::3,::3]; n=fbm(q.reshape(-1,3).astype(float),f,o,s).reshape(q.shape[:3]); return zoom(n,[a/c for a,c in zip(P.shape[:3],n.shape)],order=1).astype(np.float32)
        n1,n2=nzf(13,101),nzf(6,102,2); rd=1-np.abs(nzf(22,103,2)); L=[]
        for s,a0,a1,th in((-1,-.02,.92,.038),(1,.02,.55,.024)):
            n='R' if s<0 else 'L'; A,E=J['arm'+n],J['fore'+n]; ax=nz(E-A).astype(np.float32); t=((P-A.astype(np.float32))@ax)/np.linalg.norm(E-A); q=d0-(th*(1-.35*np.abs(t-.45))+.014*n1+.012*n2+.011*(rd-.6)); q=np.maximum(q,-(d0-(.0055+.002*n1))); q=np.maximum.reduce([q,(a0+.05*n1)-t,t-a1-.05*n1,.150-np.abs(X),Y-1.560]); q=np.where(X*s<=0,9,q); L.append(F.mesh(gaussian_filter(q,.6)))
        np.savez(key,**{f'v{i}':x for i,(x,_) in enumerate(L)},**{f'q{i}':x for i,(_,x) in enumerate(L)})
    for i,((v,q),n) in enumerate(zip(L,'RL')):
        W=np.zeros((len(v),len(BONES))); W[:,BONES.index('arm'+n)]=1; organic(K,f'crust{i+4}','crust',v,q,(1150,600)[i],W,angle=1.25); K.last()['part']='crust_4'; CFG['inner'][f'crust{i+4}']=(J['arm'+n].tolist(),J['fore'+n].tolist())
    def tag(i,f):
        m=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[m:]]
    S={i:next(d for d in K.p if d['name']==n) for i,n in((3,'kane3'),(4,'crust4'),(1,'kane1'))}; tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]]; mid=(J['armR']+J['foreR'])/2
    rg=np.random.default_rng(9) # 腕の塊に、釘・鎹・鉄屑が刺さったまま固まる
    for j in range(13): p=S[4]['hv'][rg.integers(len(S[4]['hv']))]; ax=nz(J['foreR']-J['armR']); o=p-J['armR']; o=nz(o-ax*(o@ax)); d=nz(o+rg.normal(0,.55,3)); l=rg.uniform(.035,.085); tag(4,lambda:tube(K,f'kuzu{j}','steel',[p-d*.02,p+d*l*.5,p+d*l],lambda s,j=j:.0042+.002*(j%3)+0*s,{'armR':1.},nl=2,nc=4,hc=7,flat=(.5 if j%2 else 1.)))
    for i,nm,h,p,ex,n,sz,sd,big in((3,'cb3','kane3',V(.05,1.62,-.20),(.11,.12,.07),46,(.006,.028),161,.0205),(1,'cb1','kane1',V(-.17,1.56,.12),(.08,.08,.08),34,(.005,.024),162,.0190),(4,'cb4','crust4',mid+V(-.05,.05,0),(.10,.12,.10),34,(.005,.022),163,.0190)): tag(i,lambda:colony(K,nm,[h],at(i,p),ex,n,sz,seed=sd,big=big))
    for i,(c,h,p,o,l,k) in enumerate(((3,'kane3',V(-.08,1.80,-.14),(-.3,0,-1),.36,7),(1,'kane1',V(-.14,1.72,.10),(-.5,0,1),.34,6))):
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',[h],at(c,p+np.cross(V(0,1,0),nz(o))*.045*rg.normal(0,.7)),l*rg.uniform(.45,1.),rg.uniform(.0040,.0095),seed=870+i*10+q,out=o,n=14,nl=5,twist=.6,stiff=True))
def tsuchi(K):
    """大槌：原点は握る所、+Y へ 0.86m。頭は使い潰れて縁がめくれた鉄"""
    hp={'hips':1.}; tube(K,'ts0','wood',[TO+V(0,-.16,0),TO,TO+V(.003,.30,0),TO+V(0,.62,0),TO+V(0,.915,0)],lambda s:.0165+.003*ss(.80,1.,s)+.0015*np.sin(s*13),hp,nl=7,nc=6,hc=16,flat=.85); c=TO+V(0,.830,0)
    tube(K,'ts1','steel',[c+V(x,0,0) for x in(-.125,-.118,-.095,-.050,0,.050,.095,.118,.125)],lambda s:.050+.0085*(np.exp(-((s-.05)/.05)**2)+np.exp(-((s-.95)/.05)**2))-.004*np.sin(np.pi*s),hp,nl=9,nc=8,hc=26,disp=lambda s,f,u:.0022*np.cos(f*4)*1.+.0014*fbm(np.stack([np.cos(f)*.05,np.sin(f)*.05,s],-1),50,3,3))
    strand_rope(K,'ts2',[TO+V(.0185*np.cos(x*2*np.pi),-.10+.016*x,.0165*np.sin(x*2*np.pi)) for x in np.linspace(0,9,64)],.0042,hp,nl=36)
def hasami(K):
    """火鋏：長さ 0.62m。原点は握る所、+Y へ嘴。くわえた鐘の欠片が先に残る"""
    hp={'hips':1.}
    for s in(1,-1): tube(K,f'hs0{s}','steel',[TO+V(s*.026,-.20,0),TO+V(s*.024,-.05,0),TO+V(s*.016,.12,0),TO+V(-s*.004,.215,s*.004),TO+V(-s*.028,.29,s*.003),TO+V(-s*.026,.36,0),TO+V(-s*.010,.415,0)],lambda q:.0088-.0025*ss(0,.5,q)+.003*np.exp(-((q-.68)/.06)**2),hp,nl=8,nc=5,hc=12,flat=.75)
    stud(K,'hs1',TO+V(0,.205,.009),V(0,0,1.),.0130,.0060,hp,mat='steel'); stud(K,'hs2',TO+V(0,.205,-.009),V(0,0,-1.),.0130,.0060,hp,mat='steel'); tube(K,'hs3','brass',[TO+V(-.004,.392,0),TO+V(.004,.44,.004),TO+V(.020,.50,.010)],lambda q:.026*np.sin(np.pi*np.clip(q*.8+.12,0,1))**.6,hp,nl=4,nc=5,hc=12,flat=.35)
DN=dict(kan.DN,kane=.30,rou=.35,ryuzu=.35,maki=.30,kuzu=.35,ts=.34,hs=.42,crust=.18)
def make():
    CFG['inner']={}; b=pose_body(grip=P_['grip'],lv=2,slim=P_['slim']); K=Kit(b['J']); T=tubes(b); K.var='ax'; b['warp']=lambda v,G:v; head(K,b,3700); limbs(K,b,T,(-.10,-.10),-1,.12); print('体',flush=True); hose(K,b,T); boots(K,b,T); body_clothes(K,b,T); extras(K,b,T); print('布',flush=True); K.var='x'; shell(K,b,T); print('殻',flush=True); tool(K,'tsuchi',lambda:tsuchi(K)); tool(K,'hasami',lambda:hasami(K)); K.var=None; K.cfg=CFG
    for d in K.p: k=max((k for k in DN if d['name'].startswith(k)),key=len,default=None); d['dens']=DN[k] if k else d['dens']*.3
    return K
