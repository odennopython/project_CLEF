"""主人公（作り直し、2026-12-30）：鐘を継ぐ者。骨・動き・当たりは player.py と同じ。形だけを起こし直す。
誇張は三つだけ：前へ張り出して顔を影に入れる頭巾、鐘の笠の形をした大きな肩当て（左が大きい）、首に巻いた厚い布と重い裾。"""
import player as PL
from player import *
import armor, geo
ST=dict(PL.ST,big=1.24,cuff=.0055,cuffw=.85,roll=.0036,lames=5,globe=.022,flare=.0072)
# 縁の丸め：軽い形でも三段で回す（二段だと、寄った時に縁が角ばって見える）
geo.LOPROF[:]=[(.10,1.),(.86,.52),(.92,-.45)]
def dens_up(ku,kv):
    """板の格子を、寄りの画で折れ線が見えない細かさへ"""
    o=geo.sheet
    def f(K,name,mat,P,nu,nv,w,**k):
        a,b=next(((a,b) for p,a,b in RATE if name.startswith(p)),(ku,kv)); r=lambda n,s:max(n,int(round((n-1)*s))+1)
        if k.get('U') is not None and a!=1: U=np.asarray(k['U'],float); k['U']=np.interp(np.linspace(0,1,r(len(U),a)),np.linspace(0,1,len(U)),U)
        if k.get('V') is not None and b!=1: V_=np.asarray(k['V'],float); k['V']=np.interp(np.linspace(0,1,r(len(V_),b)),np.linspace(0,1,len(V_)),V_)
        geo.LOPROF[:]=[(.25,.95),(1.,-.35)] if not name.startswith(('cop','visor','brow','breast','hood','skirt','skull','tas','cuff')) else [(.10,1.),(.86,.52),(.92,-.45)]
        return o(K,name,mat,P,r(nu,a),r(nv,b),w,**k)
    return f
RATE=[('fg',1.5,1.),('mc',1.5,1.4),('kn',1.5,1.),('belt',1.,1.6),('hood',1,1),('skirt',1,1),('hinge',1,1),('visor',1,1),('brow',1,1),('skull',1,1),('breast',1.55,1.5),('back',1.4,1.3),('cop',1.95,1.2),('lam',1.5,1.),('rere',1.4,1.),('cout',1.6,1.3),('wing',2.7,1.3),('kw',1.8,1.2),('pol',1.5,1.2),('void',1,1),('ss',1,1),('vs',1,1),('cs',1,1),('gs',1,1),('ts',1,1),('pouch',1.5,1.6),('mskirt',1,1),('sole',1.2,1.),('shaft',1.3,1.2),('boot',1.5,1.3),('sab',1.4,1.),('toe',1.5,1.2),('fau',1.45,1.),('tas',1.45,1.3),('gor',1.4,1.)]
def cutsheet(K,name,mat,P,U,V_,w,holes,seg=14,wall=.0026,bev=.0011,disp=None,scale=(1.,1.),**k):
    """本物の穴を抜いた板。holes: (u,v) の閉じた輪の列（各 n×2、滑らかな式の点）。軽い形は輪の点を網に入れて抜き、高密度側は面を捨てて縁を落とす"""
    from scipy.spatial import Delaunay
    big=[h(np.linspace(0,1,160,endpoint=False)) for h in holes]; tr=[cKDTree(b*np.array(scale)) for b in big]
    def dist(u,v):
        p=np.stack([np.ravel(u),np.ravel(v)],1)*np.array(scale); d=np.full(len(p),9.)
        for t in tr: d=np.minimum(d,t.query(p)[0])
        return d.reshape(np.shape(u))
    def inb(b,p): # 輪は外へ膨らんだ形だけ
        e=np.roll(b,-1,0)-b; w=np.sign(np.sum(b[:,0]*np.roll(b[:,1],-1)-b[:,1]*np.roll(b[:,0],-1))); r=np.zeros(len(p),bool); k=np.nonzero(((p>=b.min(0))&(p<=b.max(0))).all(1))[0]; d=p[k,None]-b[None]; r[k]=((e[:,0]*d[...,1]-e[:,1]*d[...,0])*w>=-1e-12).all(1); return r
    inside=lambda p:np.any([inb(b,p) for b in big],0)
    d0=disp or (lambda u,v,S,T_,X:0)
    d=geo.sheet(K,name,mat,P,len(U),len(V_),w,U=U,V=V_,disp=lambda u,v,S,T_,X:d0(u,v,S,T_,X)-bev*np.clip(1-dist(u,v)/(bev*1.5),0,1)**2,**k); sg=d['sg']
    nu,nv=len(U),len(V_); uu,vv=np.meshgrid(U,V_); 
    if sg<0: ug=1-uu
    else: ug=uu
    g_=np.stack([ug.ravel(),vv.ravel()],1); hp=[h(np.linspace(0,1,seg,endpoint=False)) for h in holes]; 
    edge=((uu==uu.min())|(uu==uu.max())|(vv==vv.min())|(vv==vv.max())).ravel(); dd=dist(g_[:,0],g_[:,1]); sp=np.median(np.diff(U))*scale[0]; keep=edge|((~inside(g_))&(dd>sp*.30)); ki=np.nonzero(keep)[0]
    pts=np.concatenate([g_[ki]]+hp); ids=np.r_[ki,len(d['lv'])+np.arange(sum(len(x) for x in hp))]; t=Delaunay(pts*np.array(scale)).simplices; c=pts[t].mean(1); lab=np.r_[np.full(len(ki),-1),np.repeat(np.arange(len(hp)),seg)]; l=lab[t]; same=(l[:,0]>=0)&(l[:,0]==l[:,1])&(l[:,1]==l[:,2]); t=t[~(inside(c)|same)]
    q0=pts[t]; ar=(q0[:,1,0]-q0[:,0,0])*(q0[:,2,1]-q0[:,0,1])-(q0[:,2,0]-q0[:,0,0])*(q0[:,1,1]-q0[:,0,1]); t=t[np.abs(ar)>1e-9]; ar=ar[np.abs(ar)>1e-9]; want=sg; t=np.where((ar*want<0)[:,None],t[:,::-1],t)
    # uv は板の uv を (u,v) で引く
    uvv=d['uvv'][:nu*nv]; from scipy.interpolate import LinearNDInterpolator as LI; f=LI(g_,uvv); H_=np.concatenate(hp); uvh=f(H_); pv_=P(H_[:,0],H_[:,1]); 
    nm=lambda a:(lambda e:nz(np.cross(P(a[:,0]+e,a[:,1])-P(a[:,0]-e,a[:,1]),P(a[:,0],a[:,1]+e)-P(a[:,0],a[:,1]-e)))*sg)(1e-3)
    nh=nm(H_); lv=np.concatenate([d['lv'],pv_,pv_-nh*wall]); uvA=np.concatenate([d['uvv'],uvh,uvh*0]); n0=len(d['lv']); n1=n0+len(H_); main=ids[t]; main=np.c_[main,main[:,2]]; ql=[];uvq=[]; 
    for i,x in enumerate(hp): # 壁：外の uv を少し中へ寄せた帯として持つ
        a=np.arange(seg); b=(a+1)%seg; o=n0+i*seg; o2=n1+i*seg; cu=uvh[i*seg:(i+1)*seg]; ce=cu.mean(0); uvA[o2:o2+seg]=ce+(cu-ce)*.42; q=np.stack([o+a,o+b,o2+b,o2+a],1); e=np.cross(lv[q[:,1]]-lv[q[:,0]],lv[q[:,3]]-lv[q[:,0]]); cc=lv[o:o+seg].mean(0); flip=((e*(cc-lv[q].mean(1))).sum(1)).mean()<0; ql.append(q[:,::-1] if flip else q)
    rest=d['lq'][d['nm']:]; rest_uv=d['luv'][d['nm']:]; Q=np.concatenate([main]+ql+[rest]); d['luv']=np.concatenate([uvA[main]]+[uvA[q] for q in ql]+[rest_uv]); d['lq']=Q; d['lv']=lv; d['uvv']=uvA; d['nm']=len(main)
    d['prm']=np.concatenate([d['prm'],np.full((n0-len(d['prm']),2),np.nan),np.c_[1-H_[:,0] if sg<0 else H_[:,0],H_[:,1]]])
    # 高密度側
    hv,hq=d['hv'],d['hq']; nM=None; 
    hu=int(round((len(hq)))) ; # 面の中心の (u,v) は格子の並びから
    HU,HV=d['hsz']; m=(HU-1)*(HV-1); gu,gv=np.meshgrid((np.linspace(0,1,HU)[1:]+np.linspace(0,1,HU)[:-1])/2,(np.linspace(0,1,HV)[1:]+np.linspace(0,1,HV)[:-1])/2); gu=1-gu if sg<0 else gu; dead=inside(np.stack([gu.ravel(),gv.ravel()],1)); kq=np.ones(len(hq),bool); kq[:m]=~dead; d['hq']=hq[kq]; d['hm']=d['hm'][kq]
    for h in holes:
        b=h(np.linspace(0,1,96,endpoint=False)); p=P(b[:,0],b[:,1]); n=nm(b); c=p.mean(0); rg=[p-n*bev*.95+(c-p)*.0,p-n*(bev+.0004)+nz(c-p)*.0001,p-n*wall+nz(c-p)*.0001]; vv_=np.concatenate(rg); a=np.arange(96); b2=(a+1)%96; q=np.concatenate([np.stack([j*96+a,j*96+b2,(j+1)*96+b2,(j+1)*96+a],1) for j in range(2)]); e=np.cross(vv_[q[:,1]]-vv_[q[:,0]],vv_[q[:,3]]-vv_[q[:,0]]); q=q[:,::-1] if (e*(c-vv_[q].mean(1))).sum(1).mean()<0 else q; bump_add(d,vv_,q,mat)
    return d
def helm(K,b,st):
    hd={'head':1.}; R=head_r(b,.0135); rr=st['roll']; g=armor.g
    keel=lambda az,el,r:.0105*g(np.sin(az)*np.cos(el)*r,.0085)*ss(-.05,.5,np.sin(el))
    lowb=lambda az:-46+(56)*(1-ss(50,68,np.abs(az)))
    def P(u,v): az=(u*2-1)*180; el=lowb(az)*(1-v)+89.5*v; a,e=az*D2,el*D2; r=R(a,e)*(1+.05*ss(.2,-.8,e)); r=r+keel(a,e,r)+.012*ss(-20*D2,-50*D2,e)*ss(100,180,np.abs(az)); return sph(a,e,r)
    U=np.r_[np.linspace(0,.28,7),np.linspace(.33,.67,17),np.linspace(.72,1,7)]
    d=sheet(K,'skull','steel',P,len(U),12,hd,U=U,V=np.linspace(0,1,12)**.92,closed=True,roll=dict(v0=rr),rims=('v0',),disp=dents(st['seed']+300,.0007,seedn=9,etch=[]),dens=.55); rivets(d,[(x,.10) for x in np.r_[np.linspace(.03,.29,9),np.linspace(.71,.97,9)]],.0034,.0022,'brass')
    win=lambda az:ss(5,11,np.abs(az))*ss(64,50,np.abs(az)); sl=lambda az:-1.5+.075*np.abs(az)  # 目の隙間は外へ上がる
    # 面：真ん中が舳先のように立ち、頬は内へ抉れて、下端が外へ返る
    prow=lambda az:np.exp(-np.sqrt(az*az+9)/19)
    def Rv(a,e): az=a/D2; el=e/D2; return R(a*.9,np.maximum(e,-20*D2)+.12*np.minimum(e+20*D2,0))+.0075+.036*prow(az)*g(el+13,27)-.0055*g(np.abs(az)-38,13)*g(el+20,13)+.0030*g(np.abs(az)-56,9)*g(el+18,18)+.0085*ss(-37,-50,el)
    def Pb(u,v): az=(u*2-1)*(86-4*v); lo=sl(az)+2.5*win(az)+.25; el=lo*(1-v)+(19+13*np.exp(-np.abs(az)/13)+3.*np.cos(az*D2*9)*ss(16,24,np.abs(az)))*v; return sph(az*D2,el*D2,Rv(az*D2,el*D2)+.0022+.0042*g(v,.16))
    bot=lambda az:-48-9*np.exp(-np.abs(az)/15)
    Az=lambda u,v:(u*2-1)*(62+24*ss(0,.8,v))
    def Pl(u,v): az=Az(u,v); hi=sl(az)-2.5*win(az)+.6*(1-win(az)); el=bot(az)*(1-v)+hi*v; return sph(az*D2,el*D2,Rv(az*D2,el*D2)+.0030*g(1-v,.10))
    sd=st['seed']+320; bd=lambda u,v,S,T_,X:dents(sd,.0005,seedn=4,etch=[.0075])(u,v,S,T_,X)
    U=np.r_[np.linspace(0,.42,14),np.linspace(.45,.55,7),np.linspace(.58,1,14)]
    d=sheet(K,'brow','steel',Pb,len(U),7,hd,U=U,roll=dict(v0=rr*.95,v1=rr*.75,u0=rr*.6,u1=rr*.6),disp=bd,dens=2.1,lip=.006,t=.0026,rope=0); rivets(d,[(x,.66) for x in(.09,.20,.31,.41,.59,.69,.80,.91)],.0038,.0025,'brass')
    # 息の穴：右の頬は縦の長い切り込み、左の頬は丸い穴の列（打ち抜き）
    el_=lambda u,v:bot(Az(u,v))*(1-v)+(sl(Az(u,v))-2.5*win(Az(u,v))+.6*(1-win(Az(u,v))))*v
    def uvof(az,el):
        u=.5+az/(2*80.); v=.5+0*az
        for _ in range(12): v=np.clip(v+(el-el_(u,v))/45.,0,1); u=.5+az/(2*(62+24*ss(0,.8,v)))
        return np.stack([u,v],-1)
    def slot(a0,e0,ra,re,tilt=0.,n=3.2):
        def f(t): c,s=np.cos(-t*2*np.pi),np.sin(-t*2*np.pi); x=np.sign(c)*np.abs(c)**(2/n)*ra; y=np.sign(s)*np.abs(s)**(2/n)*re; return uvof(a0+x+tilt*y,e0+y)
        return f
    H_=[slot(-(15+7.2*i),-20.5-.5*i+(.6*i),1.35,8.4-.9*i,.10,3.) for i in range(5)]+[slot(15+6.8*i+3.4*(j%2),-13.5-6.6*j,1.65,1.85,0.,2.) for j in range(3) for i in range(4 if j!=1 else 3)]
    U=np.r_[np.linspace(0,.46,22),.482,.5,.518,np.linspace(.54,1,22)]; V_=np.r_[np.linspace(0,.90,13),.955,1]
    dv=dents(sd+1,.0006,seedn=6,etch=[.0085]); d=cutsheet(K,'visor','steel',Pl,U,V_,hd,H_,disp=dv,scale=(.30,.105),roll=dict(v0=rr*1.1,v1=rr*.9,u0=rr*.6,u1=rr*.6),dens=2.1,lip=.006,t=.0026,res=.0006); rivets(d,[(.04,.55),(.96,.55),(.09,.10),(.91,.10),(.25,.06),(.75,.06)],.0038,.0025,'brass')
    for s in(1,-1):
        a=s*80*D2; n=nz(sph(a,4*D2,1.)-C0); c=sph(a,4*D2,Rv(a,4*D2)+.0032); x_=nz(np.cross(V(0,1,0),n)); y_=np.cross(n,x_) # 蝶番の座：八つの花弁の座金に鋲
        def W_(u,v,c=c,n=n,x_=x_,y_=y_): t=u*2*np.pi; r=.0205*(1+.10*np.cos(8*t)*v)*(.04+.96*v); return c+(np.cos(t)*r)[...,None]*x_+(np.sin(t)*r)[...,None]*y_+n*(.0042*np.cos(np.clip(v,0,1)*np.pi/2)**.7+.0008)[...,None]
        fl=np.dot(np.cross(W_(np.array(.51),np.array(.5))-W_(np.array(.49),np.array(.5)),W_(np.array(.5),np.array(.52))-W_(np.array(.5),np.array(.48))),n)<0
        sheet(K,f'hinge{s}','brass',W_,17,3,hd,closed=True,flip=fl,rims=('v1',),roll=dict(v1=.0010),t=.002,lip=.002,dens=1.4,disp=lambda u,v,S,T_,X:.0007*np.cos(u*2*np.pi*8)*ss(.35,.9,v)); stud(K,f'piv{s}',c+n*.0040,n,.0082,.0056,hd,seg=12)
    def Pi(u,v): az=(u*2-1)*105*D2; el=(-46+75*v)*D2; return sph(az,el,R(az,el)-.010)
    sheet(K,'void','dark',Pi,14,8,hd,rims=(),dens=.10)
def bellcop(K,T,n,st,big):
    """肩当て：鐘の笠。丸い肩、二本の帯の盛り上がり、外へ開く唇。左が大きい"""
    o0=st['pad']; g=armor.g; c=T.at(K.J['arm'+n])[0][0]; arm={'arm'+n:1.}; seed=st['seed']+(n=='L'); rr=st['roll']; t0,t1=c-.060,c+.075*big
    def of(u,v,t,f):
        x=np.sin(np.pi*np.clip(v*.60+.22,0,1)); lipf=.026*big*np.clip((v-.62)/.38,0,1)**2.3; k=o0+(.024*big*x+lipf)*(1-.35*g(np.abs(f/D2)-92,26)*1.)+.0065+.007*(1-v)**2; return k+.0055*g(f/D2-8,5.5)*ss(.05,.5,v)
    band=lambda v,S,T_:(.0021*(g(v-.52,.022)+g(v-.60,.022))+.0016*g(v-.90,.018))
    aw=lambda P_:cop_w(P_,T,n,t0)
    d=plate(K,'cop'+n,T,lambda v:-92-16*v,lambda v:88+18*v,lambda u:t0+.012*(2*u-1)**2,lambda u:t1+.022*np.sin(np.pi*u),of,aw,15,11,roll=dict(v1=rr*1.35,u0=rr*.9,u1=rr*.9),t=.0030,disp=lambda u,v,S,T_,X:dents(seed,.0008,etch=[],seedn=7)(u,v,S,T_,X)+band(v,S,T_)*np.minimum(1,np.minimum(S,S.max()-S)/.02),rope=st.get('rope',0))
    def Pin(u,v): f=((-92)*(1-u)+88*u)*D2; tt=t0+.012*(2*u-1)**2+.003; return T.P(tt,f,of(u,0*v,tt,f)*(1-v)+(-.022)*v-.0015)
    e_=1e-2; h_=np.array(.5); nn=np.cross(Pin(h_+e_,h_)-Pin(h_-e_,h_),Pin(h_,h_+e_)-Pin(h_,h_-e_)); sheet(K,'copin'+n,'leather',Pin,12,3,aw,flip=bool(nn@T._i(T.T,np.array(t0*399.))>0),rims=(),dens=.5) # 肩当ての首側を革で塞ぐ
    rivets(d,[(x,.75) for x in np.linspace(.06,.94,11)],.0040,.0028,'brass')
def cop_w(P,T,n,t0):
    """首の側は鎖骨に、外は腕に付く（腕を下ろした時に首側の縁が跳ね上がらない）"""
    W=np.zeros((len(P),len(BONES)),np.float32); a=.42+.58*ss(t0+.015,t0+.085,T.at(P)[0]); W[:,BONES.index('arm'+n)]=a; W[:,BONES.index('clav'+n)]=1-a; return W
def shoulders(K,T,st):
    o=armor.plate
    for n in 'LR':
        # 小札と筒は元の作り。肩山だけを鐘の笠に替える
        big=1.60 if n=='L' else 1.02; n0=len(K.p); armor.spaulder(K,T['arm'+n],n,dict(st,big=1.10)); K.p=[d for d in K.p if not (d['name']=='cop'+n)]; bellcop(K,T['arm'+n],n,st,big)
def hood_grid2(b,hemf,nu=160,nv=128,hem=1.355):
    """前へ張り出す頭巾と、肩へ広がる掛け布。v: 裾→頂、u: 左前→背→右前"""
    s=np.linspace(0,1,41)
    def half(y,hx,zf,zb,xf,yb=None,n=2.3,yf=None):
        th0=np.arcsin(np.clip(xf/hx,0,1)); th=th0+(np.pi-th0)*s; x=hx*np.abs(np.sin(th))**(2/n); c=np.cos(th); zc=(zf+zb)/2; hz=(zf-zb)/2; z=zc+hz*np.sign(c)*np.abs(c)**(2/n); yy=np.full_like(s,y) if yb is None else y+(yb-y)*ss(0,1,s); return np.stack([x,yy,z],1)
    side=lambda c,y0,y1:np.c_[c[:,0],y0+(y1-y0)*np.clip(np.abs(c[:,0])/np.abs(c[:,0]).max(),0,1)**2.4,c[:,2]]
    sh=.238; K=[(0,side(half(0,sh,.226,-.236,0),hem,hem+.078)),(.13,side(half(0,sh*.90,.198,-.206,0),hem+.060,hem+.118)),(.25,side(half(0,.158,.160,-.155,0),1.494,1.532)),(.36,half(1.553,.118,.136,-.126,0)),
       (.46,half(1.60,.120,.160,-.134,.034)),(.56,half(1.655,.136,.186,-.150,.078)),(.70,half(1.735,.142,.194,-.166,.078,1.725)),(.84,half(1.800,.122,.184,-.166,.064,1.782)),(.94,half(1.842,.076,.170,-.146,.044,1.814))]
    cz=np.linspace(.152,-.155,41); cy=1.862-.55*np.clip(-(cz+.02),0,1)**1.35*2.2-.55*np.clip(cz-.08,0,1)**1.3; K.append((1.,np.stack([0*cz,cy,cz],1)))
    from scipy.interpolate import PchipInterpolator as PC
    f=PC([k for k,_ in K],np.stack([c for _,c in K]),axis=0); v=np.linspace(0,1,nv); H_=f(v); u=np.linspace(0,1,nu); G=np.zeros((nv,nu,3))
    for i,x in enumerate(u):
        sd=1 if x<=.5 else -1; w=(x if x<=.5 else 1-x)*2*40; a=int(min(np.floor(w),39)); p=H_[:,a]*(1-(w-a))+H_[:,a+1]*(w-a); G[:,i]=p*V(sd,1,1)
    a=np.arctan2(G[...,0],G[...,2]+.01); vv=v[:,None]; h=nz(np.stack([G[...,0],0*a,G[...,2]+.005],-1)); w=ss(.40,.05,vv)*.021*np.sin(a*9+1.3+2*noise(np.stack([a,vv*2+0*a,0*a],-1),1.2,0))+ss(.30,.5,vv)*ss(.98,.8,vv)*.0065*np.sin(vv*36+3*np.cos(a)); G=G+h*w[...,None]; G[...,0]*=1+.12*ss(.55,.35,vv); G=G+(nz(G*V(1,0,1))*-hemf(u)[None,:,None])*ss(.22,0,vv)[...,None]
    m=np.arange(nu*nv).reshape(nv,nu); sew=[(m[j,0],m[j,-1]) for j in range(nv) if v[j]<.455]
    for j in range(nv):
        if v[j]<.455: G[j,0]=G[j,-1]=(G[j,0]+G[j,-1])/2
    sew+=[(m[-1,i],m[-1,nu-1-i]) for i in range(nu//2)]
    for i in range(nu//2): G[-1,i]=G[-1,nu-1-i]=(G[-1,i]+G[-1,nu-1-i])/2
    return G,sew,v,u
def fold(p,k=.75):
    """布の襞の断面：山は広く丸く、谷は狭く深い。0..1"""
    return np.abs(np.cos(p))**k
def hida_old(G,v):
    """頭巾の襞：首は輪に溜まり、頭は顎から後ろの頂へ引かれ、肩は放射に落ちる。外へだけ盛る"""
    vv=v[:,None]; a=np.arctan2(G[...,0],G[...,2]+.02); y=G[...,1]; q=np.stack([np.sin(a),y*6,np.cos(a)],-1); n1=noise(q,1.3,3); n2=noise(q,2.6,4)
    neck=ss(1.435,1.485,y)*ss(1.645,1.585,y); swag=(y+.028*np.cos(a)+.016*n1)/.052*np.pi; h=neck*(.021*fold(swag)*(.5+.5*ss(-.7,.5,n1))+.006*fold(swag*2.3+2*n2))
    top=ss(1.59,1.66,y)*ss(.02,.09,np.abs(a)/np.pi)*ss(1.0,.80,np.abs(a)/np.pi)*ss(1.87,1.80,y); d=(y-1.60)*.80+np.abs(a)*.055; h=h+top*(.0150*fold(d/.060*np.pi+1.6*n1)*ss(-.6,.5,n2)+.0045*fold(d/.024*np.pi+3*n2))
    fall=ss(1.485,1.40,y)*ss(.0,.06,vv); h=h+fall*(.0190*fold(a*4.2+1.1*n1+.5)*(.6+.4*n2)+.0060*fold(a*10.5+2*n1))
    N=nz(np.cross(np.gradient(G,axis=1),np.gradient(G,axis=0))); c=np.array([0,1.6,0]); N=N*(-1 if ((G-c)*N*np.array([1,.3,1])).sum()<0 else 1); N=np.stack([gaussian_filter(N[...,i],1.5,mode='nearest') for i in range(3)],-1); h=h.copy(); h[:,0]=h[:,-1]=(h[:,0]+h[:,-1])/2; k=min(4,1); return G+nz(N)*h[...,None]
def narasu(G,v,e):
    """肩掛け（襞の輪より下）の、折れ重なった小さな裂けをほどく。大きな襞は残す"""
    w=np.maximum(ss(.30,.24,v)[:,None]*.9+.10,.55*ss(.62,.50,v)[:,None]*ss(.26,.14,e)[None])[...,None]; Y=G.copy()
    for _ in range(26):
        Z=Y.copy(); Z[1:-1]=.5*Y[1:-1]+.25*(Y[2:]+Y[:-2]); Z2=Z.copy(); Z2[:,1:-1]=.5*Z[:,1:-1]+.25*(Z[:,2:]+Z[:,:-2])
        m=ss(.46,.42,v)[:,None]; q=(Z2[:,1]+Z2[:,-2])*.5; Z2[:,0]=Z2[:,0]*(1-m)+q*m; Z2[:,-1]=Z2[:,-1]*(1-m)+q*m; Y=Y+(Z2-Y)*w
    # 顔の縁：左前→頂→右前を一本の輪として均す（頂の合わせ目が角のように跳ねるのを取る）
    j0=int(np.searchsorted(v,.50)); n=Y.shape[1]
    for k in range(8):
        L=np.concatenate([Y[j0:,k],Y[j0:,n-1-k][::-1]]); m=len(Y)-j0; w9=(1-k/8)
        for _ in range(40): M=L.copy(); M[1:-1]=.5*L[1:-1]+.25*(L[2:]+L[:-2]); L=L+(M-L)*w9
        Y[j0:,k]=L[:m]; Y[j0:,n-1-k]=L[m:][::-1]
    c=(Y[-1]+Y[-1,::-1])*.5; Y[-1]=c; # 首の後ろ：頭巾の袋が肩掛けに被さって折れ重なるのを、縦にだけほどいて一枚で流す（横の襞は残る）
    j1,j2=int(np.searchsorted(v,.10)),int(np.searchsorted(v,.56)); u9=np.abs(np.linspace(0,1,n)-.5); wu=ss(.36,.24,u9)[None,:,None]; F=Y[j1:j2].copy()
    for _ in range(900): F[1:-1]=.5*F[1:-1]+.25*(F[2:]+F[:-2])
    wv=(ss(.10,.15,v)*ss(.56,.48,v))[j1:j2,None,None]; Y[j1:j2]=Y[j1:j2]+(F-Y[j1:j2])*wu*wv*.94
    F=np.stack([gaussian_filter1d(Y[...,i],5.,axis=1,mode='nearest') for i in range(3)],-1); wb=(ss(.36,.26,u9)[None]*ss(.40,.52,v)[:,None]*ss(.97,.88,v)[:,None])[...,None]; Y=Y+(F-Y)*wb*.62 # 後ろの細い縦筋は、髪に見えるので浅く
    P_=Y.reshape(-1,3).copy(); E=Y[-1,n//2].copy() # 頂の合わせ目が後ろで終わる所：近くの点どうしで均し、摘まんだ角をほどく
    import scipy.sparse as sp; nv9=len(Y); N9=nv9*n; mp=np.arange(N9); t9=(nv9-1)*n; mp[t9+np.arange(n//2,n)]=t9+n-1-np.arange(n//2,n); q=mp[quads(n,nv9)]; e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=e[e[:,0]!=e[:,1]]; A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N9,N9)).tocsr(); A=((A+A.T)>0).astype(float); A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A; w=ss(.130,.042,np.linalg.norm(P_-E,axis=1))[:,None]*.6
    for _ in range(260): P_=P_+(A@P_-P_)*w
    P_=P_[mp]
    return P_.reshape(Y.shape)
def skirt_g2(T,y0,y1,off0,flare,gap0,gap1,nu,nv,hem,waves=9,amp=.020,seed=0):
    u=np.linspace(0,1,nu); v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3))
    for j,t in enumerate(v):
        a=(gap0+(gap1-gap0)*t+(360-2*(gap0+(gap1-gap0)*t))*u)*D2; ln=(y0-y1)*(1+hem(u)); y=y0-ln*t; p0=T.P(ty(np.full(nu,y0)),a,off0); d=nz((p0-V(0,y0,0))*V(1,0,1)); k=1-.62*ss(.34,.12,t)*ss(80,60,np.abs((a/D2+180)%360-180)); w=amp*t**.7*np.sin(waves*a+seed+1.5*np.sin(a*2+seed)); q=p0+d*((flare*t**.95+w)*k)[:,None]; q[:,1]=y; G[j]=q
    return G,u,v
def hemdisp(seed,hw=.017):
    """重い裾：厚い折り返し、二列の縫い、布の弛み"""
    g=armor.g
    def d(u,v,S,T_,X):
        e=np.minimum(np.minimum(S,S.max()-S),T_); h=.0003*fbm(X,42,3,seed); pk=1+.35*np.sin(S/.013*2*np.pi+3*noise(X,30,seed)); return h+.0024*ss(hw+.0022,hw-.0006,e)-.0016*g(e-hw,.0011)-.0007*g(e-hw+.0045,.0007)+.0007*pk*g(e-hw+.0045,.0030)
    return d
def cloths(K,b,T):
    J=K.J; co=cols(K,b,('breast','back','skull','visor','brow','gor','piv','hinge'),True,(1.2,1.9)); g_=armor.g
    hf=lambda u:-.034*np.exp(-((u-.5)/.20)**2)+.010*np.sin(u*37)+.007*np.sin(u*91+1)-.024*np.exp(-((np.minimum(u,1-u))/.05)**2)
    G,sew,v,u=hood_grid2(b,hf); e=np.minimum(u,1-u); vv=v[:,None]
    hold=.9*ss(.52,.66,vv)*ss(.10,.0,e)[None]; hold=np.maximum(hold,(.30+.45*ss(.30,.10,e)[None])*ss(.88,.97,vv)); hold=np.minimum(hold,.9); hold=np.maximum(hold,.75*ss(.205,.235,vv)*ss(.290,.255,vv)) # 顔のまわりの縁と、肩に載る輪だけを支える
    ext=1+.20*ss(.25,.30,vv)*ss(.52,.44,vv)*(.12+.88*ss(.16,.30,np.abs(u-.5)))[None]+.10*ss(.24,.12,vv)+.20*ss(.42,.50,vv)*ss(1.,.80,vv)*ss(.0,.10,e)[None]; ext=np.broadcast_to(ext,G.shape[:2]).copy()
    G=drape(G,co,np.broadcast_to(hold,G.shape[:2]).copy(),sew=sew,bend=BEND,gap=.0145,tag='sj10',steps=170,ext=ext); G=narasu(G,v,e); a9=np.arctan2(G[...,0],G[...,2]+.02); G=G+nz(G*V(1,0,1))*(.0075*(.5+.5*np.cos(a9*7+1.3*np.sin(a9*2)+.6))*ss(.26,.12,vv)*ss(.0,.05,vv)*ss(.0,.05,e)[None])[...,None]
    sk=next(d for d in K.p if d['name']=='skull') # 兜の後ろは頭巾に隠れて見えない。峰が布を突き抜けないよう、内へ引く
    for k_ in('lv','hv'): w9=sk[k_]-C0; r9=np.linalg.norm(w9,axis=1); sk[k_]=C0+w9*(1-(.016*ss(.035,-.025,w9[:,2])*ss(-.02,.04,w9[:,1]))/r9)[:,None]
    sheet(K,'hood','wool',None,69,53,hood_w,G=G,roll=dict(u0=.0042,u1=.0042,v0=.0036),rims=('v0','u0','u1'),t=.0052,lip=.026,disp=hemdisp(5),dens=1.15)
    K.last()['top9']=1 # 頂の合わせ目で、左右の向きを揃える
    G,u,v=skirt_grid(T['tor'],1.05,.775,.0095,.040,0,0,145,36,lambda u:.03*np.sin(u*17)+.05*np.abs(np.sin(u*np.pi*12)),waves=8,amp=.009,seed=1); G[:,-1]=G[:,0]
    sheet(K,'mskirt','mail',None,49,8,skirt_w2,G=G,closed=True,rims=('v1',),t=.0022,roll=dict(v1=.0016),dens=.75)
    co=cols(K,b,('cuis','pol','pl','grv','fau3','kw','mskirt'),True,(.2,1.05))+[ball(J['shin'+n]+V(0,.012,.004),.104) for n in 'LR']
    hem=lambda u:.09*np.exp(-((u-.5)/.22)**2)+.045*np.sin(u*9+1)+.026*np.sin(u*23)+.016*np.sin(u*57+2)+.010*np.sin(u*131)-.09*np.exp(-(np.minimum(u,1-u)/.05)**2)
    N=184; cut=((47,.50),(92,.17),(136,.55)); G,u,v=skirt_g2(T['tor'],1.012,.385,.0145,.165,8,18,N,92,hem,waves=12,amp=.038,seed=2); m=np.arange(G.shape[0]*G.shape[1]).reshape(G.shape[:2])
    for i,vt in cut: G[:,i+1]=G[:,i]
    sew=[(m[j,i],m[j,i+1]) for i,vt in cut for j in range(len(v)) if v[j]<vt]
    for i,vt in cut:
        for j in range(len(v)):
            if v[j]>=vt: G[j,i]-=.002*nz(G[j,i+3]-G[j,i-3]); G[j,i+1]+=.002*nz(G[j,i+3]-G[j,i-3])
    pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8
    S_=drape(G,co,pin,sew=sew,bend=BEND,gap=.0145,tag='sj8',steps=150,ext=np.broadcast_to(1+.05*ss(.02,.2,v)[:,None],G.shape[:2]).copy())
    ed=[0,48,93,137,N]
    for k in range(4): g9=S_[:,ed[k]:ed[k+1]]; n=max(8,round((ed[k+1]-ed[k])/2.3)); sheet(K,f'skirt{k}','wool',None,n,30,(lambda P,l=k<2:skirt_side(P,l)),G=g9,roll=dict(u0=.0018,u1=.0018,v1=.0022),rims=('u0','u1','v1'),t=.0034,lip=.020,disp=skhem(9+k))
def skhem(seed):
    h=hemdisp(seed,.019); return lambda u,v,S,T_,X:h(u,v,S,T_.max()-T_,X)
BEND=float(os.environ.get('BEND','.6'))
CFG=dict(PL.CFG,v3=1,pack=1,aomin=dict(hood=.34,shirt=.34,copin=.45,lam=.40,rere=.35,mskirt=.42,grv=.55,sab=.55,toe=.45,fau=.50,cuff=.50,vamb=.35,breast=.30,gor=.20,cl=.35,pl=.35,cuis=.58,pol=.62,kw=.50,hose=.45),aolift=dict(PL.CFG['aolift'],cuff=.72,vamb=.70,cop=.70,lam=.66,rere=.64,cl=.62,cout=.66,cuis=.60,pol=.62,pl=.60,grv=.64,sab=.62,breast=.64,back=.60,plack=.66,fau=.64,tas=.68,gor=.50,skull=.45,brow=.55,visor=.55,shirt=.42,glove=.60,kw=.55,belt=.55))
PACK='geo'; SLIM=PL.SLIM; TEX=4096
DENS=[('hose',.35),('shirt',.8),('back',.75),('sole',.6),('shaft',.45),('skull',.8),('gor0',.5),('void',.5),('grvB',.75),('mskirt',.8),('visor',1.05),('hood',1.15),('cop',1.3),('breast',1.1),('skirt',.92)]
def feet(K,T):
    """足：ひと回り大きく、底は薄く土踏まずを付け、足首に重ね板を二枚足す"""
    rr=ST['roll']
    for n,sx in(('L',1),('R',-1)):
        c=K.J['foot'+n]
        for d in K.p:
            if d['name'].startswith(('sab'+n,'toe'+n,'boot'+n,'sole'+n)):
                for k_ in('lv','hv'):
                    v=d[k_].copy(); q=ss(.13,.06,v[:,1]); v[:,0]=c[0]+(v[:,0]-c[0])*(1+.07*q); v[:,2]=c[2]+(v[:,2]-c[2])*(1+.08*q)
                    if d['name'].startswith('boot'): q=ss(.060,.085,v[:,1])[:,None]*ss(.075,.045,v[:,2]-c[2])[:,None]; r9=(v-c)*V(1,0,1); v=v-r9*(.20*q) # 足首の革は、重ね板の内へ
                    if d['name'].startswith('sole'): z=v[:,2]-c[2]; ar=ss(-.045,-.01,z)*ss(.085,.035,z); lo=ss(.0085,.002,v[:,1]); v[:,1]+=.0065*ar*lo+.004*(1-ar)*lo*0; e=np.abs(v[:,0]-(c[0]+sx*.012)); v[:,0]-=np.sign(v[:,0]-(c[0]+sx*.012))*.0045*lo*(e>.02)
                    d[k_]=v
        d=next(d for d in K.p if d['name']=='boot'+n); m9=d['lv'][d['lq']]; k9=~((m9[...,1].min(1)>.066)&(m9[...,2].mean(1)-c[2]>-.012)&(m9[...,2].mean(1)-c[2]<.085)); d['nm']=int(k9[:d['nm']].sum()); d['lq'],d['luv']=d['lq'][k9],d['luv'][k9] # 甲の上の革は重ね板に隠れて見えない。曲げた時に突き抜けるので、面ごと取る
        d=next(d for d in K.p if d['name']=='shaft'+n); m9=d['lv'][d['lq']]; k9=~((T['leg'+n].at(m9.max(1)*0+m9.mean(1))[0]>.895)&(m9[...,2].mean(1)-c[2]>-.022)); d['nm']=int(k9[:d['nm']].sum()); d['lq'],d['luv']=d['lq'][k9],d['luv'][k9]
        t=T['leg'+n]
        w={'shin'+n:.12,'foot'+n:.88} # 足首の板：上はすね当ての中へ、下は甲の板の上へ被さる
        plate(K,f'sab{n}a',t,-98,98,lambda u:.905+.004*np.sin(np.pi*u),lambda u:1.+.020*np.sin(np.pi*u)**2,lambda u,v,t_,f:.0115+.0165*v**1.4+.0035*armor.g(f/D2,9),w,14,6,roll=dict(v1=rr*.7,u0=rr*.5,u1=rr*.5),rims=('v1','u0','u1'),t=.0018,lip=.008,disp=dents(70,.0003,seedn=2,etch=[.006])); rivets(K.last(),[(.06,.7),(.94,.7)],.0030,.0019,'brass')
def make():
    s0=(armor.sheet,PL.sheet,geo.sheet); up=dens_up(1.35,1.2); armor.sheet=up; PL.sheet=up; globals()['sheet']=up; armor.strap.__globals__['sheet']=s0[2]
    bk=geo.buckle; fine=lambda K,name,*a,nl=9,**k:bk(K,name,*a,nl=int(nl*1.7),**k); armor.buckle=fine; PL.buckle=fine
    b=pose_body(grip=(.0225,.0225),lv=1,slim=SLIM); b['slim']=SLIM
    PL.ST=dict(ST,hand_tris=1700); PL.helm=helm; sp=PL.spaulder; PL.spaulder=lambda K,T,n,st:None; base=PL.base_layer; PL.base_layer=lambda K,b,m,c:base(K,b,m,c,tris=(3400,900))
    K,T=PL.build(b)
    for d in K.p:
        if d['name'].startswith('tas'):
            for k_ in('lv','hv'): y=d[k_][:,1]; q=ss(y.max(),y.min(),y); d[k_]=d[k_]+nz(d[k_]*V(1,0,1)-V(0,0,.0))*(.022*q)[:,None]
    for n in 'LR': # 長靴の筒は、すね当ての中へ引っ込める（後ろで革が鉄を突き抜けていた）
        d=next(d for d in K.p if d['name']=='shaft'+n); t9=T['leg'+n]
        for k_ in('lv','hv'): v=d[k_]; i=cKDTree(t9.A).query(v)[1]; r=v-t9.A[i]; l=np.linalg.norm(r,axis=1,keepdims=True); q=ss(1.0,.996,t9.u[i])[:,None]*.0+1.; d[k_]=v-r/np.maximum(l,1e-6)*np.minimum(.0085*q,l*.5)
        for d in K.p: # すね当ての裾を足の甲へ被せる（足首の革が靴下のように見えていた）
            if d['name'] in('grvF'+n,'grvB'+n):
                for k_ in('lv','hv'):
                    v=d[k_]; i=cKDTree(t9.A).query(v)[1]; q=ss(.86,.955,t9.u[i])[:,None]; r=v-t9.A[i]; d[k_]=v+t9.T[i]*(.030*q)+nz(r)*(.0055*q**2)
    feet(K,T)
    shoulders(K,T,dict(ST)); cloths(K,b,T); PL.belts(K,b,T,ST); stoop(K,.17,.016,.006)
    for d in K.p: # 画素は見える所へ寄せる
        for a,k in DENS: d['dens']*=k if d['name'].startswith(a) else 1.
    return K
