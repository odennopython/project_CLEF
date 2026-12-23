"""主人公：鐘を継ぐ者。面頬の兜、赤い毛織の頭巾、使い込んだ板金、鎖帷子、革の長靴。"""
from armor import *
ST=dict(pad=.0108,globe=.019,flare=.0062,roll=.0031,etch=[.0085],lames=5,seed=11,big=1.)
def base_layer(K,b,mats,cut,tris=(2000,1300),pad=(.0045,.006),waist=1.0):
    """鎖帷子の胴と袖、脚衣。体の形を外へ広げて厚みにする"""
    v,q,W,nm=b['v'],b['q'],b['W'],b['names']; G=merge_w(W,nm); B=BONES.index; nr=normals(v,q); sv=smooth(v,q,14); nr=smooth(nr,q,6); nr=nz(nr)
    arm=G[:,[B('armL'),B('foreL'),B('armR'),B('foreR')]].sum(1); hand=G[:,[B('handL'),B('handR')]].sum(1); leg=G[:,[B(x+s) for x in('thigh','shin','foot','toe') for s in 'LR']].sum(1)
    up=(v[:,1]>waist-.03)&(v[:,1]<1.56)&(hand<.3)|(arm>.5)&(hand<.3); 
    for nam,k,mat,pd,tr in(('shirt',up&cut[0](v,G),mats[0],pad[0],tris[0]),('hose',(v[:,1]<waist+.05)&(v[:,1]>.16)&(arm<.3)&(hand<.1)&cut[1](v,G),mats[1],pad[1],tris[1])):
        x,f,i=sub(sv+nr*pd,q,k); organic(K,nam,mat,x,f,tr,G[i],angle=1.3,dens=.7)
C0=V(0,1.695,.012)
def head_r(b,pad,sm=3.):
    from mathutils.bvhtree import BVHTree
    v,q=b['v'],b['q']; k=(v[:,1]>1.56)&(np.abs(v[:,0])<.074+.02*(v[:,1]>2)); bv=BVHTree.FromPolygons([tuple(x) for x in v],[tuple(x) for x in q[k[q].all(1)].tolist()]); na,ne=96,60; R=np.full((ne,na),np.nan)
    for i,e in enumerate(np.linspace(-62,90,ne)*D2):
        for j in range(na):
            a=j/na*2*np.pi; r=bv.ray_cast(tuple(C0),(np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)),.4); R[i,j]=r[3] if r[0] is not None else np.nan
    R=np.where(np.isnan(R),.1,R); R=np.clip(R,.088,.125); R=gaussian_filter(np.concatenate([R]*3,1),(sm,sm))[:,na:2*na]; R=np.maximum(R,.098)+pad
    RR=np.concatenate([R,R[:,:3]],1)
    def rr(az,el): az,el=np.broadcast_arrays(np.asarray(az,float),np.asarray(el,float)); return map_coordinates(RR,[np.clip((el.ravel()/D2+62)/152,0,1)*(ne-1),(az.ravel()/(2*np.pi)%1)*na],order=1,mode='nearest').reshape(az.shape)
    return rr
def sph(az,el,r): return C0+np.stack([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)],-1)*np.asarray(r)[...,None]
def helm(K,b,st):
    hd={'head':1.}; R=head_r(b,.0125); rr=st['roll']; keel=lambda az,el,r:.0075*g(np.sin(az)*np.cos(el)*r,.010)*ss(0,.5,np.sin(el))
    lowb=lambda az:-46+(56)*(1-ss(50,68,np.abs(az)))
    def P(u,v): az=(u*2-1)*180; el=lowb(az)*(1-v)+89.5*v; a,e=az*D2,el*D2; r=R(a,e)*(1+.05*ss(.2,-.8,e)); r=r+keel(a,e,r)+.010*ss(-20*D2,-50*D2,e)*ss(100,180,np.abs(az)); return sph(a,e,r)
    U=np.r_[np.linspace(0,.30,7),np.linspace(.34,.66,9),np.linspace(.70,1,7)]; d=sheet(K,'skull','steel',P,23,9,hd,U=U,V=np.linspace(0,1,9)**.92,closed=True,roll=dict(v0=rr),rims=('v0',),disp=dents(st['seed']+300,.0006,seedn=8,etch=[])); rivets(d,[(x,.10) for x in np.r_[np.linspace(.03,.29,7),np.linspace(.71,.97,7)]],.0032,.002,'brass')
    # 面頬：額の帯と下の面。目の隙間は本当の穴
    win=lambda az:ss(6,12,np.abs(az))*ss(60,46,np.abs(az)); sl=lambda az:-.5+.035*np.abs(az)
    def Rv(a,e): az=a/D2; el=e/D2; return R(a*.9,np.maximum(e,-20*D2)+.12*np.minimum(e+20*D2,0))+.0065+.024*g(az,30)*g(el+15,24)+.0065*g(az,5.5)*ss(18,2,el)+.004*g(np.abs(az)-30,14)*g(el+20,14)
    def Pb(u,v): az=(u*2-1)*(84-4*v); lo=sl(az)+2.7*win(az)+.25; el=lo*(1-v)+(21+9*np.exp(-np.abs(az)/16))*v; return sph(az*D2,el*D2,Rv(az*D2,el*D2)+.0012)
    def Pl(u,v): az=(u*2-1)*(62+22*ss(0,.8,v)); hi=sl(az)-2.7*win(az)+.6*(1-win(az)); bot=-47-7*g(az,26)-0*az; el=bot*(1-v)+hi*v; return sph(az*D2,el*D2,Rv(az*D2,el*D2))
    U=np.r_[0,np.linspace(.08,.44,7),.5,np.linspace(.56,.92,7),1]; sd=st['seed']+320
    d=sheet(K,'brow','steel',Pb,17,4,hd,U=U,roll=dict(v0=rr*.75,v1=rr*.7,u0=rr*.5,u1=rr*.5),disp=dents(sd,.0004,seedn=3),dens=1.5,lip=.006); rivets(d,[(x,.72) for x in(.12,.26,.38,.62,.74,.88)],.0034,.0021,'brass')
    def slot(u,v):
        az=(u*2-1)*(62+22*ss(0,.8,v)); el=-47-7*g(az,26); el=el*(1-v)+sl(az)*v; m=np.zeros(np.shape(u),bool)
        for a0 in(17,23,29,35): 
            for e0,h in((-15,3.4),(-25,3.4)): m|=(((np.abs(az)-a0+.25*(el-e0))/1.05)**4+((el-e0)/h)**4)<1
        return m
    def dv(u,v,S,T_,X): return dents(sd+1,.0006,seedn=7,etch=[])(u,v,S,T_,X)-.0030*slot(u,v)
    d=sheet(K,'visor','steel',Pl,17,9,hd,U=U,V=np.r_[np.linspace(0,.86,7),.94,1],roll=dict(v0=rr*.8,v1=rr*.75,u0=rr*.6,u1=rr*.6),disp=dv,mask=(slot,'dark'),dens=1.5,lip=.006,res=.0007); rivets(d,[(.05,.5),(.95,.5),(.10,.12),(.90,.12)],.0036,.0023,'brass')
    for s in(1,-1): a=s*79*D2; c=sph(a,3*D2,Rv(a,3*D2)+.003); stud(K,f'piv{s}',c,nz(c-C0),.0125,.0065,hd)
    # 兜の中の闇
    def Pi(u,v): az=(u*2-1)*105*D2; el=(-46+75*v)*D2; return sph(az,el,R(az,el)-.012)
    sheet(K,'void','dark',Pi,8,5,hd,rims=(),dens=.25)
def gorget(K,T,st):
    rr=st['roll']; ne=lambda v:0
    def mk(y0,y1,r0,r1,z0,z1):
        def P(u,v): a=(u*360-180)*D2; r=r0*(1-v)+r1*v; y=y0*(1-v)+y1*v+.022*np.cos(a)*(1-v)*-1; return np.stack([np.sin(a)*r*1.02,y,np.cos(a)*r*1.0+z0*(1-v)+z1*v],-1)
        return P
    for i,(p,w) in enumerate(((mk(1.462,1.525,.128,.094,-.012,-.008),{'chest':1.}),(mk(1.505,1.560,.0925,.0895,-.010,-.004),{'chest':.5,'neck':.5}),(mk(1.545,1.596,.0865,.0855,-.004,.002),{'neck':1.}))): sheet(K,f'gor{i}','steel',p,18,3,w,closed=True,roll=dict(v1=rr*.8,v0=rr*.5),disp=dents(st['seed']+340+i,.0004,seedn=4))
def hood_grid(b,off=.030,nu=112,nv=84,open_=(.074,.118),full=1.10,hem=1.415,seed=0,hemf=None,sh=.222,crest=0.):
    """頭巾の型紙：左右二枚を頂と前で縫い合わせた形。v: 裾→頂、u: 左前→背→右前"""
    s=np.linspace(0,1,41)
    def half(y,hx,zf,zb,xf,yb=None,n=2.3):
        a=np.arctan2(xf/hx,1)*1. ; t=s*np.pi/2*2; th0=np.arcsin(np.clip(xf/hx,0,1))
        th=th0+(np.pi-th0)*s; x=hx*np.abs(np.sin(th))**(2/n); c=np.cos(th); zc=(zf+zb)/2; hz=(zf-zb)/2; z=zc+hz*np.sign(c)*np.abs(c)**(2/n); yy=np.full_like(s,y) if yb is None else y+(yb-y)*ss(0,1,s); return np.stack([x,yy,z],1)
    o=off; hx,hy=open_
    side=lambda c,y0,y1:np.where(1,np.c_[c[:,0],y0+(y1-y0)*np.clip(np.abs(c[:,0])/np.abs(c[:,0]).max(),0,1)**1.6,c[:,2]],c)
    K=[(0,side(half(0,sh,.215,-.225,0),hem,hem+.085)),(.13,side(half(0,sh*.86,.185,-.190,0),hem+.055,hem+.110)),(.25,side(half(0,.150,.150,-.145,0),1.500,1.535)),(.36,half(1.553,.112,.126,-.116,0)),
       (.46,half(1.60,.112,.140,-.120,.030)),(.56,half(1.655,.126,.126,-.136,hx*.98)),(.70,half(1.73,.136,.108,-.150,hx*1.06)),(.84,half(1.795,.116,.102,-.146,hx*.80)),(.94,half(1.838,.064,.096,-.122,hx*.40,1.820))]
    cz=np.linspace(.088,-.128,41); cy=1.856-.9*np.clip(np.abs(cz+.012)-.045,0,1)**1.45*4.+crest*0; K.append((1.,np.stack([0*cz,np.maximum(cy,1.74),cz],1)))
    from scipy.interpolate import PchipInterpolator as PC
    f=PC([k for k,_ in K],np.stack([c for _,c in K]),axis=0); v=np.linspace(0,1,nv); H_=f(v) # nv×41×3
    u=np.linspace(0,1,nu); G=np.zeros((nv,nu,3))
    for i,x in enumerate(u):
        sd=1 if x<=.5 else -1; w=(x if x<=.5 else 1-x)*2*40; a=int(min(np.floor(w),39)); p=H_[:,a]*(1-(w-a))+H_[:,a+1]*(w-a); G[:,i]=p*V(sd,1,1)
    a=np.arctan2(G[...,0],G[...,2]+.01); vv=v[:,None]; c=V(0,0,-.005); h=nz(np.stack([G[...,0],0*a,G[...,2]+.005],-1)); w=ss(.40,.05,vv)*.016*np.sin(a*9+1.3+2*noise(np.stack([a,vv*2+0*a,0*a],-1),1.2,seed))+ss(.30,.5,vv)*ss(.98,.8,vv)*.005*np.sin(vv*42+3*np.cos(a)); G=G+h*w[...,None]; G[...,0]*=1+(full-1)*ss(.55,.35,vv); 
    if hemf is not None: G=G+(nz(G*V(1,0,1))*-hemf(u)[None,:,None])*ss(.22,0,vv)[...,None]; 
    m=np.arange(nu*nv).reshape(nv,nu); sew=[(m[j,0],m[j,-1]) for j in range(nv) if v[j]<.455]; 
    for j,_ in enumerate(v):
        if v[j]<.455: G[j,0]=G[j,-1]=(G[j,0]+G[j,-1])/2
    sew+=[(m[-1,i],m[-1,nu-1-i]) for i in range(nu//2)]
    for i in range(nu//2): G[-1,i]=G[-1,nu-1-i]=(G[-1,i]+G[-1,nu-1-i])/2
    return G,sew,v,u
skirt_w2=lambda P:skirt_w(P,1.03,.90,(.40,.20,.30),.035)
def with_skirt(x,G,f=None):
    """腿の付け根では、下の脚衣を裾と同じ重みで動かす（脚を上げた時に布を突き抜けない）"""
    a=ss(.62,.80,x[:,1])[:,None]*ss(1.04,1.0,x[:,1])[:,None]; return G*(1-a)+(f or skirt_w2)(x)*a
def skirt_side(P,left):
    """前後の割れ目で左右に分かれた布：腰では体に沿い、割れ目から下は片側の脚だけに付く（脚の間の布を引き伸ばさない）"""
    W=skirt_w2(P); a=ss(.90,.76,P[:,1]); B=BONES.index
    for q in('thigh','shin'): s=W[:,B(q+'L')]+W[:,B(q+'R')]; W[:,B(q+'L')]=W[:,B(q+'L')]*(1-a)+s*a*(1. if left else 0.); W[:,B(q+'R')]=W[:,B(q+'R')]*(1-a)+s*a*(0. if left else 1.)
    return W
def star(G,v0=.50,sg=.15,c=(0,1.690,-.012)):
    """頭巾の後ろ半分の折れ込みを消す：頭の中心からの距離を、方向の近い点どうしで均す。縫い目が終わる後頭の真ん中に強く、ほかは襞を残すため弱く（顔の縁と襟は触らない）"""
    nv,nu=G.shape[:2]; v=np.linspace(0,1,nv)[:,None]; c=np.array(c); w=ss(v0,v0+.10,v)*ss(.045,-.015,G[...,2])*(.18+.82*ss(.075,.030,np.abs(G[...,0]))*ss(1.76,1.72,G[...,1])); X=G-c
    Y=X.copy()
    for _ in range(40): # 方向の詰まりも、行と列でほどく（縫い目の最後の行は動かさない）
        Z=Y.copy(); Z[1:-1]=.5*Y[1:-1]+.25*(Y[2:]+Y[:-2]); Z2=Z.copy(); Z2[:,1:-1]=.5*Z[:,1:-1]+.25*(Z[:,2:]+Z[:,:-2]); Y=Y+(Z2-Y)*w[...,None]
    d=nz(Y); r=np.linalg.norm(X,axis=-1); k=np.broadcast_to(v>.42,r.shape); D0=nz(X)[k]; r0=r[k]; A=np.linalg.norm(np.cross(np.gradient(G,axis=1),np.gradient(G,axis=0)),axis=-1)[k]+1e-9
    W=np.exp(-2*(1-d.reshape(-1,3)@D0.T)/(2*sg*sg)*1.)*A; rs=((W@r0)/W.sum(1)).reshape(nv,nu); return G+(c+d*rs[...,None]-G)*w[...,None]
def hood_w(P):
    W=np.zeros((len(P),len(BONES)),np.float32); B=BONES.index; h=ss(1.525,1.64,P[:,1]); x=P[:,0]; o=ss(.150,.228,np.abs(x))*(1-h)*ss(1.40,1.455,P[:,1]); W[:,B('head')]=h*.9; W[:,B('neck')]=h*.1+(1-h)*ss(1.47,1.54,P[:,1])*.5; r=1-W.sum(1)
    W[:,B('chest')]=r*(1-o*.88)
    for n,s in(('L',1),('R',-1)): k=(s*x>0); W[k,B('arm'+n)]=(r*o*.78)[k]; W[k,B('clav'+n)]=(r*o*.10)[k]
    return W
def cols(K,b,names,body=True,yr=(0,2)):
    r=[]; v=[];q=[];o=0
    for d in K.p:
        if any(d['name'].startswith(n) for n in names): v.append(d['lv']); q.append(d['lq']+o); o+=len(d['lv'])
    r.append((np.concatenate(v),np.concatenate(q))) if v else 0
    if body: # 計算用は粗い体で足りる（布の間隔は 4mm 以上）
        c=b.get('col'); c=c or pose_body(grip=b.get('gp',(.0225,.0225)),lv=0,slim=b.get('slim',0.)); b['col']=c; k=(c['v'][:,1]>yr[0])&(c['v'][:,1]<yr[1]); x,f,_=sub(c['v'],c['q'],k); r.append((x,f))
    return r
def cloth_disp(seed,hemw=.010,f=1.):
    """縁かがり・縫い目・細かな皺（織り目は質感の側で入れる）"""
    def d(u,v,S,T_,X):
        e=np.minimum(np.minimum(S,S.max()-S),T_); h=.0010*fbm(X,45*f,3,seed)*1.; h=h+.0012*ss(hemw+.0015,hemw-.0005,e)-.0011*g(e-hemw,.0009); return h+.0006*np.sin((S if 1 else T_)/.006*2*np.pi)*g(e-hemw,.0010)
    return d
def skirt_grid(T,y0,y1,off0,flare,gap0,gap1,nu,nv,hem,waves=9,amp=.020,seed=0,front=0):
    u=np.linspace(0,1,nu); v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3))
    for j,t in enumerate(v):
        a=(gap0+(gap1-gap0)*t+(360-2*(gap0+(gap1-gap0)*t))*u)*D2; ln=(y0-y1)*(1+hem(u)); y=y0-ln*t; p0=T.P(ty(np.full(nu,y0)),a,off0); d=nz((p0-V(0,y0,0))*V(1,0,1)); w=amp*t**.7*np.sin(waves*a+seed+1.5*np.sin(a*2+seed)); q=p0+d*(flare*t**.85+w)[:,None]; q[:,1]=y; G[j]=q
    return G,u,v
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); st=ST
    arm=lambda n:T['arm'+n]
    def c0(v,G): # 板金の下で見えない所を捨てる
        k=np.ones(len(v),bool); a=G[:,BONES.index('foreL')]+G[:,BONES.index('foreR')]; 
        for n in 'LR':
            t,f=T['arm'+n].at(v); e=T['arm'+n].at(J['fore'+n])[0][0]; onarm=(G[:,BONES.index('arm'+n)]+G[:,BONES.index('fore'+n)])>.6; k&=~(onarm&(t>e+.105)); k&=~(onarm&(t>e-.155)&(t<e-.075))
        r=np.hypot(v[:,0],v[:,2]); k&=v[:,1]<1.495; k&=~((v[:,1]>1.12)&(v[:,1]<1.42)&(np.abs(v[:,0])<.13)); k&=~((np.abs(v[:,0])<.10)&(v[:,1]>1.0)&(v[:,1]<1.44)); return k
    def c1(v,G):
        k=np.ones(len(v),bool)
        for n in 'LR':
            t,f=T['leg'+n].at(v); kn=T['leg'+n].at(J['shin'+n])[0][0]; s=(v[:,0]>0)==(n=='L'); f=f/D2; k&=~(s&(t>kn+.13)); k&=~(s&(t>.20)&(t<kn-.10)&(np.abs(f)<78)); k&=~(s&(t>kn-.05)&(t<kn+.05)&(np.abs(f)<75))
        return k&(v[:,1]<.99)
    base_layer(K,b,('mail','quilt'),(c0,c1))
    cuirass(K,T['tor'],st); fauld(K,T['tor'],st)
    for n in 'LR': spaulder(K,T['arm'+n],n,st); couter(K,T['arm'+n],n,st); vambrace(K,T['arm'+n],n,st); gauntlet(K,b,T['arm'+n],n,st); legs(K,b,T['leg'+n],n,st); boot(K,b,T['foot'+n],n,st,seed=n=='L',leg=T['leg'+n])
    helm(K,b,st); gorget(K,T,st)
    return K,T
def cloths(K,b,T):
    J=K.J; co=cols(K,b,('cop','lam','breast','back','skull','visor','brow','gor','piv'),True,(1.2,1.9))
    hf=lambda u:-.030*np.exp(-((u-.5)/.20)**2)+.013*np.sin(u*37)+.012*np.sin(u*91+1)+.009*np.sin(u*173+2)-.020*np.exp(-((np.minimum(u,1-u))/.05)**2)
    G,sew,v,u=hood_grid(b,hemf=hf); pin=np.zeros(G.shape[:2]); e=np.minimum(u,1-u); pin[:]=np.maximum((ss(.80,.97,v)[:,None]*ss(.12,0,e)[None])*.6,.45*(ss(.28,.36,v)*ss(.60,.50,v))[:,None]*(.45+.55*ss(.16,.03,e))[None])
    G=drape(G,co,pin,sew=sew,bend=2.6,gap=.0120,fin=(.52,24),tag='h6'); G=star(G)
    d=sheet(K,'hood','wool',None,45,33,hood_w,G=G,roll=dict(u0=.0022,u1=.0022),rims=('v0','u0','u1'),t=.0026,lip=.02,disp=cloth_disp(5),V=np.r_[np.linspace(0,1,33)],dens=1.2)
    # 鎖の裾
    G,u,v=skirt_grid(T['tor'],1.05,.80,.0095,.036,0,0,97,28,lambda u:.03*np.sin(u*17),waves=8,amp=.007,seed=1); G[:,-1]=G[:,0]
    sheet(K,'mskirt','mail',None,33,6,skirt_w2,G=G,closed=True,rims=('v1',),t=.0015,roll=dict(v1=.0012),dens=.55)
    # 腰から下の布（前は開く、背と脇に裂け目）
    co=cols(K,b,('cuis','pol','pl','grv','fau3','kw','mskirt'),True,(.2,1.05))+[ball(J['shin'+n]+V(0,.012,.004),.104) for n in 'LR']
    hem=lambda u:.10*np.exp(-((u-.5)/.22)**2)+.05*np.sin(u*9+1)+.07*np.sin(u*23)*.5+.05*np.sin(u*57+2)*.6-.10*np.exp(-(np.minimum(u,1-u)/.05)**2)
    G,u,v=skirt_grid(T['tor'],1.012,.395,.0140,.185,9,19,132,70,hem,waves=13,amp=.024,seed=2); m=np.arange(G.shape[0]*G.shape[1]).reshape(G.shape[:2]); 
    for i,vt in((34,.52),(66,.19),(97,.58)): # 裂け目
        G[:,i+1]=G[:,i]
    sew=[(m[j,i],m[j,i+1]) for i,vt in((34,.52),(66,.19),(97,.58)) for j in range(len(v)) if v[j]<vt]
    for i,vt in((34,.52),(66,.19),(97,.58)):
        for j in range(len(v)):
            if v[j]>=vt: G[j,i]-=.002*nz(G[j,i+3]-G[j,i-3]); G[j,i+1]+=.002*nz(G[j,i+3]-G[j,i-3])
    pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8
    S_=drape(G,co,pin,sew=sew,bend=1.3,gap=.0125,tag='s7')
    # 裂け目ごとに別の布片として書き出す
    ed=[0,35,67,98,132]
    for k in range(4): g_=S_[:,ed[k]:ed[k+1]]; n=max(8,round((ed[k+1]-ed[k])/3.4)); sheet(K,f'skirt{k}','wool',None,n,15,(lambda P,l=k<2:skirt_side(P,l)),G=g_,roll=dict(u0=.0016,u1=.0016,v1=.0018),rims=('u0','u1','v1'),t=.0024,lip=.012,disp=cloth_disp(9+k))
def belts(K,b,T,st):
    hp={'hips':1.}; tt=T['tor']; off=st['pad']*1.1+.0215; a=np.linspace(-180,180,37)
    def bp(y,o,w,name,tilt,wd): 
        yy=y+tilt*np.sin(a*D2+.5); pts=tt.P(ty(yy),a*D2,o); nr=nz((pts-np.stack([0*a,pts[:,1],0*a],1))); d=strap(K,name,pts[:-1] if 0 else pts,nr,wd,hp,nv=26,t=.0036); return pts,nr
    pts,nr=bp(1.085,off+.004,None,'belt1',.016,.036); i=20; buckle(K,'bbuck',pts[i]+nr[i]*.003,nr[i],pts[i+1]-pts[i-1],hp,(.046,.040),.0032,nl=11)
    # 垂れた帯の余り
    p=pts[i+2]+nr[i+2]*.004; L=np.array([[0,0,0],[.012,-.05,.008],[.014,-.11,.012],[.010,-.17,.012]]); strap(K,'tail',p+L,nr[i+2]+V(0,.1,0),.030,{'hips':.7,'thighL':.3},nv=6,t=.003)
    # 物入れと小瓶
    def box(name,c,n,size,mat='leather',seed=0):
        n=nz(n); x=nz(np.cross(V(0,1,0),n)); y=np.cross(n,x); W_,H_,D_=size
        def P(u,v): a=(u*2*np.pi); lat=(v-.5)*np.pi*.998; ca,sa=np.cos(a),np.sin(a); sq=lambda c,p:np.sign(c)*np.abs(c)**p; cl=np.cos(lat)**.38; return c+x*(sq(ca,.42)*cl*W_/2)[...,None]+n*(sq(sa,.42)*cl*D_/2*(1+.18*np.sin(lat*-1)))[...,None]+y*(sq(np.sin(lat),.55)*H_/2)[...,None]
        fl=lambda u,v,S,T_,X:.0012*fbm(X,70,3,seed)-.0014*g((X-c)@y-(.004-.012*(((X-c)@x)/(W_/2))**2),.0012)*((X-c)@n>0)+.0015*((X-c)@y>(.004-.012*(((X-c)@x)/(W_/2))**2))*((X-c)@n>0)
        e=1e-2; h=np.array(.27); m=np.array(.5); nn=np.cross(P(h+e,m)-P(h-e,m),P(h,m+e)-P(h,m-e)); d=sheet(K,name,mat,P,13,7,hp,closed=True,rims=(),disp=fl,flip=nn@(P(h,m)-c)<0); return d
    for nam,ang_,y,s in(('pouch',66,1.050,(.074,.082,.036)),('pouch2',-68,1.050,(.060,.072,.034))):
        c=tt.P(ty(y),ang_*D2,off+.032); n=nz(c*V(1,0,1)); box(nam,c,n,s,seed=int(ang_)%50); q=c+n*(s[2]/2+.001)-V(0,.006,0); buckle(K,nam+'b',q,n,V(0,1,0),hp,(.018,.018),.0016,nl=8); 
        for sx in(-1,1): x=nz(np.cross(V(0,1,0),n))*sx*s[0]*.28; strap(K,f'{nam}l{sx}',[c+x-n*.012+V(0,s[1]/2-.004,0),c+x-n*.010+V(0,s[1]/2+.018,0),c+x*1.-n*.016+V(0,s[1]/2+.036,0)],n,.013,hp,nv=4,t=.0022)
CFG=dict(wool=np.array([.090,.025,.0215],np.float32),woolf=np.array([.122,.070,.058],np.float32),rust=.42,tarn=.8,salt=.0,saltk=.22,wet=.75,water=.45,v2=1,aolift=dict(cuff=.62,vamb=.60,cop=.55,lam=.55,cout=.6,vs=.5,cl=.5,rere=.5,glove=.5,cuis=.5,pol=.5,grv=.55,sab=.5,breast=.45,back=.45,plack=.5,tas=.5,fau=.45,gor=.45,shirt=.35))
PACK='geo' # 詰めた並びと共用の細かい目だけを使う（質感の設定と画質はそのまま）
SLIM=.15
def make():
    b=pose_body(grip=(.0225,.0225),lv=1,slim=SLIM); b['slim']=SLIM; K,T=build(b); cloths(K,b,T); belts(K,b,T,ST); stoop(K,.17,.016,.006); return K
