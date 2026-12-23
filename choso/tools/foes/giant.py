"""背負い：折れた船材を背に縛られた大男。首は胸より前へ落ち、頭は帆布で包まれている。"""
from monk import *
ST=dict(pad=.012,roll=.003,etch=[],lames=3,seed=901)
def body():
    b=rigged(dict(neck=(0,1.535,.075),head=(0,1.590,.145),clavL=(.070,1.500,.010),armL=(.290,1.480,.005),foreL=(.500,1.130,.0),handL=(.640,.795,.040),thighL=(.125,.952,.004),shinL=(.150,.512,.012),footL=(.160,.09,-.016),toeL=(.174,.026,.112)),lv=2,grip=(.026,.026))
    A=dict(chest=.060,clavL=.052,clavR=.052,spine=.075,hips=.050,neck=.034,armL=.036,armR=.036,foreL=.026,foreR=.026,thighL=.040,thighR=.040,shinL=.024,shinR=.024,handL=.012,handR=.012,footL=.014,footR=.014,toeL=.010,toeR=.010); 
    for n in 'LR':
        for f in FN+('thumb',):
            for i in range(3): A[f'{f}{i}{n}']=.0075
    b=bulk(b,lambda n:A.get(n,0)); v=b['v']; W=region(b,'chest','clavL','clavR','neck'); y=v[:,1]; hump=np.exp(-((v[:,0]/.24)**2+((y-1.50)/.16)**2))*ss(.04,-.10,v[:,2]); belly=np.exp(-((v[:,0]/.19)**2+((y-1.10)/.13)**2))*ss(-.02,.08,v[:,2]); n=vnorm(v,flesh.tris(b['q'])); b['v']=v+n*(.085*hump+.055*belly)[:,None]; return b
def beam(K,b):
    """船の肋材：手斧の削り目、割れた端、鉄の帯、折れ残った梁"""
    c=V(.02,1.690,-.385); an=33*D2; ax=V(np.cos(an),np.sin(an),0); up=V(-np.sin(an),np.cos(an),0); dz=V(0,0,1); w={'chest':1.}; sq=lambda x,p:np.sign(x)*np.abs(x)**p
    def mk(nm,c,ax,up,L0,L1,h,d,seed,nu,nv,bow=0.):
        jag=lambda u,s:.055*np.abs(noise(np.stack([np.cos(u*2*np.pi)*2.2,np.sin(u*2*np.pi)*2.2,0*u+s],-1),1.6,seed))+.018*noise(np.stack([np.cos(u*2*np.pi)*9,np.sin(u*2*np.pi)*9,0*u+s],-1),1.,seed+2)
        def P(u,v): a=u*2*np.pi; l=(L0+jag(u,0.)*2.2)*(1-v)+(L1-jag(u,5.)*2.2)*v; k=1-.10*ss(.90,1,v)-.10*ss(.10,0,v); return c+ax*l[...,None]+up*(sq(np.cos(a),.28)*h*k+bow*np.cos(l*1.6))[...,None]+dz*(sq(np.sin(a),.28)*d*k)[...,None]
        e=1e-3; m=np.array(.5); q=np.array(.08); nn=np.cross(P(q+e,m)-P(q-e,m),P(q,m+e)-P(q,m-e)); 
        return sheet(K,nm,'wood',P,nu,nv,w,closed=True,flip=nn@(P(q,m)-c-ax*np.dot(P(q,m)-c,ax))<0,rims=('v0','v1'),t=h*.35,lip=h*.8,roll={},disp=lambda u,v,S,T_,X:.0030*noise(np.stack([S*9,S*0+seed,T_*1.2],-1),6.,seed)-.0060*np.maximum(noise(np.stack([S*4,0*S+seed+3,T_*.6],-1),7.,seed+5)-.42,0)*3-.0022*np.abs(np.sin(T_/.055+3*noise(X,3,seed)))*g(noise(X,5,seed+7),.5),dens=1.1)
    mk('beam',c,ax,up,-.92,.90,.100,.080,3,17,13,.045)
    for i,(l,h) in enumerate(((-.60,.17),(-.24,.24),(.24,.15),(.60,.22))): mk(f'rib{i}',c+ax*l+up*.12,up,-ax,-.03,h,.044,.050,20+i,13,5)
    for i,l in enumerate((-.43,.44)):
        def P(u,v,l=l): a=u*2*np.pi; return c+ax*(l+(v-.5)*.050)[...,None]+up*(sq(np.cos(a),.28)*.106+.045*np.cos(l*1.6))[...,None]+dz*(sq(np.sin(a),.28)*.086)[...,None]
        d=sheet(K,f'iron{i}','steel',P,17,3,w,closed=True,roll=dict(v0=.0022,v1=.0022),rims=('v0','v1'),t=.004,flip=False,disp=dents(i+5,.0009,seedn=8,etch=[])); e=1e-3; q=np.array(.08); m=np.array(.5); 
        rivets(d,[(x,.5) for x in(.06,.19,.31,.44,.56,.69,.81,.94)],.0075,.0048,'steel')
    return c,ax,up
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); w=nearw(b); H0=J['head']; B=BONES.index; tt=T['tor']
    skin_parts(K,b,lambda v,G:~((v[:,1]>.78)&(v[:,1]<.98)&(np.abs(v[:,0])<.14))&(G[:,B('head')]<.55),5000); c,ax,up=beam(K,b)
    # 縄で背負う：胸を斜めに渡る二本と、胴の一巻き
    from mathutils.bvhtree import BVHTree; G0=merge_w(b['W'],b['names']); noarm=G0[:,[B(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1)<.45; bv=BVHTree.FromPolygons([tuple(x) for x in b['v']],[tuple(x) if x[2]!=x[3] else tuple(x[:3]) for x in b['q'][noarm[b['q']].all(1)].tolist()])
    def around(p0,nrm,off,n=56):
        """平面で切った胴回りへ縄を沿わせる。背は船材の外を回す"""
        nrm=nz(V(*nrm)); x=nz(np.cross(nrm,V(0,0,1))); yv=np.cross(nrm,x); r=[]
        for a in np.linspace(0,2*np.pi,n,endpoint=False):
            d=np.cos(a)*x+np.sin(a)*yv; far=p0+d*1.1; h=bv.ray_cast(tuple(far),tuple(-d),1.1); R=1.1-h[3] if h[0] is not None else .2; back=-d[2]; l=(p0+d*R-c)
            if back>.25: R=max(R,(abs(c[2])+.085)/max(back,.3)*ss(.25,.7,back)*(1 if abs(np.dot(p0+d*(abs(c[2])/max(back,.3))-c,up))<.15 else .72))
            r.append(R)
        r=gaussian_filter1d(np.array(r),1.6,mode='wrap'); a=np.linspace(0,2*np.pi,n,endpoint=False); return p0+(np.cos(a)[:,None]*x+np.sin(a)[:,None]*yv)*(r+off)[:,None]
    for i,(p0,nr) in enumerate(((V(0,1.42,0),(.60,.80,.10)),(V(0,1.40,0),(-.62,.78,.08)),(V(0,1.26,0),(.06,1,.05)),(V(0,1.225,0),(-.03,1,.05)))): tube(K,f'lash{i}','rope',around(p0,nr,.014),.0165,{'chest':1.} if i<2 else {'chest':.6,'spine':.4},nl=43,nc=7,closed=True,hl=900,hc=18,disp=lambda s,f,u:.0036*np.sin(s/.024*2*np.pi+f*3)+.0008*np.sin(s*900+f*5))
    # 帆布の包み
    v,q,W,nm=b['v'],b['q'],b['W'],b['names']; G=merge_w(W,nm); k=(G[:,B('head')]+G[:,B('neck')]>.45)&(v[:,1]>1.50); n=nz(smooth(normals(v,q),q,10)); sv=smooth(v,q,46); x,qq,i=sub(sv+n*(.016+.0055*np.abs(np.sin(sv[:,1]*62+sv[:,0]*24+2.2*noise(sv,8)))**.7+.0045*np.abs(np.sin(sv[:,1]*21-sv[:,0]*60+3*noise(sv,6)))+.0035*fbm(sv,30,3))[:,None],q,k); organic(K,'sack','linen',x,qq,900,G[i],angle=1.3,dens=1.5)
    hv,hq=x,qq; bh=BVHTree.FromPolygons([tuple(a) for a in hv],[tuple(a) for a in hq.tolist()]); hc=H0+V(0,.075,.02)
    for j,(dy,tl) in enumerate(((-.035,.18),(.018,-.22),(.062,.10))):
        P_=[]; 
        for a in np.linspace(0,2*np.pi,30,endpoint=False): d=V(np.sin(a),0,np.cos(a)); o=hc+V(0,dy+tl*.1*np.sin(a),0); h=bh.ray_cast(tuple(o+d*.4),tuple(-d),.4); P_.append(np.array(h[0]) if h[0] is not None else o+d*.1)
        P_=gaussian_filter1d(np.array(P_),1.,axis=0,mode='wrap'); tube(K,f'hrope{j}','rope',P_+nz((P_-hc)*V(1,0,1))*.004,.0075,{'head':1.},nl=21,nc=5,closed=True,hl=330,hc=12,disp=lambda s,f,u:.0015*np.sin(s/.012*2*np.pi+f*3))
    for s in 'LR':
        t=T['leg'+s]; kn=t.at(J['shin'+s])[0][0]; bandage(K,'wrap'+s,t,kn+.07,.92,7.5,.062,.007,{'shin'+s:1.},seed=ord(s),nl=48); a=T['arm'+s]; e=a.at(J['fore'+s])[0][0]; bandage(K,'awrap'+s,a,e+.13,.955,6.,.050,.007,{'fore'+s:1.},seed=ord(s)+5,nl=42)
    P={d['name']:d for d in K.p}; r=np.random.default_rng(4); sp=clump(P['beam'],[(.2,.25),(.7,.6),(.45,.85)],20,(.05,.05),7); t2=[]
    for c_,n_ in sp:
        if all(np.linalg.norm(c_-q_)>.016 for q_,_ in t2): t2.append((c_,n_))
    barnacles(K,'barB',t2,{'chest':1.},seed=5,R=(.009,.022))
    for j in range(16): p,n_=surf(P['beam'],np.array(r.uniform(0,1)),np.array(r.uniform(.06,.94)),.002); kelp(K,f'kelp{j}',p,n_,r.uniform(.26,.62),r.uniform(.022,.042),{'chest':1.},seed=j+200,nv=8)
    return K,T
def c_loin(K,b,T):
    hem=lambda u:.08*np.sin(u*13+1)+.05*np.sin(u*31)+.03*np.sin(u*67+2); G,u,v=skirt_grid(T['tor'],1.02,.50,.018,.080,5,16,80,44,hem,seed=8,amp=.018); pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8; S_=drape(G,[(b['v'],b['q'])],pin,frames=46,mass=.6,tension=22,bend=2.4,gap=.006,self_=False,q=4,tag='gl'); sheet(K,'loin','linen',None,31,14,lambda P:skirt_w(P),G=S_,roll=dict(u0=.002,u1=.002,v1=.002),rims=('u0','u1','v1'),t=.003,lip=.014,disp=cloth_disp(61))
    a=np.linspace(-np.pi,np.pi,37)[:-1]; [tube(K,f'girt{k}','rope',T['tor'].P(ty(1.005+.030*k+.012*np.sin(a+k*2)),a,.026),.0130,{'hips':1.},nl=29,nc=6,closed=True,hl=640,hc=16,disp=lambda s,f,u:.0028*np.sin(s/.020*2*np.pi+f*3)) for k in range(2)]
CFG=dict(rust=.95,water=.35,wet=.8,salt=.05,saltk=.4,linen=np.array([.170,.145,.100],np.float32))
V_=[([((0,1.2,0),22,4,4.6),((0,1.2,0),160,6,4.6)],dict(W=440,HH=520)),([((0,1.62,.15),25,2,1.2),((-.62,.78,.05),-40,5,.8)],dict(W=440,HH=440))]
if __name__=='__main__': stage('giant',body,build,[c_loin],lambda K,b,T:None,V_)
