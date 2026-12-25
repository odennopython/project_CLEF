"""掘った家三軒（浜子・釜焚き・秤の女）と塩蔵。 python ie.py [名前…]
家の座標：正面 +z、床 y=0、幅 5.4・奥行 6.8。後ろと脇は岩に埋まる。三軒は、屋根の作り・戸口・窓・中の暮らしが別"""
import os,sys;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);ARG=sys.argv[1:];sys.argv=['x']
import kamaya as KM;import ibara as I;from ibara import *;Sc=B.Sc
I.PART.clear();MATE={
 'v_tsuchi':dict(tex='peat' if os.path.exists(I.B.__file__) and os.path.exists('/home/user/project_CLEF/choso/game/assets/tex/peat_c.webp') else 'rock',scale=.55,bump=1.1,tint=[.80,.72,.60],note='屋根の土'),
 'v_fukuro':dict(tex='cloth',scale=1.2,bump=1.2,tint=[.62,.53,.38],note='塩の袋'),
 'v_fukuro_susu':dict(tex='cloth',scale=1.2,bump=1.2,tint=[.17,.145,.12],note='煤だらけの塩の袋（釜焚きが詰めた）'),
 'v_fukuro_suna':dict(tex='cloth',scale=1.2,bump=1.2,tint=[.86,.80,.68],note='潮で白く乾いた塩の袋（浜子が詰めた）')}
I.MAT.update(MATE);B.MATS.update(MATE)
def omote(m,r,hi,dx,dw,dh,wx,ww=.62,wy=1.2,wh=.55,z=2.9,x0=-2.72,x1=2.72,w=.52):
    """戸口と窓の開いた、石の表。まぐさは太い木"""
    t=lambda u:hi;a,b=sorted(((dx-dw/2,dx+dw/2),(wx-ww/2,wx+ww/2)));kind=(0,1) if a[0]==dx-dw/2 else (1,0);cur=x0;o=3.;pk=0
    for (l,q),k in zip((a,b),kind):
        if l-cur>.12: ishi(m,(cur,z),(l,z),t,w,r,capst=0,ou=cur+o,ends=(int(cur==x0 or not pk),int(not k)))
        if k: ishi(m,(l,z),(q,z),lambda u:wy,w,r,capst=0,ou=l+o,ends=(0,0),nv=3);m.box(((l+q)/2,wy+.03,z+.05),(ww/2+.10,.045,w/2+.06),'v_cut',ch=.02,j=.012,seed=int(l*9))
        top=wy+wh if k else dh
        for zz in(-.14,.14): m.beam((l-.24,top+.10,z+zz),(q+.24,top+.10+r.normal(0,.015),z+zz),.27,.21,'timber_grey',ch=.02,j=.014)
        if hi-top-.21>.08: ishi(m,(l-.02,z),(q+.02,z),t,w,r,capst=0,y0=top+.2,ou=l+o,ends=(0,0),nv=2)
        if k: [m.beam((e_,wy+.05,z+.10),(e_,top+.02,z+.10),.075,.30,'timber_grey',ch=.012,j=.008) for e_ in(l+.03,q-.03)]      # 窓は木の枠
        cur=q;pk=k
    if x1-cur>.12: ishi(m,(cur,z),(x1,z),t,w,r,capst=0,ou=cur+o,ends=(int(not pk),1))
    m.box((dx,.02,z),(dw/2-.02,.05,w/2+.08),'stone',ch=.02,j=.015)      # 擦り減った敷居
def waki(m,r,hi,zb=-3.3,zf=2.68,fr=lambda u:0.):
    for s in(-1,1): ishi(m,(s*2.52,zf),(s*2.52,zb),lambda u:hi+.22+fr(u),.46,r,s+1,capst=0,ends=(0,0))
    ishi(m,(-2.8,zb),(2.8,zb),lambda u:hi+.22+fr(9),.44,r,2,capst=0,ends=(0,0))
def tenjo(m,r,hi,z0,z1,step=.62):
    """天井：丸太の梁と、煤けた柴"""
    z=z0
    while z<z1: m.tube([(-2.78,hi+.02,z),(0,hi+.02+r.normal(0,.03),z+r.normal(0,.03)),(2.78,hi+.02,z)],[.095,.085,.09],7,'timber_tar',rough=.07,seed=int(z*17+90));z+=step*r.uniform(.85,1.15)
    X=np.linspace(-2.7,2.7,8);Z=np.linspace(z0-.2,z1,8);grid(m,'v_kaya_susu',[[(x,hi+.10+r.normal(0,.012),z_) for x in X] for z_ in Z],[[(z_/1.55+3,x/1.55+3) for x in X] for z_ in Z],flip=0)
def shiba_yane(m,r,x0,x1,z0,z1,f,kusa=60,mat='v_tsuchi'):
    """土をかぶせた屋根。縁はこぼれ、枯れた草が立つ"""
    nx,nz=12,10;X=np.linspace(x0,x1,nx+1);Z=np.linspace(z0,z1,nz+1);n=B.vn2(int(r.integers(99)),1.2);h=lambda x,z:f(x,z)+.10*float(n(A([x]),A([z]))[0]);P=A([[(x+r.normal(0,.03),h(x,z)+r.normal(0,.012),z+(r.normal(0,.05) if j==nz else 0)) for x in X] for j,z in enumerate(Z)]);grid(m,mat,P,np.zeros((nz+1,nx+1,2)),flip=0)
    e=P[-1].copy();e2=e.copy();e2[:,1]-=r.uniform(.24,.34,nx+1);e2[:,2]-=.10;grid(m,mat,[e,e2],np.zeros((2,nx+1,2)),flip=0)
    for j,q in((0,1),(nx,-1)): s=P[:,j].copy();s2=s.copy();s2[:,1]-=.5;s2[:,0]+=q*.12;grid(m,mat,[s,s2],np.zeros((2,nz+1,2)),flip=int(q>0) ^ 1)
    for _ in range(kusa):
        x,z=r.uniform(x0+.1,x1-.1),(r.uniform(z0,z1) if r.random()<.55 else z1-abs(r.normal(0,.2)));y=h(x,z)-.03
        for _ in range(r.integers(3,7)):
            a=r.uniform(0,6.28);L=r.uniform(.14,.42);w=r.uniform(.006,.013);q=A([x+r.normal(0,.05),y,z+r.normal(0,.05)]);tip=q+A([math.sin(a)*L*.5,L,math.cos(a)*L*.5+.05]);sd=A([math.cos(a),0,-math.sin(a)])*w;u=r.uniform(1,3,2);nn=A([math.sin(a)*.4,.8,math.cos(a)*.4]);raw(m,'v_kaya',[q-sd,q+sd,tip],[(0,1,2),(0,2,1)],[(u[0],u[1]),(u[0]+w,u[1]),(u[0],u[1]+L/1.55)],A([nn,nn,nn]))
def to(m,r,dx,dw,dh,z,ry,s=1):
    """戸：継ぎ板と二本の桟。s は蝶番の側"""
    with m.push(Tr(dx+s*dw/2,.05,z),Ry(ry)):
        x=0.
        while x<dw-.02: w=min(r.uniform(.15,.24),dw-x);m.box((-s*(x+w/2),dh/2-.03+r.normal(0,.01),0),(w/2-.004,dh/2-.05+r.uniform(-.02,.01),.021),'timber_grey',ch=.006,j=.004,seed=int(x*80+dw*9));x+=w
        for y in(.42,dh-.45): m.box((-s*dw/2,y,.036),(dw/2-.03,.06,.018),'timber_grey',ch=.006);m.box((-s*.19,y,.058),(.19,.022,.005),'iron',ch=.002)
def nedoko(m,r,x,z,ry,mat='burlap',hito=1):
    """一人分の寝床：低い木の枠、藁、よれた掛け布"""
    with m.push(Tr(x,0,z),Ry(ry)):
        for s in(-1,1): m.beam((s*.42,.26,-.98),(s*.42,.26,.98),.07,.11,'timber_grey',ch=.008,j=.006)
        for q in(-1,1): m.beam((-.46,.28,q*.95),(.46,.28,q*.95),.07,.13,'timber_grey',ch=.008);[m.box((s*.42,.11,q*.90),(.04,.13,.04),'timber_grey') for s in(-1,1)]
        n=B.vn2(int(r.integers(99)),1.);X=np.linspace(-.44,.44,7);Z=np.linspace(-.94,.94,11);grid(m,'v_kaya',[[(a,.30+.075*float(n(A([a*5]),A([b*4]))[0])+.05*(1-(a/.44)**2),b) for a in X] for b in Z],[[(a/1.55+2,b/1.55+2) for a in X] for b in Z])
        X=np.linspace(-.56,.56,13);Z=np.linspace(-.20,.98,13);m.sheet(lambda u,v:(lambda a,b:(a,.36+.05*(1-(a/.5)**2)+.028*math.sin(a*17+b*5)+.03*math.sin(b*11+a*3)-.55*max(0,abs(a)-.45),b))(-.56+1.12*u,-.20+1.18*v),14,12,mat,th=.018)
        mori(m,'v_fukuro',0,.33,-.74,.27,.11,r,(1.,.55),n=12,k=4,rough=.06,p=2.4)
def wan(m,x,y,z,kari,mat='timber_tar'):
    """椀。kari=1 は伏せてある"""
    with m.push(Tr(x,y,z)): m.lathe([(.030,0),(.034,.012),(.060,.030),(.075,.062),(.069,.062),(.052,.030),(.004,.018)] if not kari else [(.075,0),(.060,.034),(.034,.052),(.030,.064),(.004,.064)],12,mat)
def fukuro(m,r,x,y,z,ry,mat,s=1.,fk=None,ta=0):
    """塩の袋：下が張り、口を縛ってある"""
    with m.push(Tr(x,y,z),Ry(ry),Rx(ta),Sc(s)):
        n=B.vn2(int(r.integers(99)),1.);pr=[(.0,0),(.17,.0),(.235,.05),(.255,.17),(.235,.33),(.17,.47),(.075,.565),(.048,.60),(.075,.65),(.115,.72)];nu=16;P=[]
        for k,(R,y_) in enumerate(pr): P.append([(math.cos(a)*R*(1.12+.10*float(n(A([math.cos(a)*1.6+k*.5]),A([math.sin(a)*1.6]))[0])+(.10*math.sin(a*7) if k>5 else 0)),y_+(.03*math.sin(a*3) if k>8 else 0),math.sin(a)*R*(.86+(.10*math.sin(a*7) if k>5 else 0))) for a in np.linspace(0,2*pi,nu+1)])
        P=A(P);P[:,-1]=P[:,0];grid(m,mat,P,np.zeros((len(pr),nu+1,2)),flip=0);m.tube([(math.cos(a)*.056,.60+.012*math.sin(a),math.sin(a)*.048) for a in np.linspace(0,4*pi,17)],.010,4,'thatch',cap=False);m.tube([(.05,.60,.02),(.10,.56,.10),(.115,.50,.155)],.007,4,'thatch',cap=False)
        if fk is not None: fudaf(m,(.05,.565,.150),fk)
def tana_(m,r,x,y,z,L,ry,d=.24):
    with m.push(Tr(x,y,z),Ry(ry)): m.box((0,0,d/2),(L/2,.02,d/2),'timber_grey',ch=.006,j=.005,seed=int(L*50+x*9));[m.beam((s*L*.36,-.20,.02),(s*L*.36,-.02,d*.85),.045,.045,'timber_grey') for s in(-1,1)]
W0=[B.B(-2.52,-.3,.24,3.1,2.9,-1),B.B(2.52,-.3,.24,3.1,2.9,-1),B.B(0,-3.3,2.6,.24,2.9,-1)]
def kabec(dx,dw,hi): l=(dx-dw/2+2.72)/2;q=(2.72-dx-dw/2)/2;return [B.B(-2.72+l,2.9,l,.27,hi,-1),B.B(2.72-q,2.9,q,.27,hi,-1),B.B(dx,2.9,dw/2,.27,hi,2.15)]
@D('v_ie_hamako',(6.2,6,8),'浜子の家。表の半分は伏せた舟を屋根にしている。長柄の柄杓と熊手、磯の草履',W0+kabec(-1.0,1.10,2.95)+[B.B(0,-1.2,2.7,2.2,3.35,2.95),B.B(0,1.9,3.4,.85,4.15,2.95)],[B.P(0,-1.3,2.7,2.1,3.62),B.P(0,1.9,3.0,.5,4.42)])
def _(m):
    r=rng(401);hi=2.95;omote(m,r,hi,-1.0,1.10,2.08,1.25,ww=.55,wy=1.25,wh=.5);waki(m,r,hi);tenjo(m,r,hi,-3.,2.5)
    shiba_yane(m,r,-2.9,2.9,-3.9,1.05,lambda x,z:3.52+.35*max(0,(-z-1.5)/2.4)+.10*math.cos(x*1.1),70)
    # 伏せた舟：龍骨が上。舷は石の表に載り、一枚だけ板が割れて抜けている
    f=hu=B.hullf(7.6,1.62,1.30,.40,.26,2.5,.46)
    with m.push(Tr(.05,hi+1.40,2.02),Ry(pi/2+.03),Rx(pi),Rz(.05)):
        for s in(-1,1):
            B.strakes(m,f,16,8,s,.045,.028,keep=(lambda u,k:not(.60<u<.74 and .50<k<.74)) if s<0 else None,mat='timber_grey');m.tube([f(u,1,s,.0)+A([0,.02,0]) for u in np.linspace(.01,.99,15)],.045,6,'timber_grey',flat=1.2)
            for u in(.14,.26,.38,.50,.62,.74,.86): m.tube([f(u,v,s,-.06) for v in(.03,.25,.55,.98)],.034,5,'timber_grey')
        m.tube([(0,-.05,z) for z in np.linspace(-3.4,3.4,7)],.065,6,'timber_grey',rough=.05);m.tube([f(.975,v,1)*A([0,1,1]) for v in(0,.4,.8,1.10)],[.08,.085,.09,.07],6,'timber_grey');m.tube([f(.025,v,1)*A([0,1,1]) for v in(0,.4,.8,1.05)],[.08,.085,.09,.07],6,'timber_grey')
    for x in(-3.0,3.0): m.tube([(x,-.3,3.05),(x*.99,1.6,3.02),(x*.985,hi+.12,2.95)],[.10,.085,.08],7,'timber_grey',rough=.07);shio_ne(m,x,3.05,.10,r,.22)      # 舳と艫を受ける叉木
    m.tube(B.rope((-2.6,hi+1.15,1.2),(-2.9,.25,3.55),.05,4),.014,5,'thatch',cap=False);m.hull([(-2.9+a*.17,y_,3.6+b*.15) for a in(-1,1) for b in(-1,1) for y_ in(-.1,.24)],'stone')
    m.tube(B.rope((2.5,hi+1.15,1.3),(2.85,.22,3.6),.05,4),.014,5,'thatch',cap=False);m.hull([(2.85+a*.19,y_,3.65+b*.14) for a in(-1,1) for b in(-1,1) for y_ in(-.1,.21)],'stone')
    to(m,r,-1.0,1.06,2.0,2.72,-1.25,-1)
    # 柄杓と熊手：表の壁に立ててある
    m.tube([(.38,.02,3.42),(.44,1.35,3.30),(.50,2.62,3.21)],[.019,.021,.017],6,'timber_grey');
    with m.push(Tr(.51,2.66,3.20),Rx(-.5),Rz(.12)): m.lathe([(.004,-.02),(.10,0),(.115,.16),(.105,.16),(.09,.02),(.004,.01)],10,'timber_tar')
    m.tube([(2.12,.02,3.45),(2.06,1.2,3.33),(2.02,2.30,3.22)],[.020,.021,.018],6,'timber_grey');m.beam((1.72,2.32,3.20),(2.34,2.30,3.22),.05,.06,'timber_grey',ch=.008);[m.tube([(1.76+k*.090,2.33,3.21),(1.76+k*.090,2.45,3.24)],[.010,.005],4,'timber_grey') for k in range(7) if k!=4]
    # 磯草履が一足、乾いた海藻の束
    for q in(-.09,.10): mori(m,'thatch',-.18+q,.0,3.35+q*.3,.075,.035,r,(.75,1.7),n=10,k=3,rough=.05,p=3.)
    for k in range(5): m.tube([(.95+k*.16,1.98,3.20),(.95+k*.16+r.normal(0,.02),1.78,3.24),(.96+k*.16+r.normal(0,.03),1.50+r.uniform(-.1,.12),3.23)],[.012,.050,.010],5,'weed',rough=.25,flat=.5,seed=k)
    m.beam((.80,2.0,3.20),(1.75,2.0,3.20),.035,.035,'timber_grey')
    # 中：寝床一つ、低い卓に椀三つ（二つは伏せてある）、三本釘の板
    nedoko(m,r,-1.72,-2.0,0.,'v_fukuro_suna');tana_(m,r,1.35,1.30,-3.06,1.5,0);m.box((1.35,.34,-1.0),(.62,.025,.38),'timber_grey',ch=.008,j=.006);[m.box((1.35+a*.5,.16,-1.0+b*.28),(.035,.17,.035),'timber_grey') for a in(-1,1) for b in(-1,1)]
    wan(m,1.12,.365,-.86,0);wan(m,1.45,.365,-1.12,1);wan(m,1.63,.365,-1.05,1);fuda(m,(.20,1.55,-3.06),0,0);[mori(m,'salt',.95+k*.28,1.32,-2.93,.07,.06,r,n=9,k=3) for k in range(3)]
    m.lathe([(.18,.0),(.24,.18),(.25,.46),(.21,.56),(.18,.56),(.21,.44),(.02,.05)],12,'clay_dark',seed=3) if 0 else (m.push(Tr(2.02,0,1.9)),m.lathe([(.18,.0),(.25,.18),(.26,.44),(.20,.56),(.17,.56),(.20,.44),(.02,.08)],12,'clay_dark'),m.S.pop());return m,dict(aod=1.0,rays=26)
@D('v_ie_kamataki',(6.2,6,8),'釜焚きの家。芝土の屋根と、底の抜けた壺の煙出し。薪は揃えて積んである',W0+kabec(.7,1.15,2.8)+[B.B(0,-.35,2.75,3.4,3.1,2.8),B.B(-1.9,3.62,.8,.36,.8,-1)],[B.P(0,-.4,2.75,3.4,3.36)])
def _(m):
    r=rng(402);hi=2.75;omote(m,r,hi+.14,.7,1.15,2.05,-1.35,ww=.5,wy=1.35,wh=.42);waki(m,r,hi);tenjo(m,r,hi,-3.,2.6)
    shiba_yane(m,r,-3.0,3.0,-3.9,3.42,lambda x,z:3.40+.34*max(0,(-z)/3.)+.30*math.cos(x*.85)-.22*max(0,(z-2.2)),190)
    m.tube([(-3.05,hi+.18,3.36),(0,hi+.16,3.40),(3.05,hi+.19,3.35)],[.12,.11,.12],8,'timber_grey',rough=.08);[m.beam((x,hi+.02,2.6),(x+r.normal(0,.03),hi+.04,3.56),.12,.13,'timber_grey',ch=.012,j=.008) for x in(-2.5,-1.2,.1,1.4,2.6)]
    m.push(Tr(-1.1,3.62,-1.7),Rz(.05));m.lathe([(.36,-.1),(.40,.20),(.33,.50),(.23,.66),(.27,.72),(.22,.72),(.19,.64),(.26,.45),(.30,.1)],14,'clay',wob=.02);m.S.pop();[m.box((-1.1+math.sin(a)*.43,3.72,-1.7+math.cos(a)*.43),(.15,.11,.09),'stone',ry=a,ch=.03,j=.025,seed=int(a*9)) for a in np.linspace(0,5.4,7)]
    to(m,r,.7,1.1,1.98,2.70,1.35,1)
    # 薪：長さを揃えて、窓の下に積む。端の杭
    for x in(-2.62,-1.14): m.tube([(x,-.3,3.50),(x,.98,3.48)],[.045,.04],6,'timber_grey')
    y=.06;k=0
    while y<.80:
        x=-2.52+.05*(k%2)
        while x<-1.22: R=r.uniform(.045,.068);m.tube([(x,y,3.28+r.normal(0,.02)),(x+r.normal(0,.01),y+r.normal(0,.006),3.90+r.normal(0,.03))],[R,R*.94],7,'bark',rough=.12,seed=int(r.integers(9999)));x+=R*2.02
        y+=.105;k+=1
    # 煤：戸口の上の、黒い筋の垂木。火掻き棒
    m.tube([(1.62,.02,3.42),(1.66,1.55,3.26)],[.012,.012],5,'iron');m.tube([(1.62,.02,3.42),(1.55,.03,3.50),(1.54,.10,3.53)],.012,5,'iron')
    # 中：炉、寝床は炉のそば、椀三つ（二つは伏せ）
    for a in np.linspace(0,2*pi,10)[:-1]: m.box((-1.1+math.sin(a)*.46,.08,-1.7+math.cos(a)*.46),(.15,.12,.09),'stone',ry=a,ch=.03,j=.025,seed=int(a*31+5))
    mori(m,'v_hai',-1.1,.0,-1.7,.40,.10,r);m.tube([(-1.1,hi,-1.7),(-1.1,.95,-1.7)],.010,5,'iron',cap=False);m.push(Tr(-1.1,.55,-1.7));m.lathe([(.01,-.02),(.13,.02),(.20,.13),(.21,.26),(.19,.26),(.17,.14),(.01,.04)],12,'v_kama_tetsu');m.tube([(math.cos(a)*.20,.25+math.sin(a)*.17,0) for a in np.linspace(0,pi,8)],.009,5,'iron',cap=False);m.S.pop()
    nedoko(m,r,1.55,-2.0,0.,'burlap');m.box((-1.7,.30,.75),(.5,.03,.32),'timber_grey',ch=.008,j=.006);[m.box((-1.7+a*.4,.14,.75+b*.22),(.035,.15,.035),'timber_grey') for a in(-1,1) for b in(-1,1)]
    wan(m,-1.86,.33,.80,0,'clay_dark');wan(m,-1.62,.33,.64,1,'clay_dark');wan(m,-1.44,.33,.78,1,'clay_dark');fuda(m,(2.28,1.55,.3),-pi/2,2);return m,dict(aod=1.0,rays=26)
@D('v_ie_hakari',(6.2,6.5,8),'秤の女の家。茅の片屋根、窓の台に分銅が背の順。結び縄の帳面',W0+kabec(0.,1.0,3.0)+[B.B(0,-.3,2.75,3.4,3.3,3.0)],[B.P(0,-1.8,2.75,1.6,4.6)])
def _(m):
    r=rng(403);hi=2.95;omote(m,r,hi,0.,1.0,2.10,1.55,ww=.72,wy=1.05,wh=.62);waki(m,r,hi,fr=lambda u:.0);tenjo(m,r,hi,-3.,2.6)
    kaya(m,-3.15,3.15,(3.78,2.86),(-2.55,5.05),1,8,r,ana=[(1.9,5,.8)]);[m.tube([(x,2.80,3.74),(x+r.normal(0,.02),3.95,.6),(x,4.93,-2.5)],[.05,.055,.05],6,'timber_grey',rough=.07,seed=int(x*9)) for x in(-2.8,-1.9,-.95,0,.95,1.9,2.8)]
    for s in(-1,1): grid(m,'v_rubble',[[(s*2.74,2.8,z) for z in np.linspace(2.7,-2.6,7)],[(s*(2.70+r.normal(0,.02)),2.8+max(.05,(3.3-z)*.335),z) for z in np.linspace(2.7,-2.6,7)]],[[(z/2.1+3,2.) for z in np.linspace(2.7,-2.6,7)],[(z/2.1+3,2.-(3.3-z)*.335/2.1) for z in np.linspace(2.7,-2.6,7)]],flip=int(s>0))
    shiba_yane(m,r,-3.1,3.1,-4.1,-2.3,lambda x,z:4.75+.35*(-z-2.3)/1.8,40);tsurara(m,-3.,3.,2.86,3.66,r,18)
    to(m,r,0.,.96,2.02,2.70,1.7,1)
    # 窓の台：分銅が背の順に五つ。一番大きい一つだけ、跡を残して無い（秤屋で使っている）
    for k,(x,R) in enumerate(((1.28,.030),(1.38,.038),(1.49,.046),(1.62,.056))):
        with m.push(Tr(x,1.125,3.06)): m.lathe([(R,0),(R*1.04,R*.5),(R*.82,R*1.7),(R*.42,R*1.9),(R*.42,R*2.2),(R*.62,R*2.5),(.002,R*2.7)],10,'v_kama_tetsu')
    mori(m,'v_hai',1.78,1.118,3.06,.068,.004,r,n=12,k=2,rough=.0)
    # 結び縄の帳面：軒の下に、日ごとに一本。最後の三本だけ結び目が無い
    m.beam((-2.55,2.42,3.24),(-.72,2.44,3.24),.035,.045,'timber_grey',ch=.006)
    for k in range(13):
        x=-2.48+k*.142;L=r.uniform(.55,.80);m.tube([(x,2.41,3.245),(x+r.normal(0,.008),2.41-L*.5,3.25),(x+r.normal(0,.012),2.41-L,3.25)],.0075,4,'thatch',cap=False)
        if k<10: [m.push(Tr(x,2.41-L*(.18+.20*j),3.248)) and (m.lathe([(.004,-.016),(.017,0),(.004,.016)],6,'thatch'),m.S.pop()) for j in range(int(r.integers(1,5)))]
    # 中：卓と小さな天秤、寝床、椀
    nedoko(m,r,-1.72,-2.0,0.,'cloth' if 'cloth' in B.MATS else 'burlap');m.box((1.5,.74,.5),(.42,.03,.75),'timber_grey',ch=.008,j=.006);[m.box((1.5+a*.34,.36,.5+b*.62),(.035,.36,.035),'timber_grey') for a in(-1,1) for b in(-1,1)]
    m.tube([(1.5,.77,.25),(1.5,1.20,.25)],[.016,.012],6,'iron');m.tube([(1.5,1.19,-.05),(1.5,1.21,.25),(1.5,1.17,.55)],.009,5,'iron',cap=False)
    for z,y in((-.05,.93),(.55,.90)): [m.tube([(1.5,y+.25,z),(1.5+math.cos(a)*.08,y,z+math.sin(a)*.08)],.003,3,'thatch',cap=False) for a in(0,2.1,4.2)];m.push(Tr(1.5,y-.01,z));m.lathe([(.01,-.012),(.06,-.006),(.088,.008),(.055,.002),(.004,-.004)],12,'bronze');m.S.pop()
    wan(m,1.35,.77,.98,0);wan(m,1.58,.77,1.02,1);wan(m,1.60,.77,.82,1);fuda(m,(.95,1.55,-3.06),0,1);return m,dict(aod=1.0,rays=26)
@D('v_shiogura',(11,8,10),'塩蔵。湿りを嫌う厚い石と、石板の屋根。中に塩の山と、名札の付いた三つの袋',[B.B(-4.55,0,.42,4.2,3.3,-1),B.B(4.55,0,.42,4.2,3.3,-1),B.B(0,-3.75,4.6,.42,3.3,-1),B.B(-2.85,3.75,2.0,.42,3.3,-1),B.B(2.85,3.75,2.0,.42,3.3,-1),B.B(0,3.75,1.2,.42,3.3,2.45),B.B(-2.7,-2.2,1.3,1.1,.7,-1),B.B(.4,-2.4,1.3,1.0,.7,-1),B.B(3.2,-1.4,.8,1.8,.7,-1),B.B(0,-1.95,4.9,2.35,4.0,3.4),B.B(0,1.95,4.9,2.35,4.0,3.4)],[B.P(0,-2.2,5.0,2.3,3.7,5.3) if 0 else B.P(0,0,5.0,1.4,5.0),B.P(0,-2.9,5.0,1.5,4.26),B.P(0,2.9,5.0,1.5,4.26)])
def _(m):
    r=rng(404);hi=3.35;dw=1.9
    for a,b,e in((-4.95,-dw/2,(1,1)),(dw/2,4.95,(1,1))): ishi(m,(a,3.75),(b,3.75),lambda u:hi,.86,r,0,capst=0,ou=a+5,ends=e)
    ishi(m,(-dw/2-.02,3.75),(dw/2+.02,3.75),lambda u:hi,.80,r,capst=0,y0=2.62,ou=4,ends=(0,0),nv=2);[m.beam((-1.45,2.50,3.75+q),(1.45,2.50+r.normal(0,.01),3.75+q),.28,.27,'timber_grey',ch=.024,j=.016) for q in(-.28,0,.28)]
    ishi(m,(4.95,-3.75),(-4.95,-3.75),lambda u:hi,.84,r,1,capst=0,ends=(0,0))
    gt=lambda u:hi+max(0,1.95*(1-abs(u-3.75)/4.1))                       # 妻：棟まで石。上に細い風抜き
    for s in(-1,1): ishi(m,(s*4.55,3.75),(s*4.55,-3.75),gt,.80,r,2+s,capst=0,ends=(0,0));m.box((s*4.98,4.15,0),(.03,.42,.09),'blackstone')
    # 小屋組みと石板の屋根。下から順に重ね、棟は大きな石で押さえる
    for x in(-3.1,-1.05,1.05,3.1):
        m.beam((x,hi-.02,-3.9),(x,hi+r.normal(0,.02),3.9),.24,.27,'timber_tar',ch=.02,j=.012);m.beam((x,hi+.1,0),(x,5.12,0),.18,.18,'timber_tar',ch=.014)
        for s in(-1,1): m.beam((x,hi+.10,s*3.95),(x,5.18,s*.05),.16,.19,'timber_tar',ch=.014);m.beam((x,hi+.12,s*1.7),(x,4.35,s*1.62),.12,.12,'timber_tar',ch=.01)
    m.beam((-4.9,5.16,0),(4.9,5.18,0),.16,.20,'timber_tar',ch=.014)
    for s in(-1,1):
        for k in range(4): z=3.8-k*1.05;m.beam((-4.9,3.52+(3.95-z)*.455,s*z),(4.9,3.52+(3.95-z)*.455,s*z),.10,.10,'timber_tar')
        N=7;an=math.atan2(1.78,4.15)
        for k in range(N):
            c=k/(N-1);z=4.05-3.72*c;y=3.70+(4.05-z)*.455;x=-5.25+(0 if k%2 else -.25);
            while x<5.2:
                w=min(r.uniform(.62,1.15),5.35-x);w=w if 5.35-x-w>.3 else 5.35-x
                m.box((x+w/2,y+r.normal(0,.012),s*(z-.02)),(w/2-.012,.042+r.uniform(0,.016),.46+r.uniform(-.03,.05)),'v_cut' if r.random()<.72 else 'stone',rx=s*(an-.075)+r.normal(0,.012),ry=r.normal(0,.02),rz=r.normal(0,.010),ch=.018,j=.020,seed=int(x*37+k*11+s*5+70));x+=w
        grid(m,'v_kaya_susu',[[(x,3.60+(3.95-z)*.455,s*z) for x in np.linspace(-4.9,4.9,8)] for z in(3.95,2.,.02)],[[(x/1.55+4,z/1.55+2) for x in np.linspace(-4.9,4.9,8)] for z in(3.95,2.,.02)],flip=int(s<0))
    x=-5.2
    while x<5.1: w=r.uniform(.5,.9);w=min(w,5.3-x);m.hull([(x+w/2+a*(w/2-.02)+r.normal(0,.02),5.42+c*.13+r.normal(0,.02),b*.24+r.normal(0,.02)) for a in(-1,1) for b in(-1,1) for c in(-1,1)]+[(x+w/2,5.62,0)],'v_cut');x+=w
    # 両開きの戸：開いたまま。鉄の閂は外して立ててある
    to(m,r,0,.96*2,2.40,3.42,0,1) if 0 else (to(m,r,-.475,.95,2.36,3.36,1.45,-1),to(m,r,.475,.95,2.36,3.36,-1.30,1));m.tube([(1.35,.02,4.36),(1.28,1.85,4.22)],.028,6,'iron')
    # 中：塩の山が三つ。床は板、塩で白い
    for k in range(21): m.box((-4.0+k*.40,.02+r.normal(0,.004),-.1+r.normal(0,.03)),(.196,.03,3.2),'timber_grey',ch=.008,j=.006,seed=k+300)
    mori(m,'salt',-2.7,.03,-2.0,1.65,1.35,r,(1,.85),n=22,k=9,rough=.09,p=1.35);mori(m,'salt',.35,.03,-2.3,1.45,.98,r,(1.05,.75),n=20,k=8,rough=.10,p=1.3);mori(m,'salt',3.2,.03,-1.5,1.15,.75,r,(.75,1.45),n=18,k=7,rough=.12,p=1.25)
    m.tube([(.95,.55,-1.75),(1.55,1.35,-1.05)],[.018,.016],6,'timber_grey');m.box((.82,.42,-1.92),(.13,.012,.17),'iron',rx=.7,rz=.2,ch=.004)          # 山に刺さった鋤
    for y,n in((.0,4),(.42,3)):
        for k in range(n): fukuro(m,r,-3.75+.06*y,.05+y*1.0,.55+k*.54+y*.6,r.uniform(0,6),'v_fukuro',.95+r.uniform(-.05,.05))
    # 名札の付いた三つの袋：低い台に並ぶ。詰めた者の手の跡（煤・潮・きちんとした目方）と、札の色が食い違う
    m.box((2.35,.20,1.75),(.95,.035,.34),'timber_grey',ch=.012,j=.008);[m.box((2.35+a*.75,.10,1.75),(.06,.10,.28),'timber_grey',ch=.01) for a in(-1,1)]
    fukuro(m,r,1.72,.235,1.75,.15,'v_fukuro_susu',1.0,0);fukuro(m,r,2.36,.235,1.78,-.10,'v_fukuro_suna',1.0,1);fukuro(m,r,3.00,.235,1.74,.05,'v_fukuro',1.0,2)
    return m,dict(aod=1.4,rays=28)
if __name__=='__main__':
    I.HERE=H;I.meta()
    for n in ARG or I.PART: I.bake(n)
