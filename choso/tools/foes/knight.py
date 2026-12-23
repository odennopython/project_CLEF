"""沈んだ家の護り手：伏せた鐘の兜、片高の喉当て、重い錆びた板金、裂けた陣羽織、富士壺と昆布。"""
from parts import *
ST=dict(pad=.0150,roll=.0040,etch=[.0095],lames=4,seed=501,big=1.22,globe=.030,wide=1.05,rope=520,hoops=5,tass=.205,wing=.062,flute=0)
def bell_helm(K,st):
    hd={'head':1.}; sd=st['seed']+900; zc=V(0,0,.010)
    pr=[(.143,1.592),(.138,1.602),(.1235,1.627),(.1135,1.662),(.1085,1.720),(.1065,1.780),(.1015,1.828),(.087,1.866),(.060,1.892),(.026,1.904),(.004,1.906)]
    el=lambda a:.0085*g(a/D2,7)                                                    # 前の稜
    slit=lambda a,y:(np.abs(y-1.752-.010*np.cos(a*2))<.0068)&(np.abs(a/D2)<48)&(np.abs(a/D2)>4)
    def msk(u,v): 
        a=((u*2-1)*180)*D2; y=np.interp(v,vs,ys); m=slit(a,y)
        for i in range(4):
            for j in range(2): m|=((np.abs(np.abs(a/D2)-13-7*i)/1.35)**4+(np.abs(y-1.695+.020*j)/.0066)**4)<1
        return m
    p=np.array(pr); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L/=L[-1]; vs,ys=L,p[:,1]
    def dp(u,v,S,T_,X):
        a=np.arctan2(X[...,0],X[...,2]-.010); y=X[...,1]; h=dents(sd,.0009,12,seedn=16)(u,v,S,T_,X)
        for y0,k,w_ in((1.612,.0030,.0035),(1.622,.0022,.0025),(1.846,.0024,.0028)): h=h+k*g(y-y0,w_)
        h=h+.0045*ss(.0165,.0125,np.abs(y-1.752-.010*np.cos(a*2)))*ss(54,50,np.abs(a/D2))                 # 目の隙間を囲む補強
        for q in(60,180,-60): h=h+.0032*ss(.011,.0085,np.abs(((a/D2-q+180)%360-180))*D2*.108)*ss(1.632,1.64,y)*ss(1.885,1.87,y)   # 縦の帯
        return h-.006*msk(u,v)
    d=lathe(K,'helm','steel',pr,zc,hd,nu=31,nv=15,ov=1.13,mod=lambda a,v,r,y:r+el(a)*ss(1.60,1.64,y)*ss(1.90,1.85,y),roll=dict(v0=st['roll']*1.15),disp=dp,mask=(msk,'dark'),rope=0,t=.0024,dens=1.7,res=.0010)
    def riv(az,y): 
        u=(az/360+.5)%1; v=np.interp(y,ys,vs); q,n=surf(d,np.array(u),np.array(v),.0035); bump_add(d,*dome(q,n,.0042,.0028,flat=.3),'brass')
    for q in(60,180,-60): [riv(q,y) for y in(1.655,1.71,1.765,1.815,1.855)]
    for q in range(-165,180,30): riv(q,1.6365)
    a=np.linspace(0,2*np.pi,15)[:-1]; tube(K,'loop','brass',np.stack([np.sin(a)*.026,1.927+np.cos(a)*.026,0*a+.010],1),lambda s:.0072+.0015*np.cos(s*2*np.pi),hd,nl=13,nc=7,closed=True,hl=140,hc=20,ref=(0,0,1),disp=lambda s,f,u:.0005*np.sin(s*300)); lathe(K,'boss','brass',[(.026,1.897),(.024,1.905),(.012,1.910),(.0005,1.911)],zc,hd,nu=13,nv=4,rims=())
    lathe(K,'liner','dark',[(.110,1.612),(.099,1.68),(.096,1.79),(.076,1.845),(.02,1.875)],zc,hd,nu=11,nv=5,ov=1.1,rims=(),dens=.25)
def haute(K,st):
    """左肩だけの高い喉当て：突きを頸へ入れさせない"""
    w={'clavL':.6,'chest':.4}
    def P(u,v): a=(-62+150*u)*D2; r=.088+.010*(1-v)+.012*v**2; h=.050+.030*np.sin(np.pi*u)**.8; c=V(.120,1.500,-.006); return c+np.stack([np.sin(a+.65)*r*.98,h*v-.012*np.cos(a)+.012*(1-v)*0,np.cos(a+.65)*r*1.08],-1)
    e=1e-2; h=np.array(.5); n=np.cross(P(h+e,h)-P(h-e,h),P(h,h+e)-P(h,h-e)); d=sheet(K,'haute','steel',P,13,5,w,flip=n@(P(h,h)-V(.120,1.52,-.006))<0,roll=dict(v1=st['roll'],u0=st['roll']*.8,u1=st['roll']*.8,v0=st['roll']*.4),disp=dents(st['seed']+77,.0006,etch=st['etch'],seedn=5),rope=520); rivets(d,[(x,.14) for x in(.1,.3,.5,.7,.9)],.0040,.0026,'brass'); return d
def body(): return rigged({'armL':(.196,1.462,-.012),'foreL':(.402,1.222,-.018)},lv=2,grip=(.018,.020))
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); st=ST
    import player
    k0=player.helm,player.hood_w
    def c0(v,G):
        k=np.ones(len(v),bool)
        for n in 'LR':
            t,f=T['arm'+n].at(v); e=T['arm'+n].at(J['fore'+n])[0][0]; onarm=(G[:,BONES.index('arm'+n)]+G[:,BONES.index('fore'+n)])>.6; k&=~(onarm&(t>e+.105)); k&=~(onarm&(t>e-.155)&(t<e-.075))
        k&=~((v[:,1]>1.0)&(v[:,1]<1.44)&(np.abs(v[:,0])<.13)); return k
    def c1(v,G):
        k=np.ones(len(v),bool)
        for n in 'LR':
            t,f=T['leg'+n].at(v); kn=T['leg'+n].at(J['shin'+n])[0][0]; s=(v[:,0]>0)==(n=='L'); f=f/D2; k&=~(s&(t>kn+.13)); k&=~(s&(t>.20)&(t<kn-.10)&(np.abs(f)<78)); k&=~(s&(t>kn-.05)&(t<kn+.05)&(np.abs(f)<75))
        return k&(v[:,1]<.99)
    base_layer(K,b,('mail','mail'),(c0,c1),tris=(1500,900)); cuirass(K,T['tor'],st); fauld(K,T['tor'],st)
    for n in 'LR': spaulder(K,T['arm'+n],n,st); couter(K,T['arm'+n],n,st); vambrace(K,T['arm'+n],n,st); gauntlet(K,b,T['arm'+n],n,st); legs(K,b,T['leg'+n],n,st); boot(K,b,T['foot'+n],n,st,seed=n=='L')
    bell_helm(K,st); gorget(K,T,st); haute(K,st); return K,T
def tab(sd):
  def go(K,b,T):
    """陣羽織：胸と背から膝下まで垂れる二枚。裂けて、左の裾が短い"""
    tt=T['tor']; env=lambda y:np.interp(y,[.79,.84,.90,1.08,1.13,1.24,1.36,1.50],[.030,.060,.084,.072,.046,.040,.052,.040]); co=[envelope(T,.80,1.50,env)]+cols(K,b,('cuis','pol') if sd==0 else ('cuis','pol','grvB'),body=False)
    if 1:
        nm,cut=(('tabF',lambda x:.045*np.sin(x*23)+.03*np.sin(x*51+1)-.13*ss(.55,1,x)),('tabB',lambda x:.05*np.sin(x*17+2)+.035*np.sin(x*47)-.05*ss(.4,0,x)))[sd]
        nu,nv=34,52; u=np.linspace(0,1,nu); v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3)); f0=0 if nm=='tabF' else np.pi
        for j,t in enumerate(v):
            y=1.462-(1.462-.42)*t*(1-cut(u)); hw=(.128+.060*ss(.0,.5,t)); x=(2*u-1)*hw; rr=np.array([tt.r(ty(np.clip(yy,.80,1.54)),0. if sd==0 else np.pi) for yy in y]); z=(rr+.050+.050*ss(1.20,1.09,y)+.030*ss(.95,.6,y))*np.sqrt(np.clip(1-(x/.30)**2,.2,1)); G[j]=np.stack([x,y,(z if sd==0 else -z)-.010],-1)
        pin=np.zeros((nv,nu)); pin[:2]=1; pin[2:5]=.4; S=drape(G,co,pin,frames=52,q=6,self_=False,mass=.55,tension=24,bend=2.6,gap=.005,tag='tab3'+nm)
        def w(P): W=skirt_w(P); t=ss(1.02,1.14,P[:,1])[:,None]; W=W*(1-t); W[:,BONES.index('chest')]+=t[:,0]; return W
        d=sheet(K,nm,'wool',None,13,25,w,G=S,roll=dict(u0=.0018,u1=.0018,v0=.0018),rims=ALL,t=.0026,lip=.012,disp=cloth_disp(31+sd),flip=sd==1,dens=1.1)
        s=np.linspace(.03,.97,16); p,n=surf(d,s,np.full(16,.012),.0015); strap(K,nm+'b',p,n,.020,{'chest':1.},nv=9,t=.0026)
  return go
def dress(K,b,T):
    P={d['name']:d for d in K.p}
    sp=clump(P['copL'],[(.30,.55),(.72,.70)],16,(.07,.12),1)+clump(P['breast'],[(.80,.30)],12,(.05,.07),2)+clump(P['tasR'],[(.4,.8)],8,(.10,.08),3); thin=[]
    for c,n in sp:
        if all(np.linalg.norm(c-q)>.013 for q,_ in thin): thin.append((c,n))
    near=lambda P_:np.zeros(len(P_)) 
    for nm,keys,w in(('barA',('copL',),{'armL':1.}),('barC',('breast',),{'chest':1.}),('barT',('tasR',),{'hips':.25,'thighR':.75})):
        q=[(c,n) for c,n in thin if min((np.linalg.norm(P[k]['lv']-c,axis=1).min(),k) for k in('copL','breast','tasR'))[1] in keys]; barnacles(K,nm,q,w,seed=len(nm)+7)
    sph_=[(P['helm'],(.30,.16)),(P['helm'],(.62,.13))]; h=clump(P['helm'],[(.33,.22),(.68,.80)],10,(.03,.06),4); t2=[]
    for c,n in h:
        if all(np.linalg.norm(c-q)>.012 for q,_ in t2): t2.append((c,n))
    barnacles(K,'barH',t2,{'head':1.},seed=5,R=(.005,.013))
    r=np.random.default_rng(3)
    for i,(k,u,v,L) in enumerate((('haute',.45,.9,.30),('haute',.62,.9,.22),('copL',.35,.5,.26),('copR',.6,.6,.20),('back',.30,.92,.34),('back',.38,.93,.42),('back',.66,.92,.30),('fau2',.86,.5,.26),('fau2',.10,.5,.30))):
        p,n=surf(P[k],np.array(u),np.array(v),.002); kelp(K,f'kelp{i}',p,n,L,r.uniform(.022,.036),P[k]['w'],seed=i+20,nv=7)
CFG=dict(rust=.82,tarn=.9,water=.55,wet=.8,salt=.15,saltk=.5,wool=np.array([.030,.052,.078],np.float32),woolf=np.array([.085,.120,.150],np.float32))
V_=[([((0,1.0,0),22,4,3.7),((0,1.0,0),160,6,3.7)],dict(W=360,HH=520)),([((0,1.72,.02),25,2,.85),((.25,1.45,0),55,10,.9)],dict(W=440,HH=440)),([((0,1.2,0),0,2,2.0),((-.55,1.02,.05),-30,5,.6)],dict(W=440,HH=440))]
if __name__=='__main__': stage('knight',body,build,[tab(0),tab(1)],dress,V_)
