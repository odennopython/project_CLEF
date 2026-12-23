"""錨の司教：海に沈んだ高位の聖職者。朽ちた板金、金糸の祭服、肩に渡した錨鎖、兜から育った枝珊瑚の冠。"""
from armor import *
from forms import *
from player import cols, skirt_grid, skirt_w, cloth_disp, base_layer, sph, C0, head_r, gorget
ST=dict(pad=.0165,roll=.0040,etch=[.010,.0145],lames=5,seed=211,big=1.22,rope=2*np.pi/.0085,wing=.070,globe=.032,hoops=4,tass=.20,flute=1.3,hand_tris=1050)
A32=lambda *a:np.array(a,np.float32)
CFG=dict(rust=.70,tarn=1.,salt=.10,saltk=.40,wet=.9,water=.62,wool=A32(.060,.076,.086),woolf=A32(.125,.142,.142),linen=A32(.21,.195,.155),quilt=A32(.080,.072,.060),broc=A32(.072,.080,.105),brocf=A32(.15,.165,.170),coraltip=(1.86,2.14))
def helm(K,b,st):
    """司教の面兜：深い目の線、涙の溝、十字の息穴、額の輪"""
    hd={'head':1.}; R=head_r(b,.0165); rr=st['roll']; sd=st['seed']+300
    low=lambda az:-46+56*(1-ss(50,68,np.abs(az)))
    def P(u,v): az=(u*2-1)*180; el=low(az)*(1-v)+89.5*v; a,e=az*D2,el*D2; r=R(a,e)*(1+.06*ss(.2,-.8,e)); r=r+.010*g(np.sin(a)*np.cos(e)*r,.011)*ss(0,.5,np.sin(e))+.012*ss(-20*D2,-50*D2,e)*ss(100,180,np.abs(az))+.012*np.sin(np.clip(e,0,1.57))**6; return sph(a,e,r)
    U=np.r_[np.linspace(0,.30,7),np.linspace(.34,.66,9),np.linspace(.70,1,7)]; d=sheet(K,'skull','steel',P,23,9,hd,U=U,V=np.linspace(0,1,9)**.92,closed=True,roll=dict(v0=rr),rims=('v0',),disp=lambda u,v,S,T_,X:dents(sd,.0009,seedn=9)(u,v,S,T_,X)+.0016*np.abs(np.cos(u*np.pi*12))**6*ss(.15,.3,v)*ss(.97,.8,v)); rivets(d,[(x,.10) for x in np.r_[np.linspace(.03,.29,7),np.linspace(.71,.97,7)]],.0042,.0028,'brass')
    win=lambda az:ss(5,11,np.abs(az))*ss(50,36,np.abs(az)); sl=lambda az:-1.5-.17*np.abs(az)
    def Rv(a,e): az=a/D2; el=e/D2; return R(a*.88,np.maximum(e,-20*D2)+.10*np.minimum(e+20*D2,0))+.0075+.024*g(az,24)*g(el+22,30)+.0085*g(az,4.6)*ss(22,0,el)+.006*g(np.abs(az)-33,13)*g(el+20,13)
    def Pb(u,v): az=(u*2-1)*(86-3*v); lo=sl(az)+2.5*win(az)+.25; el=lo*(1-v)+(24+16*np.exp(-np.abs(az)/11))*v; return sph(az*D2,el*D2,Rv(az*D2,el*D2)+.0016+.0065*g(v,.16)*win(az))
    def ae(u,v): az=(u*2-1)*(60+26*ss(0,.8,v)); bot=-54-9*g(az,20); return az,bot*(1-v)+(sl(az)-2.5*win(az)+.6*(1-win(az)))*v
    def Pl(u,v): az,el=ae(u,v); return sph(az*D2,el*D2,Rv(az*D2,el*D2))
    U=np.r_[0,np.linspace(.08,.44,7),.5,np.linspace(.56,.92,7),1]
    d=sheet(K,'brow','steel',Pb,17,4,hd,U=U,roll=dict(v0=rr*.7,v1=rr*.7,u0=rr*.5,u1=rr*.5),disp=dents(sd,.0005,seedn=4,etch=[.006]),dens=1.6,lip=.006,rope=st['rope']); rivets(d,[(x,.62) for x in(.10,.24,.38,.62,.76,.90)],.0042,.0028,'brass')
    def cross(u,v):
        az,el=ae(u,v); m=np.zeros(np.shape(u),bool)
        for a0,e0,k in((15,-24,1.),(26,-28,.8),(36,-31,.62),(20,-38,.7)): x,y=np.abs(az)-a0,el-e0; m|=((np.abs(x)<.95*k)&(np.abs(y)<4.4*k))|((np.abs(x)<2.9*k)&(np.abs(y-1.1*k)<.9*k))
        return m
    def dv(u,v,S,T_,X):
        az,el=ae(u,v); t=sum(g(np.abs(az)-a0,.9)*ss(-7,-9,el)*ss(e1,e1+4,el) for a0,e1 in((22,-20),(29,-23),(36,-25))); return dents(sd+1,.0008,seedn=9,etch=[.007])(u,v,S,T_,X)-.0034*cross(u,v)-.0016*t
    d=sheet(K,'visor','steel',Pl,17,9,hd,U=U,V=np.r_[np.linspace(0,.86,7),.94,1],roll=dict(v0=rr*.8,v1=rr*.7,u0=rr*.6,u1=rr*.6),disp=dv,mask=(cross,'dark'),dens=1.6,lip=.006); rivets(d,[(.05,.5),(.95,.5),(.10,.12),(.90,.12)],.0044,.003,'brass')
    for s in(1,-1): a=s*80*D2; c=sph(a,-6*D2,Rv(a,-6*D2)+.003); stud(K,f'piv{s}',c,nz(c-C0),.0155,.0085,hd)
    def Pi(u,v): az=(u*2-1)*105*D2; el=(-46+75*v)*D2; return sph(az,el,R(az,el)-.014)
    sheet(K,'void','dark',Pi,8,5,hd,rims=(),dens=.25)
    def Pc(u,v): a=(u*2-1)*np.pi; el=(26+10*g(np.sin(a/2),.3))*D2+(v-.5)*.21; r=R(a,el)+.0135+.009*g(a/D2,20); return sph(a,el,r)
    sheet(K,'circlet','brass',Pc,25,3,hd,closed=True,roll=dict(v0=rr*.75,v1=rr*.75),rims=('v0','v1'),t=.003,rope=st['rope'],disp=lambda u,v,S,T_,X:.0016*np.cos(u*2*np.pi*22)*g(v-.5,.25)+.0005*fbm(X,60,3,9)); return R
def crown(K,R):
    rg=np.random.default_rng(12); n=24; ro=[];di=[];at=[]
    for i in range(n):
        a=(i+.5)/n*2*np.pi+rg.normal(0,.10); e=(33+rg.uniform(-3,9))*D2; p=sph(np.array(a),np.array(e),R(np.array(a),np.array(e))+.010); o=nz(p-C0); ro.append(p-o*.012); di.append(nz(o*.8+V(0,.8,0)))
    for _ in range(5200):
        a=rg.uniform(0,2*np.pi); y=rg.uniform(1.80,2.20); k=(y-1.80)/.33; top=1.925+.215*np.abs(np.cos(a*1.0))**1.7+.030*np.sin(a*7+1)
        if y>top+.03: continue
        r=(.118+.080*k**.8)*(1-.16*k*np.abs(np.cos(a)))+rg.normal(0,.020); at.append(V(np.sin(a)*r*.98,y,np.cos(a)*r*1.08-.015-.03*k))
    P,par=grow(ro,at,step=.0080,di=.042,dk=.0150,up=.10,maxit=80,seed=3,dirs=di); r,ch=pipe(P,par,tip=.0036,cap=.0118); print('珊瑚の節',len(P))
    def ex(X): # 兜にかぶさる被覆部
        q=X-C0; l=np.linalg.norm(q,axis=-1); az=np.arctan2(q[...,0],q[...,2]); el=np.arcsin(np.clip(q[...,1]/np.maximum(l,1e-6),-1,1)); rr=R(az,el); m=.55*np.sin(az*3+1)+.4*np.sin(az*7+2); w=ss(.18,.04,np.abs(el-.62-.09*m)); return np.where(w>.0,np.abs(l-rr-.0045)-.0085*w,.05).astype(np.float32)
    f=C+f'crown_{len(P)}_{int(abs(P).sum()*1e6)%10**8}.npz'
    if os.path.exists(f): z=np.load(f); v,q=z['v'],z['q']
    else: v,q=coral_mesh(P,par,r,seed=5,extra=ex); np.savez(f,v=v,q=q)
    print('珊瑚',len(v)); organic(K,'crown','coral',v,q,9800,{'head':1.},angle=1.35,dens=.72)
def chain(K,path,w,L=.046,wd=.030,r=.0052,mat='steel',name='chain'):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; n=int(s[-1]/(L-2.3*r)); nr=nz(path*V(1,0,1)); at=lambda x,a:np.array([np.interp(x,s,a[:,k]) for k in range(3)])
    for i in range(n):
        x=(i+.5)/n*s[-1]; c=at(x,path); d=nz(at(x+.004,path)-at(x-.004,path)); o=at(x,nr); o=nz(o-d*np.dot(o,d)); sd=np.cross(d,o); o,sd=(sd,o) if i%2 else (o,sd); f=np.linspace(0,2*np.pi,20,endpoint=False); a,b=L/2-r,wd/2-r; p=c+(np.sign(np.cos(f))*np.abs(np.cos(f))**.62*a)[:,None]*d+(np.sign(np.sin(f))*np.abs(np.sin(f))**.75*b)[:,None]*sd; tube(K,f'{name}{i}',mat,p,r,w,nl=9,nc=4,closed=True,hl=72,hc=14,ref=o,disp=lambda s_,f_,u:.0004*fbm(np.stack([s_,f_*.004,0*s_+i],-1),140,3,i))
def build():
    b=pose_body(grip=(.0345,.0345),lv=1); b['gp']=(.0345,.0345); J=b['J']; K=Kit(J); T=tubes(b); st=ST; B=BONES.index
    def c0(v,G):
        k=np.ones(len(v),bool)
        for n in 'LR':
            t,f=T['arm'+n].at(v); e=T['arm'+n].at(J['fore'+n])[0][0]; on=(G[:,B('arm'+n)]+G[:,B('fore'+n)])>.6; k&=~(on&(t>e+.105)); k&=~(on&(t>e-.155)&(t<e-.075))
        return k&(v[:,1]<1.495)&~((np.abs(v[:,0])<.11)&(v[:,1]>1.0)&(v[:,1]<1.44))
    def c1(v,G):
        k=np.ones(len(v),bool)
        for n in 'LR':
            t,f=T['leg'+n].at(v); kn=T['leg'+n].at(J['shin'+n])[0][0]; s=(v[:,0]>0)==(n=='L'); f=f/D2; k&=~(s&(t>kn+.13)); k&=~(s&(t>.20)&(t<kn-.10)&(np.abs(f)<78)); k&=~(s&(t>kn-.05)&(t<kn+.05)&(np.abs(f)<75))
        return k&(v[:,1]<.99)
    base_layer(K,b,('mail','quilt'),(c0,c1),tris=(1900,1000),pad=(.006,.007)); cuirass(K,T['tor'],st); fauld(K,T['tor'],st)
    for n in 'LR': spaulder(K,T['arm'+n],n,st); couter(K,T['arm'+n],n,st); vambrace(K,T['arm'+n],n,st); gauntlet(K,b,T['arm'+n],n,st); legs(K,b,T['leg'+n],n,st); boot(K,b,None,n,st,seed=n=='L',leg=T['leg'+n])
    R=helm(K,b,st); gorget(K,T,st); crown(K,R); return b,K,T
def slit(G,v,cuts):
    nu=G.shape[1]
    for i,vt in cuts: G[:,i+1]=G[:,i]
    m=np.arange(G.shape[0]*nu).reshape(G.shape[:2]); sew=[(m[j,i],m[j,i+1]) for i,vt in cuts for j in range(len(v)) if v[j]<vt]
    for i,vt in cuts:
        for j in range(len(v)):
            if v[j]>=vt: e=.003*nz(G[j,i+3]-G[j,i-3]); G[j,i]-=e; G[j,i+1]+=e
    return sew
def amice(b,K,T):
    """肩衣：首に巻き、肩へ落ちる毛織の襟"""
    from player import hood_w
    nu,nv=112,46; a=np.linspace(0,2*np.pi,nu); v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3)); hm=.020*np.sin(a*5+1)+.014*np.sin(a*13)+.045*np.cos(a)**2
    for j,t in enumerate(v):
        r=.112+(.215-.112)*ss(.18,.95,t)+.03*t+.010*np.sin(a*9+2*t)*ss(.25,.9,t)+hm*ss(.5,1,t); y=1.592-.075*min(t/.30,1)-.050*max(t-.30,0)+.004*np.sin(t*40+2*np.cos(a))*(t<.4); G[j]=np.stack([np.sin(a)*r*1.12,np.full(nu,y) if np.isscalar(y) else y,np.cos(a)*r-.006],-1)
    G[:,-1]=G[:,0]; pin=np.zeros((nv,nu)); pin[0]=1; pin[1:9]=.35
    S_=drape(G,cols(K,b,('cop','lam','breast','back','gor'),True,(1.2,1.9)),pin,closed=True,bend=1.4,gap=.0085,tag='am')
    def w(P): W=hood_w(P); i=BONES.index; W[:,i('chest')]+=W[:,i('head')]*.4; W[:,i('neck')]+=W[:,i('head')]*.6; W[:,i('head')]=0; return W
    sheet(K,'amice','wool',None,40,17,w,G=S_,closed=True,rims=('v0','v1'),roll=dict(v0=.003,v1=.0022),t=.003,lip=.014,disp=cloth_disp(77),flip=False,dens=1.1)
def cloths(b,K,T):
    amice(b,K,T); tt=T['tor']; co=cols(K,b,('cuis','pol','pl','grv','fau3','kw'),True,(.1,1.05))
    # 内：麻の長衣　外：金襴の祭服（脇が割れた前垂れと後垂れ）
    hem=lambda u:.05*np.sin(u*13+1)+.05*np.sin(u*31)+.05*np.sin(u*67+2)
    G,u,v=skirt_grid(tt,1.035,.30,.0165,.115,3,16,124,68,hem,waves=12,amp=.018,seed=8); pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8
    sew=slit(G,v,((31,.5),(62,.45),(92,.62))); A_=drape(G,co,pin,frames=55,sew=sew,mass=.35,tension=16,bend=.8,gap=.005,tag='ba'); ed=[0,32,63,93,124]
    for k in range(4): sheet(K,f'alb{k}','linen',None,8,13,skirt_w,G=A_[:,ed[k]:ed[k+1]],rims=('u0','u1','v1'),roll=dict(u0=.0014,u1=.0014,v1=.0016),t=.002,lip=.010,disp=cloth_disp(60+k,1e-4))
    al=(A_.reshape(-1,3),quads(A_.shape[1],A_.shape[0]))
    for nm,a0,a1,y1,wv in(('dalF',-37,37,.40,3.),('dalB',122,238,.36,5.)):
        nu,nv=46,60; uu=np.linspace(0,1,nu); vv=np.linspace(0,1,nv); G=np.zeros((nv,nu,3)); hm=.02*np.sin(uu*9+1)+.018*np.sin(uu*27)+.05*np.exp(-((uu-.22)/.07)**2)*(nm=='dalF')
        for j,t in enumerate(vv): a=(a0+(a1-a0)*uu)*D2; p0=tt.P(ty(np.full(nu,1.045)),a,.0245); d=nz(p0*V(1,0,1)); q=p0+d*(.135*t**.85+.016*t**.7*np.sin(a*wv*4+1))[:,None]; q[:,1]=1.045-(1.045-y1)*(1-hm)*t; G[j]=q
        pin=np.zeros((nv,nu)); pin[0]=1; pin[1]=.8; S_=drape(G,cols(K,b,('pol','kw','fau3','cuis'),False)+[al],pin,frames=50,mass=.6,tension=26,bend=3.,gap=.006,tag=nm)
        def dsp(u,v,S,T_,X,s0=cloth_disp(70)):
            e=np.minimum(np.minimum(S,S.max()-S),T_.max()-T_); band=ss(.050,.046,e)*ss(.004,.008,e); return s0(u,v,S,T_,X)+.0013*band+.0005*band*np.sign(np.sin(S/.011)*np.sin(T_/.011))+.0011*(g(e-.049,.0011)+g(e-.007,.0011))
        sheet(K,nm,'brocade',None,13,15,skirt_w,G=S_,rims=('u0','u1','v1'),roll=dict(u0=.0024,u1=.0024,v1=.0026),t=.003,lip=.014,disp=dsp,dens=1.1)
    for s,n in((1,'L'),(-1,'R')): # 頸垂帯：首から胸を通り膝まで
        ys=np.array([1.485,1.44,1.36,1.27,1.18,1.10,1.02,.93,.83,.73,.63,.545]); f=np.array([44,36,24,18,16,17,19,20,21,22,23,24.])*s*D2; p=tt.P(ty(np.maximum(ys,.86)),f,np.interp(ys,[.5,1.0,1.06,1.10,1.2,1.32,1.44,1.5],[.118,.112,.078,.060,.056,.060,.030,.022])); p[:,1]=ys; p[-5:,2]+=.018*np.array([.2,.4,.7,1,1.2]); nr=nz(p*V(1,0,1)+V(0,0,.05))
        def cw(P): W=skirt_w(P,1.06,.75); c=ss(1.02,1.20,P[:,1])[:,None]; W=W*(1-c); W[:,BONES.index('chest')]+=c[:,0]; return W
        strap(K,'stole'+n,p,nr,.078,cw,mat='brocade',nv=18,nu=3,t=.0032); e=p[-1]
        for i in range(7): x=nz(np.cross(p[-1]-p[-2],nr[-1]))*(i-3)*.0115; tube(K,f'ts{n}{i}','rope',[e+x+V(0,.004,.002),e+x+V(0,-.020,.003),e+x*1.06+V(0,-.046,.002)],lambda q:.0036*(1+.4*q),cw,nl=3,nc=4,hc=10,disp=lambda s_,f_,u:.0007*np.cos(f_*7)); K.last()['drop']=1
def dress(b,K,T):
    tt=T['tor']; hp={'hips':1.}; a=np.linspace(-180,180,37); yy=1.083+.010*np.sin(a*D2); pts=tt.P(ty(yy),a*D2,.0405); nr=nz(pts*V(1,0,1)); strap(K,'belt',pts,nr,.046,hp,nv=24,t=.004); buckle(K,'bk',pts[18]+nr[18]*.004,nr[18],pts[19]-pts[17],hp,(.064,.056),.0046,nl=12)
    f=np.linspace(0,2*np.pi,90); y=1.305+.150*np.sin(f-.75*np.pi-.35); off=np.where(np.cos(f)>0,.066+.004*np.cos(f),.034+.010*np.abs(np.sin(f))); chain(K,tt.P(ty(y),f,off),{'chest':1.},L=.058,wd=.038,r=.0062) # 錨鎖
    c=tt.P(ty(1.255),0.,.076); ch={'chest':1.} # 胸の錨十字
    def bar(pts,r,nl,nm): tube(K,nm,'brass',np.array([c+V(*q) for q in pts]),r,ch,nl=nl,nc=6,hc=16,disp=lambda s,f,u:.0005*fbm(np.stack([s,f*.005,0*s],-1),150,3,3))
    bar([(0,.050,-.006),(0,.02,0),(0,-.03,.001),(0,-.062,0)],.0056,4,'pcv'); bar([(-.030,.026,0),(0,.026,.001),(.030,.026,0)],.0050,3,'pch'); bar([(-.040,-.030,.002),(-.030,-.052,.001),(0,-.064,.0),(.030,-.052,.001),(.040,-.030,.002)],.0050,7,'pca'); w=np.linspace(0,2*np.pi,14,endpoint=False); tube(K,'pcr','brass',c+np.stack([np.cos(w)*.010,np.sin(w)*.010+.060,0*w-.007],-1),.0026,ch,nl=8,nc=4,closed=True)
    colony(K,'barn1',['copL','lamL0','lamL1'],V(.235,1.475,-.01),(.10,.085,.10),60,(.0067,0.0257),seed=11,big=.0125)
    colony(K,'barn2',['copR'],V(-.20,1.51,-.05),(.07,.05,.07),26,(.0057,0.0203),seed=12,big=.0125)
    colony(K,'barn3',['breast','plack'],V(-.12,1.20,.10),(.075,.11,.08),36,(.0057,0.0196),seed=13,big=.0125)
    colony(K,'barn4',['tasL','tasR'],V(.13,.90,.13),(.09,.10,.10),30,(.0057,0.0189),seed=14,big=.0125)
    colony(K,'barn5',['skull','visor'],V(.085,1.66,-.02),(.06,.07,.075),34,(.0052,0.0169),seed=15,big=.0125)
    colony(K,'barn6',['back'],V(.07,1.32,-.14),(.11,.13,.09),48,(.0062,0.0236),seed=16,big=.0125)
    colony(K,'barn7',['grvFR','polR'],V(-.13,.36,.05),(.07,.16,.09),34,(.0057,0.0189),seed=17,big=.0125)
    for i,(s,l,wd,o,h) in enumerate(((V(.20,1.50,.075),.50,.034,(.5,0,1),['copL','lamL*','breast']),(V(-.17,1.48,.07),.42,.028,(-.5,0,1),['copR','breast']),(V(-.10,1.40,-.155),.50,.034,(-.3,0,-1),['back','fau*']),(V(.12,1.02,.15),.40,.030,(.3,0,1),['tasL','fau*']),(V(-.14,1.02,.12),.36,.026,(-.6,0,1),['tasR','fau*']),(V(-.105,1.80,.01),.34,.022,(-1,0,.2),['skull']))): weed(K,f'weed{i}',h,s,l,wd,seed=i+20,out=o,stiff=i==5)
def make():
    b,K,T=build(); print('鎧',flush=True); cloths(b,K,T); print('布',flush=True); dress(b,K,T); return K
