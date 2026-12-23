"""忘れ村の長。前半は、籤の串が塩の塊から放射状に突き出し、頭と背が針の山に見える。割れると、骨と皮の老人が、長い髭と形ばかりの羽織で立つ。
部品：crust_1 顔の前／crust_2 後頭と背／crust_3 左の肩（籤を庇う腕の側）。道具：kuji 籤の束＝細い串、tsue 杖"""
import os; os.environ["CHOSO_WHO"]="choro"
import mura, haha; from haha import *
from scipy.interpolate import CubicSpline
CFG.update(salt=0.,saltk=.55,water=.30,wet=.8,wool=f3(.060,.048,.058),woolf=f3(.135,.115,.125),linen=f3(.125,.118,.100),linenf=f3(.225,.215,.185),quilt=f3(.030,.028,.034),stubble=.5,pale=.35,worry=.45,grey=.95,net=1,pack=1,aomin=dict(hem=.45,jack=.20,haori=.35))
TEX=1408; PACK=True; VAR=None; SL=(.80,.80)
def haori(K,b,T):
    """擦り切れた羽織：前は開き、裾は腿まで。袖は広く垂れる"""
    G=merge_w(b['W'],b['names']); B=BONES.index; vb,qb=b['v'],b['q']; sv=smooth(vb,qb,70); nr=nz(smooth(normals(sv,qb),qb,14)); X,Y,Z_=sv.T; tR,fR=T['armR'].at(sv); tL,fL=T['armL'].at(sv); aR=G[:,B('armR')]+G[:,B('foreR')]; aL=G[:,B('armL')]+G[:,B('foreL')]; onA=aR+aL>.45; ta=np.where(aR>aL,tR,tL); fa=np.where(aR>aL,fR,fL)
    fc=np.minimum(Y-.985,1.545-Y); fc=np.where(Y>1.44,np.minimum(fc,np.hypot(X,(Z_+.012)*.95)-.075),fc); fc=np.where((Z_>0),np.minimum(fc,np.abs(X)-.055-.02*np.sin(Y*9)),fc); fc=np.where(onA,np.minimum(fc,(.66+.03*np.sin(fa*3)-ta)*T['armL'].L),fc); fc=np.where((G[:,B('head')]>.3)|(G[:,B('handL')]+G[:,B('handR')]>.25),-.01,fc)
    dr=.062*ss(.10,.60,ta)*np.clip(-np.cos(fa),0,1)**.8*onA; th=.0215+dr+.012*g(Y-1.08,.10)*(1-onA)+.0045*(1-np.abs(fbm(sv*V(1,.6,1),9,3,48)))+.0020*fbm(sv,26,3,3)+.0045*np.sin(np.where(onA,ta*52+2*noise(sv,10,2),Y*42+3*noise(sv,8,4)))*np.where(onA,.7,.35); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); ca=ss(1.45,1.32,x[:,1])*ss(.27,.19,np.abs(x[:,0]))*.95
    for n in 'LR': m_=GG[:,B('arm'+n)]*ca; GG[:,B('chest')]+=m_; GG[:,B('arm'+n)]-=m_
    organic(K,'haori0','wool',x,qq,1500,GG,angle=1.25)
    hem=lambda u:.04*np.sin(u*17+1)+.03*np.sin(u*47)+.02*np.sin(u*101); S_,u,v=skirt_grid(T['tor'],1.035,.640,.0330,.080,26,32,96,34,hem,waves=8,amp=.012,seed=21); pin=np.zeros(S_.shape[:2]); pin[0]=1; pin[1]=.8; S_=drape(S_,cols(K,b,('hem0',),False),pin,bend=1.6,gap=.0120,tag='ch1'); sheet(K,'haori1','wool',None,17,7,skirt_w2,G=S_,rims=('u0','u1','v1'),roll=dict(u0=.0018,u1=.0018,v1=.0020),t=.0034,lip=.010,disp=cloth_disp(77))
def face_hair(K,b):
    """長い髭、眉、後ろへ垂れた薄い白髪"""
    rg=np.random.default_rng(51); H=b['H']; n=0
    for i in range(34): # 顎と口のまわりから胸へ落ちる髭
        x=rg.uniform(-.040,.040); y=1.472+.35*abs(x)-.012*rg.random(); z=.118-1.0*abs(x)-.012*rg.random(); weed(K,f'hige{n}',['face'],H(x,y,z),rg.uniform(.16,.34)*(1-9*abs(x)),rg.uniform(.007,.013),seed=1500+i,out=(x*6,-.05,1),n=18,nl=6,twist=.20,mat='hair',stiff=True); n+=1
    for i in range(10): s=1 if i%2 else -1; x=s*rg.uniform(.006,.026); weed(K,f'hige{n}',['face'],H(x,1.517,.128-.6*abs(x)),rg.uniform(.10,.17),rg.uniform(.005,.009),seed=1560+i,out=(s*.5,0,1),n=14,nl=5,twist=.2,mat='hair',stiff=True); n+=1
    for i in range(12): s=1 if i%2 else -1; x=s*rg.uniform(.012,.046); weed(K,f'mayu{i}',['face'],H(x,1.601-.10*max(0,abs(x)-.02),.128-.7*abs(x)),rg.uniform(.018,.034),rg.uniform(.004,.007),seed=1580+i,out=(s*.3,.1,1),n=8,nl=3,twist=.1,mat='hair',stiff=True)
    for i in range(34): a=rg.uniform(1.25,3.10)*(1 if i%2 else -1); e0=rg.uniform(5,50)*D2; p=C0+V(np.sin(a)*np.cos(e0),np.sin(e0),np.cos(a)*np.cos(e0))*.125; weed(K,f'hairw{i}',['face'],p,rg.uniform(.16,.34),rg.uniform(.007,.014),seed=1600+i,out=(np.sin(a),.12,np.cos(a)),n=16,nl=5,twist=.18,mat='hair',stiff=True)
def stick(K,nm,p,d,l,w,red=False,seed=0):
    """籤の串：平たく削った竹。先が尖り、一本だけ端に刻み"""
    d=nz(d); q=nz(np.cross(d,V(.3,1,.2))); f=nz(np.cross(q,d)); W=.0042; T_=.0016; P=[]
    v=np.array([p+q*a*W*s+f*b_*T_*s+d*l*t for t,s in((0,1.),(.86,.95),(1.,.12)) for a,b_ in((-1,-1),(1,-1),(1,1),(-1,1))]); Q=[];U=[]
    for k in range(2):
        for i in range(4): j=(i+1)%4; Q.append([k*4+i,k*4+j,(k+1)*4+j,(k+1)*4+i]); y0,y1=(0,.86*l) if k==0 else (.86*l,l); U.append([(i*.009,y0),((i+1)*.009,y0),((i+1)*.009,y1),(i*.009,y1)])
    Q=np.array(Q); n=np.cross(v[Q[0,1]]-v[Q[0,0]],v[Q[0,3]]-v[Q[0,0]]); Q=Q if np.dot(n,v[Q[0]].mean(0)-(p+d*l*.4))>0 else Q[:,::-1]; U=np.array(U) if np.dot(n,v[Q[0]].mean(0)-(p+d*l*.4))>0 else np.array(U)[:,::-1]; return v,Q,U
def sticks(K,nm,L,w):
    V_=[];Q=[];U=[];o=0
    for i,(p,d,l) in enumerate(L): v,q,u=stick(K,nm,np.array(p,float),d,l,w); V_.append(v);Q.append(q+o);U.append(u+V(.05*(i%12),0));o+=len(v)
    v,q=np.concatenate(V_),np.concatenate(Q); return K.add(nm,'wood',v,q,np.concatenate(U),v,q,w)
def shell(K,b,T):
    hd={'head':1.}; ch={'chest':1.}; H=b['H']; key=C+'shell_choro1.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(3)]
    else:
        from scipy.ndimage import zoom
        lo=pose_body(grip=P_['grip'],lv=1,slim=P_['slim']); F=Field((-.32,1.10,-.34),(.40,1.94,.27),.0048); P=F.grid().astype(np.float32); X,Y,Z_=P[...,0],P[...,1],P[...,2]; d0=F.solid(lo['v'],lo['q'],2)
        def nzf(f,s,o=3): q=P[::3,::3,::3]; n=fbm(q.reshape(-1,3).astype(float),f,o,s).reshape(q.shape[:3]); return zoom(n,[a/c for a,c in zip(P.shape[:3],n.shape)],order=1).astype(np.float32)
        n1,n2=nzf(12,121),nzf(5,122,2); rd=1-np.abs(nzf(20,123,2)); ell=lambda c,r:(np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z_-c[2])/r[2])**2)-1)*min(r); t0=H(0,1.60,0)[1]
        out=d0-(.018+.010*n1+.008*(rd-.6)); out=smin(out,ell((.02,t0+.045,-.040),(.120,.120,.130))-.012*n2-.010*n1,.05); out=smin(out,ell((.015,1.470,-.130),(.175,.215,.095))-.016*n2-.010*n1-.008*(rd-.6),.07); out=smin(out,ell((.185,1.475,-.020),(.120,.105,.110))-.014*n1,.05); sh=np.maximum(out,-(d0-(.0065+.022*ss(1.56,1.47,Y))))
        ey=H(-.0335,1.5735,.12); hole=(np.sqrt(((X-ey[0]+.25*(Y-ey[1]))/.030)**2+((Y-ey[1])/.0125)**2)-1)*.012; mouth=(np.sqrt(((X-.004)/.034)**2+((Y-H(0,1.499,0)[1]+.01)/.016)**2)-1)*.015; sh=np.where(Z_>.05,np.maximum(sh,-np.minimum(hole,mouth)-.002*n1),sh); low=1.170+.05*n1+.09*ss(-.02,.08,Z_)+.12*ss(.02,.10,Z_)*(Y<1.6); sh=np.maximum(sh,low-Y)
        fr=Z_-.012+.030*n1; hd_=Y-1.555+.030*n1; r=(np.maximum(-fr+.0012,-hd_),np.maximum.reduce([np.minimum(fr+.0012,hd_),X-.105-.03*n2+np.where(Y>1.57,-9,0)]),np.maximum.reduce([hd_+.0012,-(X-.105-.03*n2)+.0012,X-.33])); L=[F.mesh(gaussian_filter(np.maximum(sh,q),.6)) for q in r]; np.savez(key,**{f'v{i}':x for i,(x,_) in enumerate(L)},**{f'q{i}':x for i,(_,x) in enumerate(L)})
    for i,(v,q) in enumerate(L): W=np.zeros((len(v),len(BONES))); h=ss(1.50,1.62,v[:,1]) if i==1 else 0*v[:,1]+(i==0); W[:,BONES.index('head')]=h; W[:,BONES.index('chest')]=1-h; organic(K,f'crust{i+1}','crust',v,q,(950,1500,640)[i],W,angle=1.25); K.last()['part']=f'crust_{i+1}'
    # 籤の串：頭の後ろから扇のように、背と左肩からも。顔の前は短い
    rg=np.random.default_rng(13); S={i:next(d for d in K.p if d['name']==f'crust{i}') for i in(1,2,3)}
    for i,n,l0,l1,c in((1,16,.05,.13,V(.0,t_(b),-.02)),(2,74,.12,.40,V(.015,1.560,-.060)),(3,20,.10,.26,V(.15,1.46,-.02))):
        v=S[i]['hv']; o=nz(v-c); k=np.nonzero((o[:,1]>-.25)&((o[:,2]<.55) if i==2 else (np.linalg.norm(o,axis=1)>0)))[0]; pk=rg.choice(k,n,replace=False); up=.55 if i==2 else .2; L_=[(v[j]-o[j]*.03,nz(o[j]+V(0,up*.5,-.15*(i==2))+rg.normal(0,.13,3)),rg.uniform(l0,l1)) for j in pk]
        W=None
        for part_,sel in((0,[x for x in L_ if x[0][1]>1.56]),(1,[x for x in L_ if x[0][1]<=1.56])):
            if sel: sticks(K,f'kus{i}{part_}',sel,hd if (part_==0 or i==1) else ch); K.last()['part']=f'crust_{i}'
    tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]]
    def tag(i,f):
        m=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[m:]]
    for i,nm,p,ex,n,sz,sd,big in((1,'cb1',V(.07,1.74,.13),(.06,.07,.06),24,(.005,.018),171,.0145),(2,'cb2',V(-.08,1.40,-.24),(.11,.12,.08),46,(.006,.028),172,.0205),(3,'cb3',V(.24,1.52,.03),(.08,.08,.08),32,(.005,.023),173,.0190)): tag(i,lambda:colony(K,nm,[f'crust{i}'],at(i,p),ex,n,sz,seed=sd,big=big))
    for i,(c,p,o,l,k) in enumerate(((2,V(-.12,1.50,-.20),(-.5,0,-1),.34,6),(3,V(.26,1.46,.06),(1,0,.4),.30,5))):
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',[f'crust{c}'],at(c,p+np.cross(V(0,1,0),nz(o))*.045*rg.normal(0,.7)),l*rg.uniform(.45,1.),rg.uniform(.0035,.0085),seed=900+i*10+q,out=o,n=14,nl=5,twist=.6,stiff=True))
t_=lambda b:b['H'](0,1.60,0)[1]
def kuji(K):
    """籤の束：左手に握る細い串。原点は握る所、+Y へ 0.42m。一本だけ短い"""
    hp={'hips':1.}; rg=np.random.default_rng(23); L=[]
    for i in range(19): a=i*2.399; r=.0040*np.sqrt(i+.5); d=nz(V(np.cos(a)*r*7,1,np.sin(a)*r*7)); L.append((TO+V(np.cos(a)*r,-.11,np.sin(a)*r),d,(.53+rg.uniform(-.02,.02)) if i!=7 else .27))
    sticks(K,'ku0',L,hp); strand_rope(K,'ku1',[TO+V(.0215*np.cos(x*2*np.pi),.050+.010*x,.0215*np.sin(x*2*np.pi)) for x in np.linspace(0,3,24)],.0036,hp,nl=16)
def tsue(K):
    """杖：節くれた流木、全長 1.62m。原点は握る所（上から 0.45m）、+Y が上。頭に、潮の印の輪と籤の札"""
    hp={'hips':1.}; q=np.linspace(-1.17,.45,15); tube(K,'tu0','wood',[TO+V(.016*np.sin(y*4.1)+.010*np.sin(y*11),y,.012*np.cos(y*5.3)) for y in q],lambda s:.0150+.0055*ss(.70,1.,s)+.0032*np.maximum(0,np.sin(s*31))**6-.004*ss(.10,0,s),hp,nl=14,nc=6,hc=18,disp=lambda s,f,u:.0014*np.sin(f*3+s*26)+.0010*fbm(np.stack([np.cos(f)*.02,np.sin(f)*.02,s*.2],-1),90,3,3))
    c=TO+V(.004,.535,.004); tube(K,'tu1','brass',[c+V(np.cos(x)*.075,np.sin(x)*.085,0) for x in np.linspace(-np.pi/2,1.5*np.pi,18,endpoint=False)],.0085,hp,nl=14,nc=5,closed=True,hc=12); tube(K,'tu2','steel',[TO+V(.002,-1.10,.0),TO+V(0,-1.17,0),TO+V(0,-1.235,0)],lambda s:.0165-.013*s,hp,nl=3,nc=5,hc=12)
    for i in range(5): x=(-.045,-.022,.002,.026,.047)[i]; p=c+V(x,-.062+.9*abs(x)*.3,0); plank(K,f'tu3{i}',p-V(0,.060,0),.085,.018,.0045,rotv([0,0,1],.12*(i-2)),hp,seed=60+i); tube(K,f'tu4{i}','rope',[p+V(0,.002,0),p-V(0,.018,0)],.0022,hp,nl=2,nc=3,hc=6)
D_=dict(DENS,haori=.18,hige=.80,mayu=.9,hairw=.6,kus=.25,crust=.18,ku=.35,tu=.28)
def make():
    b=pose_body(grip=P_['grip'],lv=2,slim=P_['slim']); b=frail(b,1.5); K=Kit(b['J']); T=tubes(b); K.var='ax'; head(K,b); limbs(K,b,T,SL,.20); print('体',flush=True); robe(K,b,T,SL,.130,'cr1'); haori(K,b,T); print('布',flush=True); face_hair(K,b); K.var='x'; shell(K,b,T); print('殻',flush=True); tool(K,'kuji',lambda:kuji(K)); tool(K,'tsue',lambda:tsue(K)); K.var=None; K.cfg=CFG
    for d in K.p: k=max((k for k in D_ if d['name'].startswith(k)),key=len,default=None); d['dens']=D_[k] if k else d['dens']*.3
    return K
