"""板金の組み立て。主人公と司教が、寸法と意匠を変えて使う。"""
from geo import *
R2=D2
def tubes(b):
    v,q,W,nm=b['v'],b['q'],b['W'],b['names']; J=b['J']; K_=b['K']; T={}
    G=merge_w(W,nm); dom=G.argmax(1); inb=lambda ns:np.isin(dom,[BONES.index(n) for n in ns])
    def msh(ns): k=inb(ns); return v,q[k[q].all(1)]
    for s,n in((1,'L'),(-1,'R')):
        vv,qq=msh(['clav'+n,'arm'+n,'fore'+n,'chest','neck','hand'+n]); T['arm'+n]=Tube([V(s*.05,1.470,-.012),J['arm'+n],J['fore'+n],K_['wrist'+n]],(0,1,0),(0,0,1),vv,qq,maxr=.15,smooth=(1.6,2.5))
        vv,qq=msh(['hips','thigh'+n,'shin'+n,'foot'+n]); T['leg'+n]=Tube([J['thigh'+n]+V(0,.05,0),J['shin'+n],J['foot'+n]],(0,0,1),(s,0,0),vv,qq,maxr=.17,smooth=(1.6,2.5))
        vv,qq=msh(['shin'+n,'foot'+n,'toe'+n]); T['foot'+n]=Tube([V(s*.120,.040,-.085),V(s*.124,.045,-.02),V(s*.134,.036,.10),V(s*.142,.022,.20)],(0,1,0),(s,0,0),vv,qq,maxr=.12,hull=True,nt=60,smooth=(1.5,2.5))
    k=inb(['hips','spine','chest','clavL','clavR','thighL','thighR'])|(inb(['armL','armR'])&(np.abs(v[:,0])<.205)&(v[:,1]>1.26)); vv,qq=v,q[k[q].all(1)]; T['tor']=Tube([V(0,.78,.0),V(0,1.0,.0),V(0,1.16,.002),V(0,1.32,-.008),V(0,1.54,-.02)],(0,0,1),(1,0,0),vv,qq,maxr=.30,smooth=(1.8,2.5))
    return T
Y0,Y1=.78,1.54
ty=lambda y:(np.asarray(y,float)-Y0)/(Y1-Y0)
def f_(a): return a if callable(a) else (lambda x,a=a:np.full_like(np.asarray(x,float),a))
def plate(K,name,T,f0,f1,t0,t1,off,w,nu,nv,mat='steel',**k):
    """管 T の上の板。f0,f1（度, v の関数可）、t0,t1（u の関数可）、off(u,v,t,f) か数"""
    F0,F1,T0,T1=map(f_,(f0,f1,t0,t1)); of=off if callable(off) else (lambda u,v,t,f:np.full_like(u,off))
    def P(u,v): t=T0(u)*(1-v)+T1(u)*v; f=(F0(v)*(1-u)+F1(v)*u)*D2; return T.P(t,f,of(u,v,t,f))
    return sheet(K,name,mat,P,nu,nv,w,flip=T.sg<0,**k)
def ring(K,name,T,t0,t1,off,w,nu,nv,mat='steel',**k):
    T0,T1=map(f_,(t0,t1)); of=off if callable(off) else (lambda u,v,t,f:np.full_like(u,off))
    def P(u,v): u=np.asarray(u)%1.; t=T0(u)*(1-v)+T1(u)*v; f=(u*360-180)*D2; return T.P(t,f,of(u,v,t,f))
    return sheet(K,name,mat,P,nu,nv,w,closed=True,flip=T.sg<0,**k)
g=lambda x,s:np.exp(-(x/s)**2)
def dents(seed,a=.0006,f=14,etch=None,seedn=6,fold=0):
    """叩き跡・へこみ・縁に沿う彫り線"""
    rg=np.random.default_rng(seed); D=rg.uniform([0.05,0.05,.006,.0004],[.95,.95,.018,.0016],(seedn,4))
    def d(u,v,S,T_,X):
        h=a*fbm(X,f,2,seed)+a*.22*noise(X,75,seed+9)
        for x,y,r,k in D: h=h-k*np.exp(-(((u-x)*S.max())**2+((v-y)*T_.max())**2)/r**2)
        for e in(etch or ()): # 縁からの距離(m)に溝
            ed=np.minimum(np.minimum(S,S.max()-S),np.minimum(T_,T_.max()-T_)); h=h-.0008*g(ed-e,.0007)
        return h
    return d
def spaulder(K,T,n,st):
    B=st.get('big',1.); o0=st['pad']; c=T.at(K.J['arm'+n])[0][0]; e=T.at(K.J['fore'+n])[0][0]; arm={'arm'+n:1.}; seed=st['seed']+(n=='L'); rr=st['roll']
    ridge=lambda f,k=.004:k*g(f/D2-8,7)
    # 肩山
    t0,t1=c-.058,c+.058*B
    plate(K,'cop'+n,T,lambda v:-88-14*v,lambda v:84+16*v,lambda u:t0+.012*(2*u-1)**2,lambda u:t1+.018*np.sin(np.pi*u),lambda u,v,t,f:o0+.007*np.sin(np.pi*np.clip(v*.62+.2,0,1))*B+.004*v**6+ridge(f)*v+.0035-.010*(1-v)**2.5,arm,13,8,roll=dict(v1=rr,u0=rr*.8,u1=rr*.8),disp=dents(seed,etch=st['etch']),rope=st.get('rope',0))
    # 重なる小札
    N=st['lames']; a=t1-.010; h=(e-.115-a)/N
    for i in range(N):
        x=a+h*i; plate(K,f'lam{n}{i}',T,-96+2.5*i,94-3*i,lambda u,x=x:x-.020+.004*np.sin(np.pi*u),lambda u,x=x:x+h+.006+.016*np.sin(np.pi*u)**2,lambda u,v,t,f:o0-.001+(.0052-.0045*(1-v))*B+ridge(f,.003),arm,10,3,roll=dict(v1=rr*.62),t=.0015,rims=('v1','u0','u1'),lip=.007,disp=dents(seed+i*7+3,.0003,seedn=3,etch=[.006]))
        rivets(K.last(),[(.07,.62),(.93,.62)]+([(.5,.45)] if i==N-1 else []),.0034,.0021,'brass')
    # 二の腕の筒
    ring(K,'rere'+n,T,e-.175,e-.060,lambda u,v,t,f:o0-.0015+.0035*g((v-1),.13)+.003*g(v,.13)+ridge(f,.002),arm,17,4,roll=dict(v0=rr*.6,v1=rr*.75),disp=dents(seed+31,.0004,etch=[]),rims=('v0','v1'))
def couter(K,T,n,st):
    o0=st['pad']; e=T.at(K.J['fore'+n])[0][0]; fo={'fore'+n:1.}; ar={'arm'+n:1.}; seed=st['seed']+40+(n=='L'); rr=st['roll']; fc=-62
    bul=lambda t,f,k:k*g(t-e-.004,.052)*(.45+.55*g((f/D2-fc+180)%360-180,62))
    plate(K,'cout'+n,T,fc-118,fc+112,lambda u:e-.060-.012*np.sin(np.pi*u),lambda u:e+.066+.012*np.sin(np.pi*u),lambda u,v,t,f:o0+.004+bul(t,f,.021)+.0055*g(((f/D2-fc+180)%360-180),9)*g(t-e,.06),fo,14,7,roll=dict(v0=rr*.8,v1=rr*.8,u0=rr*.8,u1=rr*.8),disp=dents(seed,etch=[.007]))
    for i,(a,b,w,k) in enumerate(((e-.098,e-.040,ar,.011),(e+.040,e+.098,fo,.010))):
        plate(K,f'cl{n}{i}',T,fc-108,fc+102,a,b,lambda u,v,t,f,k=k:o0+.001+bul(t,f,k),w,11,3,t=.0015,roll=dict(v0=rr*.6) if i==0 else dict(v1=rr*.6),disp=dents(seed+i+1,.0003,seedn=2),rims=('v0','v1','u0','u1')); rivets(K.last(),[(.06,.5),(.94,.5)],mat='brass')
    # 翼（扇）
    s=1 if n=='L' else -1; p=T.P(e,30*D2,o0+.017); d=T._i(T.T,e*399); nn=nz(T.P(e,30*D2,.1)-T.P(e,30*D2,0)); fr=nz(np.cross(d,nn)); fr=fr if fr[2]>0 else -fr; Rw=st.get('wing',.058)
    def P(u,v):
        a=(u*2-1)*180*D2; r=Rw*(.03+.97*v)*(1+.10*np.cos(3*a)*v); q=p+nn*.004+(np.cos(a)*r)[...,None]*fr+(np.sin(a)*r*1.12)[...,None]*d; return q+nn*(.013*(v-.2)**2*np.cos(a*.5)**2-.026*(1-np.cos(np.clip(np.abs(a)-1.0,0,3)))*v+.0045*g(a,.13)*v)[...,None]
    fl=np.dot(np.cross(P(np.array(.51),np.array(.5))-P(np.array(.49),np.array(.5)),P(np.array(.5),np.array(.52))-P(np.array(.5),np.array(.5))),nn)<0
    sheet(K,'wing'+n,'steel',P,15,4,fo,flip=fl,closed=True,rims=('v1',),roll=dict(v1=rr*.85),disp=lambda u,v,S,T_,X:dents(seed+9,.0004)(u,v,S,T_,X)+.0012*np.cos(u*np.pi*2*9)*np.clip(v*1.6-.5,0,1)*(np.abs(u-.5)<.42)); stud(K,'ws'+n,p+nn*.0045,nn,.0090,.0052,fo)
    return e
def vambrace(K,T,n,st):
    o0=st['pad']*.72; e=T.at(K.J['fore'+n])[0][0]; fo={'fore'+n:1.}; seed=st['seed']+60+(n=='L'); rr=st['roll']; h=T.at(K.J['hand'+n])[0][0]
    d=ring(K,'vamb'+n,T,e+.082,.955,lambda u,v,t,f:o0+.004*g(v,.12)+.0025*g(v-1,.1)+.0035*g(f/D2+20,7)+.002,fo,17,6,roll=dict(v0=rr*.8,v1=rr*.6),disp=lambda u,v,S,T_,X:dents(seed,.0004)(u,v,S,T_,X)-.0011*(g((u-.985)*S.max(),.0007)+g((u-.46)*S.max(),.0007)),rims=('v0','v1'))
    rivets(d,[(.97,y) for y in(.15,.3,.7,.85)]+[(.475,y) for y in(.12,.5,.88)],.0026,.0016,'brass')
    # 帯と留め金（内側）
    for i,t in enumerate((e+.135,.885)):
        f=np.linspace(-150,-8,12)*D2 if 0 else np.linspace(70,200,12)*D2; pts=T.P(np.full(12,t),f,o0+.0048); nr=nz(pts-T._i(T.A,np.full(12,t*399))); strap(K,f'vs{n}{i}',pts,nr,.014,fo,nv=8,t=.0024); buckle(K,f'vb{n}{i}',pts[4]+nr[4]*.002,nr[4],pts[5]-pts[3],fo,(.020,.017),.0016,nl=8)
def gauntlet(K,b,T,n,st):
    Kb=b['K']; J=K.J; w,hd,p,G=[Kb[k+n] for k in('wrist','hd','palm','grip')]; Z=V(0,0,1); seed=st['seed']+80+(n=='L'); rr=st['roll']; H1={'hand'+n:1.}; hh=T.at(K.J['hand'+n])[0][0]
    # 袖口：手首でくびれて肘側へ開く鐘形
    cq=st.get('cuffw',.5); cw={'fore'+n:cq,'hand'+n:1-cq}; o0=st['pad']*.72
    d=ring(K,'cuff'+n,T,.985,.800,lambda u,v,t,f:.0070+(o0+.0035)*ss(0,.55,v)+st.get('cuff',.017)*v**2.6+.003*g(f/D2+20,8),cw,17,6,roll=dict(v1=rr*1.1),disp=dents(seed,.0005,etch=[]),rims=('v0','v1'),rope=st.get('rope',0)); rivets(d,[(x,.90) for x in np.arange(12)/12],.0026,.0017,'brass')
    # 手袋（実際の手の形）
    v,q=b['v'],b['q']; W=b['W']; nm=b['names']; hi=[i for i,x in enumerate(nm) if x[-1]==n and (x[:-1]=='hand' or x[:-2] in FN+('thumb',))]; k=W[:,hi].sum(1)>.12; k&=((v-w)@hd>-.045); hv,hq,ix=sub(v,q,k); nr=normals(hv,hq); hv=smooth(hv+nr*.0011,hq,2); crease=lambda x:.0005*fbm(x,190,3,seed); hv=hv+nr*crease(hv)[:,None]
    G_=merge_w(W,nm)[ix]; j=[BONES.index('fore'+n),BONES.index('hand'+n)]; GG=np.zeros_like(G_); a=G_[:,j[0]]/(G_[:,j].sum(1)+1e-9); GG[:,j[0]],GG[:,j[1]]=a,1-a; organic(K,'glove'+n,'leather',hv,hq,st.get('hand_tris',1050),GG,dens=1.15)
    from mathutils.bvhtree import BVHTree; bv=BVHTree.FromPolygons([tuple(x) for x in hv],[tuple(x) for x in hq.tolist()])
    m0=(Kb['middle'+n][0]-w)@hd; zi,zl=Kb['index'+n][0][2],Kb['little'+n][0][2]; zc=(zi+zl)/2; hw=(zi-zl)/2+.014
    def dors(a,z,lift):
        """手の甲へ落とした点"""
        o=w+hd*a[...,None]+Z*(z-w[2])[...,None]-p*.06; R=np.zeros(a.shape)
        for i in np.ndindex(a.shape):
            r=bv.ray_cast(tuple(o[i]),tuple(p),.12); R[i]=r[3] if r[0] is not None else np.nan
        for r in R:
            x=np.arange(len(r)); bad=np.isnan(r)|(r>.075)
            if bad.all(): r[:]=.055
            elif bad.any(): r[bad]=np.interp(x[bad],x[~bad],r[~bad])
        R=gaussian_filter(R,2.2,mode='nearest'); return o+p*(R-lift)[...,None]
    def dp(name,a0,a1,wd,lift,curl,nu,nv,**kw):
        U,V_=np.meshgrid(np.linspace(0,1,33),np.linspace(0,1,21)); x=2*U-1; a=a0(x)*(1-V_)+a1(x)*V_; z=zc+x*wd(V_); g_=dors(a,z,lift(V_,x)); g_=g_+p*(curl*np.abs(x)**5)[...,None]; nn=np.cross(g_[10,18]-g_[10,14],g_[12,16]-g_[8,16]); return sheet(K,name,'steel',None,nu,nv,H1,G=g_,flip=np.dot(nn,p)>0,**kw)
    c0=lambda k:(lambda x:np.full_like(x,k)); 
    dp('mc'+n,c0(.010),lambda x:m0-.020-.004*x*x,lambda v:hw*(.86+.16*v),lambda v,x:.0056+.003*g(x,.12),.010,9,5,roll=dict(v1=rr*.5,u0=rr*.5,u1=rr*.5),t=.0015,lip=.006,disp=lambda u,v,S,T_,X:dents(seed+3,.0003,etch=[.005])(u,v,S,T_,X)+.0011*(g((u*2-1)+.34,.05)+g((u*2-1)-.34,.05))*ss(.2,.6,v))
    d=dp('kn'+n,lambda x:m0-.030-.004*x*x,lambda x:m0+.006-.006*x*x,lambda v:hw*1.03,lambda v,x:.0080-.002*(1-v),.013,9,3,roll=dict(v1=rr*.55),t=.0015,lip=.006,disp=dents(seed+4,.0002,seedn=2))
    for f in FN:
        c=Kb[f+n][0]; o=c-p*.06; r=bv.ray_cast(tuple(o),tuple(p),.12); 
        if r[0] is not None: bump_add(d,*dome(np.array(r[0])-p*.0055+hd*.001,-p,.0072,.0052,flat=.0),'brass')
    # 指の小札
    for f in FN+('thumb',):
        L=Kb[f+n]; rad={'index':.0128,'middle':.0130,'ring':.0124,'little':.0112,'thumb':.0156}[f]
        for i in range(3):
            a,bb=L[i],L[i+1]; ln=np.linalg.norm(bb-a); d_=nz(bb-a); up=(a+bb)/2-G; up=up-Z*(up@Z) if f!='thumb' else up; up=nz(up-d_*np.dot(up,d_)); sd=np.cross(d_,up); s0,s1=(.10,.92) if i else (.24,.95)
            if f!='thumb' or i>0:
                rr2=rad*(1-.07*i)
                def P(u,v,a=a,d_=d_,up=up,sd=sd,ln=ln,s0=s0,s1=s1,rr2=rr2): an=(u*2-1)*98*D2; ax=(s0+(s1-s0)*v)*ln; r=rr2*(1+.05*(1-v)); return a+d_*ax[...,None]+up*(r*np.cos(an)*1.02+.0014*g(an,.25))[...,None]+sd*(r*np.sin(an))[...,None]
                e=1e-2; h_=np.array(.5); fl=np.dot(np.cross(P(h_+e,h_)-P(h_-e,h_),P(h_,h_+e)-P(h_,h_-e)),up)<0
                sheet(K,f'fg{f[0]}{f[1]}{n}{i}','steel',P,6,2,H1,flip=fl,t=.0011,lip=.0025,roll=dict(v1=.0009),rims=ALL,disp=lambda u,v,S,T_,X:.0003*fbm(X,120,2,seed),res=.0007,dens=1.05)
def cuirass(K,T,st):
    o0=st['pad']*1.1; ch={'chest':1.}; seed=st['seed']+100; rr=st['roll']; gl=st.get('globe',.024); W=st.get('wide',1.)
    yv=lambda t:Y0+t*(Y1-Y0)
    def of(u,v,t,f): y=yv(t); c=np.clip(np.cos(f),0,1); return o0+gl*g(y-1.315,.115)*c**1.3+.0065*g(f/D2,4.5)*ss(1.10,1.2,y)*ss(1.47,1.40,y)+.013*g(y-1.085,.022)+.002
    fm=lambda y:prof(y,[1.08,1.22,1.32,1.40,1.48],[93,91,74,60,50])
    yt=lambda u:1.468-.036*(1-(2*u-1)**2)**1.3
    def P(u,v): y=1.088*(1-v)+yt(u)*v; f=(2*u-1)*fm(y)*D2; t=ty(y); return T.P(t,f,of(u,v,t,f))
    d=sheet(K,'breast','steel',P,21,12,ch,flip=T.sg<0,roll=dict(v1=rr*1.15,u0=rr,u1=rr,v0=rr*.8),disp=dents(seed,.0009,11,etch=st['etch'],seedn=9),rope=st.get('rope',0),dens=1.15)
    # 下腹の重ね板（先が尖る）
    top=lambda u:1.205+.075*np.exp(-np.abs(2*u-1)/.22)+.012*np.cos((2*u-1)*np.pi*2)
    def P2(u,v): y=1.092*(1-v)+top(u)*v; f=(2*u-1)*90*D2; t=ty(y); return T.P(t,f,of(u,v,t,f)+.0034+.0016*g(v,.12))
    d=sheet(K,'plack','steel',P2,17,5,ch,flip=T.sg<0,roll=dict(v1=rr*.55),rims=('v1','u0','u1','v0'),t=.0016,disp=lambda u,v,S,T_,X:dents(seed+5,.0005,seedn=5)(u,v,S,T_,X)-.0010*g((1-v)*T_.max()-.010,.0008)+.0012*np.cos((2*u-1)*np.pi*10)*g(v-.55,.4)*st.get('flute',1)); rivets(d,[(.5,.80),(.2,.84),(.8,.84),(.04,.5),(.96,.5)],.0042,.0026,'brass')
    ob=lambda u,v,t,f:o0+.004+.010*g(yv(t)-1.085,.02)+.007*g(np.abs(f/D2-180)-38,22)*g(yv(t)-1.36,.09)-.004*g(f/D2-180,8)
    fb=lambda y:prof(y,[1.08,1.22,1.32,1.40,1.49],[93,92,102,116,126])
    def P3(u,v): y=1.088*(1-v)+(1.490-.012*np.sin(np.pi*u))*v; a=fb(y); f=(a+(360-2*a)*u)*D2; t=ty(y); return T.P(t,f,ob(u,v,t,f))
    sheet(K,'back','steel',P3,17,9,ch,flip=T.sg<0,roll=dict(v1=rr,u0=rr*.8,u1=rr*.8,v0=rr*.7),disp=dents(seed+8,.0008,11,seedn=7),dens=st.get('backd',.62))
    for s in(1,-1):
        for i,y in enumerate((1.145,1.235)):
            f=np.linspace(70,112,10)*s*D2; pts=T.P(np.full(10,ty(y)),f,0); of2=np.maximum(of(0,0,ty(y),f),ob(0,0,ty(y),f))+.0045; pts=T.P(np.full(10,ty(y)),f,of2); nr=nz((pts-V(0,y,0))*V(1,0,1)); strap(K,f'ss{s}{i}',pts,nr,.020,ch,nv=7); buckle(K,f'sb{s}{i}',pts[4]+nr[4]*.002,nr[4],pts[5]-pts[3],ch,(.027,.022),.002)
def fauld(K,T,st):
    o0=st['pad']*1.1; rr=st['roll']; seed=st['seed']+130; N=st.get('hoops',4); h=.036
    for i in range(N):
        y=1.118-h*i; w={'hips':1.} if i else {'hips':.6,'spine':.4}; fl=st.get('flare',.0085)*i
        d=ring(K,f'fau{i}',T,ty(y),ty(y-h-.012),lambda u,v,t,f:o0+.0065+fl+.0065*v+.004*g(np.abs(f/D2),6),w,25,3,roll=dict(v1=rr*.8),t=.0016,rims=('v1',) if i else ('v0','v1'),lip=.012,disp=dents(seed+i,.0004,seedn=6,etch=[]),rope=st.get('rope',0)); rivets(d,[((a+.5)/8,.55) for a in range(8)],.0032,.002,'brass')
    # 草摺：帯で吊る
    y0=1.118-h*N+.012; off=o0+.0065+st.get('flare',.0085)*N+.012
    for s,n in((1,'L'),(-1,'R')):
        w={'hips':.25,'thigh'+n:.75}; L=st.get('tass',.185)
        def P(u,v):
            f=s*(9+(72-9)*u+4*(u-.5)*v)*D2; y=(y0-.012)*(1-v)+(y0-.055-(L-.045)*np.sin(np.pi*np.clip(u*.9+.05,0,1))**.75)*v; t=ty(y); x=u*2-1; return T.P(np.clip(t,0,1),f,off+.006*v+.0055*np.cos(x*np.pi*.5)+.004*g(x,.10))+V(0,1,0)*np.minimum(t,0)[...,None]*(Y1-Y0)
        d=sheet(K,'tas'+n,'steel',P,11,7,w,flip=(T.sg*s)>0,roll=dict(v0=rr*.7,v1=rr,u0=rr*.8,u1=rr*.8),disp=lambda u,v,S,T_,X:dents(seed+20,.0006,etch=st['etch'],seedn=5)(u,v,S,T_,X)+.0016*np.cos((u*2-1)*np.pi*3)*ss(.12,.3,v)*ss(1,.7,v)*st.get('flute',1)); 
        for j,u in enumerate((.24,.76)):
            q,nr=surf(d,np.array(u),np.array(.06),.003); k=T.P(ty(y0+.045),s*(9+63*u)*D2,off-.008); mid=(q+k)/2+nr*.004; q2,_=surf(d,np.array(u),np.array(.20),.003); strap(K,f'ts{n}{j}',[k,mid,q,q2],nr,.018,{'hips':.5,'thigh'+n:.5},nv=6); buckle(K,f'tb{n}{j}',q+nr*.002,nr,k-q,w,(.025,.021),.0019)
def legs(K,b,T,n,st):
    s=1 if n=='L' else -1; o0=st['pad']*.85; rr=st['roll']; seed=st['seed']+160+(n=='L'); k=T.at(K.J['shin'+n])[0][0]; th={'thigh'+n:1.}; sh={'shin'+n:1.}
    ridge=lambda f,a=.005,w=6:a*g((f/D2+180)%360-180,w)
    d=plate(K,'cuis'+n,T,lambda v:-84-10*v,lambda v:112-8*v,lambda u:.125-.050*np.sin(np.pi*u)**2,k-.085,lambda u,v,t,f:o0+.003+.0035*g(v,.1)+ridge(f)+.002,th,15,8,roll=dict(v0=rr,u0=rr*.8,u1=rr*.8,v1=rr*.5),disp=dents(seed,.0008,etch=st['etch'],seedn=7)); rivets(d,[(.06,y) for y in(.25,.7)]+[(.94,y) for y in(.25,.7)]+[(x,.94) for x in(.12,.5,.88)],.0036,.0022,'brass')
    for i,t in enumerate((.24,k-.15)):
        f=np.linspace(100,280,14)*D2; pts=T.P(np.full(14,t),f,.0085+.0*f); e0=o0+.0085; pts[0]=T.P(t,f[0],e0); pts[1]=T.P(t,f[1],(e0+.0085)/2); pts[-1]=T.P(t,f[-1],e0); pts[-2]=T.P(t,f[-2],(e0+.0085)/2); nr=nz(pts-T._i(T.A,np.full(14,t*399))); strap(K,f'cs{n}{i}',pts,nr,.021,th,nv=10); buckle(K,f'cb{n}{i}',pts[7]+nr[7]*.0025,nr[7],pts[8]-pts[6],th,(.028,.023),.0021)
    dome_=lambda t,f,a:a*g(t-k-.002,.062)*(.35+.65*g((f/D2+180)%360-180,58))
    plate(K,'pol'+n,T,-104,108,lambda u:k-.058-.012*np.sin(np.pi*u),lambda u:k+.056+.016*np.sin(np.pi*u),lambda u,v,t,f:o0+.0045+dome_(t,f,.022)+ridge(f,.006,8)*g(t-k,.05),sh,15,7,roll=dict(v0=rr*.8,v1=rr*.8,u0=rr*.7,u1=rr*.7),disp=dents(seed+1,.0005,etch=[.007],seedn=5))
    for i,(a,c_,w,q) in enumerate(((k-.105,k-.045,th,.0125),(k+.042,k+.100,sh,.0105))):
        plate(K,f'pl{n}{i}',T,-98,100,lambda u:a-(.016*np.sin(np.pi*u)**4 if i==0 else 0),lambda u:c_+(.028*np.sin(np.pi*u)**6 if i==1 else 0),lambda u,v,t,f,q=q:o0+.0012+dome_(t,f,q)+ridge(f,.004,7),w,12,3,t=.0015,roll=dict(v0=rr*.6) if i==0 else dict(v1=rr*.6),disp=dents(seed+2+i,.0003,seedn=3,etch=[])); rivets(K.last(),[(.05,.5),(.95,.5)],.0034,.0021,'brass')
    # 膝の翼
    p=T.P(k,88*D2,o0+.014); nn=V(s,0,0); up=V(0,1,0); fz=V(0,0,1); Rw=st.get('wing',.058)*.92
    def P(u,v): a=(u*2-1)*180*D2+.9*np.pi; r=Rw*(.03+.97*v)*(1+.09*np.cos(3*(a-.9*np.pi))*v); return p+nn*(.003+.012*(v-.2)**2-.022*(1-np.cos(np.clip(np.abs(a-.9*np.pi)-1.0,0,3)))*v+.004*g(a-.9*np.pi,.15)*v)[...,None]+fz*(np.cos(a)*r)[...,None]+up*(np.sin(a)*r)[...,None]
    h_=np.array(.5); e=1e-2; fl=np.dot(np.cross(P(h_+e,h_)-P(h_-e,h_),P(h_,h_+e)-P(h_,h_-e)),nn)<0
    d=sheet(K,'kw'+n,'steel',P,15,4,sh,flip=fl,closed=True,rims=('v1',),roll=dict(v1=rr*.8),disp=lambda u,v,S,T_,X:dents(seed+7,.0003)(u,v,S,T_,X)+.0011*np.cos(u*np.pi*18)*np.clip(v*1.6-.5,0,1)); stud(K,'ks'+n,p+nn*.0035,nn,.0085,.005,sh)
    # 脛当て：前後二枚を蝶番と帯で閉じる
    t0,t1=k+.105,.955
    lg=lambda u,v,t,f:o0*.85+.003+.0035*g(v,.08)+.006*g(v-1,.10)
    d=plate(K,'grvF'+n,T,-92,92,lambda u:t0-.012*np.sin(np.pi*u),lambda u:t1-.022*np.sin(np.pi*u)**2,lambda u,v,t,f:lg(u,v,t,f)+ridge(f,.0055,5)*ss(1.,.75,v),sh,13,9,roll=dict(v0=rr*.8,v1=rr*.8,u0=rr*.35,u1=rr*.35),disp=dents(seed+11,.0007,etch=[],seedn=8)); rivets(d,[(x,y) for x in(.05,.95) for y in(.12,.3,.6,.85)],.003,.0018,'brass')
    plate(K,'grvB'+n,T,88,272,t0+.012,t1+.004,lambda u,v,t,f:lg(u,v,t,f)-.0022,sh,11,8,roll=dict(v0=rr*.7,v1=rr*.7),disp=dents(seed+13,.0006,seedn=6))
    for i,t in enumerate((t0+.07,t1-.085)):
        f=np.linspace(-64,-122,9)*D2; pts=T.P(np.full(9,t),f,o0*.85+.0072); nr=nz(pts-T._i(T.A,np.full(9,t*399))); strap(K,f'gs{n}{i}',pts,nr,.017,sh,nv=6); buckle(K,f'gb{n}{i}',pts[4]+nr[4]*.002,nr[4],pts[5]-pts[3],sh,(.023,.019),.0018)
class Last:
    """靴型：踵から爪先まで。φ=0 が甲、+90 が外側"""
    def __init__(s,sd,z0=-.082,z1=.205,wide=1.): s.s=sd; s.z0,s.z1,s.wd=z0,z1,wide; s.sg=1 if sd<0 else -1
    def P(s,t,f,off=0.,end=True):
        t,f=np.broadcast_arrays(np.asarray(t,float),np.asarray(f,float)); z=s.z0+(s.z1-s.z0)*np.clip(t,0,1); k=np.clip(t,0,1)
        w=prof(k,[0,.12,.30,.48,.66,.80,.93,1.],[.030,.036,.0365,.041,.0495,.0495,.038,.020])*s.wd; h=prof(k,[0,.12,.27,.40,.55,.70,.85,1.],[.085,.110,.118,.098,.075,.056,.044,.030]); cx=.122+.018*ss(.25,.8,k)-.004*ss(.8,1,k)
        en=np.sqrt(np.clip(1-np.clip((k-.90)/.10,0,1)**2.4,0,1)*np.clip(1-np.clip((.09-k)/.09,0,1)**2.4,0,1)) if end else 1.
        sx,cy=np.sin(f),np.cos(f); lo=.0110; ym=lo+.30*(h-lo); o=np.asarray(off,float)
        x=np.sign(sx)*np.abs(sx)**.92*(w*np.maximum(en,.03)+o); up=ym+((h-ym)*np.maximum(en,.03)**.8+o)*np.clip(cy,0,1)**.86; dn=ym-(ym-lo)*np.clip(-cy,0,1)**.26*np.maximum(en,.03)**.3; y=np.where(cy>0,up,dn)
        z=z+o*(ss(.9,1,k)-ss(.1,0,k))*.8; return np.stack([s.s*(cx+0*z)+s.s*x,y,z],-1)
    def outline(s,off,n=60):
        t=np.linspace(0,1,n); a=s.P(t,np.full(n,90*D2),off); b=s.P(t,np.full(n,-90*D2),off); return np.r_[a,b[::-1]][:,[0,2]]
    def at(s,p): return [np.clip((np.atleast_2d(p)[:,2]-s.z0)/(s.z1-s.z0),0,1)]
def boot(K,b,F,n,st,plates=True,seed=0,mat='boot',leg=None):
    s=1 if n=='L' else -1; J=K.J; rr=st['roll']; v,q,W,nm=b['v'],b['q'],b['W'],b['names']
    # 靴の革：足の形を包み、指の凹凸は埋める
    F=Last(s)
    def P(u,vv): return F.P(vv,(np.asarray(u)%1*360-180)*D2)
    fw=lambda P_:foot_w(P_,n)
    def disp(u,vv,S,T_,X):
        c=0; z=X[...,2]
        for i,z0 in enumerate((.075,.088,.103)): c=c-.0016*g(z-z0-.012*noise(X,30,i),.0032)*ss(.03,.055,X[...,1])
        return .0009*fbm(X,60,3,seed)+c-.0012*g(z+.005,.0011)*(X[...,1]>.012)-.0010*g(X[...,1]-.022,.0012)
    d=sheet(K,'boot'+n,mat,P,15,14,fw,closed=True,rims=(),disp=disp,flip=F.sg<0,dens=.6 if plates else 1.)
    if leg is not None: ring(K,'shaft'+n,leg,.80,1.0,lambda u,v,t,f:.0075+.002*np.sin(v*9+np.cos(f)*2),lambda P_:ankle_w(P_,n),15,5,mat=mat,rims=(),disp=lambda u,v,S,T_,X:.0016*fbm(X*V(1,2.2,1),38,3,seed+5))
    # 底：革を重ねた靴底と踵
    from_=F.outline(0.); h=ConvexHull(from_); po=from_[h.vertices]; c=po.mean(0); po=c+(po-c)*(1+.0040/np.linalg.norm(po-c,axis=1,keepdims=True)); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[po,po[:1]],axis=0),axis=1))]; pp=np.r_[po,po[:1]]; oc=lambda u:np.stack([np.interp(u*L_[-1],L_,pp[:,k]) for k in(0,1)],-1); sg=np.sign(np.sum(np.cross(np.c_[po-c,0*po[:,:1]],np.c_[np.roll(po,-1,0)-c,0*po[:,:1]])[:,2]))
    pr=[(.90,.0150),(1.,.0135),(1.0,.0078),(.985,.0006),(.02,.0004)]
    def S_(u,vv):
        uu=(1-u) if sg>0 else u; o=oc(uu%1.); k=vv*(len(pr)-1); i=np.minimum(k.astype(int),len(pr)-2); fr=(k-i)[...,None]; A=np.array(pr); x=A[i]*(1-fr)+A[i+1]*fr; z=c+(o-c)*x[...,:1]; return np.stack([z[...,0],x[...,1],z[...,1]],-1)
    e=1e-2; h_=np.array(.2); nn=np.cross(S_(h_+e,h_)-S_(h_-e,h_),S_(h_,h_+e)-S_(h_,h_-e)); sheet(K,'sole'+n,'sole',S_,23,5,fw,closed=True,rims=(),flip=nn@np.r_[(S_(h_,h_)-np.r_[c[0],0,c[1]])]<0,disp=lambda u,vv,S,T_,X:.0007*fbm(X,90,2,3)-.0008*g(X[...,1]-.0085,.0007)*(X[...,1]>.004),dens=.40)
    if plates:
        w1={'foot'+n:1.}; w2={'toe'+n:1.}; tm=F.at(J['toe'+n])[0][0]; e=[.34,.44,.53,.615,.69]
        o0=.0085
        for i,t in enumerate(e):
            plate(K,f'sab{n}{i}',F,-86,86,lambda u,t=t:t-.018,lambda u,t=t:t+.108+.024*np.sin(np.pi*u)**2,lambda u,v_,tt,f:o0*.62+.0036*v_+.0030*g(f/D2,9)+.0006*(4-i),w1 if t<tm-.07 else w2,11,3,roll=dict(v1=rr*.6),rims=('v1','u0','u1'),t=.0014,lip=.007,disp=dents(seed+i,.0003,seedn=2,etch=[])); rivets(K.last(),[(.05,.55),(.95,.55)],.0028,.0018,'brass')
        def P4(u,vv): t=.775+.225*vv; f=(u*2-1)*86*D2; x=F.P(t,f,o0*.62+.0030*g(f/D2,9)*(1-vv)); return x+nz(V(s*.05,0,1))*(.006*vv)[...,None]
        sheet(K,'toe'+n,'steel',P4,11,6,w2,flip=F.sg<0,roll=dict(v0=0),t=.0014,rims=('v0','u0','u1'),disp=dents(seed+9,.0005,seedn=4))
def ankle_w(P,n):
    W=np.zeros((len(P),len(BONES)),np.float32); a=ss(.155,.085,P[:,1]); W[:,BONES.index('foot'+n)]=a; W[:,BONES.index('shin'+n)]=1-a; return W
def foot_w(P,n):
    W=np.zeros((len(P),len(BONES)),np.float32); z=P[:,2]; y=P[:,1]; t=ss(.082,.132,z); W[:,BONES.index('toe'+n)]=t; W[:,BONES.index('foot'+n)]=1-t; return W
def skirt_w(P,top=1.02,k=.82,sh=(.54,.34,.45),wd=.075):
    # 深く踏み込む者は top=1.03,k=.90,sh=(.40,.20,.30),wd=.045（膝の板の突き抜けが減る）
    W=np.zeros((len(P),len(BONES)),np.float32); B=BONES.index; t=ss(top,top-.24,P[:,1])*min(k*1.17,1.); l=ss(-wd,wd,P[:,0]); s=ss(sh[0],sh[1],P[:,1])*sh[2]
    W[:,B('hips')]=1-t
    for n,a in(('L',l),('R',1-l)): W[:,B('thigh'+n)]=t*a*(1-s); W[:,B('shin'+n)]=t*a*s
    return W
