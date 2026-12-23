"""忘れ村の機を織る女。前半は、折れた機の横木が肩に固まり、そこから垂れた経糸が簾のように顔を隠す。背には織りかけの布が塩で板になって下がる。
部品：crust_1 顔の前の経糸／crust_2 横木の右／crust_3 横木の左／crust_4 背の布。道具：osa 筬（長い櫛の刃）、hii 杼"""
import os; os.environ["CHOSO_WHO"]="hata"
import mura, haha; from haha import *
from scipy.interpolate import CubicSpline
CFG.update(salt=0.,saltk=.55,water=.34,wet=.8,wool=f3(.120,.110,.090),woolf=f3(.23,.215,.18),linen=f3(.044,.058,.046),linenf=f3(.105,.125,.098),quilt=f3(.135,.050,.036),stubble=0.,pale=.50,worry=.3,scalp=1,net=1,pack=1,aomin=dict(hem=.45,jack=.20,orib=.40))
TEX=1408; PACK=True; VAR=None; SL=(.52,.52)
def hair_up(K,b):
    """後ろで丸く結った髪と、ほつれ"""
    rg=np.random.default_rng(41); H=b['H']
    # 後ろの髷へ梳き上げた髪の厚み：生え際から髷へ集まる筋を立てる
    f_=next(d for d in K.p if d['name']=='face'); M_,o_=CFG['face']; v,q=f_['hv'].astype(float),f_['hq']; s_=(v-o_)@np.linalg.inv(M_).T; x,y,z=s_.T; ax=np.abs(x); hl=y-(1.632+.004*np.sin(x*190)-1.05*np.maximum(0,.062-z)+.25*np.maximum(0,ax-.030)); ear=(ax>.073)&(np.abs(z)<.040)&(y<1.602); k=(hl>-.001)&(y>1.480)&~ear
    vv,qq,ix=sub(v,q,k); hh=hl[ix]; a_=V(0,.32,-1.); a_=nz(a_); d_=nz(s_[ix]-V(0,1.585,.0)); e1=nz(np.cross(a_,V(1,0,0))); e2=np.cross(a_,e1); ph=np.arctan2(d_@e1,d_@e2); lift=.0115*ss(-.001,.020,hh)*(1-.35*ss(.5,.95,d_@a_)); gr=.0017*np.sin(ph*46+2.5*noise(s_[ix],22,5))+.0011*np.sin(ph*113+3*noise(s_[ix],40,6)); vv=vv+normals(vv,qq)*(lift+gr*ss(0,.012,hh)-.0006)[:,None]; W=np.zeros((len(vv),len(BONES))); W[:,4]=1; organic(K,'hairc','hair',vv,qq,760,W,angle=1.3)
    c=H(0,1.612,-.099); F=Field(c-.075,c+.075,.0026); P=F.grid(); q=P-c; a=np.arctan2(q[...,1],q[...,0]); r=np.linalg.norm(q/np.array([1.12,1.,.82]),axis=-1); d=r-.044-.0032*np.sin(a*3+r*190)-.0012*np.sin(a*19+r*60); v,qq=F.mesh(gaussian_filter(d,.7)); W=np.zeros((len(v),len(BONES))); W[:,4]=1; organic(K,'mage','hair',v,qq,300,W,angle=1.3); tube(K,'kush','wood',[c+V(-.075,.018,.010),c+V(0,.004,-.012),c+V(.078,-.012,-.020)],.0036,{'head':1.},nl=3,nc=4,hc=9)
    for i in range(14): s=1 if i%2 else -1; a=rg.uniform(.9,2.4); p=H(s*.070*np.sin(min(a,1.57)),1.640-.03*rg.random(),.092*np.cos(a)+.006); weed(K,f'hairs{i}',['face'],p,rg.uniform(.07,.19),rg.uniform(.0030,.0068),seed=1400+i,out=(s*np.sin(a),.05,np.cos(a)),n=16,nl=5,twist=.25,mat='hair',stiff=True)
def dress2(K,b,T):
    tt=T['tor']; ring(K,'obi2',tt,ty(1.045),ty(1.175),lambda u,v,t,f:.0375+.0030*np.sin(v*11+2*np.sin(f))+.002*np.sin(f*5),lambda P:np.tile(np.eye(len(BONES))[0]*.45+np.eye(len(BONES))[1]*.55,(len(P),1)),17,4,mat='quilt',rims=('v0','v1'),roll=dict(v0=.0018,v1=.0018),t=.003,lip=.010,disp=lambda u,v,S,T_,X:.0011*fbm(X*V(1,3,1),40,3,4))
    # 腰に巻いた機の当て革と、そこへ結んだ糸の束（腰で経糸を張る織り方）
    a=np.linspace(-1.9,1.9,22); p=tt.P(np.full(22,ty(1.010)),np.pi+a,.054); strap(K,'atego',p,nz(p*V(1,0,1)),.075,{'hips':1.},nv=14,t=.0042)
    rg=np.random.default_rng(3)
    for s in(1,-1):
        e=p[0] if s<0 else p[-1]; o=nz(e*V(1,0,1))
        for i in range(5): l=rg.uniform(.22,.40); q=np.array([e+o*(.012+.010*np.sin(t*4+i))+V(0,-l*t,0)+V(s*.010*(i-2)*t,0,.006*i) for t in np.linspace(0,1,7)]); tube(K,f'ito{s}{i}','rope',q,.0030,lambda P:haha.skirt_w2_long(P),nl=4,nc=3,hc=7)
def shell(K,b,T):
    ch={'chest':1.}; hd={'head':1.}; H=b['H']; I3=np.eye(3); by,bz=1.640,-.080
    def tag(i,f):
        n=len(K.p); f(); [d.update(part=f'crust_{i}') for d in K.p[n:]]
    # 横木：肩の後ろを通る太い丸木。右は折れて短い
    for i,s,L_ in((2,-1,.52),(3,1,.66)):
        tag(i,lambda:tube(K,f'keta{i}','wood',[V(s*(.004+L_*t),by+s*.030*t+.012*np.sin(t*3),bz-.03*t*t) for t in np.linspace(0,1,9)],lambda q,s=s:.0330+.0035*np.sin(q*9+s)+(-.012*ss(.93,1.,q) if s<0 else .006*ss(.90,.96,q)),ch,nl=8,nc=7,hc=26,disp=lambda s_,f_,u:.0016*fbm(np.stack([np.cos(f_)*.033,np.sin(f_)*.033,s_*.10],-1),70,3,5)-.0035*np.maximum(0,np.cos(f_*3+s_*8)-.93)*8))
        tag(i,lambda:strand_rope(K,f'kr{i}',[V(s*(.10+.016*x/6.28),by+s*.030*.17+np.cos(x)*.040,bz+np.sin(x)*.040) for x in np.linspace(0,12.4,26)],.0065,ch,nl=14))
    key=C+'shell_hata2.npz'
    if os.path.exists(key): z=np.load(key); L=[(z[f'v{i}'],z[f'q{i}']) for i in range(4)]
    else:
        from scipy.ndimage import zoom
        lo=pose_body(grip=P_['grip'],lv=1,slim=P_['slim']); F=Field((-.40,1.02,-.24),(.44,1.86,.26),.0044); P=F.grid().astype(np.float32); X,Y,Z_=P[...,0],P[...,1],P[...,2]; d0=F.solid(lo['v'],lo['q'],2)
        def nzf(f,s,o=3,st=(1,1,1)): q=P[::3,::3,::3]; n=fbm((q*np.array(st,np.float32)).reshape(-1,3).astype(float),f,o,s).reshape(q.shape[:3]); return zoom(n,[a/c for a,c in zip(P.shape[:3],n.shape)],order=1).astype(np.float32)
        n1,n2=nzf(12,91),nzf(5,92,2); rd=1-np.abs(nzf(20,93,2)); hcy=H(0,1.60,0)[1]; ell=lambda c,r:(np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z_-c[2])/r[2])**2)-1)*min(r)
        # 経糸の簾：額の上の横木から、胸の前へまっすぐ下がる。糸の束ごとに筋が立つ
        zc=.156+.022*np.clip(1.70-Y,0,1)-3.4*X*X-.30*np.maximum(0,Y-1.735)-.9*np.maximum(0,Y-1.79)+.010*n2; xw=X+.006*np.sin(Y*13+X*31)+.0035*n1; cid=np.floor(xw/.0118); rr=np.modf(np.abs(np.sin(cid*12.9898)*43758.5453))[0].astype(np.float32); th=np.cos((xw/.0118-cid-.5)*np.pi*2); sl=np.abs(Z_-zc-.012*(rr-.5))-(.0044+.0062*rr+.0040*th+.0026*(rd-.6)); sl=np.maximum(sl,-(np.abs(xw/.0118-np.round(xw/.0118))*.0118-(.0012+.0030*(rr>.72)*ss(1.66,1.50,Y)))); top=H(0,1.684,0)[1]+.012
        gap=np.abs(X-(H(-.0335,1.57,0)[0]+.010*np.sin((Y-1.55)*14)))-(.0105*np.exp(-((Y-H(0,1.5735,0)[1])/.085)**2)+.0008); veil=np.maximum.reduce([sl,np.abs(X+.006)-(.140+.012*n2),Y-top-.004*n1,(1.270+.150*rr**2+.030*np.sin(X*23+1)+.020*n1)-Y,-gap]) # 右目の前だけ、糸が分かれる
        cap=np.maximum(np.maximum(d0-(.024+.010*n1),-(d0-.0085)),np.maximum(H(0,1.648,0)[1]+.02*n1-Y,.012-Z_-.02*n2)); veil=smin(veil,cap,.018)
        lump=smin(ell((-.17,1.600,-.050),(.125,.085,.085)),d0-.026,.05)-(.012*n1+.010*(rd-.6)+.010*n2); lump=np.maximum(lump,-(d0-(.020+.003*n1))); R_=np.maximum.reduce([lump,X+.070+.03*n2,(1.43+.03*n1)-Y,Y-1.70,-(X+.33+.03*n1)])
        l2=smin(ell((.18,1.610,-.050),(.135,.080,.085)),d0-.026,.05)-(.012*n1+.010*(rd-.6)+.010*n2); l2=np.maximum(l2,-(d0-(.020+.003*n1))); L2=np.maximum.reduce([l2,-(X-.070+.03*n2),(1.44+.03*n1)-Y,Y-1.71,X-.35-.03*n1])
        L=[F.mesh(gaussian_filter(q,s_)) for q,s_ in((veil,.42),(R_,.6),(L2,.6))]; L.append((np.zeros((0,3)),np.zeros((0,4),int))); np.savez(key,**{f'v{i}':x for i,(x,_) in enumerate(L)},**{f'q{i}':x for i,(_,x) in enumerate(L)})
    for i,(v,q) in enumerate(L[:3]): W=np.zeros((len(v),len(BONES))); W[:,BONES.index('head' if i==0 else 'chest')]=1; organic(K,f'crust{i+1}','crust',v,q,(1850,780,800)[i],W,angle=1.25); K.last()['part']=f'crust_{i+1}'
    # 背の布：横木から腰の下まで。織りかけの端は糸のまま
    nu,nv=40,60; u=np.linspace(-1,1,nu); vv=np.linspace(0,1,nv); G_=np.zeros((nv,nu,3))
    for j,t in enumerate(vv): G_[j]=np.stack([u*(.235-.02*t)+.012*np.sin(t*9),by-.020-.735*t-.05*np.abs(u)**3*t+.012*np.sin(u*9)*ss(.8,1,t),bz-.045-.105*np.sin(np.pi*np.clip(t*.9+.05,0,1))**.8-.012*np.sin(u*8+t*3)*t],-1)
    tag(4,lambda:sheet(K,'orib','quilt',None,10,11,lambda P:(lambda a:np.eye(len(BONES))[2]*(1-a)+np.eye(len(BONES))[0]*a)(ss(1.25,1.0,P[:,1])[:,None]),G=G_,rims=('u0','u1','v1'),roll=dict(u0=.0022,u1=.0022,v1=.0022),t=.0055,lip=.010,disp=lambda u_,v,S,T_,X:.0026*fbm(X,18,3,7)+.0016*fbm(X,60,2,8)+.0012*np.sin(v*np.pi*22)*(v>.55)))
    rg=np.random.default_rng(46)
    for i in range(13): x=-.21+.035*i; p0=G_[-1,int((x/.215+1)/2*(nu-1))]; q=np.array([p0+V(rg.normal(0,.004),-t*rg.uniform(.10,.16),-.006*np.sin(t*5+i)) for t in np.linspace(0,1,5)]); tag(4,lambda:tube(K,f'fusa{i}','rope',q,.0034,{'hips':1.},nl=3,nc=3,hc=7))
    S={i:next(d for d in K.p if d['name']==f'crust{i}') for i in(1,2,3)}; S[4]=next(d for d in K.p if d['name']=='orib'); tr={i:cKDTree(S[i]['hv']) for i in S}; at=lambda i,p:S[i]['hv'][tr[i].query(p)[1]]
    for i,nm,p,ex,n,sz,sd,big in((1,'cb1',V(.10,1.74,.15),(.07,.06,.06),26,(.005,.019),151,.0150),(2,'cb2',V(-.22,1.62,.02),(.10,.08,.09),52,(.006,.030),152,.0205),(3,'cb3',V(.24,1.62,.0),(.09,.08,.09),40,(.006,.027),153,.0200),(4,'cb4',V(.10,1.20,-.22),(.12,.15,.06),40,(.005,.023),154,.0185)): tag(i,lambda:colony(K,nm,['orib' if i==4 else f'crust{i}'],at(i,p),ex,n,sz,seed=sd,big=big))
    for i,(c,p,o,l,k) in enumerate(((2,V(-.30,1.62,.02),(-.4,0,1),.40,6),(3,V(.30,1.63,.02),(.4,0,1),.44,6),(4,V(-.08,1.45,-.24),(0,0,-1),.36,6))):
        for q in range(k): tag(c,lambda:weed(K,f'kb{i}_{q}',['orib' if c==4 else f'crust{c}'],at(c,p+np.cross(V(0,1,0),nz(o))*.050*rg.normal(0,.7)),l*rg.uniform(.45,1.),rg.uniform(.0035,.0090),seed=840+i*10+q,out=o,n=14,nl=5,twist=.6,stiff=True))
def osa(K):
    """筬：長い櫛の刃。原点は握る所、+Y へ 0.86m。竹の歯が片側に並び、背は鉄を巻いた木"""
    hp={'hips':1.}; strand_rope(K,'os0',[TO+V(.0165*np.cos(x*2*np.pi),-.085+.017*x,.0165*np.sin(x*2*np.pi)) for x in np.linspace(0,10,70)],.0042,hp,nl=40)
    tube(K,'os1','wood',[TO+V(0,-.11,0),TO,TO+V(0,.12,0),TO+V(0,.50,0),TO+V(.004,.86,0)],lambda s:.0150-.004*ss(.75,1,s),hp,nl=6,nc=6,hc=14,flat=.7); tube(K,'os2','wood',[TO+V(.085,.14,0),TO+V(.088,.50,0),TO+V(.082,.845,0)],.0085,hp,nl=4,nc=5,hc=12)
    for i,y in enumerate((.125,.49,.835)): tube(K,f'os3{i}','steel',[TO+V(-.012,y,0),TO+V(.040,y+.003,0),TO+V(.098,y,0)],.0105,hp,nl=3,nc=4,hc=10,flat=.6)
    rg=np.random.default_rng(5)
    for i in range(40): # 歯は横木を突き抜けて尖る。何本か折れている
        y=.148+.0172*i; L_=.150 if rg.random()>.14 else rg.uniform(.085,.115); tube(K,f'ot{i}','bone',[TO+V(.008,y,0),TO+V(.09,y+rg.normal(0,.0015),0),TO+V(L_,y+rg.normal(0,.004),0)],lambda s:.0034*(1-.65*ss(.6,1,s)),hp,nl=2,nc=3,hc=6)
def hii(K):
    """杼：舟形の木に鉄の先。原点は中心、長さ 0.34m（±Y）"""
    hp={'hips':1.}; tube(K,'hi0','wood',[TO+V(0,y,0) for y in np.linspace(-.150,.150,11)],lambda s:.0245*np.sqrt(np.clip(1-((s-.5)/.56)**2,.02,1)),hp,nl=10,nc=7,hc=22,flat=.72,disp=lambda s,f,u:-.0080*np.exp(-(((s/.300-.5)/.20)**4))*np.exp(-((np.mod(f+np.pi,2*np.pi)-np.pi)/.55)**2))
    for s in(1,-1): tube(K,f'hi1{s}','steel',[TO+V(0,s*.128,0),TO+V(0,s*.150,0),TO+V(0,s*.176,0)],lambda q:.0125*(1-q)+.0012,hp,nl=3,nc=6,hc=12,flat=.8)
    tube(K,'hi2','rope',[TO+V(0,y,.009) for y in(-.050,-.025,0,.025,.050)],lambda s:.0085*np.sqrt(np.clip(1-((s-.5)/.56)**2,.05,1)),hp,nl=4,nc=5,hc=12,disp=lambda s,f,u:.0010*np.sin(s*1400))
D_=dict(DENS,mage=.8,kush=.6,obi2=.24,atego=.24,ito=.2,keta=.24,kr=.25,orib=.20,fusa=.18,crust=.18,os=.40,ot=.22,hi=.5)
def make():
    b=pose_body(grip=P_['grip'],lv=2,slim=P_['slim']); b=narrow(b); K=Kit(b['J']); T=tubes(b); K.var='ax'; head(K,b); limbs(K,b,T,SL,.20); print('体',flush=True); robe(K,b,T,SL,.140,'ht1'); [K.p.remove(d) for d in list(K.p) if d['name']=='obi']; dress2(K,b,T); print('布',flush=True); hair_up(K,b); K.var='x'; shell(K,b,T); print('殻',flush=True); tool(K,'osa',lambda:osa(K)); tool(K,'hii',lambda:hii(K)); K.var=None; K.cfg=CFG
    for d in K.p: k=max((k for k in D_ if d['name'].startswith(k)),key=len,default=None); d['dens']=D_[k] if k else d['dens']*.3
    return K
