"""服の仕立て。どの敵も、体に沿う身頃・計算で落とす布・巻き布を、寸法と材を変えて使う（形は一種ごとに書く）。"""
from parts import *
import mats as _m
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.interpolate import PchipInterpolator
from mats import common, mix, sm, nv, f3, smp, lum, tri
# ---- 人物班に無い材：素焼き・石・藁 ----
def _clay(p):
    common(p); d=lum(tri('coral_stone_wall','d',.5,p.p,p.n)); d=d/d.mean(); g_=np.sin(p.p[:,1]*620+2*p.fin); col=mix(f3(.30,.155,.085),f3(.19,.095,.055),sm(-.6,1.3,p.mid)); col=col*np.clip(d,.6,1.5)[:,None]**.6; col=mix(col,f3(.40,.30,.21),sm(.10,.5,p.c2)*.55); soot=sm(.2,1.4,p.big+.6*p.str); col=mix(col,f3(.035,.030,.027),soot*.55); col=mix(col,f3(.06,.065,.035),p.low*.5*sm(-.3,1,p.fin)); sl=p.salt*p.cfg.get('saltk',.35); col=mix(col,f3(.48,.46,.42),sl); col=mix(col,f3(.02,.014,.010),p.cav*.7); return col,.74+.08*p.gr*.5-.15*soot*.4,0*p.mid,.00010*g_+.00010*p.gr,1-.35*p.cav
def _stone(p):
    common(p); c=tri('coral_stone_wall','d',.62,p.p,p.n); c=c/lum(c).mean(); col=f3(.165,.158,.145)*np.clip(c,.35,2.)*(1+.16*p.big)[:,None]; col=mix(col,f3(.30,.29,.265),sm(.08,.5,p.c2)*.5); al=sm(.3,1.5,p.fin+.5*p.mid+.7*p.n[:,1]); col=mix(col,f3(.055,.066,.030),al*.35); col=mix(col,f3(.02,.018,.015),p.cav*.75); return col,.82-.25*p.low*.5,0*p.mid,.00035*p.gr+.0003*p.fin,1-.4*p.cav
def _straw(p):
    common(p); s=np.sin(p.s/.0021*2*np.pi+1.6*nv(p.p,.05,1.4,81)); v=nv(p.p,.03,1.,82,(1,.2,1)); col=mix(f3(.30,.225,.115),f3(.16,.115,.06),sm(-.8,1.2,v+.5*p.mid)); col=col*(1+.22*s)[:,None]; col=mix(col,f3(.05,.042,.025),np.clip(p.cav+p.low*.6,0,1)*.6); return col,.86+.03*s,0*v,.00028*s,1-.3*p.cav
def _ice(p):
    """海の氷：青黒い芯、白い罅の面、表は溶けて滑る。閉じた泡が筋になる"""
    common(p); a=np.abs(nv(p.p,.11,1.,91)); c1=sm(.055,.0,a); b_=np.abs(nv(p.p,.045,1.,92,(1,.45,1))); c2=sm(.05,.0,b_)*sm(-.2,.8,p.mid); milk=sm(-.1,1.5,p.big+.7*nv(p.p,.20,1.2,93)); col=mix(f3(.030,.060,.075),f3(.17,.235,.255),milk*.8); col=mix(col,f3(.50,.56,.57),np.clip(c1*.75+c2*.5,0,1)); bub=sm(.16,.32,p.c2)*sm(.0,1.,p.mid); col=mix(col,f3(.40,.46,.47),bub*.45); fr=sm(.1,1.2,p.n[:,1]*1.1+.5*p.fin); col=mix(col,f3(.62,.66,.67),fr*.6); return col,np.clip(.09+.30*milk*.5+.35*c1+.45*fr+.05*p.gr,.06,.9),0*p.mid,.00020*p.mid-.0006*c1-.0003*c2,1-.2*p.cav
def _salt(p):
    """塩の塊：白い粒の表、灰色の芯、窪みに泥と影、下は溶けて艶が出る"""
    common(p); d=lum(tri('coral_stone_wall','d',.42,p.p,p.n)); d=d/d.mean(); col=mix(f3(.56,.545,.51),f3(.33,.325,.31),sm(-.5,1.5,p.big+.5*p.mid)); col=col*np.clip(d,.55,1.5)[:,None]**.7; vein=sm(.05,.0,np.abs(nv(p.p,.09,1.2,95))); col=mix(col,f3(.24,.20,.16),vein*.55); col=mix(col,f3(.10,.080,.060),p.low*.6*sm(-.4,1,p.fin)); col=mix(col,f3(.07,.058,.046),p.cav*.9); sp=sm(.18,.42,p.c2); col=mix(col,f3(.78,.77,.74),sp*.5); return col,np.clip(.62+.10*p.gr-.22*sp-.18*p.low,.2,.95),0*p.mid,.00035*p.gr+.00030*p.fin-.0004*vein,1-.45*p.cav
for _n,_f in(('salt',_salt),('ice',_ice),('clay',_clay),('stone',_stone),('straw',_straw)):
    if _n not in M: MATS.append(_n); M[_n]=len(MATS)-1
    _m.MAT[_n]=_f
B_=BONES.index
def gw(b): return merge_w(b['W'],b['names'])
def isoclip(v,q,f):
    """面を f=0 の線で切る（f>0 を残す）。切り口が三角の歯にならない。→ v,三角,元の頂点との混ぜ方(i,j,t)"""
    t=flesh.tris(q); s_=f[t]>0; keep=t[s_.all(1)]; part=t[s_.any(1)&~s_.all(1)]; E={}; nv_=[]; out=[tuple(x) for x in keep]; n0=len(v)
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in E: x=f[k[0]]/(f[k[0]]-f[k[1]]); E[k]=n0+len(nv_); nv_.append((k[0],k[1],np.clip(x,.02,.98)))
        return E[k]
    for a,b,c in part:
        for _ in range(3):
            if f[a]>0 and f[b]<=0 and f[c]<=0: out.append((a,cut(a,b),cut(a,c))); break
            if f[a]<=0 and f[b]>0 and f[c]>0: x,y=cut(a,b),cut(a,c); out.append((x,b,c)); out.append((x,c,y)); break
            a,b,c=b,c,a
    I=np.arange(n0); A=np.r_[I,[x[0] for x in nv_]].astype(int); B2=np.r_[I,[x[1] for x in nv_]].astype(int); w=np.r_[np.zeros(n0),[x[2] for x in nv_]]; T_=np.array(out,int); u,inv=np.unique(T_,return_inverse=True); T_=inv.reshape(-1,3); A,B2,w=A[u],B2[u],w[u]; return v[A]*(1-w)[:,None]+v[B2]*w[:,None],np.c_[T_,T_[:,2]],(A,B2,w)
def softkeep(b,k,it=16): 
    x=k.astype(float)*2-1; L_=b.setdefault('_lap',lap(len(b['v']),b['q']))
    for _ in range(it): x=L_@x
    return x
def loops(q,minlen=24):
    """縁の輪を順に返す"""
    t=q[:,:3]; e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); S={(a,b) for a,b in e.tolist()}; nx={a:b for a,b in S if (b,a) not in S}; o=[]
    while nx:
        a0=next(iter(nx)); l=[a0]; b_=nx.pop(a0)
        while b_!=a0 and b_ in nx: l.append(b_); b_=nx.pop(b_)
        if len(l)>=minlen and b_==a0: o.append(np.array(l))
    return o
def hems(K,name,mat,v,q,w,r=.0032,nr=None):
    """縁かがり：切り口を折り返した布の丸みで包む"""
    for k,l in enumerate(loops(q)):
        P=v[l]; L_=np.linalg.norm(np.diff(np.r_[P,P[:1]],axis=0),axis=1).sum()
        if L_<.12: continue
        P=gaussian_filter1d(P,2.,axis=0,mode='wrap'); n=max(12,int(L_/.012)); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[P,P[:1]],axis=0),axis=1))]; u=np.linspace(0,s[-1],n,endpoint=False); P=np.stack([np.interp(u,s,np.r_[P[:,c],P[:1,c]]) for c in range(3)],1); nl=max(9,int(L_/.030)); d=tube(K,f'{name}h{k}',mat,P,r,w,nl=nl,nc=4,closed=True,hl=int(np.clip(L_/.002,60,600)),hc=10,disp=lambda s_,f,u_:.0005*np.sin(s_/.007*2*np.pi)*(np.cos(f)>0)); d['drop']=2
def wrow(b):
    G=gw(b); t=cKDTree(b['v'])
    def w(P): D,I=t.query(P,k=3); x=1/(D+1e-4); x/=x.sum(1,keepdims=True); return (G[I]*x[...,None]).sum(1)
    return w
def taut(T,y0=1.04,y1=1.46):
    """胸から帯まで布を張り渡した時の胴の半径。腹筋・肋・臍・背の溝は、縦の上側凸包で渡す"""
    R=T.R.copy(); n=len(R); i0,i1=int(ty(y0)*(n-1)),int(ty(y1)*(n-1)); x=np.arange(i0,i1+1)
    for j in range(R.shape[1]):
        c=R[i0:i1+1,j]; h=[]
        for k in range(len(x)):
            while len(h)>1 and (c[h[-1]]-c[h[-2]])*(k-h[-2])<=(c[k]-c[h[-2]])*(h[-1]-h[-2]): h.pop()
            h.append(k)
        R[i0:i1+1,j]=np.interp(np.arange(len(x)),h,c[h])
    return gaussian_filter1d(gaussian_filter1d(R,2.5,axis=0,mode='nearest'),3.,axis=1,mode='wrap')
def shellpart(K,b,name,mat,keep,pad,tris,folds=0.,seed=0,sm_=120,f=46.,dens=1.,hem=.0032,disp=None,tight=0.):
    """体を外へ広げた身頃。筋の凹凸は拾わず、体の大きな起伏だけを追う。皺は脇と腰へ寄る"""
    v,q=b['v'],b['q']; G=gw(b); L_=b.setdefault('_lap',lap(len(v),q)); sv=v.copy()
    for _ in range(sm_): sv=.4*sv+.6*(L_@sv)
    if tight<1:
        T_=b.setdefault('_tor',tubes(b)['tor']); R_=b.setdefault('_taut',taut(T_)); t_,f_,*_r=T_.at(sv); t_=np.asarray(t_); f_=np.asarray(f_); ctr=T_.P(t_,f_,0,r=np.zeros(len(sv))); rd=sv-ctr; l_=np.linalg.norm(rd,axis=1); want=map_coordinates(np.concatenate([R_,R_[:,:4]],1),[np.clip(t_,0,1)*(T_.nt-1),(f_/(2*np.pi)%1)*T_.nf],order=1,mode='nearest'); aw=G[:,[B_(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1); k_=(1-ss(.10,.45,aw))*ss(1.0,1.05,sv[:,1])*ss(1.50,1.42,sv[:,1])*(1-tight); up=np.clip(want-l_,0,.09)*k_
        for _ in range(30): up=.4*up+.6*(L_@up)
        sv=sv+rd/np.maximum(l_,1e-4)[:,None]*up[:,None]
    n=nz(smooth(normals(sv,q),q,20)); d0=((v-sv)*n).sum(1); p=pad(v) if callable(pad) else np.full(len(v),float(pad)); i,j=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]).T; i,j=np.r_[i,j],np.r_[j,i]; e=d0.copy()   # 山から山へ布を張る：近所の最大を取ってから均す（谷＝腹筋・背筋・臍は布が渡る）
    for _ in range(14): m=e.copy(); np.maximum.at(m,i,e[j]); e=m
    for _ in range(60): e=.4*e+.6*(L_@e)
    p=np.maximum(e+p*.85,d0+.0035)
    for _ in range(14): p=np.maximum(.4*p+.6*(L_@p),d0+.0035)
    arm=G[:,[B_(x+s) for x in('arm','fore') for s in 'LR']].sum(1); a=np.abs(sv[:,0]); y=sv[:,1]
    h=folds*1.7*np.maximum(0,np.sin(y*f+3.6*noise(sv,4.5,seed)+a*26+2*noise(sv,11,seed+5)))**1.7*(.30+.70*arm)+folds*1.1*np.maximum(0,np.sin(y*21-a*38+2.5*noise(sv,5,seed+7)))**2.2+folds*.9*fbm(sv,9,3,seed+1)*.6+folds*.8*np.abs(np.sin(sv[:,0]*34+4*noise(sv,3.2,seed+2)+y*6))**1.6*ss(1.42,1.15,y)*(1-arm)
    x=sv+n*(p+h+(disp(sv) if disp else 0.))[:,None]; fk=softkeep(b,keep(v,G)); o=b.setdefault('_out',v.copy()); m=fk>0; o[m]=x[m]; x,qq,(A,Bb,w)=isoclip(x,q,fk); W=G[A]*(1-w)[:,None]+G[Bb]*w[:,None]; organic(K,name,mat,x,qq,tris,W,angle=1.3,dens=dens)
    if hem: hems(K,name,mat,x,qq,wrow(b),hem)
    return x,qq
def over(b):
    """着た服の上から測り直した管。帯・革・鉄は、これで測った表から数ミリ浮かせて置く（体から測ると服に埋まる）"""
    return tubes({**b,'v':b['_out']}) if '_out' in b else tubes(b)
def skinpart(K,b,name,keep,tris,dens=1.25,mat='skin'):
    G=gw(b); x,f,(A,Bb,w)=isoclip(b['v'],b['q'],softkeep(b,keep(b['v'],G),4)); organic(K,name,mat,x,f,tris,G[A]*(1-w)[:,None]+G[Bb]*w[:,None],angle=1.25,dens=dens)
def scarf(K,b,name,mat,seed=0,r=.021,n=3,y=1.545):
    """首に巻いた布。隙間から裸の首や空洞を見せない"""
    a=np.linspace(0,2*np.pi,29)[:-1]
    for i in range(n): R=.066+.016*i; tube(K,f'{name}{i}',mat,np.stack([np.sin(a)*R*1.06,y-.021*i+.008*np.sin(a*2+i*2+seed)-.016*np.cos(a),np.cos(a)*R*1.12-.004],1),lambda s,i=i:r*(1+.22*np.sin(s*2*np.pi*3+i+seed)),{'neck':.6,'chest':.4} if i<n-1 else {'neck':.25,'chest':.75},nl=21,nc=7,closed=True,hl=360,hc=30,asp=.8,disp=lambda s,f,u,i=i:.0028*np.sin(f*4+s*26+3*np.sin(s*17+i))+.0010*np.sin(f*9-s*60))
def eyes(K,b,deep=.003):
    b0=np.load(C+'body0.npz')['v']; cx=(b0[:,0].min()+b0[:,0].max())/2; M_,t=b['T']['head']
    for n in 'LR': e=np.load(C+f'eye{n}.npz'); v=e['v'].astype(float); v[:,0]-=cx; organic(K,'eye'+n,'eye',v@M_.T+t-V(0,0,deep),e['q'],110,{'head':1.},dens=1.7)
def dropskirt(K,b,T,name,mat,y0,y1,off,flare,g0,g1,hem,col,tag,nu=84,nv=46,frames=48,waves=9,amp=.018,seed=0,closed=False,lo=(31,14),w=None,self_=False,stiff=1.6,mass=.45,sd=25,t=.0024,floor=None):
    G,u,v=skirt_grid(T['tor'],y0,y1,off,flare,g0,g1,nu,nv,hem,seed=seed,waves=waves,amp=amp); pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8
    if closed: G[:,-1]=G[:,0]
    S_=drape(G,col,pin,frames=frames,closed=closed,mass=mass,tension=20,bend=stiff,gap=.0055,self_=self_,q=5,tag=tag)
    if floor is not None: S_[...,1]=np.maximum(S_[...,1],floor)
    return sheet(K,name,mat,None,lo[0],lo[1],w or (lambda P:skirt_w(P)),G=S_,closed=closed,roll=dict(v1=.0018) if closed else dict(u0=.0017,u1=.0017,v1=.0018),rims=('v1',) if closed else ('u0','u1','v1'),t=t,lip=.013,disp=cloth_disp(sd))
def drophood(K,b,T,mat,col,tag,hem=1.395,sh=.215,off=.024,open_=(.066,.112),hf=None,sd=15,seed=4,name='hood',frames=48,full=1.1):
    hf=hf or (lambda u:-.045*np.exp(-((u-.5)/.22)**2)+.016*np.sin(u*31)+.012*np.sin(u*83+1)); G,sew,v,u=hood_grid(b,nu=66,nv=52,off=off,open_=open_,hem=hem,sh=sh,hemf=hf,seed=seed,full=full); pin=(ss(.80,.97,v)[:,None]*np.ones(len(u))[None])*.6
    G=drape(G,col,pin,frames=frames,sew=sew,mass=.45,tension=20,bend=1.6,gap=.0045,self_=False,q=4,tag=tag); return sheet(K,name,mat,None,33,25,hood_w,G=G,roll=dict(u0=.0020,u1=.0020),rims=('v0','u0','u1'),t=.0024,lip=.02,disp=cloth_disp(sd),dens=1.15)
def dropsleeve(K,b,T,n,mat,col,tag,wide=.085,hang=.150,end=.955,start=.02,sd=45,lo=(21,14)):
    J=b['J']; t=T['arm'+n]; e=t.at(J['fore'+n])[0][0]; t0=t.at(J['arm'+n])[0][0]+start; nu,nv=40,40; f=np.linspace(0,2*np.pi,nu); v=np.linspace(0,1,nv); G=np.zeros((nv,nu,3))
    for j,x in enumerate(v): dn=np.maximum(0,-np.cos(f)); r=.018+.012*np.sin(f*5+x*3)*x+wide*ss(.35,1,x)+hang*ss(.45,1,x)*dn**1.5; G[j]=t.P(np.full(nu,t0+(end-t0)*x),f,r)
    G[:,-1]=G[:,0]; pin=np.zeros((nv,nu)); pin[:2]=1; pin[2:12]=.35*(1-np.arange(10)/10)[:,None]; S_=drape(G,col,pin,frames=42,closed=True,mass=.4,tension=18,bend=1.3,gap=.005,self_=False,q=4,tag=tag+n)
    I=np.eye(len(BONES)); w=lambda P:(lambda x:I[B_('arm'+n)]*(1-x)[:,None]+I[B_('fore'+n)]*x[:,None])(ss(e-.10,e+.10,t.at(P)[0])); return sheet(K,'sleeve'+n,mat,None,lo[0],lo[1],w,G=S_,closed=True,roll=dict(v1=.0018),rims=('v1',),t=.0024,lip=.03,flip=n=='R',disp=cloth_disp(sd))
def beltrope(K,T,name,y,off,r,w,n=1,tilt=.012,mat='rope',nl=29,seed=0):
    a=np.linspace(-np.pi,np.pi,41)[:-1]
    for k in range(n): tube(K,f'{name}{k}',mat,T['tor'].P(ty(y+r*2.1*k+tilt*np.sin(a+seed+k*1.8)),a,off+.0015*(k%2)),r,w,nl=nl,nc=6,closed=True,hl=640,hc=14,disp=lambda s,f,u:r*.20*np.sin(s/(r*1.5)*2*np.pi+f*3))
def tailrope(K,name,pts,r,w,mat='rope',nl=6): return tube(K,name,mat,np.array(pts,float),r,w,nl=nl,nc=5,hc=12,disp=lambda s,f,u:r*.20*np.sin(s/(r*1.5)*2*np.pi+f*3))
def zukin(K,b,name='tenugui',mat='linen',seed=5,lo0=21.,naga=1.):
    """兜の下の頭当て：前は額の上で開き、脇は頬の横を覆い、後ろは首を隠して垂れる。頭に巻いた布は、実在の人々の巻き布に見えたのでやめた"""
    R=head_r(b,.0,3.); h0=b['J']['head']
    def Pc(u,v):
        a=(u*2-1)*np.pi; m=np.abs(a)/D2; w=ss(38,66,m); bk=ss(95,150,m); lo=lo0-(62+15*bk)*w; e_=lo+(89.4-lo)*v; e=e_*D2; r=R(a,np.maximum(e,-38*D2)); sage=ss(5,-50,e_)
        r=np.maximum(r,.104*w)+.0085+sage*(.020+.046*bk)*naga+w*.0045*np.sin(a*9+2*np.sin(a*3+seed))*sage+.0026*np.sin(a*5+v*5)+.0018*np.sin(v*19+a*2)+.026*np.exp(-((e_-52)/20)**2)*np.clip(-np.cos(a),0,1)
        return sph(a,e,r)
    sheet(K,name,mat,Pc,27,11,{'head':1.},closed=True,rims=('v0',),roll=dict(v0=.0024),t=.0022,lip=.012,disp=lambda u,v,S,T_,X:.0014*fbm(X,48,3,seed)+.0022*np.sin(v*17+5*np.sin(u*7)),dens=.62)
def strapbelt(K,T,y,off,w_=.032,hp=None,tilt=.012,buck=True,name='belt'):
    hp=hp or {'hips':1.}; a=np.linspace(-180,180,33)*D2; pts=T['tor'].P(ty(y+tilt*np.sin(a+.6)),a,off); strap(K,name,pts,nz(pts*V(1,0,1)),w_,hp,nv=23,t=.0034)
    if buck: n=nz(pts[17]*V(1,0,1)); buckle(K,name+'b',pts[17]+n*.003,n,pts[18]-pts[16],hp,(.042,.036),.0028)
def shoes(K,b,T,st):
    for s in 'LR': boot(K,b,T['foot'+s],s,st,plates=False,seed=s=='L')
def legwraps(K,b,T,mat='linen',tris=1300,hose='quilt',pad=.0065):
    J=b['J']; shellpart(K,b,'hose',hose,lambda v,G:(v[:,1]<1.05)&(v[:,1]>.10)&(G[:,[B_(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1)<.2),pad,tris,.003,3)
    for s in 'LR': t=T['leg'+s]; kn=t.at(J['shin'+s])[0][0]; bandage(K,'wrap'+s,t,kn+.07,.93,8.,.050,.0095,{'shin'+s:1.},seed=ord(s),nl=46,mat=mat)
def drops(P,name,b): return cols(P,b,name,True)
