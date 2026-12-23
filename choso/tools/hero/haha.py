"""忘れ村の井戸の女（母）。前半は、髪と肩掛けが塩で一枚の幕になって顔を塞ぎ、背に子を負ぶって見える。幕が落ちて顔が、背の殻が割れて空のおぶい紐だけが残る。
部品：crust_1 顔の幕（右から上）／crust_2 顔の幕（左から下）／crust_3・crust_4 背の殻（左右）"""
import os; os.environ.setdefault("CHOSO_WHO","haha")
import mura; from mura import *
from scipy.ndimage import gaussian_filter1d
if WHO=='haha': CFG.update(salt=0.,saltk=.55,water=.42,wet=.9,wool=f3(.070,.062,.052),woolf=f3(.155,.142,.122),linen=f3(.036,.045,.058),linenf=f3(.085,.098,.112),quilt=f3(.150,.128,.098),stubble=0.,pale=.7,worry=.8,scalp=1,pack=1,aomin=dict(hem=.45,shawl=.30,jack=.20,seat=.35))
TEX=1408; PACK=True; VAR=None
def narrow(b):
    b['warp']=lambda v,G:_narrow(v,G,b['J']); b['v']=b['warp'](b['v'],merge_w(b['W'],b['names'])); return b
def _narrow(v,G,J):
    v=v.copy()
    for n in 'LR':
        a,c=J['arm'+n],J['fore'+n]; ax=nz(c-a); w=G[:,BONES.index('arm'+n)]+.6*G[:,BONES.index('clav'+n)]; k=w>.02; p=v[k]-a; r=p-np.outer(p@ax,ax); v[k]-=r*(w[k]*.34)[:,None]
        m=G[:,BONES.index('clav'+n)]*ss(.07,.16,np.abs(v[:,0])); v[:,1]-=m*.016 # なで肩
    X=np.abs(v[:,0]); tz=(G[:,BONES.index('chest')]+G[:,BONES.index('clavL')]+G[:,BONES.index('clavR')]+.6*G[:,BONES.index('neck')])*ss(.045,.075,X)*ss(.19,.13,X)*ss(1.455,1.50,v[:,1]); v[:,1]-=tz*.020 # 首すじの盛り上がりを落とし、首を長く見せる
    nk=G[:,BONES.index('neck')]*ss(1.47,1.51,v[:,1])*ss(1.60,1.57,v[:,1]); v[:,0]*=1-.13*nk; v[:,2]=-.004+(v[:,2]+.004)*(1-.08*nk)
    ch=G[:,[BONES.index(x) for x in('chest','spine')]].sum(1)*ss(1.12,1.26,v[:,1])*ss(1.52,1.44,v[:,1]); v[:,0]*=1-.045*ch; v[:,2]=-.006+(v[:,2]+.006)*(1-.14*ch*(v[:,2]>0)); return v
def onto(K,names,pts,off,it=1):
    """点の列を、着ている物の面の上へ落として均す"""
    V_=[];N=[]
    for d in K.p:
        if d['name'] in names: V_.append(d['hv']); N.append(normals(d['hv'],d['hq']))
    V_=np.concatenate(V_); N=np.concatenate(N); tr=cKDTree(V_); p=np.array(pts,float)
    for _ in range(3):
        i=tr.query(p,k=8)[1]; n=nz(N[i].mean(1)); p=V_[i].mean(1)+n*off
        for _ in range(it): p[1:-1]=.5*p[1:-1]+.25*(p[2:]+p[:-2]); n[1:-1]=.5*n[1:-1]+.25*(n[2:]+n[:-2])
    return p,nz(n)
def robe(K,b,T,sl=(.60,.60),y1=.085,tag='ha7'):
    G=merge_w(b['W'],b['names']); B=BONES.index; vb,qb=b['v'],b['q']; sv=smooth(vb,qb,64); nr=nz(smooth(normals(sv,qb),qb,8)); tt,tf=T['tor'].at(sv); X,Y,Z_=sv.T; arm=G[:,[B('armL'),B('foreL'),B('armR'),B('foreR')]].sum(1); aR=G[:,B('armR')]+G[:,B('foreR')]; aL=G[:,B('armL')]+G[:,B('foreL')]; tR,fR=T['armR'].at(sv); tL,fL=T['armL'].at(sv)
    vn=.003+.066*ss(1.340,1.50,Y)**1.15; fc=np.minimum(Y-.985,1.530-.10*np.exp(-(np.hypot(X,Z_+.01)/.02)**2)-Y); fc=np.where((Z_>.0)&(Y>1.32),np.minimum(fc,(np.abs(X-.003)-vn)*.9),fc); fc=np.where(aL>.45,np.minimum(fc,(sl[0]-tL)*T['armL'].L),fc); fc=np.where(aR>.45,np.minimum(fc,(sl[1]-tR)*T['armR'].L),fc); fc=np.where((G[:,B('head')]>.35)|(G[:,B('handL')]+G[:,B('handR')]>.25),-.01,fc)
    onA=aR+aL>.4; ta=tR*(aR>.3)+tL*(aL>.3); fa=np.where(aR>.3,fR,fL); lap=(X-(.003-.090*ss(1.34,1.05,Y)))*(Z_>0)+(Z_<=0)*-.1
    drop=.014*ss(.18,.55,ta)*np.clip(-np.cos(fa),0,1)*onA # 濡れて下へ垂れた袖
    th=.0085+drop+.020*g(Y-1.150,.055)*(1-onA)+.0040*(1-np.abs(fbm(sv*V(1,.7,1),11,3,18)))+.0018*fbm(sv,28,3,3)+.0040*ss(-.002,.003,lap)*(Y<1.36)*(Z_>0)+.0055*g(sl[0]-.02-ta,.030)*onA+.0032*np.sin(np.where(onA,ta*70+2*noise(sv,12,2),Y*54+3*noise(sv,9,4)))*np.where(onA,.5,g(Y-1.14,.07)); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); ca=ss(1.45,1.34,x[:,1])*ss(.27,.18,np.abs(x[:,0]))*.95
    for n in 'LR': m_=GG[:,B('arm'+n)]*ca; GG[:,B('chest')]+=m_; GG[:,B('arm'+n)]-=m_
    organic(K,'jack','linen',x,qq,1720,GG,angle=1.25,dens=1.)
    # 襟
    vf=lambda y:.003+.066*ss(1.340,1.50,y)**1.15; pt=[]; fg=np.linspace(0,np.pi,181)
    for a in np.linspace(-1,1,34):
        s=1 if a>0 else -1; w=abs(a)
        if w>.40: yy=1.500-.168*(w-.40)/.60; q=T['tor'].P(np.full(181,ty(yy)),fg*s,.0170); pt.append(q[np.abs(q[:91,0]-(.003+s*(vf(yy)+.005))).argmin()])
        else: yy=1.500+.020*np.cos(w/.40*np.pi/2); q=T['tor'].P(np.full(181,ty(1.500)),fg*s,.0170); k0=np.abs(q[:91,0]-s*(vf(1.5)+.005)-.003).argmin(); pt.append(T['tor'].P(ty(yy),s*(fg[k0]+(np.pi-fg[k0])*(1-w/.40)),.0190))
    pt=smooth_path(np.array(pt),3); strap(K,'collar',pt,nz(pt-V(0,1.36,-.02)),.036,lambda P:mura._near(b,P),mat='quilt',t=.0045,nv=22,nu=2,edge=.0014)
    # 裾：足首まで。濡れて脚に貼りつき、前で重なる
    w_=lambda P:skirt_w2_long(P); hem=lambda u:.012*np.sin(u*13+.4)+.010*np.sin(u*41+2)+.008*np.sin(u*97); S_,u,v=skirt_grid(T['tor'],1.030,y1,.0165,.050,0,0,113,64,hem,waves=7,amp=.009,seed=3); S_[:,-1]=S_[:,0]; pin=np.zeros(S_.shape[:2]); pin[0]=1; pin[1]=.8
    S_=drape(S_,[],pin,bend=1.0,gap=.0100,fin=(.75,6),tag='ha1') if 0 else drape(S_,cols(K,b,('_',),True,(0,2)),pin,bend=1.0,gap=.0130,closed=True,tag=tag); sheet(K,'hem0','linen',None,27,15,w_,G=S_,closed=True,rims=('v1',),roll=dict(v1=.0022),t=.0030,lip=.010,disp=lambda u,v,S,T_,X:.0011*fbm(X,45,3,50)+.0052*(ss(.030,.032,u+.05*v+.004*np.sin(v*19))-ss(.032,.16,u+.05*v))-.0024*g(u+.05*v+.004*np.sin(v*19)-.0305,.0016))
    ring(K,'obi',T['tor'],ty(1.050),ty(1.118),lambda u,v,t,f:.0205+.0025*np.sin(v*9+2*np.sin(f))+.0016*np.sin(f*5),lambda P:np.tile(np.eye(len(BONES))[0]*.6+np.eye(len(BONES))[1]*.4,(len(P),1)),17,3,mat='quilt',rims=('v0','v1'),roll=dict(v0=.0018,v1=.0018),t=.003,lip=.010,disp=lambda u,v,S,T_,X:.0010*fbm(X*V(1,3,1),40,3,4))
def skirt_w2_long(P): # 裾まで脚に付いて動く
    W=skirt_w(P,1.03,.90,(.56,.16,.80),.050); return W
def sling(K,b,T):
    """空のおぶい紐：胸で交差し、背で輪になって、誰も入っていない重さのまま垂れる"""
    ch={'chest':1.}; tt=T['tor']; nm=('jack','obi','shawl')
    for s in(1,-1):
        P=[tt.P(ty(1.10),-s*150*D2,.03),tt.P(ty(1.20),s*178*D2,.03),tt.P(ty(1.36),s*160*D2,.03),V(s*.080,1.540,-.055),V(s*.088,1.555,.005),V(s*.078,1.520,.060),tt.P(ty(1.40),s*24*D2,.03),tt.P(ty(1.28),-s*6*D2,.03),tt.P(ty(1.16),-s*44*D2,.03),tt.P(ty(1.10),-s*82*D2,.03),tt.P(ty(1.095),-s*118*D2,.03)]
        from scipy.interpolate import CubicSpline; q=CubicSpline(np.arange(len(P)),np.array(P))(np.linspace(0,len(P)-1,48)); p,n=onto(K,nm,q,.0075+.0036*(s>0),1); strap(K,f'sl{s}',p,n,.046,lambda X:mura._near(b,X),mat='quilt',t=.0030,nv=24,nu=2,edge=.0012)
    # 背の輪：腰の左右から、尻の後ろへたるむ幅広の帯
    def P2(u,v): a=(u-.5)*2*88*D2; y=1.150-.115*np.cos(a)**2-.150*v*(.55+.45*np.cos(a)); r=1+.0*a; q=tt.P(ty(np.clip(1.14-.05*v,1.0,1.2)),np.pi+a,.024); out=nz(q*V(1,0,1)); return V(0,1,0)*y[...,None]+q*V(1,0,1)+out*(.055*np.cos(a)**2*(.35+.9*v-.75*v*v)+.006*np.sin(u*23+v*3)*np.cos(a))[...,None]
    e=1e-2; h_=np.array(.5); fl=np.dot(np.cross(P2(h_+e,h_)-P2(h_-e,h_),P2(h_,h_+e)-P2(h_,h_-e)),V(0,0,-1))<0; sheet(K,'seat','quilt',P2,13,5,{'hips':.55,'spine':.45},rims=('v0','v1'),flip=fl,roll=dict(v0=.0022,v1=.0022),t=.0032,lip=.012,disp=lambda u,v,S,T_,X:.0016*fbm(X,30,3,4)+.0012*np.sin(v*30+4*np.sin(u*6)))
    for s in(1,-1): p,n=onto(K,nm,[tt.P(ty(1.085),s*(172-6*i)*D2,.03) for i in range(3)],.012); 
    q=tt.P(ty(1.070),.42,.040); o=nz(q*V(1,0,1)); sd=np.cross(V(0,1,0),o) # 結び目と、垂れた端
    tube(K,'knot','quilt',[q+sd*np.cos(x)*.020+V(0,1,0)*np.sin(x)*.013+o*(.004+.006*np.sin(2*x)) for x in np.linspace(0,2*np.pi,10,endpoint=False)],.0095,{'hips':1.},nl=8,nc=5,closed=True,hc=14)
    for i,(d,l) in enumerate(((.018,.30),(-.014,.24))): p=np.array([q+sd*d*(1+t)+o*(.004-.010*t)-V(0,l*t,0) for t in np.linspace(0,1,8)]); strap(K,f'tail{i}',p,np.tile(o,(8,1)),.034,lambda X:skirt_w2_long(X),mat='quilt',t=.0026,nv=6,nu=2,edge=.0012)
def hair(K,b):
    rg=np.random.default_rng(31); H=b['H']; top=H(0,1.684,.02); c=H(0,1.590,.005)
    def lock(i,a,e0,l,w,st=True): p=c+V(np.sin(a)*np.cos(e0)*.085,np.sin(e0)*.115,np.cos(a)*np.cos(e0)*.105); weed(K,f'hair{i}',['face','jack'] if not st else ['face'],p,l,w,seed=500+i,out=(np.sin(a),.25,np.cos(a)),n=24 if l>.25 else 16,nl=8 if l>.25 else 5,twist=.16,mat='hair',stiff=st)
    n=0
    for z in np.linspace(.084,-.066,22): # 真ん中の分け目から、左右へ流れて頭を覆う房
        for s in(1,-1): y=1.684-3.2*max(0,z-.045)**1.6*6-1.2*max(0,-.02-z)**1.5; p=H(s*.004,y+.004,z); weed(K,f'hair{n}',['face'],p,rg.uniform(.17,.27),rg.uniform(.013,.021),seed=500+n,out=(s*1.5,.25,(z-.035)*2.0),n=18,nl=5,twist=.12,mat='hair',stiff=True); n+=1
    for a in np.linspace(.95,np.pi,11): # 肩と背へ落ちる長い束
        for s in(1,-1): lock(n,s*(a+rg.normal(0,.07)),rg.uniform(28,58)*D2,rg.uniform(.30,.50),rg.uniform(.014,.026),False); n+=1
    for i in range(12): s=1 if i%2 else -1; z=rg.uniform(.085,.105); p=H(s*rg.uniform(.01,.05),1.655,z); weed(K,f'hair{n}',['face'],p,rg.uniform(.08,.20),rg.uniform(.0035,.0075),seed=500+n,out=(s*.7,.2,.8),n=18,nl=6,twist=.2,mat='hair',stiff=True); n+=1 # 額と頬へ貼りついた細い束
def clear_eye(K,b,r=.0135):
    """ひびの奥の左目に掛かる髪だけを外す"""
    e=b['H'](.0325,1.572,.125); n0=len(K.p); K.p[:]=[d for d in K.p if not (d['name'].startswith('hair') and ((np.hypot(d['hv'][:,0]-e[0],d['hv'][:,1]-e[1])<r)&(d['hv'][:,2]>.05)).any())]; print('目に掛かる房を外した',n0-len(K.p))
def shawl(K,b,T):
    G=merge_w(b['W'],b['names']); vb,qb=b['v'],b['q']; sv=smooth(vb,qb,60); nr=nz(smooth(normals(sv,qb),qb,16)); X,Y,Z_=sv.T; f=np.arctan2(X,Z_+.01); fc=np.minimum(Y-(1.345+.030*np.sin(f*3+1)+.012*np.sin(f*11)-.050*ss(-.02,-.10,Z_)),1.548-Y); fc=np.minimum(fc,np.hypot(X,(Z_+.012)*.9)-.082); fc=np.where(Z_>0,np.minimum(fc,np.abs(X)-.030-.10*ss(1.46,1.34,Y)),fc); fc=np.minimum(fc,.272-np.abs(X)); fc=np.where(G[:,BONES.index('head')]>.3,-.01,fc); th=.0165+.005*(1-np.abs(fbm(sv*V(1,.6,1),12,3,28)))+.002*fbm(sv,30,2,3); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); organic(K,'shawl','wool',x,qq,760,GG,angle=1.25)
def shell(K,b,T):
    """顔の幕（髪の筋が固まった二片）と、背の殻（子の形に見える塩の塊、左右二片。中は空洞）"""
    key=C+'shell_haha7.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(5)]
    else:
        from scipy.ndimage import zoom
        lo=pose_body(grip=P_['grip'],lv=1,slim=P_['slim']); L=[]; H=b['H']
        def fld(a,c,h): F=Field(a,c,h); P=F.grid().astype(np.float32); return F,P,P[...,0],P[...,1],P[...,2],F.solid(lo['v'],lo['q'],2)
        def nzf(P,f,s,o=3,st=(1,1,1)): q=P[::3,::3,::3]; n=fbm((q*np.array(st,np.float32)).reshape(-1,3).astype(float),f,o,s).reshape(q.shape[:3]); return zoom(n,[a/c for a,c in zip(P.shape[:3],n.shape)],order=1).astype(np.float32)
        ell=lambda X,Y,Z_,c,r:(np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z_-c[2])/r[2])**2)-1)*min(r)
        # 顔の幕
        F,P,X,Y,Z_,d0=fld((-.20,1.24,-.10),(.20,1.90,.27),.0034); n1=nzf(P,13,41); st=1-np.abs(nzf(P,30,42,2,(1,.10,.8))); n3=nzf(P,7,43,2); hc=H(0,1.60,.03); out=d0-(.017+.010*n1+.0120*(st-.6)); out=smin(out,ell(X,Y,Z_,H(0,1.56,.085),(.080,.150,.052))-.010*(st-.6)+.012*n1,.050); out=smin(out,ell(X,Y,Z_,V(.012,1.43,.105),(.088,.130,.040))-.012*(st-.6)+.012*n3,.045)
        ic=zoom(np.repeat(fbm((P[::3,:1,::3]*np.array([42,0,42],np.float32)).reshape(-1,3).astype(float),1.,3,44).reshape(P[::3,:1,::3].shape[:3]),2,1),[P.shape[0]/len(P[::3]),P.shape[1]/2,P.shape[2]/P[:,:,::3].shape[2]],order=1).astype(np.float32)
        sh=smax(out,-(d0-.0085-.018*ss(1.54,1.46,Y)),.004); sh=np.maximum(sh,1.345+.070*ic+.22*np.clip(np.abs(X)-.055,0,1)-Y); sh=np.maximum(sh,.030+.10*np.clip(1.62-Y,0,.3)-.030*n1-Z_+.0*X); pt=H(0,1.684,.02); sh=np.maximum(sh,-(np.hypot((X-pt[0])*.55,(Y-pt[1])*1.)-.012-.010*n1-.55*np.maximum(0,Z_-.03)*0)) if 0 else np.maximum(sh,(pt[2]-.012+.75*np.abs(X-pt[0])**1.15+.012*n1)-Z_); cut=X+.020+.35*(Y-1.60)+.045*n3+.012*n1
        e_=[H(.058,1.655,0),H(.040,1.600,0),H(.0325,1.5735,0),H(.036,1.545,0),H(.052,1.490,0)]; q_=np.array([p[:2] for p in e_]); D=np.full(X.shape,9.,np.float32); wd=np.array([.0008,.0032,.0076,.0040,.0006])
        for a,c,wa,wc in zip(q_[:-1],q_[1:],wd[:-1],wd[1:]): e=c-a; t_=np.clip(((X-a[0])*e[0]+(Y-a[1])*e[1])/(e@e),0,1); D=np.minimum(D,np.hypot(X-a[0]-t_*e[0],Y-a[1]-t_*e[1])-(wa+(wc-wa)*t_))
        D=np.where(Z_>.03,D+.0016*n1,9); cut=np.maximum(cut,-(D+.004)) if 0 else cut
        for s in(1,-1): L.append(F.mesh(gaussian_filter(np.maximum(np.maximum(sh,s*cut+.0011),-D),.5)))
        plug=F.mesh(gaussian_filter(np.maximum(sh+.0004,D+.0005),.4))
        # 背の殻：頭と丸めた背、腰へ回した脚。近くで見れば、ただの塩の塊
        F,P,X,Y,Z_,d0=fld((-.30,.86,-.42),(.30,1.66,.07),.0040); n1=nzf(P,12,51); n2=nzf(P,6,52,2); rd=1-np.abs(nzf(P,20,53,2)); out=ell(X,Y,Z_,(-.008,1.285,-.150),(.118,.165,.092)); out=smin(out,ell(X,Y,Z_,(-.015,1.185,-.175),(.110,.085,.090)),.035)
        for s in(1,-1): # 腿を母の腰の脇へ回し、短い脚が垂れる
            out=smin(out,ell(X,Y,Z_,(s*.132,1.146,-.105),(.072,.046,.092)),.050); out=smin(out,ell(X,Y,Z_,(s*.188,1.050,-.045+.012*s),(.038,.112-.012*s,.043)),.034)
        out=out-(.006*n1+.009*n2+.008*(rd-.6)); hd=ell(X,Y,Z_,(.086,1.497,-.142),(.070,.079,.074))-.0045*n1-.004*(rd-.6); out=smin(out,ell(X,Y,Z_,(.045,1.428,-.148),(.046,.050,.046)),.020); out=smin(out,hd,.012) # 母の左の肩へ横に傾いで乗る、小さな頭
        out=smin(out,d0-(.026-.06*np.abs(Y-1.27)+.008*n1),.022); sh=np.maximum(out,-(out+.016+.004*n1)); sh=np.maximum(sh,-(d0-.030)); sd_=np.abs(X)>.125; sh=np.maximum(sh,np.where(sd_|(Y>1.40),-9,Z_+.055+.04*n2)); sh=np.maximum(sh,np.where(sd_,-9,(1.085+.030*n1+.03*rd)-Y)); sh=np.minimum(sh,np.maximum(hd,-(d0-.012))); cut=X-.012+.055*n2+.020*n1+.35*np.maximum(0,Y-1.38)*-1.
        for s in(-1,1): L.append(F.mesh(gaussian_filter(np.maximum(sh,s*cut+.0012),.6)))
        L.append(plug); np.savez(key,**{f'v{i}':a for i,(a,_) in enumerate(L)},**{f'q{i}':a for i,(_,a) in enumerate(L)})
    for i,(v,q) in enumerate(L): W=np.zeros((len(v),len(BONES))); lg=ss(1.17,1.06,v[:,1]) if i in(2,3) else 0*v[:,1]; W[:,BONES.index('hips')]=lg; W[:,BONES.index('head' if i in(0,1,4) else 'chest')]=1-lg; organic(K,f'crust{i+1}','crust',v,q,(980,880,1150,1100,120)[i],W,angle=1.25); K.last()['part']='hibi' if i==4 else f'crust_{i+1}'
def on_shell(K,b):
    S={i:next(d for d in K.p if d['name']==f'crust{i}') for i in range(1,5)}; tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]]
    def tag(i,f):
        n=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[n:]]
    col=lambda i,nm,p,ex,n,sz,sd,big: tag(i,lambda:colony(K,nm,[f'crust{i}'],at(i,p),ex,n,sz,seed=sd,big=big)); H=b['H']
    col(1,'cb1',H(-.05,1.60,.20),(.055,.060,.06),26,(.0040,.0150),71,.0120); col(2,'cb2',V(.05,1.42,.22),(.06,.07,.06),30,(.0040,.0170),72,.0130); col(3,'cb3',V(-.08,1.22,-.33),(.08,.08,.09),40,(.0050,.0240),73,.0180); col(4,'cb4',V(.10,1.30,-.30),(.07,.07,.09),26,(.0050,.0220),74,.0170)
    rg=np.random.default_rng(6)
    for i,(c,p,o,l,k) in enumerate(((1,H(.0,1.665,.15),(-.2,.2,1),.30,6),(2,H(.045,1.63,.15),(.4,.1,1),.28,5),(3,V(-.05,1.40,-.33),(0,0,-1),.24,5),(4,V(.10,1.40,-.30),(.4,0,-1),.24,4))):
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',[f'crust{c}'],at(c,p+np.cross(V(0,1,0),nz(o))*.030*rg.normal(0,.7)),l*rg.uniform(.5,1.),rg.uniform(.0035,.0080),seed=700+i*10+q,out=o,n=14,nl=5,twist=.6,mat='hair' if c<3 and q%2 else 'weed',stiff=True))
def oke(K):
    """釣瓶の桶：綱の結び目が原点、桶は −Y へ垂れる。鉄の輪二本、底と片側に塩の塊"""
    c=TO+V(0,-.43,0); hp={'hips':1.}; rr=lambda v:.112+.026*v; yy=lambda v:.245*v; st=lambda u,v,S,T_,X:-.0032*np.exp(-((np.abs(np.mod(u*15,1)-.5)-.5)/.055)**2)+.0010*fbm(X*V(1,.2,1),60,3,3)
    lathe(K,'oke0','wood',c,rr,yy,16,4,rims=('v0','v1'),roll=dict(v0=.004,v1=.005),t=.013,lip=.020,disp=st); lathe(K,'oke1','wood',c+V(0,.018,0),lambda v:.108*np.maximum(1-v,.02),lambda v:0*v,14,2,rims=(),disp=lambda u,v,S,T_,X:.0008*fbm(X*V(1,1,.2),60,3,4))
    for i,v in enumerate((.17,.80)): lathe(K,f'oke2{i}','steel',c,lambda q,v=v:rr(v)+.0035+.0016*np.sin(np.pi*q)+0*q,lambda q,v=v:yy(v)+.024*(q-.5),16,2,rims=('v0','v1'),roll=dict(v0=.0012,v1=.0012),t=.002,lip=.006,disp=lambda u,q,S,T_,X:.0007*fbm(X,70,3,5))
    for s in(1,-1): tube(K,f'oke3{s}','steel',[c+V(s*.140,.150,0),c+V(s*.143,.215,0),c+V(s*.139,.262,0)],.0085,hp,nl=3,nc=4,hc=10,flat=.5)
    f=np.linspace(-1,1,13); tube(K,'oke4','steel',[c+V(.137*np.sin(x*np.pi/2),.255+.150*np.cos(x*np.pi/2)**.8,0) for x in f],.0058,hp,nl=10,nc=4,hc=10); strand_rope(K,'oke5',[c+V(.018*np.cos(x),.405+.020*np.sin(x),.010*np.sin(2*x)) for x in np.linspace(0,2*np.pi,12,endpoint=False)],.0085,hp,nl=8,closed=True); strand_rope(K,'oke6',[c+V(0,.405,0),c+V(.003,.420,.004),TO],.0088,hp,nl=3)
    F=Field((-.17,-.09,-.17),(.17,.20,.17),.0042); P=F.grid(); q=lambda a,r:(np.sqrt((((P-np.array(a))/np.array(r))**2).sum(-1))-1)*min(r); n=fbm(P[::2,::2,::2].reshape(-1,3),16,3,8).reshape(P[::2,::2,::2].shape[:3]); from scipy.ndimage import zoom; n=zoom(n,[a/b for a,b in zip(P.shape[:3],n.shape)],order=1); d=smin(q((.01,-.018,.0),(.112,.048,.108)),q((.085,.045,.060),(.060,.090,.055)),.03)-.011*n-.006*(1-np.abs(np.roll(n,3,0))); v,qq=F.mesh(gaussian_filter(d,.8)); organic(K,'oke7','crust',v+c,qq,420,np.tile(np.eye(len(BONES))[0],(len(v),1)),angle=1.25); colony(K,'oke8',['oke7'],c+V(.10,.02,.09),(.07,.08,.07),26,(.005,.020),seed=91,big=.0140)
DENS=dict(oke=.30,face=3.2,eyeball=2.6,hand=1.05,foot=.40,armskin=.45,hair=.85,crust=.17,cb=.32,kb=.20,jack=.20,hem=.15,shawl=.18,collar=.24,obi=.20,sl=.24,seat=.20,tail=.20,knot=.24)
def make():
    b=pose_body(grip=P_['grip'],lv=2,slim=P_['slim']); b=narrow(b); K=Kit(b['J']); T=tubes(b); K.var='ax'; head(K,b); limbs(K,b,T,(.60,.60),.155); print('体',flush=True); robe(K,b,T); shawl(K,b,T); print('布',flush=True); sling(K,b,T); hair(K,b); clear_eye(K,b); K.var='x'; shell(K,b,T); print('殻',flush=True); on_shell(K,b); tool(K,'oke',lambda:oke(K)); K.var=None; K.cfg=CFG
    for d in K.p: k=max((k for k in DENS if d['name'].startswith(k)),key=len,default=None); d['dens']=DENS[k] if k else d['dens']*.3
    return K
