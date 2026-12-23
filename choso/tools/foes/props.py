"""手に持つ物。一枚の絵(2048)に全部を詰め、物ごとの網だけを分けて書き出す → game/assets/foeprops/<名>.bin + index.json
 原点＝握り、先は +Y。盾は中心が原点で表が +Z。
 python props.py build | bake:2048 | make:2048 | view:0"""
from sew import *
PX=4.0; ONE={'hips':1.}
class Sub(Kit):
    """物ごとの置き場（焼きの遮蔽が隣へ移らないよう、x をずらして並べる）"""
def tubeY(K,n,mat,ys,rs,nl=9,nc=9,asp=1.,disp=None,x=0.,z=0.,hc=24,dens=1.,**k): return tube(K,n,mat,np.stack([np.full(len(ys),x)+0.,np.array(ys,float),np.full(len(ys),z)+0.],1),lambda s:np.interp(s,(np.array(ys)-ys[0])/(ys[-1]-ys[0]),rs),ONE,nl=nl,nc=nc,hc=hc,asp=asp,ref=(1,0,0),disp=disp,dens=dens,**k)
def oldwood(seed,a=1.): return lambda s,f,u:a*(.0016*noise(np.stack([s*3.,np.cos(f)*3,np.sin(f)*3],-1),2.,seed)-.0014*np.maximum(noise(np.stack([s*1.6,np.cos(f)*7,np.sin(f)*7],-1),2.,seed+3)-.35,0)*3)
def ropewrap(K,n,y0,y1,R,r=.0045,mat='rope',x=0.,z=0.):
    N=max(3,int((y1-y0)/(r*1.95))); a=np.linspace(0,N*2*np.pi,N*10); return tube(K,n,mat,np.stack([x+np.cos(a)*(R+r*.55),np.linspace(y0,y1,len(a)),z+np.sin(a)*(R+r*.55)],1),r,ONE,nl=N*7,nc=4,hl=min(1200,N*60),hc=10,disp=lambda s,f,u:r*.16*np.sin(s/(r*1.7)*2*np.pi+f*2))
def blade(K,n,prof,th,fuller=None,seed=0,nu=9,nv=17,mat='steel',curve=None):
    """prof: [(y,刃側の半幅,峰側の半幅)] 両面を閉じた菱形の断面。刃こぼれと研ぎ筋"""
    p=np.array(prof,float); from scipy.interpolate import PchipInterpolator as PC; s=(p[:,0]-p[0,0])/(p[-1,0]-p[0,0]); f=PC(s,p); nk=np.random.default_rng(seed).uniform([.06,.0008,.004],[.95,.0030,.010],(9,3))
    def P(u,v):
        a=u*2*np.pi; q=f(v); c=np.cos(a); w=np.where(c>0,q[...,1],q[...,2]); y=q[...,0]; t=th*(1-.45*v)*np.minimum(1,np.minimum(q[...,1],q[...,2])/.006); x=c*w; nick=sum(d*np.exp(-((v-k)/(r/(p[-1,0]-p[0,0])))**2) for k,d,r in nk); x=x-np.where(c>.97,nick,0); z=np.sign(np.sin(a))*t*(1-np.abs(c)**1.4); cx=0 if curve is None else curve(y)
        return np.stack([x+cx,y,z],-1)
    U=np.sort(np.r_[0,.045,.13,.25,.37,.455,.5,.545,.63,.75,.87,.955,1]); e=1e-3; q=np.array(.2); m=np.array(.4); nn=np.cross(P(q+e,m)-P(q-e,m),P(q,m+e)-P(q,m-e))
    fu=lambda u,v,S,T_,X:(-(.0016)*g(X[...,0]-(0 if curve is None else curve(X[...,1])),fuller[0])*(X[...,1]<fuller[1]) if fuller else 0)+.00018*noise(X,300,seed)+.00035*fbm(X,26,2,seed+1)
    return sheet(K,n,mat,P,len(U),nv,ONE,U=U,closed=True,flip=nn@V(np.cos(.2*2*np.pi)*.3,0,1)<0,rims=(),disp=fu,dens=1.25)
def P_board(K):
    """堰の板：幅一尺の杉板五枚を、鉄の桟と釘でまとめた物。水の跡が段になって残る"""
    H=[-.70,-.42,-.14,.14,.42,.68]
    for i in range(5):
        y0,y1=H[i]+.003,H[i+1]-.003; wd=.315+.006*np.sin(i*2.3)
        def P(u,v,y0=y0,y1=y1,wd=wd,i=i): a=u*2*np.pi; sq=lambda c,p:np.sign(c)*np.abs(c)**p; ed=.010*noise(np.stack([v*3+i,0*v,0*v],-1),1.7,i)*(1 if i<4 else 2.2); return np.stack([(v*2-1)*wd,(y0+y1)/2+sq(np.cos(a),.16)*((y1-y0)/2+ed*(np.cos(a)>.5)),sq(np.sin(a),.16)*.019+.010*np.cos((v-.5)*2.2)-.006],-1)
        e=1e-3; q=np.array(.25); m=np.array(.5); nn=np.cross(P(q+e,m)-P(q-e,m),P(q,m+e)-P(q,m-e)); sheet(K,f'plank{i}','wood',P,13,7,ONE,closed=True,flip=nn[2]<0,rims=('v0','v1'),t=.012,lip=.10,roll={},disp=lambda u,v,S,T_,X,i=i:.0030*noise(np.stack([X[...,0]*3,X[...,1]*40+i*9,X[...,2]*10],-1),1.,i)-.0040*np.maximum(noise(np.stack([X[...,0]*1.8,X[...,1]*30+i*5,0*S],-1),1.,i+7)-.42,0)*2.4+.0015*noise(X,9,3))
    for s in(-1,1):
        x0=s*.205
        def P(u,v,x0=x0): return np.stack([x0+(u-.5)*.052,-.66+1.30*v,.0225+.0030*np.cos((u-.5)*2.4)+0*v],-1)
        d=sheet(K,f'strap{s}','steel',P,4,13,ONE,roll=dict(u0=.0016,u1=.0016,v0=.002,v1=.002),t=.005,disp=dents(s+5,.0007,seedn=14,etch=[])); rivets(d,[(.5,y) for y in(.045,.15,.255,.36,.47,.575,.68,.79,.89,.965)],.0092,.0062,'steel')
    for y in(-.24,.26): tube(K,f'batten{y}','wood',np.array([[-.27,y,-.030],[0,y,-.034],[.27,y,-.030]]),.021,ONE,nl=4,nc=7,hc=18,disp=oldwood(3))
    strap(K,'arm',[[.055,-.20,-.055],[.075,-.02,-.105],[.055,.22,-.055]],V(0,0,-1),.052,ONE,nv=8,t=.005); tube(K,'hold','leather',np.array([[-.12,-.075,-.045],[-.115,.0,-.095],[-.12,.075,-.045]]),.0125,ONE,nl=6,nc=6,hc=14)
    tube(K,'hang','rope',np.array([[-.205,.60,.035],[-.10,.665,.040],[0,.685,.042],[.10,.665,.040],[.205,.60,.035]]),.0095,ONE,nl=11,nc=6,hc=14,disp=lambda s,f,u:.0020*np.sin(s/.014*2*np.pi+f*3))
def P_wedgeknife(K):
    """楔割り：板の隙間へ打ち込む長い鉈。峰が厚い"""
    blade(K,'bl',[(.115,.024,.022),(.20,.030,.022),(.50,.036,.021),(.85,.042,.019),(1.02,.044,.015),(1.10,.030,.010),(1.135,.004,.002)],.0085,None,3,nv=19); tubeY(K,'grip','wood',[-.215,-.10,.02,.115],[.0175,.0150,.0155,.0185],nl=6,nc=8,asp=.8,disp=oldwood(5)); ropewrap(K,'wrap',-.165,.060,.0155,.0032); lathe(K,'ferr','steel',[(.0205,.098),(.0215,.105),(.0215,.128),(.0195,.134)],V(0,0,0),ONE,nu=13,nv=5,rims=('v0','v1'),t=.002,lip=.004); lathe(K,'pom','steel',[(.0190,-.210),(.0230,-.216),(.0225,-.232),(.010,-.240),(.0005,-.2405)],V(0,0,0),ONE,nu=11,nv=6,rims=())
def P_bow(K):
    """背より高い割り竹の弓。藤を巻き、末は骨"""
    y=np.linspace(-.98,.98,23); t=np.abs(y)/.98; z=-.02-.27*t**2.1+.075*np.clip((t-.86)/.14,0,1)**1.5; tube(K,'stave','wood',np.stack([0*y,y,z],1),lambda s:.0215*(1-.62*np.abs(2*s-1)**1.4),ONE,nl=23,nc=8,hc=24,asp=1.25,ref=(0,0,1),disp=lambda s,f,u:.0011*np.cos(f*2)*0+oldwood(8,.8)(s,f,u)-.0012*np.exp(-(((f%np.pi)-np.pi/2)/.10)**2),dens=1.2)
    for i,(a,b) in enumerate(((-.075,.075),(-.52,-.47),(.47,.52),(-.78,-.75),(.75,.78),(-.30,-.28),(.28,.30))): m=(a+b)/2; tm=abs(m)/.98; ropewrap(K,f'w{i}',a,b,.0215*(1-.62*tm**1.4)*1.08,.0024 if i else .0036,'straw' if i else 'leather',z=-.02-.27*tm**2.1)
    for s in(-1,1): q=np.array([.0,.02,.045]); tube(K,f'nock{s}','bone',np.stack([0*q,s*(.965+q),-.215-.10*0+q*.55-.0],1)+V(0,0,-.0),lambda u:.0098*(1-.55*u),ONE,nl=4,nc=6,hc=12,disp=lambda s_,f,u:-.0022*g(s_-.020,.003))
def P_arrow(K):
    tubeY(K,'sh','wood',[-.42,0,.36],[.0062,.0066,.0060],nl=3,nc=6,hc=12,disp=oldwood(2,.3)); blade(K,'hd',[(.345,.004,.004),(.372,.020,.020),(.40,.0165,.0165),(.455,.0008,.0008)],.0050,None,9,nv=6); ropewrap(K,'b',.325,.360,.0062,.0016)
    for k in range(3):
        a=2*np.pi*k/3; n=V(np.cos(a),0,np.sin(a))
        def P(u,v,n=n): return V(0,-.40,0)+V(0,1,0)*(v*.115)[...,None]+n*(.005+u*.020*np.sin(np.pi*np.clip(v*.80+.12,0,1))**.6)[...,None]
        sheet(K,f'f{k}','linen',P,2,4,ONE,rims=(),disp=lambda u,v,S,T_,X:.0004*np.sin(T_/.0016+S*300),res=.0008)
def P_staff(K):
    """鐘を吊った曲がり竿。水の高さを刻んである"""
    a=np.linspace(0,1.45*np.pi,13); arc=np.stack([.17-np.cos(a)*(.17-.045*a/4.6),1.12+np.sin(a)*(.17-.045*a/4.6),0*a],1); y=np.linspace(-.95,1.06,13); P=np.r_[np.stack([.006*np.sin(y*3),y,.005*np.cos(y*2.3)],1),arc]; tube(K,'pole','wood',P,lambda s:.0185*(1-.42*s),ONE,nl=33,nc=8,hc=20,ref=(0,0,1),disp=lambda s,f,u:oldwood(12)(s,f,u)-.0022*(np.sin(s/.055*2*np.pi)>.86)*(np.cos(f)>.35)*(s>.25)*(s<1.7))
    bell(K,'b0',V(.17,1.205,0),.200,ONE,1,nu=17); bell(K,'b1',V(.305,1.060,0),.085,ONE,2); bell(K,'b2',V(-.045,.95,.0),.070,ONE,3); tube(K,'c0','rope',np.array([[.17,1.285,0],[.17,1.25,0],[.17,1.222,0]]),.0045,ONE,nl=3,nc=5,hc=8); tube(K,'c1','rope',np.array([[.295,1.115,0],[.302,1.09,0],[.305,1.068,0]]),.0032,ONE,nl=3,nc=4,hc=8); tube(K,'c2','rope',np.array([[-.012,1.0,0],[-.036,.985,0],[-.045,.957,0]]),.0032,ONE,nl=3,nc=4,hc=8); lathe(K,'foot','steel',[(.0005,-1.045),(.010,-1.02),(.021,-.96),(.022,-.90),(.0205,-.892)],V(0,0,0),ONE,nu=11,nv=6,rims=())
    for i,yy in enumerate((-.02,.17)): ropewrap(K,f'w{i}',yy-.05,yy+.05,.0185,.0032)
def P_hook(K):
    """貝起こしの鉤：手の甲へ縛る三本爪"""
    for i in range(3):
        x=(i-1)*.034; y=np.linspace(0,1,8); P=np.stack([x*(1+.5*y),.045+.43*np.sin(y*1.35)/np.sin(1.35),.012+.17*y**2.2],1); tube(K,f'c{i}','steel',P,lambda s:.0098*(1-.90*s**1.7),ONE,nl=9,nc=6,hc=16,asp=1.35,ref=(1,0,0),disp=lambda s,f,u,i=i:.0006*noise(np.stack([s*60,np.cos(f),np.sin(f)],-1),1.5,i))
    def P(u,v): return np.stack([(u-.5)*.110,.0+.090*v,.017+.010*np.cos((u-.5)*3)],-1)
    d=sheet(K,'pl','steel',P,6,4,ONE,roll=dict(u0=.002,u1=.002,v0=.002,v1=.002),t=.004,disp=dents(4,.0006,seedn=5,etch=[])); rivets(d,[(x,y) for x in(.2,.5,.8) for y in(.30,.72)],.0050,.0032,'steel'); [strap(K,f's{i}',[[-.056,yy,.012],[-.052,yy,-.022],[0,yy,-.036],[.052,yy,-.022],[.056,yy,.012]],np.array([[-1,0,0],[-.7,0,-.7],[0,0,-1],[.7,0,-.7],[1,0,0]],float),.017,ONE,nv=9,t=.0028) for i,yy in enumerate((.012,.066))]
def P_log(K):
    """丸太：握りは縄、頭は割れて釘が残る"""
    y=np.linspace(-.36,1.38,15); r=np.interp(y,[-.36,-.10,.12,.50,1.0,1.38],[.044,.040,.046,.086,.112,.104]); tube(K,'log','wood',np.stack([.05*np.sin((y+.3)*1.3),y,.02*np.sin(y*2)],1),lambda s:np.interp(s,(y-y[0])/(y[-1]-y[0]),r),ONE,nl=17,nc=12,hc=64,ref=(0,0,1),disp=lambda s,f,u:3.2*oldwood(21)(s,f,u)+.006*noise(np.stack([s*2.2,np.cos(f)*1.4,np.sin(f)*1.4],-1),1.6,22)-.016*np.exp(-(((f-2.2+.5*np.sin(s*2))/.10)**2))*ss(.7,1.5,s),dens=1.2)
    for i,yy in enumerate((.60,1.12)): a=np.linspace(0,2*np.pi,25)[:-1]; R=np.interp(yy,y,r)+.004; lathe(K,f'band{i}','steel',[(R+.004,-.026),(R+.006,0.),(R+.004,.026)],V(.05*np.sin((yy+.3)*1.3),yy,.02*np.sin(yy*2)),ONE,nu=17,nv=3,rims=('v0','v1'),t=.004,roll=dict(v0=.002,v1=.002),disp=lambda u,v,S,T_,X:.0011*fbm(X,20,3,i))
    rg=np.random.default_rng(3); ropewrap(K,'wr',-.19,.15,.041,.0062)
    for i in range(8): a=i*2.4; yy=.72+.075*i; R=np.interp(yy,y,r); c=V(.05*np.sin((yy+.3)*1.3)+np.sin(a)*R*.85,yy,np.cos(a)*R*.85); d=nz(V(np.sin(a),rg.normal()*.35,np.cos(a))); tube(K,f'n{i}','steel',np.stack([c,c+d*.06,c+d*rg.uniform(.10,.15)+V(0,rg.normal()*.02,0)]),lambda s:.0072*(1-.6*s),ONE,nl=3,nc=5,hc=8)
def P_mast(K):
    """帆柱の銛：折れた帆桁と綱が残る"""
    y=np.linspace(-1.05,2.0,21); tube(K,'mast','wood',np.stack([.008*np.sin(y*1.7),y,.006*np.cos(y*2.1)],1),lambda s:.052*(1-.22*s),ONE,nl=21,nc=10,hc=48,ref=(0,0,1),disp=lambda s,f,u:2.2*oldwood(31)(s,f,u),dens=1.2)
    tube(K,'yard','wood',np.array([[-.25,1.34,0],[0,1.37,.0],[.31,1.42,0]]),lambda s:.026*(1-.12*s),ONE,nl=6,nc=7,hc=24,disp=oldwood(33,1.4)); [ropewrap(K,f'w{i}',a,b,.051-.004*(a+1)/1.2,.0075) for i,(a,b) in enumerate(((-.17,.19),(1.27,1.47),(1.66,1.74)))]
    tube(K,'stay','rope',np.array([[.20,1.405,.02],[.12,1.50,.03],[.03,1.62,.045]]),.0068,ONE,nl=5,nc=5,hc=12,disp=lambda s,f,u:.0014*np.sin(s/.010*2*np.pi+f*3)); tube(K,'end','rope',np.array([[-.20,1.345,.02],[-.215,1.24,.03],[-.205,1.10,.028],[-.225,.99,.03]]),.0068,ONE,nl=7,nc=5,hc=12,disp=lambda s,f,u:.0014*np.sin(s/.010*2*np.pi+f*3))
    lathe(K,'sock','steel',[(.052,1.84),(.055,1.85),(.050,1.93),(.036,2.04),(.030,2.07)],V(0,0,0),ONE,nu=15,nv=7,rims=('v0',),roll=dict(v0=.003),t=.004,disp=lambda u,v,S,T_,X:.0011*fbm(X,18,3,5)); blade(K,'head',[(2.02,.022,.022),(2.10,.082,.082),(2.16,.086,.086),(2.30,.058,.058),(2.45,.028,.028),(2.56,.001,.001)],.020,None,5,nv=15)
    for s in(-1,1): tube(K,f'barb{s}','steel',np.array([[s*.045,2.12,0],[s*.105,2.02,0],[s*.150,1.90,0]]),lambda u:.016*(1-.85*u),ONE,nl=5,nc=6,hc=14); 
    for i,yy in enumerate((-1.0,.86)): lathe(K,f'ring{i}','steel',[(.056,-.022),(.059,0),(.056,.022)],V(0,yy,0),ONE,nu=15,nv=3,rims=('v0','v1'),t=.004,roll=dict(v0=.002,v1=.002),disp=lambda u,v,S,T_,X:.0010*fbm(X,20,3,i))
    a=np.linspace(0,2*np.pi,17)[:-1]; tube(K,'eye','steel',np.stack([.095+np.cos(a)*.034,.86+np.sin(a)*.034,0*a],1),.0085,ONE,nl=13,nc=5,closed=True,hl=140,hc=12)
def P_handbell(K):
    """霧鈴：片手の鈴。舌は紐で一度縛り直してある"""
    tubeY(K,'h','wood',[-.075,-.03,.02,.060],[.0165,.0135,.0145,.0110],nl=6,nc=8,disp=oldwood(41,.6)); lathe(K,'cap','brass',[(.0130,.052),(.0150,.058),(.0150,.072),(.0110,.080)],V(0,0,0),ONE,nu=11,nv=5,rims=()); pr=[(.0785,.262),(.0755,.255),(.0610,.235),(.0500,.200),(.0445,.150),(.0400,.115),(.0290,.092),(.0120,.082),(.0010,.080)]
    lathe(K,'bell','brass',pr,V(0,0,0),ONE,nu=21,nv=11,rims=('v0',),roll=dict(v0=.0030),t=.0050,lip=.060,disp=lambda u,v,S,T_,X:.0006*fbm(X,60,3,5)+.0016*(g(X[...,1]-.224,.003)+g(X[...,1]-.216,.002)+g(X[...,1]-.120,.002)),dens=1.3); tube(K,'cl','steel',np.array([[0,.10,0],[.006,.17,.003],[.012,.232,.005]]),.0042,ONE,nl=3,nc=5,hc=8); v,q=dome(V(.0125,.240,.005),V(0,1,0),.0125,.0125,seg=14,rings=6); bump_add(K.last(),v,q,'steel'); ropewrap(K,'tie',.155,.178,.0050,.0022,x=.005,z=.002)
def pot_prof(): return [(.150,1.500),(.158,1.492),(.166,1.505),(.172,1.530),(.205,1.585),(.236,1.665),(.246,1.745),(.236,1.830),(.200,1.905),(.150,1.955),(.128,1.978),(.132,1.992),(.150,2.004),(.152,2.014),(.140,2.020)]
def P_pot(K,broken=False):
    """かぶり壺（頭の関節が原点）。目の穴は無い。口の縁は欠け、胴に一本の罅"""
    from mathutils.bvhtree import BVHTree
    ja=np.array([-3.05,-2.35,-2.1,-1.35,-.72,-.5,.15,.62,1.3,1.62,2.25,2.7]); jy=np.array([1.775,1.70,1.735,1.655,1.715,1.665,1.625,1.675,1.640,1.725,1.69,1.80])  # 割れ口は折れ線。前が一番低く、顔が出る
    jag=lambda a:np.interp((np.asarray(a)+np.pi)%(2*np.pi)-np.pi,ja,jy,period=2*np.pi)+.0025*np.sin(np.asarray(a)*61)
    pr=[(r,y-1.628) for r,y in pot_prof()]
    if broken: pr=pr[1:7]
    crack=lambda X:np.abs(np.arctan2(X[...,0],X[...,2])-(.35+.22*np.sin(X[...,1]*17)+.10*np.sin(X[...,1]*43)))
    def mod(a,v,r,y): return r*(1+.012*np.cos(2*a+1))+.0030*np.sin(y*88)
    if not broken: lathe(K,'pot','clay',pr,V(0,0,-.006),ONE,nu=31,nv=19,mod=mod,rims=('v0',),roll=dict(v0=.004),t=.013,lip=.04,disp=lambda u,v,S,T_,X:.0016*np.sin(X[...,1]*520+3*fbm(X,3,2,1))*.35+.0016*fbm(X,20,3,2)-.0055*g(crack(X),.012)*ss(-.02,.05,X[...,1])*ss(.36,.30,X[...,1])-.0025*(np.abs(np.sin(X[...,1]*37+1))<.06),dens=1.2)
    else:
        c=V(0,0,-.006); p=np.array(pr); from scipy.interpolate import PchipInterpolator as PC; f=PC(p[:,1],p[:,0])
        def P(u,v): a=(np.asarray(u)%1.)*2*np.pi+np.pi; top=jag(a)-1.628; y=p[0,1]*(1-v)+top*v; r=mod(a,v,f(np.clip(y,p[0,1],p[-1,1])),y); return c+np.stack([-np.sin(a)*r,y,np.cos(a)*r],-1)
        e=1e-3; h=np.array(.3); m=np.array(.45); nn=np.cross(P(h+e,m)-P(h-e,m),P(h,m+e)-P(h,m-e)); sheet(K,'potb','clay',P,49,9,ONE,closed=True,flip=nn@((P(h,m)-c)*V(1,0,1))<0,rims=('v0','v1'),roll=dict(v0=.004),t=.013,lip=.14,disp=lambda u,v,S,T_,X:.0016*fbm(X,20,3,2)+.0006*np.sin(X[...,1]*520),dens=1.2)
def P_shroud(K):
    """丸めて手繰った弔い布。先が広がる"""
    def P(u,v): a=(u*2-1); w=.050+.115*ss(.15,1,v); y=-.12+1.42*v; fold=.030*np.sin(a*5.5+v*5)*(.3+v)+.012*np.sin(a*11-v*9); return np.stack([a*w+.02*np.sin(v*5),y,fold+.03*np.sin(v*7)],-1)
    sheet(K,'cl','linen',P,17,21,ONE,rims=ALL,roll=dict(u0=.0016,u1=.0016,v1=.0018),t=.0022,lip=.010,disp=cloth_disp(91)); ropewrap(K,'k',-.05,.05,.036,.006,'linen')
def P_rock(K):
    import bpy
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1.); o=bpy.context.object; me=o.data; me.calc_loop_triangles(); co=np.array([x.co[:] for x in me.vertices]); tr=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(o); d=nz(co); rg=np.random.default_rng(77); R=np.ones(len(d))
    for _ in range(12): n=nz(rg.normal(size=3)); k=rg.uniform(.72,.93); a=d@n; R=np.where(a*R>k,k/np.maximum(a,1e-3),R)
    v=d*(R*(1+.05*fbm(d,1.6,4,5)+.014*fbm(d,9.,3,6)))[:,None]*V(.34,.27,.30); organic(K,'rock','stone',v,np.c_[tr,tr[:,2]],520,ONE,angle=1.2)
def chunk(K,name,mat,c,half,seed,cuts=16,tris=700,rot=None,pw=5.,dig=None,k=(.80,.97),dens=.55):
    """欠けた塊：角の立った箱から、斜めの面を落としていく"""
    import bpy
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1.); o=bpy.context.object; me=o.data; me.calc_loop_triangles(); co=np.array([x.co[:] for x in me.vertices]); tr=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(o); d=nz(co); half=V(*half); r=(np.abs(d)**pw).sum(1)**(-1/pw); P=d*r[:,None]; rg=np.random.default_rng(seed); L=np.linalg.norm(P,axis=1)
    for _ in range(cuts): n=nz(rg.normal(size=3)); h=(P@n).max()*rg.uniform(*k); a=P@n; P=np.where((a>h)[:,None],P*(h/np.maximum(a,1e-3))[:,None],P)
    v=P*half; v=v+d*(.010*fbm(v,9.,4,seed)+.004*fbm(v,30.,3,seed+1))[:,None]*min(1.,half.min()/.15)
    if dig is not None: v=dig(v)
    if rot is not None: v=v@np.asarray(rot).T
    organic(K,name,mat,v+V(*c),np.c_[tr,tr[:,2]],tris,ONE,angle=1.1,dens=dens)
def P_iceblock(K):
    """立ったままの人を閉じ込めた塊（足もとが原点）。口の前に、息で溶けた穴が一つ"""
    def dig(v): h=v+V(0,1.05,0)-V(0,1.60,.0); w=np.exp(-((h[:,0]/.040)**2+(h[:,1]/.050)**2)**1.5)*(v[:,2]>0); w2=np.exp(-((h[:,0]/.10)**2+((h[:,1]+.03)/.14)**2))*(v[:,2]>0); return v-V(0,0,1)*(.085*w+.020*w2)[:,None]
    chunk(K,'b','ice',(0,1.05,0),(.37,1.09,.335),141,18,1500,dig=dig,k=(.86,.98),dens=.34)
    for i,(x,z,s) in enumerate(((.26,.24,.15),(-.30,.10,.17),(.05,-.33,.18),(-.12,.33,.11))): chunk(K,f'f{i}','ice',(x,s*.45,z),(s,s*.75,s*.9),150+i,10,220,dens=.34)
def P_icechest(K):
    """割れた後も背と左肩に残る塊（胸の関節が原点）"""
    c=K.J['chest']; chunk(K,'a','ice',V(.13,1.46,-.13)-c,(.20,.19,.15),161,13,620); chunk(K,'b','ice',V(-.05,1.32,-.19)-c,(.17,.20,.11),162,12,420); chunk(K,'c','ice',V(.20,1.60,-.08)-c,(.10,.12,.09),163,9,240)
def P_icearm(K):
    """右の前腕と拳を閉じ込めた重い塊（右肘が原点）"""
    a,b_=K.J['foreR'],K.J['handR']; y=nz(b_-a); x=nz(np.cross(y,V(0,0,1))); R=np.stack([x,y,np.cross(x,y)],1); L=np.linalg.norm(b_-a); chunk(K,'a','ice',y*(L*.98),(.135,.200,.125),171,14,760,rot=R); chunk(K,'b','ice',y*(L*1.42)+x*.03,(.105,.120,.110),172,11,360,rot=R)
def P_load(K):
    """巡礼の荷（胸の関節が原点）：背負子に夜具・行李・甕・包み・舟の櫂。家ごと持って出た"""
    o=K.J['chest']; at=lambda x,y,z:V(x,y,z)-o; rg=np.random.default_rng(4)
    for s in(1,-1): tube(K,f'p{s}','wood',np.stack([at(s*.17,.92,-.19),at(s*.165,1.45,-.17),at(s*.15,2.02,-.20)]),lambda u:.017*(1-.2*u),ONE,nl=7,nc=6,hc=14,disp=lambda s_,f,u:.0014*np.sin(f*3+s_*30))
    for i,y in enumerate((1.0,1.32,1.66,1.95)): tube(K,f'q{i}','wood',np.stack([at(-.20,y,-.20),at(0,y+.006,-.205),at(.20,y-.004,-.20)]),.0125,ONE,nl=4,nc=6,hc=12)
    # 夜具：巻いた布団。端に渦
    lathe(K,'fu','quilt',[(.0005,-.425),(.05,-.430),(.12,-.425),(.150,-.400),(.160,-.30),(.146,-.17),(.165,0.),(.150,.18),(.163,.31),(.150,.400),(.12,.425),(.05,.430),(.0005,.425)],at(.01,1.12,-.375),ONE,nu=25,nv=21,ax=(1,.03,0),fr=(0,1,0),mod=lambda a,v,r,y:r*(1+.030*np.sin(a*3+y*7)),disp=lambda u,v,S,T_,X:.005*fbm(X,12,3,2)+.004*np.sin(np.hypot(X[...,1]-at(0,1.12,0)[1],X[...,2]-at(0,0,-.375)[2])/.026*2*np.pi)*(np.abs(X[...,0]-at(.01,0,0)[0])>.405),rims=())
    # 行李：編んだ箱
    sq=lambda a,w,d:1/((np.abs(np.sin(a)/w)**9+np.abs(np.cos(a)/d)**9)**(1/9))
    wv=lambda u,v,S,T_,X:.0030*np.sign(np.sin(X[...,1]/.012*np.pi)*np.sin((X[...,0]+X[...,2])/.016*np.pi))*.6+.0018*fbm(X,30,2,6)
    lathe(K,'kori','straw',[(.0005,-.150),(.90,-.150),(1.,-.140),(1.,.040),(1.,.055)],at(0,1.475,-.355),ONE,nu=29,nv=9,mod=lambda a,v,r,y:r*sq(a,.270,.160),disp=wv,rims=()); lathe(K,'futa','straw',[(1.05,-.02),(1.05,.10),(1.04,.135),(.95,.145),(.0005,.150)],at(0,1.480,-.355),ONE,nu=29,nv=8,mod=lambda a,v,r,y:r*sq(a,.270,.160),disp=wv,rims=('v0',),t=.006,lip=.02,roll=dict(v0=.004))
    for i,(x,y,z,k) in enumerate(((-.145,1.725,-.345,1.),(.150,1.715,-.33,.85))): lathe(K,f'k{i}','clay',[(.0005,-.095),(.060,-.095),(.085,-.060),(.112,.010),(.105,.075),(.068,.118),(.056,.130),(.070,.146),(.066,.150)],at(x,y,z),ONE,nu=21,nv=12,mod=lambda a,v,r,y_,k=k:r*k*(1+.012*np.cos(2*a+i)),disp=lambda u,v,S,T_,X:.0012*np.sin(X[...,1]*430)+.0015*fbm(X,22,3,8),rims=('v1',),t=.009,lip=.04)
    chunk(K,'tsu','wool',at(.02,1.955,-.335),(.200,.135,.165),181,4,520,pw=2.4,dens=.9); [tube(K,f'mm{i}','wool',at(.02,2.075,-.335)+np.array(p),lambda s,r=r:r*(1-.4*s),ONE,nl=6,nc=6,hc=16,asp=.6) for i,(p,r) in enumerate((([[-.03,0,0],[0,.025,.01],[.03,0,0]],.028),([[.01,.01,0],[.06,.055,.01],[.115,.035,.02]],.024),([[-.01,.01,0],[-.055,.06,-.01],[-.105,.050,-.02]],.022)))]
    # 舟の櫂を一本、斜めに
    tube(K,'kai','wood',np.stack([at(.30,.70,-.30),at(.12,1.45,-.53),at(-.10,2.36,-.50)]),lambda u:np.interp(u,[0,.02,.30,.36,.40,1],[.030,.052,.056,.030,.0165,.0150]),ONE,nl=15,nc=8,hc=20,asp=.30,disp=lambda s_,f,u:.0010*np.sin(f*5+s_*18))
    # 荷縄
    for i,(y,w,d,zc) in enumerate(((1.06,.30,.185,-.355),(1.20,.26,.185,-.355),(1.40,.300,.200,-.345),(1.58,.305,.205,-.345),(1.80,.235,.17,-.335),(1.93,.225,.19,-.33))): a=np.linspace(0,2*np.pi,41)[:-1]; rr=1/((np.abs(np.sin(a)/w)**4+np.abs(np.cos(a)/d)**4)**.25); tube(K,f'r{i}','rope',np.stack([np.sin(a)*rr,y+.012*np.sin(a*2+i),zc+np.cos(a)*rr],1)-o,.0075,ONE,nl=25,nc=5,closed=True,hl=420,hc=10,disp=lambda s_,f,u:.0014*np.sin(s_/.011*2*np.pi+f*3))
    for s in(1,-1): bell(K,f'b{s}',at(s*.295,1.30,-.33),.075,ONE,seed=s); tube(K,f'br{s}','rope',np.stack([at(s*.285,1.42,-.33),at(s*.297,1.36,-.33),at(s*.295,1.306,-.33)]),.0028,ONE,nl=3,nc=4,hc=8)
# ---- 仕事の道具（jobs.js）。握りが原点、先は +Y。提げる物は持ち手が原点で、物は下へ垂れる ----
def P_hammer(K):
    """釘を打つ金槌：柄は手の脂で黒く、頭は片口が潰れている"""
    tubeY(K,'e','wood',[-.075,-.05,.02,.12,.22,.275],[.0135,.0160,.0150,.0125,.0118,.0105],nl=9,nc=8,asp=.78,disp=lambda s_,f,u:.0006*np.sin(f*4+s_*60))
    sq=lambda a:1/((np.abs(np.cos(a))**6+np.abs(np.sin(a))**6)**(1/6)); lathe(K,'h','steel',[(.0005,.070),(.0150,.070),(.0185,.066),(.0180,.050),(.0150,.034),(.0170,.014),(.0170,-.014),(.0130,-.034),(.0095,-.058),(.0040,-.072),(.0005,-.073)],V(0,.262,0),ONE,nu=17,nv=15,ax=(0,0,1),fr=(0,1,0),mod=lambda a,v,r_,y:r_*(1+(sq(a)-1)*.55),disp=dents(61,.0006,22,seedn=5,etch=[]),rims=())
def P_nail(K): tubeY(K,'n','steel',[0,.004,.0045,.055,.075],[.0062,.0062,.0024,.0022,.0004],nl=6,nc=4,hc=8)
def P_spade(K):
    """墓掘りの踏み鋤：木の刃に鉄の縁"""
    tubeY(K,'e','wood',[-.62,-.30,.10,.46],[.0165,.0155,.0160,.0190],nl=9,nc=7,disp=lambda s_,f,u:.0008*np.sin(f*3+s_*22)); tube(K,'t','wood',np.array([[-.075,-.625,0],[0,-.632,0],[.075,-.625,0]]),lambda u:.0150+.002*np.cos(u*6.28),ONE,nl=5,nc=7,hc=14)
    def P(u,v): x=u*2-1; w=np.interp(v,[0,.12,.30,.85,1],[.020,.066,.088,.080,.066]); y=.43+.33*v-.018*x*x*ss(.8,1,v); return np.stack([x*w,y,.020*(x*x)-.012*np.sin(v*np.pi)+.010*(1-v)],-1)
    sheet(K,'b','wood',P,11,13,ONE,rims=ALL,t=.016,lip=.02,roll={},disp=lambda u,v,S,T_,X:.0010*np.sin(X[...,0]*260)+.0008*fbm(X,40,3,3))
    def Q(u,v): x=u*2-1; w=np.interp(v,[0,.6,1],[.084,.082,.066]); y=.655+.115*v-.018*x*x*ss(.4,1,v)+.030*x*x*(1-v); return np.stack([x*w*1.03,y,.020*x*x+.011*(1-v**3)-.006],-1)
    sheet(K,'fe','steel',Q,11,5,ONE,rims=ALL,t=.022,lip=.02,roll={},disp=dents(63,.0008,20,seedn=6,etch=[]))
def P_bucket(K):
    """手桶（持ち手の真ん中が原点、桶は下）"""
    y0=-.46; lathe(K,'o','wood',[(.0005,y0),(.115,y0),(.122,y0+.004),(.146,y0+.225),(.140,y0+.232),(.128,y0+.224),(.108,y0+.018),(.0005,y0+.016)],V(0,0,0),ONE,nu=29,nv=13,mod=lambda a,v,r_,y:r_*(1+.010*np.abs(np.sin(a*8))-.006),disp=lambda u,v,S,T_,X:-.0030*g(((u*16)%1.)-.5,.035)+.0007*np.sin(X[...,1]*20+np.sin(u*50)*6)+.0006*fbm(X,60,2,5),rims=())
    for i,(y,rr_) in enumerate(((y0+.045,.128),(y0+.175,.143))): a=np.linspace(0,2*np.pi,33)[:-1]; tube(K,f'h{i}','rope',np.stack([np.sin(a)*rr_,y+0*a,np.cos(a)*rr_],1),.0075,ONE,nl=23,nc=5,closed=True,hl=360,hc=10,disp=lambda s_,f,u:.0014*np.sin(s_/.010*2*np.pi+f*3))
    for s in(1,-1): tube(K,f'm{s}','wood',np.array([[s*.142,y0+.17,0],[s*.147,y0+.26,0],[s*.147,y0+.345,0]]),.017,ONE,nl=5,nc=6,hc=12,asp=.55)
    tube(K,'tsuru','rope',np.array([[-.147,y0+.325,0],[-.110,-.045,0],[-.045,-.004,0],[0,0,0],[.045,-.004,0],[.110,-.045,0],[.147,y0+.325,0]]),.0085,ONE,nl=17,nc=6,hc=12,disp=lambda s_,f,u:.0016*np.sin(s_/.012*2*np.pi+f*3)); lathe(K,'gr','wood',[(.0005,-.055),(.0135,-.053),(.0155,0),(.0135,.053),(.0005,.055)],V(0,0,0),ONE,nu=11,nv=7,ax=(1,0,0),fr=(0,1,0),rims=())
def P_lantern(K):
    """提げ灯（輪が原点、灯は下）：鉄の枠、割れた角の硝子、煤けた笠"""
    y0=-.33; a=np.linspace(0,2*np.pi,17)[:-1]; tube(K,'wa','steel',np.stack([np.sin(a)*.030,-.030+np.cos(a)*.030,0*a],1),.0040,ONE,nl=15,nc=5,closed=True,hl=120,hc=8,ref=(0,0,1))
    oc=lambda n_:(lambda a_,v,r_,y:r_/np.cos(((a_+np.pi/n_)%(2*np.pi/n_))-np.pi/n_)); lathe(K,'ka','steel',[(.098,-.140),(.101,-.134),(.066,-.098),(.030,-.078),(.012,-.066),(.0005,-.062)],V(0,0,0),ONE,nu=17,nv=8,mod=oc(6),rims=('v0',),t=.0022,lip=.02,roll=dict(v0=.0022),disp=dents(65,.0010,24,seedn=5,etch=[]))
    lathe(K,'so','steel',[(.0005,y0),(.074,y0),(.080,y0+.010),(.076,y0+.022),(.050,y0+.026),(.0005,y0+.026)],V(0,0,0),ONE,nu=17,nv=8,mod=oc(6),rims=(),disp=dents(66,.0008,24,seedn=5,etch=[])); lathe(K,'ro','bone',[(.0005,y0+.026),(.019,y0+.026),(.020,y0+.060),(.013,y0+.068),(.0005,y0+.066)],V(0,0,0),ONE,nu=11,nv=7,rims=(),disp=lambda u,v,S,T_,X:.0016*fbm(X,60,2,4))
    for i in range(6): t=i*np.pi/3; p=V(np.sin(t)*.080,0,np.cos(t)*.080); tube(K,f'p{i}','steel',np.stack([p*.93+V(0,y0+.02,0),p+V(0,y0+.10,0),p*1.05+V(0,-.138,0)]),.0042,ONE,nl=3,nc=4,hc=8,caps=False)
    for y in(y0+.075,y0+.135): t=np.linspace(0,2*np.pi,7)[:-1]; tube(K,f'r{y:.2f}','steel',np.stack([np.sin(t)*.082,y+0*t,np.cos(t)*.082],1),.0028,ONE,nl=13,nc=4,closed=True,hl=120,hc=8)
def P_gutknife(K):
    tubeY(K,'e','wood',[-.060,-.03,.03,.058],[.0125,.0145,.0135,.0115],nl=6,nc=7,asp=.7)
    def P(u,v): x=u*2-1; w=np.interp(v,[0,.5,.85,1],[.0125,.0145,.0095,.0008]); return np.stack([.0014*(1-np.abs(x))*np.sign(.5)*0+0*x,.055+.165*v,x*w+.004*v*v],-1)
    sheet(K,'b','steel',P,5,11,ONE,rims=ALL,t=.0026,lip=.004,roll={},disp=lambda u,v,S,T_,X:.0002*fbm(X,90,2,3))
def P_fish(K):
    """銀の削げた魚一尾（頭が +Y、腹の真ん中が原点）"""
    lathe(K,'b','bone',[(.0005,-.150),(.007,-.140),(.012,-.110),(.024,-.060),(.034,0),(.036,.045),(.031,.085),(.020,.120),(.009,.142),(.0005,.146)],V(0,0,0),ONE,nu=17,nv=17,ov=1.,mod=lambda a,v,r_,y:r_*(1-.45*np.abs(np.sin(a))**1.0),disp=lambda u,v,S,T_,X:.0009*np.abs(np.sin(X[...,1]*330+np.cos(u*12.566)*2)*np.sin(u*2*np.pi*14))*(X[...,1]<.075)-.0030*g(X[...,1]-.082,.0035)-.0045*g(np.hypot(X[...,1]-.112,X[...,2]-.006),.0055),rims=())
    def P(u,v): x=u*2-1; w=.010+.040*v; return np.stack([.002*np.sin(v*9+x*3),-.140-.055*v-.020*np.abs(x)*v,x*w],-1)
    sheet(K,'t','bone',P,7,4,ONE,rims=ALL,t=.0016,lip=.003,roll={},disp=lambda u,v,S,T_,X:.0008*np.sin((u*2-1)*42))
def P_saw(K):
    """木挽きの鋸：広い刃、撫で肩、曲がった柄"""
    def P(u,v): x=u*2-1; w=np.interp(v,[0,.08,.25,.9,1],[.010,.030,.060,.075,.060]); return np.stack([.002*np.sin(v*7),.10+.44*v,x*w-.004*v],-1)
    sheet(K,'b','steel',P,7,17,ONE,rims=ALL,t=.0022,lip=.004,roll={},disp=lambda u,v,S,T_,X:.0003*fbm(X,60,2,3)+.0016*(np.abs(((v*62)%1.)-.5)*2)*(u>.955)); tube(K,'e','wood',np.array([[0,-.13,.030],[0,-.05,.004],[0,.03,0],[0,.13,0]]),lambda u:.0145-.002*np.cos(u*9),ONE,nl=9,nc=7,hc=14,asp=.8); ropewrap(K,'w',.02,.10,.0135,.0032,'rope')
def P_mallet(K):
    """舟大工の木槌：打つ面が潰れて毛羽立つ"""
    tubeY(K,'e','wood',[-.08,0,.12,.24],[.0140,.0155,.0130,.0125],nl=6,nc=7); lathe(K,'h','wood',[(.0005,-.078),(.034,-.078),(.040,-.070),(.0375,-.03),(.037,.03),(.041,.070),(.034,.078),(.0005,.078)],V(0,.235,0),ONE,nu=17,nv=11,ax=(0,0,1),fr=(0,1,0),disp=lambda u,v,S,T_,X:.0012*np.sin(u*2*np.pi*11+3*noise(X,20,3))+.0012*fbm(X,40,2,4),rims=())
def P_tag(K):
    """引換えの木札（穴に細縄）"""
    def P(u,v): a=u*2*np.pi; sq=lambda k:np.sign(k)*np.abs(k)**.3; return np.stack([sq(np.sin(a))*.0045,.02+v*.105,sq(np.cos(a))*.026],-1)
    sheet(K,'b','wood',P,9,4,ONE,closed=True,flip=False,rims=('v0','v1'),t=.003,lip=.02,roll={},disp=lambda u,v,S,T_,X:-.0013*(np.sin(T_/.015*2*np.pi)>.72)*(np.abs(np.sin(u*2*np.pi))<.75)*0-.0012*(np.sin(T_/.015*2*np.pi)>.72)); tube(K,'r','rope',np.array([[0,.112,0],[.012,.150,.010],[.004,.185,.022],[-.008,.150,.012],[0,.112,0]]),.0022,ONE,nl=9,nc=4,hc=8)
def P_lots(K):
    """籤：揃えて持つ五本。一本だけ短い"""
    r_=np.random.default_rng(6)
    for i in range(5): a=(i-2)*.13; L=.20 if i!=3 else .135; tube(K,f's{i}','wood',np.array([[0,-.05,(i-2)*.004],[0,.06,(i-2)*.012],[.002*i,L,(i-2)*.012+np.sin(a)*L*.55]]),.0036,ONE,nl=4,nc=5,hc=8)
def P_lot1(K): tubeY(K,'s','wood',[-.05,.06,.20],[.0036,.0036,.0030],nl=4,nc=5,hc=8)
def P_kimono(K):
    """子の小さな着物。肩の真ん中が原点、下へ垂れる。片袖が無い"""
    def P(u,v): x=u*2-1; w=np.interp(v,[0,.10,.55,1],[.115,.125,.140,.155]); y=-.52*v-.030*np.abs(x)**2*(1-v); return np.stack([x*w,y,.014*np.sin(x*7+v*4)*v+.012*np.sin(x*15)*v**2],-1)
    sheet(K,'b','linen',P,15,13,ONE,rims=ALL,roll=dict(u0=.0014,u1=.0014,v1=.0018),t=.0020,lip=.010,disp=cloth_disp(95))
    def Q(u,v): x=v; y=-.015-.17*u; return np.stack([-.110-.150*x,y-.035*x,.012*np.sin(x*9+u*5)*x],-1)
    sheet(K,'s','linen',Q,8,8,ONE,rims=ALL,roll=dict(v1=.0014,u1=.0014),t=.0020,lip=.010,disp=cloth_disp(96)); strap(K,'e',np.array([[-.045,0,.010],[-.012,-.10,.016],[.010,-.22,.018],[.020,-.36,.020]]),V(0,0,1),.030,ONE,mat='wool',nv=9,t=.0030,stitch=False)
def P_futon(K):
    """抱えて運ぶ寝床：二つ折りの布団と藁枕（真ん中が原点）"""
    chunk(K,'f','quilt',(0,0,0),(.30,.085,.19),191,3,620,pw=6.,dens=.9); chunk(K,'g','linen',(.01,.125,.004),(.285,.050,.180),192,3,520,pw=6.,dens=.9); lathe(K,'m','straw',[(.0005,-.16),(.045,-.158),(.056,-.12),(.058,0),(.056,.12),(.045,.158),(.0005,.16)],V(.02,.225,.01),ONE,nu=17,nv=11,ax=(1,0,0),fr=(0,1,0),rims=(),disp=lambda u,v,S,T_,X:.0024*np.sin(u*2*np.pi*22)+.002*fbm(X,20,2,2))
PROPS=dict(board=P_board,wedgeknife=P_wedgeknife,bow=P_bow,arrow=P_arrow,staff=P_staff,hook=P_hook,log=P_log,mast=P_mast,handbell=P_handbell,pot=P_pot,potb=lambda K:P_pot(K,True),shroud=P_shroud,rock=P_rock,iceblock=P_iceblock,icechest=P_icechest,icearm=P_icearm,load=P_load,hammer=P_hammer,nail=P_nail,spade=P_spade,bucket=P_bucket,lantern=P_lantern,gutknife=P_gutknife,fish=P_fish,saw=P_saw,mallet=P_mallet,tag=P_tag,lots=P_lots,lot1=P_lot1,kimono=P_kimono,futon=P_futon)
CFG=dict(rust=.72,tarn=.8,water=-9.,wet=.4,salt=.05,saltk=.4)
def load_all():
    K=Kit(base.rig()); 
    for i,(n,f) in enumerate(PROPS.items()):
        o=len(K.p); f(K)
        for d in K.p[o:]: d['name']=n+'|'+d['name']; d['lv']=d['lv']+V(i*PX,0,0); d['hv']=d['hv']+V(i*PX,0,0)
    return K
def export_props(K,uv,OUT):
    """char.js と同じ並び（重みは無し）。物ごとに pos,uv,normal,index"""
    import json; F=uv; off=0; G_={}
    for d in K.p: G_.setdefault(d['name'].split('|')[0],[]).append((d,off)); off+=len(d['lq'])
    idx={}; blob=b''
    for i,(n,L_) in enumerate(PROPS.items()):
        P=[];U=[];N=[];I=[];o=0
        for d,of in G_[n]:
            q=d['lq']; v=d['lv']; nn=geo.weld_normals(v,q); uvf=F[of:of+len(q)]; key=np.concatenate([q.reshape(-1,1),np.round(uvf.reshape(-1,2)*16384).astype(int)],1); _,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); Q=inv.ravel().reshape(-1,4); vi=q.ravel()[fi]; isT=Q[:,2]==Q[:,3]; tr=np.r_[Q[:,[0,1,2]],Q[~isT][:,[0,2,3]]]; P.append(v[vi]-V(i*PX,0,0)); U.append(uvf.reshape(-1,2)[fi]); N.append(nn[vi]); I.append(tr+o); o+=len(vi)
        P,U,N,I=[np.concatenate(x) for x in(P,U,N,I)]; n8=np.zeros((len(P),4),np.int8); n8[:,:3]=np.round(N*127); assert len(P)<65536; b=P.astype('<f4').tobytes()+U.astype('<f4').tobytes()+n8.tobytes()+I.astype('<u2').tobytes(); b+=b'\0'*(-len(b)%4); idx[n]=dict(o=len(blob),v=len(P),i=int(I.size)); blob+=b; print(n,'三角',len(I))
    open(OUT+'/foeprops.bin','wb').write(blob); json.dump(idx,open(OUT+'/foeprops.json','w')); print('foeprops.bin',len(blob))
if __name__=='__main__':
    import time,tex; t=time.time(); a=sys.argv[1]; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../game/assets')
    if a=='build': K=load_all(); save(K,'props_a'); print('部品',len(K.p),'三角',sum(geo.tris(K).values()))
    else:
        K=load('props_a')
        if a.startswith('bake'): tex.bake(K,'props',int(a[5:]),force=True)
        elif a.startswith('make'): T=int(a[5:]); R=tex.bake(K,'props',T); c,o,n=tex.compose(K,R,CFG,T); print('画像',tex.save(c,o,n,OUT+'/foeprops',T)); export_props(K,R['uv'],OUT)
        elif a.startswith('view'):
            for d in K.p: i=list(PROPS).index(d['name'].split('|')[0]); s=V((i%8)*.95-3.3,-(i//8)*2.6+(0 if list(PROPS)[i] not in('mast',) else -.5),0)-V(i*PX,0,0); d['hv']=d['hv']+s; d['lv']=d['lv']+s
            look(K,os.environ['FOE_OUT']+'/props_v0.png',[((0,-1.,0),20,3,8.2),((0,-1.,0),-140,3,8.2)],hi=True,W=760,HH=620)
    print(a,round(time.time()-t,1),'秒')
