"""白塩の灯守：頭は灯籠、肩に見張りの廻廊、油引きの長外套、左半身を岩塩が食う。"""
from sew import *
from diver import surfpts, nearw, skin_parts
ST=dict(pad=.012,roll=.0036,etch=[],lames=3,seed=1001)
def body():
    b=rigged(dict(armL=(.245,1.468,-.012),foreL=(.462,1.190,-.018),handL=(.655,.925,.006),clavL=(.056,1.492,.004),thighL=(.112,.952,.004),shinL=(.132,.512,.012),footL=(.142,.09,-.016),toeL=(.154,.026,.112)),lv=2,grip=(.026,.026))
    A=dict(chest=.030,clavL=.026,clavR=.026,spine=.026,hips=.022,armL=.016,armR=.016,foreL=.012,foreR=.012,thighL=.016,thighR=.016,shinL=.008,shinR=.008); return bulk(b,lambda n:A.get(n,0))
HC=V(0,0,.012)
def lantern(K):
    """灯籠：八角の台座・枠・桟・割れた硝子・レンズの輪・瓦葺きのように重なる銅の屋根・風見"""
    hd={'head':1.}; oc=lambda a,v,r,y:r/np.cos(((a+np.pi/8)%(np.pi/4))-np.pi/8); d_=lambda s,a=.0008:(lambda u,v,S,T_,X:dents(s,a,14,seedn=8,etch=[])(u,v,S,T_,X))
    U=np.sort(np.r_[np.arange(9)/8,(np.arange(8)+.5)/8]) 
    def ol(nm,mat,pr,**k): return lathe(K,nm,mat,pr,HC,hd,nu=17,mod=oc,U=U,**k)
    lathe(K,'neck','steel',[(.074,1.545),(.072,1.60),(.078,1.66),(.092,1.70)],HC,hd,nu=15,nv=5,roll=dict(v0=.003),disp=d_(1))
    d=ol('base','steel',[(.098,1.690),(.150,1.702),(.176,1.722),(.180,1.742),(.170,1.756),(.160,1.768),(.164,1.786),(.150,1.792),(.05,1.794)],nv=12,rims=(),disp=d_(2,.0011),dens=1.3)
    for i in range(16): a=(i+.5)*np.pi/8; r=.177/np.cos(((a+np.pi/8)%(np.pi/4))-np.pi/8); p=HC+V(np.sin(a)*r,1.733,np.cos(a)*r); bump_add(d,*dome(p,V(np.sin(a),0,np.cos(a)),.0058,.0040),'brass')
    R0=.158/np.cos(np.pi/8)
    for i in range(8):
        a=(i+.5)*np.pi/4; p=HC+V(np.sin(a)*R0,0,np.cos(a)*R0); tube(K,f'post{i}','steel',np.stack([p+V(0,1.786,0),p+V(0,1.95,0),p+V(0,2.122,0)]),.0095,hd,nl=3,nc=6,hc=12,ref=(np.sin(a),0,np.cos(a)),caps=False,disp=lambda s,f,u,i=i:.0012*np.cos(f*4)+.0009*noise(np.stack([s*40,np.cos(f),np.sin(f)],-1),1.5,i))
        a2=(i+1.5)*np.pi/4; q=HC+V(np.sin(a2)*R0,0,np.cos(a2)*R0); m=(p+q)/2; out=nz(m*V(1,0,1)-HC*V(1,0,1))
        for j,y in enumerate((1.872,1.958,2.044)):
            if (i,j) in((1,1),(5,2),(6,0)): continue
            tube(K,f'mun{i}{j}','steel',np.stack([p+V(0,y,0),m+V(0,y,0),q+V(0,y,0)]),.0040,hd,nl=3,nc=4,hc=8,caps=False)
        tube(K,f'mv{i}','steel',np.stack([m+V(0,1.788,0),m+V(0,1.95,0),m+V(0,2.12,0)]),.0040,hd,nl=3,nc=4,hc=8,caps=False)
    ol('sill','steel',[(.166,2.108),(.176,2.114),(.176,2.128),(.160,2.134)],nv=4,rims=(),disp=d_(4,.0006))
    pr=[(.216,2.118),(.222,2.124),(.200,2.142),(.198,2.146),(.202,2.150),(.166,2.186),(.163,2.190),(.166,2.194),(.122,2.238),(.119,2.242),(.121,2.246),(.074,2.292),(.052,2.312),(.050,2.318)]
    d=ol('roof','brass',pr,nv=15,rims=('v0',),roll=dict(v0=.0032),t=.0030,lip=.030,disp=lambda u,v,S,T_,X:dents(7,.0014,12,seedn=16)(u,v,S,T_,X)+.0040*g(np.abs(((u*8)%1)-.5)-.5,.05),dens=1.2)
    lathe(K,'vent','brass',[(.046,2.306),(.046,2.350),(.060,2.356),(.058,2.366),(.030,2.384),(.010,2.394),(.018,2.408),(.018,2.424),(.004,2.436)],HC,hd,nu=13,nv=11,rims=(),disp=lambda u,v,S,T_,X:.0009*fbm(X,50,2,3)-.006*((np.abs(((u*10)%1)-.5)<.24)&(np.abs(X[...,1]-2.330)<.012)))
    tube(K,'vane','steel',np.stack([HC+V(0,2.43,0),HC+V(.002,2.47,0),HC+V(.012,2.522,-.004)]),lambda s:.0052*(1-.75*s),hd,nl=4,nc=5,hc=10); tube(K,'vane2','steel',np.stack([HC+V(-.052,2.476,.03),HC+V(0,2.480,0),HC+V(.060,2.474,-.034)]),lambda s:.0035+.004*np.exp(-((s-.95)/.08)**2),hd,nl=5,nc=5,hc=10)
    for j,(y,r) in enumerate(((1.822,.074),(1.850,.090),(1.880,.101),(2.020,.101),(2.050,.090),(2.078,.074))): s=np.linspace(0,2*np.pi,33)[:-1]; tube(K,f'lens{j}','brass',HC+np.stack([np.sin(s)*r,y+0*s,np.cos(s)*r],1),.0070,hd,nl=17,nc=5,closed=True,hl=220,hc=12,ref=(0,1,0),asp=1.4)
    for i in range(4): a=i*np.pi/2+.4; tube(K,f'lp{i}','brass',HC+np.stack([[np.sin(a)*.105,y,np.cos(a)*.105] for y in(1.80,1.95,2.10)]),.0042,hd,nl=3,nc=4,hc=8,caps=False)
    lathe(K,'burner','brass',[(.040,1.792),(.042,1.815),(.030,1.830),(.018,1.846),(.022,1.862),(.012,1.868)],HC,hd,nu=11,nv=7,rims=())
def gallery(K):
    """肩の廻廊：格子の床、二段の手摺。右前は折れて垂れている"""
    w={'chest':1.}; tl=lambda x,z:1.632+.085*z-.050*x; g0,g1=-118,-38; A_=np.linspace(g1,360+g0,49)*D2; pt=lambda a,r,dy=0.:np.stack([np.sin(a)*r,tl(np.sin(a)*r,np.cos(a)*r)+dy,np.cos(a)*r*.90],-1)
    for nm,r,dy,rad in(('ringO',.395,.0,.0135),('ringI',.225,.004,.0110),('railT',.392,.158,.0100),('railM',.392,.084,.0060)): tube(K,nm,'steel',pt(A_,r,dy),rad,w,nl=33,nc=6 if rad>.007 else 5,hl=700,hc=14,ref=(0,1,0),disp=lambda s,f,u,rad=rad:.0011*noise(np.stack([s*30,np.cos(f),np.sin(f)],-1),1.4,3)+rad*.10*np.maximum(noise(np.stack([s*9,np.cos(f),np.sin(f)],-1),1.2,8)-.3,0)*2)
    for i,a in enumerate(np.linspace(g1+3,360+g0-3,31)*D2):
        tube(K,f'slat{i}','steel',np.stack([pt(np.array(a),.228),pt(np.array(a),.310,-.003),pt(np.array(a),.392)]),.0048,w,nl=3,nc=4,hc=8,caps=False)
        if i%2==0: p=pt(np.array(a),.392); q=pt(np.array(a),.392,.158); tube(K,f'bal{i}','steel',np.stack([p,(p+q)/2,q]),lambda s:.0055+.0035*np.exp(-((s-.5)/.10)**2)+.002*np.exp(-((s-.1)/.06)**2),w,nl=5,nc=5,hc=10,caps=False)
    for i,a in enumerate((-20,40,95,150,205)): a*=D2; q=pt(np.array(a),.345,-.012); r=V(np.sin(a)*.17,1.470,np.cos(a)*.13); m=(q+r)/2+V(0,-.030,0); tube(K,f'brk{i}','steel',np.stack([r,m,q]),.0105,w,nl=6,nc=5,hc=12)
    # 折れ残り
    for i,(a,L,dr) in enumerate(((g1,.10,-.07),(360+g0,.13,-.10))): a*=D2; p=pt(np.array(a),.392,.158); t=V(np.cos(a),0,-np.sin(a))*(-1 if i==0 else 1); tube(K,f'snap{i}','steel',np.stack([p,p+t*L*.5+V(0,dr*.35,0),p+t*L+V(0,dr,0)]),lambda s:.0098*(1-.45*s),w,nl=4,nc=5,hc=10)
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); w=nearw(b); B=BONES.index; tt=T['tor']; v,q,W,nm=b['v'],b['q'],b['W'],b['names']; G=merge_w(W,nm); lantern(K); gallery(K)
    n=nz(smooth(normals(v,q),q,9)); a=G[:,[B(x+s) for x in('hand',) for s in 'LR']].sum(1); y=v[:,1]; sv=smooth(v,q,22); arm=G[:,[B(x+s) for x in('arm','fore') for s in 'LR']].sum(1)
    fold=.007*np.abs(np.sin(sv[:,1]*34+2.5*noise(sv,6)+np.abs(sv[:,0])*20))*(.4+arm)+.006*fbm(sv,10,3)-.0035*g((sv[:,0]-.055-.10*(y-1.1)),.004)*(v[:,2]>0)*(1-arm); k=(y>.96)&(y<1.56)&(a<.35); x,qq,i=sub(sv+n*(.020+fold)[:,None],q,k); organic(K,'coat','leather',x,qq,3400,G[i],angle=1.3)
    k=(y<1.02)&(y>.10)&(arm+a<.2); x,qq,i=sub(sv+n*(.008+.003*fbm(sv,20,3))[:,None],q,k); organic(K,'hose','quilt',x,qq,900,G[i],angle=1.3)
    skin_parts(K,b,lambda v,G:G[:,[B('handL'),B('handR')]].sum(1)>.4,2600,'hands')
    for s in 'LR':
        boot(K,b,T['foot'+s],s,ST,plates=False,seed=s=='L'); t=T['arm'+s]; ring(K,'cuff'+s,t,.80,.985,lambda u,v,t_,f:.036+.012*(1-v)**2,{'fore'+s:1.},17,5,mat='leather',roll=dict(v0=.0024,v1=.0024),t=.004,lip=.02,rims=('v0','v1'),disp=lambda u,v,S,T_,X:.0018*fbm(X,40,3,5)-.0012*g(T_-.012,.0010)+.0010*g(T_-.018,.0009))
    # 釦二列、襟、帯代わりの舫い綱、鍵束
    co=K.p[[d['name'] for d in K.p].index('coat')]; from mathutils.bvhtree import BVHTree; bv=BVHTree.FromPolygons([tuple(a_) for a_ in co['hv']],[tuple(a_) if a_[2]!=a_[3] else tuple(a_[:3]) for a_ in co['hq'].tolist()])
    for i in range(4):
        for s in(-1,1):
            x0=.055+.10*(1.16+i*.083-1.1)+s*.055; h=bv.ray_cast((x0,1.16+i*.083,.6),(0,0,-1),1.); 
            if h[0] is not None: p,nr=np.array(h[0]),np.array(h[1]); nr=nr if nr[2]>0 else -nr; stud(K,f'btn{i}{s}',p,nr,.0125,.0060,{'chest':1.})
    a=np.linspace(-np.pi,np.pi,45)[:-1]
    for k_ in range(4): tube(K,f'coil{k_}','rope',tt.P(ty(1.012+.034*k_+.014*np.sin(a*1+k_*1.7)),a,.044+.003*(k_%2)),.0165,{'hips':1.} if k_<2 else {'hips':.4,'spine':.6},nl=35,nc=6,closed=True,hl=760,hc=16,disp=lambda s_,f,u:.0036*np.sin(s_/.024*2*np.pi+f*3))
    c=tt.P(ty(.93),-52*D2,.085); hp={'hips':.6,'thighR':.4}; s=np.linspace(0,2*np.pi,25)[:-1]; o=nz(c*V(1,0,1)); x=np.cross(V(0,1,0),o); tube(K,'kring','brass',c+(np.cos(s)[:,None]*x+np.sin(s)[:,None]*V(0,1,0))*.050,.0052,hp,nl=17,nc=5,closed=True,hl=200,hc=12,ref=o)
    for i,t in enumerate((-.7,-.25,.2,.6)):
        p=c+(np.sin(t)*x-np.cos(t)*V(0,1,0))*.050+o*.006*i; L=(.13,.17,.11,.15)[i]; e=p+V(0,-L,0)+x*np.sin(t)*.03; tube(K,f'key{i}','brass',np.stack([p,(p+e)/2,e]),.0052,hp,nl=3,nc=5,hc=10); sd=x*(1 if i%2 else -1)
        for j in range(2): r=e+V(0,.010+.018*j,0); tube(K,f'kb{i}{j}','brass',np.stack([r,r+sd*(.022-.006*j)]),.0045,hp,nl=2,nc=4,hc=8)
    # 塩：左の肩から前腕、背、裾、灯籠の屋根へ
    dd={d['name']:d for d in K.p}; r=np.random.default_rng(11)
    pick=lambda m_,nn,seed,md:surfpts(b,m_,nn,seed,md)
    for nam,sp_,ww,sz in(('salS',pick(lambda v,n_:(v[:,0]>.10)&(v[:,0]<.33)&(v[:,1]>1.36)&(v[:,2]<.09),130,51,.020),w,(.026,.070)),('salA',pick(lambda v,n_:(v[:,0]>.36)&(v[:,0]<.60)&(v[:,1]>.96),120,52,.018),w,(.018,.048)),('salB',pick(lambda v,n_:(v[:,0]>-.12)&(v[:,0]<.24)&(v[:,1]>1.08)&(v[:,2]<-.05),110,53,.022),w,(.016,.046))): halite(K,nam,[(p+n_*.026,n_) for p,n_ in sp_],ww,seed=len(nam)+ord(nam[-1]),size=sz)
    halite(K,'salH',on(dd['roof'],34,54,lambda u,v,r_:v<.45 and u<.55),{'head':1.},seed=7,size=(.010,.026)); halite(K,'salG',[(p+V(0,.012,0),V(0,1,0)) for p in dd['ringO']['lv'][r.integers(0,len(dd['ringO']['lv']),44)] if p[0]>.05],{'chest':1.},seed=8,size=(.012,.034))
    return K,T
def c_coat(K,b,T):
    hem=lambda u:.07*np.sin(u*9+1)+.05*np.sin(u*27)+.03*np.sin(u*63+2); G,u,v=skirt_grid(T['tor'],1.055,.16,.030,.190,7,24,96,62,hem,seed=9,waves=9,amp=.030); pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8; S_=drape(G,cols(K,b,('boot',),True),pin,frames=54,mass=.9,tension=28,bend=5.,gap=.007,self_=False,q=5,tag='bc')
    for k in range(3): i0,i1=(0,32,64)[k],(33,65,96)[k]; sheet(K,f'tail{k}','leather',None,15,21,lambda P:skirt_w(P),G=S_[:,i0:i1],roll=dict(u0=.0022,u1=.0022,v1=.0024),rims=('u0','u1','v1') if k!=1 else ('v1',),t=.0040,lip=.016,disp=lambda u,v,S,T_,X:cloth_disp(71+k,.016)(u,v,S,T_,X))
def c_cape(K,b,T):
    """肩の短い外套（油引き）"""
    nu,nv=80,34; f=np.linspace(-162,162,nu)*D2; v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3)); 
    for j,x in enumerate(v): r=.105+.235*x**.8; G[j]=np.stack([np.sin(f+np.pi)*r*1.12,1.575-.05*x-.17*x**2+0*f,np.cos(f+np.pi)*r*.98-.01],1)
    pin=np.zeros((nv,nu)); pin[:2]=1; S_=drape(G,cols(K,b,('coat',),False),pin,frames=50,mass=.9,tension=26,bend=5.,gap=.007,self_=False,q=5,tag='bp')
    def w(P): W=nearw(b)(P); return W
    sheet(K,'cape','leather',None,33,13,w,G=S_,roll=dict(u0=.0022,u1=.0022,v1=.0024),rims=('u0','u1','v1'),t=.0040,lip=.016,disp=cloth_disp(77,.016))
CFG=dict(rust=.70,water=.30,wet=.5,salt=.55,saltk=.85)
V_=[([((0,1.25,0),22,4,4.8),((0,1.25,0),160,6,4.8)],dict(W=440,HH=560)),([((0,1.98,0),25,2,1.5),((.42,1.25,.05),50,8,1.4)],dict(W=440,HH=440))]
if __name__=='__main__': stage('boss_salt',body,build,[c_coat,c_cape],lambda K,b,T:None,V_)
