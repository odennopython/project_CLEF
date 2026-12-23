"""忘れ村の鍵を預かる男（夜回り）。前半は、つばの垂れた雨帽子と油引きの外套が塩で一つの三角になり、顔は影の奥。海へ落ちた右側だけ、藤壺と海藻に食われている。
部品：crust_1 帽子の前（顔を隠すつば）／crust_2 帽子の後ろ／crust_3 右の肩と腕（海の側）／crust_4 外套の右の裾。道具：kagitaba 鍵束と鎖、hi 手提げの灯"""
import os; os.environ.setdefault("CHOSO_WHO","kagi")
import mura; from mura import *
if WHO=='kagi': CFG.update(salt=0.,saltk=.55,water=.42,wet=.9,wool=f3(.026,.025,.020),woolf=f3(.062,.058,.046),oil=.55,linen=f3(.090,.082,.066),linenf=f3(.16,.15,.125),quilt=f3(.048,.044,.038),stubble=1.,worry=-.2,grey=.5,net=1,pack=1,aomin=dict(coat=.40,jack=.25))
TEX=1344; PACK=True; VAR=None
def coat(K,b,T):
    """油引きの長い外套：袖まで。前は合わせ、裾は膝下。肩に短い重ね（雨除け）"""
    G=merge_w(b['W'],b['names']); B=BONES.index; vb,qb=b['v'],b['q']; s0=smooth(vb,qb,40); ar_=G[:,[B(a+n) for a in('arm','fore','hand') for n in 'LR']].sum(1); s1=smooth(s0,qb,170); k_=np.clip(1-ar_*1.6,0,1)[:,None]*ss(1.52,1.42,vb[:,1])[:,None]; sv=s0*(1-k_)+(s1+nz((s1-V(0,0,-.006))*V(1,0,1))*.010)*k_; nr=nz(smooth(normals(sv,qb),qb,16)); X,Y,Z_=sv.T; tR,fR=T['armR'].at(sv); tL,fL=T['armL'].at(sv); aR=G[:,B('armR')]+G[:,B('foreR')]+G[:,B('handR')]; aL=G[:,B('armL')]+G[:,B('foreL')]+G[:,B('handL')]; SL=.86
    fc=np.minimum(Y-.985,1.545-Y); fc=np.where(Y>1.44,np.minimum(fc,np.hypot(X,(Z_+.012)*.95)-.066),fc); fc=np.where(aL>.45,np.minimum(fc,(SL-tL)*T['armL'].L),fc); fc=np.where(aR>.45,np.minimum(fc,(SL-tR)*T['armR'].L),fc); fc=np.where((G[:,B('head')]>.35)|(aL*0+G[:,B('handL')]+G[:,B('handR')]>.4),-.01,fc)
    onA=aR+aL>.45; ta=np.where(aR>aL,tR,tL); fa=np.where(aR>aL,fR,fL); lap=(X-.030)*(Z_>0)-(Z_<=0)*.1
    th=.0165+(.052*g(Y-1.075,.105)+.012*g(Y-1.25,.08))*(1-onA)+.0050*(1-np.abs(fbm(sv*V(1,.7,1),8,3,31)))+.0020*fbm(sv,24,3,4)+.0050*ss(-.002,.003,lap)*(1-onA)+.0070*g(SL-.03-ta,.030)*onA+.014*ss(.45,.85,ta)*onA+.0050*np.sin(np.where(onA,ta*48+2*noise(sv,10,2),Y*44+3*noise(sv,8,4)))*np.where(onA,.9,g(Y-1.12,.08)); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); ca=ss(1.45,1.32,x[:,1])*ss(.27,.19,np.abs(x[:,0]))*.95
    for n in 'LR': m_=GG[:,B('arm'+n)]*ca; GG[:,B('chest')]+=m_; GG[:,B('arm'+n)]-=m_
    organic(K,'jack','wool',x,qq,1840,GG,angle=1.25)
    hem=lambda u:.05*np.sin(u*15+1)+.03*np.sin(u*43)+.02*np.sin(u*91)+.10*np.exp(-((u-.74)/.05)**2); S_,u,v=skirt_grid(T['tor'],1.045,.360,.0560,.150,2,7,124,56,hem,waves=9,amp=.020,seed=11); cuts=((62,.24),)
    for i,vt in cuts:
        S_[:,i+1]=S_[:,i]
        for j in range(len(v)):
            if v[j]>=vt: e=.0015*nz(S_[j,i+3]-S_[j,i-3]); S_[j,i]-=e; S_[j,i+1]+=e
    m=np.arange(S_.shape[0]*S_.shape[1]).reshape(S_.shape[:2]); sew=[(m[j,i],m[j,i+1]) for i,vt in cuts for j in range(len(v)) if v[j]<vt]; pin=np.zeros(S_.shape[:2]); pin[0]=1; pin[1]=.8; S_=drape(S_,cols(K,b,('hose',),False),pin,sew=sew,bend=2.2,gap=.0130,tag='kg2')
    from player import skirt_side
    for k,(a,c) in enumerate(((0,63),(63,124))): sheet(K,f'coat{k}','wool',None,13,10,(lambda P,l=k==0:skirt_side(P,l)),G=S_[:,a:c],rims=('u0','u1','v1'),roll=dict(u0=.0020,u1=.0020,v1=.0024),t=.0036,lip=.012,disp=cloth_disp(70+k))
    # 立ち襟と、肩の雨除け
    ring(K,'collar',T['tor'],ty(1.500),ty(1.560),lambda u,v,t,f:.030+.012*v+.004*np.sin(f*3+1),lambda P:mura._near(b,P),17,3,mat='wool',rims=('v1',),roll=dict(v1=.0026),t=.0040,lip=.012,disp=lambda u,v,S,T_,X:.0012*fbm(X,40,3,4))
    fc=np.minimum(Y-(1.350+.018*np.sin(np.arctan2(X,Z_+.01)*5)+.03*np.abs(X)/.2),1.535-Y); fc=np.minimum(fc,np.hypot(X,(Z_+.012)*.9)-.066); fc=np.minimum(fc,.285-np.abs(X)); fc=np.where(G[:,B('head')]>.3,-.01,fc); th=.030+.004*fbm(sv,14,3,6)+.004*np.sin(np.arctan2(X,Z_+.01)*9)*ss(1.50,1.38,Y); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); organic(K,'capelet','wool',x,qq,600,GG,angle=1.25)
def hose(K,b,T):
    G=merge_w(b['W'],b['names']); B=BONES.index; sv=smooth(b['v'],b['q'],24); nr=nz(smooth(normals(sv,b['q']),b['q'],8)); X,Y,Z_=sv.T; leg=G[:,[B(a+s) for a in('thigh','shin','foot','toe') for s in 'LR']].sum(1); th=.0080+.0045*np.sin(Y*60+3*noise(sv,10,2))*g(Y-.50,.12)+.0030*fbm(sv,15,3,4); fc=np.minimum(1.02-Y,Y-.075); fc=np.where((leg+G[:,B('hips')]<.5)|(G[:,B('toeL')]+G[:,B('toeR')]>.4),-.01,fc); x,qq,_,GG=cut_iso(sv+nr*th[:,None],b['q'],fc,G); x,qq,GG=hemmed(x,qq,GG); organic(K,'hose','quilt',x,qq,1000,with_skirt(x,GG),angle=1.25)
def boots(K,b,T):
    from soldier import boot, collar
    for n in 'LR': boot(K,b,None,n,ST,plates=False,seed=41+(n=='L')); collar(K,T['leg'+n],n,ST)
def belt(K,b,T):
    """腰の鍵の輪：大きな輪に十三の鍵（一つだけ回らない）"""
    hp={'hips':1.}; tt=T['tor']; f=np.linspace(-np.pi,np.pi,31); p=tt.P(np.full(31,ty(1.055)),f,.074); strap(K,'belt',p,nz(p*V(1,0,1)),.030,hp,nv=18,t=.0034); buckle(K,'bk',tt.P(ty(1.055),.05,.079),V(0,0,1),V(1,0,0),hp,(.040,.036),.003,nl=8,mat='steel')
    c=tt.P(ty(1.000),72*D2,.094); n=nz(c*V(1,0,1)); s=np.cross(V(0,1,0),n); tube(K,'ringk','steel',[c+s*np.cos(a)*.046+V(0,1,0)*np.sin(a)*.046 for a in np.linspace(0,2*np.pi,16,endpoint=False)],.0032,hp,nl=12,nc=4,closed=True,hc=10); keys(K,'key',c-V(0,.046,0),n,s,7,hp,5)
def keys(K,nm,c,n,s,k,w,seed):
    rg=np.random.default_rng(seed)
    for i in range(k):
        a=(i-(k-1)/2)*.20+rg.normal(0,.05); d=nz(-V(0,1,0)*np.cos(a)+s*np.sin(a)+n*rg.normal(.02,.05)); L=rg.uniform(.085,.125); o=c+n*(.006*(i%3-1)); q=np.cross(d,n); tube(K,f'{nm}a{i}','steel' if i%3 else 'brass',[o+d*.012+q*np.cos(t)*.011+d*np.sin(t)*.011 for t in np.linspace(0,2*np.pi,8,endpoint=False)],.0022,w,nl=6,nc=3,closed=True,hc=8); tube(K,f'{nm}b{i}','steel' if i%3 else 'brass',[o+d*.023,o+d*L],.0030,w,nl=2,nc=4,hc=10)
        for j,(t,h) in enumerate(((.98,.018),(.86,.013))): e=o+d*L*t; tube(K,f'{nm}c{i}{j}','steel' if i%3 else 'brass',[e,e+q*h],.0030,w,nl=2,nc=4,hc=6,flat=.6)
def shell(K,b,T):
    key=C+'shell_kagi5.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(4)]
    else:
        from scipy.ndimage import zoom
        lo=pose_body(grip=P_['grip'],lv=1,slim=P_['slim']); H=b['H']; F=Field((-.46,.38,-.38),(.30,1.92,.38),.0050); P=F.grid().astype(np.float32); X,Y,Z_=P[...,0],P[...,1],P[...,2]; d0=F.solid(lo['v'],lo['q'],2)
        def nzf(f,s,o=3): q=P[::3,::3,::3]; n=fbm(q.reshape(-1,3).astype(float),f,o,s).reshape(q.shape[:3]); return zoom(n,[a/c for a,c in zip(P.shape[:3],n.shape)],order=1).astype(np.float32)
        n1,n2=nzf(12,71),nzf(5,72,2); rd=1-np.abs(nzf(20,73,2)); a=np.arctan2(X,Z_-.01); r=np.hypot(X/.98,Z_-.022)
        # 雨帽子：低い山と、水を吸って前へ深く垂れたつば（顔の上半分を隠す）
        top=H(0,1.684,0)[1]; crown=np.maximum(r-(.131-.16*np.clip(Y-(top-.045),0,.2)),Y-(top+.036)-.010*np.cos(a*2)); br=.250+.030*np.cos(a)+.012*np.sin(a*5+n2); yb=top-.075-.30*np.maximum(0,r-.10)**1.15-.075*ss(.6,1.,np.cos(a))*ss(.10,.22,r)-.030*ss(0,1,-np.sin(a))*ss(.1,.2,r)+.010*np.sin(a*4+1); brim=np.maximum(np.abs(Y-yb)-.0115-.004*n1,r-br); crown=np.maximum(crown,yb-.004-Y); hat=smin(crown,brim,.022)-(.004*n1+.006*(rd-.6)); hat=np.maximum(hat,-np.maximum(r-(.119-.16*np.clip(Y-(top-.045),0,.2)),Y-(top+.020)))
        # 海の側：右の肩から腕、外套の右の裾を覆う岩のような塊
        side=ss(-.105,-.215,X); lump=d0-(.036+.038*side+(.35+.65*side)*(.018*n2+.010*n1+.010*(rd-.6))); lump=np.maximum(lump,-(d0-(.030+.004*n1))); lump=np.maximum(lump,X+.128+.035*n2+.02*n1+.10*np.maximum(0,Z_)); J=b['J']; ax=nz(J['foreR']-J['armR']); s=(P-J['armR'].astype(np.float32))@ax.astype(np.float32); LA=np.linalg.norm(J['foreR']-J['armR'])
        arm=np.maximum.reduce([lump,(1.300+.04*n1)-Y-np.where(X<-.215,9,0),s-(LA*.86+.02*n1),Y-1.545]); cv=np.concatenate([d['hv'] for d in K.p if d['name'].startswith('coat')]); m=(X<.02)&(Y<1.06); q=P[m]; D,I=cKDTree(cv).query(q,workers=3); ou=np.hypot(q[:,0],q[:,2])>np.hypot(cv[I,0],cv[I,2])-.003; dc=np.full(X.shape,.2,np.float32); dc[m]=np.where(ou,D,.06)
        skr=np.maximum.reduce([dc-(.020+.016*n2+.009*n1+.008*(rd-.6)),X+.050+.06*n2,Y-1.020-.02*n1,(.47+.08*n1+.05*rd)-Y+.35*np.maximum(0,X+.16)])
        cf=-(Z_-.015+.030*n1); L=[F.mesh(gaussian_filter(q,.6)) for q in(np.maximum(hat,cf+.0012),np.maximum(hat,-cf+.0012),arm,skr)]; np.savez(key,**{f'v{i}':x for i,(x,_) in enumerate(L)},**{f'q{i}':x for i,(_,x) in enumerate(L)})
    from player import skirt_side
    for i,(v,q) in enumerate(L):
        W=np.zeros((len(v),len(BONES))) if i<3 else skirt_side(v,False)
        if i<2: W[:,BONES.index('head')]=1
        if i==2: h=ss(-.165,-.215,v[:,0]); W[:,BONES.index('armR')]=h; W[:,BONES.index('chest')]=1-h
        organic(K,f'crust{i+1}','wool' if i<2 else 'crust',v,q,(850,760,1050,820)[i],W,angle=1.25); K.last()['part']=f'crust_{i+1}'
def on_shell(K,b):
    S={i:next(d for d in K.p if d['name']==f'crust{i}') for i in range(1,5)}; tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]]
    def tag(i,f):
        n=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[n:]]
    for i,nm,p,ex,n,sz,sd,big in((1,'cb1',V(-.16,1.72,.10),(.08,.06,.08),34,(.005,.021),111,.0185),(2,'cb2',V(-.10,1.78,-.10),(.09,.07,.09),32,(.005,.022),112,.0190),(3,'cb3',V(-.25,1.48,.02),(.11,.13,.12),78,(.006,.033),113,.0250),(4,'cb4',V(-.27,.80,.03),(.10,.16,.13),60,(.006,.028),114,.0235)): tag(i,lambda:colony(K,nm,[f'crust{i}'],at(i,p),ex,n,sz,seed=sd,big=big))
    rg=np.random.default_rng(26)
    for i,(c,p,o,l,k) in enumerate(((1,V(-.17,1.66,.16),(-.4,.1,1),.24,7),(2,V(-.16,1.70,-.14),(-.6,0,-.8),.30,6),(3,V(-.24,1.50,.10),(-.5,0,1),.42,7),(4,V(-.24,1.00,.05),(-1,0,.3),.30,5))):
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',[f'crust{c}'],at(c,p+np.cross(V(0,1,0),nz(o))*.040*rg.normal(0,.7)),l*rg.uniform(.45,1.),rg.uniform(.0040,.0100),seed=780+i*10+q,out=o,n=14,nl=5,twist=.6,stiff=c<3))
def kagitaba(K):
    """武器：鎖の先に大きな鍵束。原点は掴む環、−Y へ 1.05m。鎖は輪ごとの形"""
    hp={'hips':1.}; y=0.
    for i in range(15): c=TO+V(0,-.030-.050*i,0); a=np.linspace(0,2*np.pi,10,endpoint=False); s=V(1,0,0) if i%2 else V(0,0,1); tube(K,f'ka0_{i}','steel',[c+s*np.cos(t)*.017+V(0,1,0)*np.sin(t)*.033 for t in a],.0058,hp,nl=7,nc=4,closed=True,hc=9,disp=lambda s_,f,u:.0006*np.sin(f*3+s_*90))
    c=TO+V(0,-.855,0); tube(K,'ka1','steel',[c+V(1,0,0)*np.cos(t)*.075+V(0,1,0)*np.sin(t)*.075 for t in np.linspace(0,2*np.pi,18,endpoint=False)],.0080,hp,nl=14,nc=5,closed=True,hc=12); rg=np.random.default_rng(15)
    for i in range(13): # 十三の鍵。一本だけ錆び切って折れている
        t=-np.pi/2+(i-6)*.30; o=c+V(np.cos(t)*.075,np.sin(t)*.075,.010*(i%3-1)); d=nz(V(np.cos(t)*.75,np.sin(t)-.55,.12*(i%3-1))); L=(.20,.17,.23,.19)[i%4]*(.45 if i==4 else 1); q=nz(np.cross(d,V(0,0,1))); m='brass' if i%5==2 else 'steel'; tube(K,f'ka2_{i}',m,[o+d*.020+q*np.cos(x)*.019+d*np.sin(x)*.019 for x in np.linspace(0,2*np.pi,8,endpoint=False)],.0042,hp,nl=6,nc=3,closed=True,hc=8); tube(K,f'ka3_{i}',m,[o+d*.038,o+d*L*.6,o+d*L],.0062,hp,nl=2,nc=4,hc=10)
        if i!=4: [tube(K,f'ka4_{i}{j}',m,[o+d*L*f_,o+d*L*f_+q*h],.0060,hp,nl=2,nc=4,hc=6,flat=.6) for j,(f_,h) in enumerate(((.97,.036),(.84,.026)))]
def hi(K):
    """手提げの灯：鉄の籠と油皿。原点は提げ環、−Y へ。火そのものは光の側で出す"""
    hp={'hips':1.}; c=TO+V(0,-.40,0); q=np.linspace(0,2*np.pi,12,endpoint=False); tube(K,'hi0','steel',[TO+V(np.cos(t)*.030,-.030+np.sin(t)*.030,0) for t in q],.0050,hp,nl=8,nc=4,closed=True,hc=8)
    lathe(K,'hi1','steel',c+V(0,.255,0),lambda v:.105*(1-v)**.8+.010,lambda v:.080*v,12,3,rims=('v0',),roll=dict(v0=.003),t=.003,disp=lambda u,v,S,T_,X:.0012*fbm(X,40,3,3)); lathe(K,'hi2','steel',c,lambda v:.045+.050*v,lambda v:.036*v,12,2,rims=('v0','v1'),roll=dict(v0=.003,v1=.003),t=.004,disp=lambda u,v,S,T_,X:.0012*fbm(X,40,3,4)); lathe(K,'hi3','dark',c+V(0,.020,0),lambda v:.080*np.maximum(1-v,.02),lambda v:0*v,10,2,rims=())
    for i in range(6): a=i/6*2*np.pi; tube(K,f'hi4_{i}','steel',[c+V(np.sin(a)*r,y,np.cos(a)*r) for r,y in((.092,.030),(.104,.140),(.100,.260))],.0050,hp,nl=3,nc=4,hc=8)
    lathe(K,'hi5','steel',c+V(0,.140,0),lambda v:.106+0*v,lambda v:.012*(v-.5),14,2,rims=('v0','v1'),t=.003,roll=dict(v0=.001,v1=.001)); tube(K,'hi6','rope',[c+V(.012,.024,0),c+V(.004,.050,.003),c+V(0,.072,0)],.0065,hp,nl=3,nc=4,hc=10); tube(K,'hi7','steel',[c+V(0,.330,0),TO+V(0,-.058,0)],.0060,hp,nl=2,nc=4,hc=8)
DN=dict(face=3.2,eyeball=2.6,hand=1.05,hair=.6,hose=.16,jack=.20,coat=.16,collar=.24,capelet=.18,belt=.3,bk=.6,ringk=.6,key=.6,crust=.17,cb=.32,kb=.20,boot=.30,shaft=.30,sole=.12,colr=.30,lace=.35,ka=.30,hi=.35)
def make():
    b=frail(pose_body(grip=P_['grip'],lv=2,slim=P_['slim']),1.2); K=Kit(b['J']); T=tubes(b); K.var='ax'; head(K,b,3700); limbs(K,b,T,(.84,.84),-1); print('体',flush=True); hose(K,b,T); boots(K,b,T); coat(K,b,T); print('布',flush=True); belt(K,b,T); rg=np.random.default_rng(5); H=b['H']
    for i in range(30): a=rg.uniform(1.15,3.08)*(1 if i%2 else -1); e0=rg.uniform(10,50)*D2; p=C0+V(np.sin(a)*np.cos(e0),np.sin(e0),np.cos(a)*np.cos(e0))*.125; weed(K,f'hair{i}',['face'],p,rg.uniform(.07,.15),rg.uniform(.007,.013),seed=1200+i,out=(np.sin(a),.12,np.cos(a)),n=14,nl=5,twist=.18,mat='hair',stiff=True)
    comb(K); CFG['inner']={'crust3':(b['J']['armR'].tolist(),b['J']['foreR'].tolist())}; K.var='x'; shell(K,b,T); print('殻',flush=True); on_shell(K,b); tool(K,'kagitaba',lambda:kagitaba(K)); tool(K,'hi',lambda:hi(K)); K.var=None; K.cfg=CFG
    for d in K.p: k=max((k for k in DN if d['name'].startswith(k)),key=len,default=None); d['dens']=DN[k] if k else d['dens']*.3
    return K
