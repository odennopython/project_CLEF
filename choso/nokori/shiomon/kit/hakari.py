"""秤屋（建物）・秤の腕（別の部品）・樋・待った石。 python hakari.py [名前…]
秤屋の座標：正面＝浜の向き +z、床 y=0、9.4×7.4m。腕は (0,5.5,6.6) を軸に傾く"""
import os,sys;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);ARG=sys.argv[1:];sys.argv=['x']
import ie as IE_;import ibara as I;from ibara import *;Sc=B.Sc;fukuro=IE_.fukuro
I.PART.clear()
def ita_yane(m,r,x0,x1,E,T,s,nc,ishi_=9):
    """板葺き：割り板を段に重ね、横木と石で押さえる"""
    E=A(E,float);T=A(T,float);L=np.hypot(*(T-E));d=(T-E)/L;an=math.atan2(d[1],-d[0]);dl=L/nc
    for k in range(nc):
        x=x0-r.uniform(0,.12)
        while x<x1:
            w=min(r.uniform(.13,.27),x1+.05-x);l=dl*r.uniform(1.18,1.42);c=E+d*(k*dl+l/2-r.uniform(0,.10)*(1 if k else 1.6));q=r.random()
            if q>.035 or k==0: m.box((x+w/2,c[1]+.045+.012*(k%2)+r.normal(0,.006),s*c[0]),(w/2-.004,.013,l/2),'timber_grey' if r.random()>.22 else 'timber_tar',rx=s*(an-.05)+r.normal(0,.012),ry=r.normal(0,.012),rz=r.normal(0,.03),ch=.005 if k==0 else 0,j=.007,seed=int(x*41+k*7+s*3+20))
            x+=w
    for t in(.22,.60,.92):
        c=E+d*L*t;m.tube([(x0-.1,c[1]+.125,s*c[0]),((x0+x1)/2,c[1]+.13+r.normal(0,.01),s*c[0]+r.normal(0,.03)),(x1+.1,c[1]+.125,s*c[0])],[.040,.045,.038],6,'timber_grey',rough=.10,seed=int(t*77+s))
        for _ in range(ishi_//3): x=r.uniform(x0+.3,x1-.3);R=r.uniform(.11,.20);v=r.normal(size=(12,3));m.hull(A([x,c[1]+.15+R*.45,s*(c[0]+.03)])+v/np.linalg.norm(v,axis=1)[:,None]*R*A([1.2,.62,.9]),'stone')
PXH=(-4.4,0.,4.4)
@D('v_hakariya',(11,8,16),'秤屋の建物。板葺き。浜へ突き出た腕木、秤の叉、分銅の棚、袋の跡の付いた床',[B.C(x,z,.17,4.0) for x in PXH for z in(-3.3,3.3) if not(x==0 and z>0)]+[B.B(0,-3.4,4.5,.28,2.3,-1),B.B(2.7,-1.7,1.15,.55,.66,-1),B.B(-3.6,-2.6,.6,.45,.7,-1)],[B.P(2.7,-1.7,1.15,.55,.92)])
def _(m):
    r=rng(501);hi=3.75
    # 床：塩で白くなった板。袋を置き続けた、四角い跡が並ぶ
    x=-4.7
    while x<4.68: w=min(r.uniform(.20,.32),4.7-x);m.box((x+w/2,.025+r.normal(0,.004),0),(w/2-.004,.03,3.55+r.normal(0,.03)),'timber_grey',ch=.006,j=.005,seed=int(x*60+900));x+=w
    m.beam((-4.75,-.03,3.62),(4.75,-.03,3.62),.20,.24,'timber_grey',ch=.02,j=.012)
    ishi(m,(4.55,-3.4),(-4.55,-3.4),lambda u:2.35+.07*math.sin(u*1.6)-.9*max(0,(u-7.2)/1.9),.56,r,0)
    for x in PXH:
        for z in(-3.3,3.3):
            if x==0 and z>0: continue
            k=r.normal(0,.03,2);m.beam((x,-.35,z),(x+k[0],hi+.12,z+k[1]*.4),.27,.27,'timber_grey',ch=.03,j=.014);shio_ne(m,x,z,.20,r,r.uniform(.18,.32));m.hull([(x+a*.30+r.normal(0,.02),y_,z+b*.30+r.normal(0,.02)) for a in(-1,1) for b in(-1,1) for y_ in(-.3,.06)],'stone')
            for q in(-1,1):
                if -4.4<=x+q*1.<=4.4: m.beam((x+q*.12,2.75,z),(x+q*1.05,hi-.05,z),.12,.16,'timber_grey',ch=.014,j=.01)
        m.beam((x,hi+.22,-3.75),(x,hi+.24,3.75 if x else 7.9),.22 if x else .34,.27 if x else .40,'timber_grey' if x else 'timber_tar',ch=.024,j=.014);m.beam((x,hi+.3,0),(x,5.42,0),.17,.17,'timber_grey',ch=.014)
        for s in(-1,1): m.beam((x,hi+.38,s*3.6),(x,5.52,s*.05),.13,.17,'timber_grey',ch=.012,j=.01)
    for z in(-3.3,3.3): m.beam((-4.85,hi+.02,z),(4.85,hi+.04,z),.20,.24,'timber_grey',ch=.018,j=.012)
    m.beam((-5.0,5.50,0),(5.0,5.52,0),.15,.19,'timber_grey',ch=.014)
    for s in(-1,1):
        for t in(.05,.35,.68): m.beam((-5.0,3.86+1.72*t,s*(4.05-4.0*t)),(5.0,3.86+1.72*t,s*(4.05-4.0*t)),.07,.07,'timber_grey')
        ita_yane(m,r,-5.15,5.15,(4.25,3.84),(.0,5.66),s,5);tsurara(m,-4.9,4.9,3.80,s*4.20,r,16)
    m.beam((-5.2,5.78,.09),(5.2,5.79,.09),.26,.035,'timber_grey',roll=.42,ch=.006);m.beam((-5.2,5.78,-.09),(5.2,5.79,-.09),.26,.035,'timber_grey',roll=-.42,ch=.006)
    # 腕木：棟の下から浜へ突き出す太い一本。根もとは後ろの柱へ鎖、先は二本の突っかいで石垣から受ける
    for s in(-1,1): m.beam((s*.95,-.55,3.95),(s*.10,hi+.05,6.15),.17,.20,'timber_grey',ch=.018,j=.012);m.beam((s*.52,1.65,4.98),(s*.52*-1*.0+s*.1,1.70,4.98),.10,.12,'timber_grey',ch=.01)
    for q in(-.16,.16): m.beam((q,hi+.42,6.6),(q,5.72,6.6),.09,.20,'timber_tar',ch=.012,j=.008)
    m.beam((-.30,5.74,6.6),(.30,5.75,6.6),.18,.12,'timber_tar',ch=.014);m.tube([(-.24,5.5,6.6),(.24,5.5,6.6)],.035,8,'v_kama_tetsu')
    for s in(-1,1): m.tube([(s*.05,5.78,6.6),(s*.05,5.66,3.),(s*.05,5.60,.0)],.018,5,'v_kama_tetsu',cap=False)
    # 分銅の棚：石に鉄の輪。大きい順。並びの一つが空いている
    m.box((2.7,.86,-1.7),(1.15,.04,.55),'timber_grey',ch=.014,j=.01);[m.box((2.7+a*1.0,.42,-1.7+b*.42),(.06,.42,.06),'timber_grey',ch=.01) for a in(-1,1) for b in(-1,1)];m.box((2.7,.30,-1.7),(1.02,.025,.46),'timber_grey',ch=.01,j=.008)
    for k,(x,R) in enumerate(((1.80,.19),(2.28,.165),(3.10,.125),(3.44,.105),(3.72,.085))):
        m.push(Tr(x,.90,-1.62));m.lathe([(R*.82,0),(R,R*.35),(R*.96,R*1.15),(R*.70,R*1.5),(.004,R*1.55)],12,'v_cut',wob=.03,seed=k);m.tube([(math.cos(a)*R*.56,R*1.45+math.sin(a)*R*.80,0) for a in np.linspace(-.2,pi+.2,9)],R*.095,5,'iron',cap=False);m.S.pop()
    mori(m,'v_hai',2.72,.901,-1.62,.15,.006,r,n=14,k=2,rough=.02,p=3.)
    for k,x in enumerate((1.95,2.45,2.95,3.4)): fukuro(m,r,x,.33,-1.72+r.normal(0,.04),r.uniform(0,6),'v_fukuro',.40,None) if 0 else None
    # 畳んだ空の袋の山と、四角い跡（塩の縁取り）
    m.box((-3.6,.36,-2.6),(.60,.36,.45),'timber_grey',ch=.016,j=.014)
    for k in range(9): m.box((-3.6+r.normal(0,.03),.745+k*.034,-2.6+r.normal(0,.02)),(.42+r.normal(0,.02),.016,.30+r.normal(0,.015)),'v_fukuro',ry=r.normal(0,.10),ch=.012,j=.012,seed=k+40)
    for i in range(5):
        for j in range(3):
            x,z=-3.2+i*.92,.35+j*.85
            if (i,j) in((4,2),): continue
            for a,b,u,v in((-1,0,.02,.30),(1,0,.02,.30),(0,-1,.30,.02),(0,1,.30,.02)):
                if 1: mori(m,'salt',x+a*.31+b*.31,.056,z+b*.31-a*.31,.045,.016,r,n=8,k=2,rough=.3);mori(m,'salt',x+a*.31+r.normal(0,.01),.056,z+b*.31+r.normal(0,.01),.05,.014,r,((.7,5.2) if a else (5.2,.7)),n=9,k=2,rough=.2,p=2.)
    fuda(m,(-4.4-.14,1.62,3.3),-pi/2,1)
    return m,dict(aod=1.3,rays=28)
@D('v_ude_sao',(6.6,1.2,.4),'秤の腕（動く部品）。原点は軸。水平の形。針は上へ',[],[])
def _(m):
    m.beam((-3.15,0,0),(3.15,0,0),.15,.24,'timber_tar',ch=.026,j=.012);m.box((0,.02,0),(.24,.17,.095),'v_kama_tetsu',ch=.012);m.tube([(0,.1,0),(0,.62,.02)],[.022,.004],5,'v_kama_tetsu')
    for s in(-1,1): x=s*2.92;m.box((x,0,0),(.05,.15,.09),'v_kama_tetsu',ch=.008);m.tube([(x+math.cos(a)*.07,-.17+math.sin(a)*.07,0) for a in np.linspace(0,2*pi,10)],.014,5,'v_kama_tetsu',cap=False)
    return m,dict(aod=.6,rays=26)
def sara(m,r,s,yb=-3.0):
    """皿ひとつ。原点は吊り輪（腕の端の、下へ 0.24m）。皿の板は 3.0m 下"""
    for a in(-1,1):
        for b in(-1,1): m.tube(B.rope((0,0,0),(a*.60,yb+.10,b*.60),.03,5),.014,5,'thatch',cap=False)
    for k in range(6): m.box((-.54+k*.216,yb,0),(.104,.022,.66),'timber_grey',ch=.006,j=.005,seed=int(k+s*9+30))
    for b in(-.52,.52): m.beam((-.68,yb-.05,b),(.68,yb-.05,b),.07,.08,'timber_grey',ch=.008)
    for a,b,u,v in((0,1,.68,.02),(0,-1,.68,.02),(1,0,.02,.68),(-1,0,.02,.68)): m.box((a*.67,yb+.075,b*.67),(u,.055,v),'timber_grey',ch=.006,j=.005,seed=int(a*3+b*5+s+77))
def omori(m,r,px,py,pz,R): m.push(Tr(px,py,pz),Ry(r.uniform(0,3)));m.lathe([(R*.82,0),(R,R*.35),(R*.96,R*1.15),(R*.70,R*1.5),(.004,R*1.55)],12,'v_cut',wob=.03,seed=int(R*99));m.tube([(math.cos(a)*R*.56,R*1.45+math.sin(a)*R*.80,0) for a in np.linspace(-.2,pi+.2,9)],R*.095,5,'iron',cap=False);m.S.pop()
@D('v_ude_sara_omori',(1.5,3.2,1.5),'秤の皿（動く部品）。石の分銅が三つ載る方。原点は吊り輪',[],[])
def _(m):
    r=rng(502);sara(m,r,-1);[omori(m,r,px,-2.98,pz,R) for px,pz,R in((-.26,-.22,.24),(.25,-.12,.21),(-.02,.30,.20))];return m,dict(aod=.6,rays=26)
@D('v_ude_sara_kara',(1.5,3.2,1.5),'秤の皿（動く部品）。空の方。袋の四角い跡が、塩の縁で残る。原点は吊り輪',[],[])
def _(m):
    r=rng(503);sara(m,r,1);[mori(m,'salt',a*.30,-2.982,b*.27,.05,.016,r,((.7,4.8) if a else (5.4,.7)),n=9,k=2,rough=.2,p=2.) for a,b in((-1,0),(1,0),(0,-1),(0,1))];return m,dict(aod=.6,rays=26)
@D('v_omori_nage',(.5,.7,.5),'石の分銅ひとつ（投げる物に使える）。原点は底の真ん中',[],[])
def _(m): omori(m,rng(504),0,0,0,.20);return m,dict(aod=.4,rays=24)
def toi(m,r,L,h,ashi,kire):
    """樋：板三枚を縄で締めた溝。縁に塩。kire は水の切れた先（折れて垂れる）"""
    m.beam((-L/2,h,0),(L/2,h-.06,0),.46,.05,'timber_tar',ch=.01,j=.006)
    for s in(-1,1): m.beam((-L/2,h+.15,s*.235),(L/2-(.5 if s>0 and kire else 0),h+.09,s*.235),.045,.30,'timber_tar',ch=.01,j=.006)
    raw(m,'v_kansui',[(-L/2,h+.10,-.215),(L/2,h+.04,-.215),(L/2,h+.04,.215),(-L/2,h+.10,.215)],[(0,2,1),(0,3,2)],np.zeros((4,2)))
    x=-L/2+.4
    while x<L/2-.2: y=h-.03*(x/L+.5)*2;m.tube([(x,y-.05,-.28),(x,y+.32,-.28),(x+.02,y+.33,0),(x,y+.32,.28),(x,y-.05,.28),(x+.02,y-.06,0),(x,y-.05,-.28)],.013,4,'thatch',cap=False);x+=r.uniform(.9,1.4)
    for s in(-1,1):
        u=-L/2+.1
        while u<L/2-.3: R=r.uniform(.03,.07);ln=r.uniform(1.4,4.);mori(m,'salt',u+R*ln,h+.27-.03*(u/L+.5)*2,s*.235,R,R*.8,r,(ln,.8),n=8,k=3,rough=.2);u+=R*ln*2+r.uniform(.0,.7)
    for x in ashi:
        for s in(-1,1): m.tube([(x+r.normal(0,.05),-.55,s*(.34+h*.17)),(x+r.normal(0,.02),h*.55,s*(.29+h*.06)),(x,h+.34,s*.255)],[.065,.058,.05],7,'timber_grey',rough=.08,seed=int(x*9+s+30))
        m.beam((x-.02,h-.09,-.42),(x-.02,h-.09,.42),.10,.12,'timber_grey',ch=.012,j=.01);m.beam((x+.06,h*.30,-.55),(x+.06,h*.62,.50),.05,.08,'timber_grey',ch=.008);m.tube([(x+math.cos(a)*.085,h-.06+math.sin(a)*.09,.33) for a in np.linspace(0,4*pi,13)],.011,4,'thatch',cap=False)
        tsurara(m,x-.06,x+.06,h-.14,-.36,r,3)
    tsurara(m,-L/2+.2,L/2-.2,h-.045,.18,r,int(L*4));tsurara(m,-L/2+.2,L/2-.2,h-.045,-.18,r,int(L*3))
@D('v_toi_a',(4.2,3.4,1.4),'樋。脚つき。塩の氷柱',[B.C(-1.5,s*.7,.10,2.4) for s in(-1,1)],[])
def _(m): toi(m,rng(503),4.2,2.62,(-1.5,),0);return m,dict(aod=.6,rays=24)
@D('v_toi_b',(4.2,3.4,1.4),'樋。脚が二つ。片側の板が欠けている',[B.C(x,s*.7,.10,2.4) for x in(-1.2,1.3) for s in(-1,1)],[])
def _(m): toi(m,rng(507),4.2,2.62,(-1.2,1.3),1);return m,dict(aod=.6,rays=24)
def ishiita(m,L,ku,r,mizu,n):
    """敷石。ku＝足の位置（ひと組ずつ）。擦り減って窪み、mizu なら水が溜まる"""
    f=B.vn2(n,1.);f2=B.vn2(n+5,1.);xs=[-L/2]
    while xs[-1]<L/2: near=min(abs(xs[-1]-k) for k in ku);xs.append(xs[-1]+(.030 if near<.24 and mizu else .06 if near<.34 else .16))
    xs[-1]=L/2;zs=np.r_[np.linspace(-.5,-.24,4),np.linspace(-.21,.22,16 if mizu else 9),np.linspace(.26,.5,4)]
    def d(x,z):
        q=0
        for k in ku:
            for s in(-1,1):
                a=(x-k-s*.115)/.060;b=(z-.02*s)/.150;w=1+.30*np.clip(b,-1,1);q=max(q,math.exp(-((a/w)**4+b**4)*.9))
            q=max(q,.35*math.exp(-(((x-k)/.30)**2+(z/.30)**2)))
        return q
    cr=[r.uniform(-L/2+.5,L/2-.5) for _ in range(2)]
    def y(x,z):
        e=min(L/2-abs(x),.5-abs(z));c=sum(math.exp(-((x-q-.12*float(f2(A([z*3+q]),A([0.]))[0])*3)/.018)**2) for q in cr) if 1 else 0
        return .12-.052*d(x,z)+.016*float(f(A([x*2]),A([z*2]))[0])+.006*float(f2(A([x*9]),A([z*9]))[0])-.05*max(0,1-e/.05)**2-.018*c
    P=[[(x+(.018*float(f(A([z*4]),A([x]))[0])*3 if abs(x)>L/2-.01 else 0),y(x,z),z+(.02*float(f(A([x*2.4]),A([z]))[0])*3 if abs(z)>.49 else 0)) for x in xs] for z in zs];grid(m,'v_cut',P,np.zeros((len(zs),len(xs),2)),flip=0)
    P=A(P);U0=np.zeros((2,len(xs),2));U1=np.zeros((2,len(zs),2))
    for j,s in((0,-1),(-1,1)): e=P[j];b=e.copy();b[:,1]=-.18;b[:,2]+=s*.02;grid(m,'v_cut',[e,b],U0,flip=int(s<0))
    for i,s in((0,-1),(-1,1)): e=P[:,i];b=e.copy();b[:,1]=-.18;b[:,0]+=s*.02;grid(m,'v_cut',[e,b],U1,flip=int(s>0))
    if mizu:
        for k in ku:
            for s in(-1,1): m.push(Tr(k+s*.115,min(y(k+s*.115,.27),y(k+s*.115,-.25),y(k+s*.24,0))-.014,.02*s));m.lathe([(.115,0),(.001,.0005)],12,'v_kansui',sq=None) if 0 else raw(m,'v_kansui',[(math.cos(a)*.062*(1+.3*math.sin(a)),0,math.sin(a)*.150) for a in np.linspace(0,2*pi,13)[:-1]],[(0,i+1,i) for i in range(1,11)],np.zeros((12,2)));m.S.pop()
    for _ in range(int(L*5)): x=r.uniform(-L/2,L/2);s=r.choice([-1,1]);mori(m,'salt',x,.03,s*(.49+r.uniform(0,.06)),r.uniform(.04,.11),r.uniform(.03,.07),r,(r.uniform(1,2.4),.8),n=8,k=3,rough=.2)
@D('v_ishi_a',(5.6,.3,1.1),'待った石：四人分の足の窪み（人が立っている）',[],[B.P(0,0,2.8,.5,.10)])
def _(m): ishiita(m,5.6,(-2.2,-.85,.5,2.0),rng(511),0,21);return m,dict(aod=.4,rays=24)
@D('v_ishi_b',(5.6,.3,1.1),'待った石：四人分、割れの入り方が違う',[],[B.P(0,0,2.8,.5,.10)])
def _(m): ishiita(m,5.6,(-1.9,-.55,.9,2.2),rng(517),0,33);return m,dict(aod=.4,rays=24)
@D('v_ishi_mannaka',(4.7,.3,1.1),'待った石の真ん中：三人分の足の窪みだけが在り、水が溜まっている',[],[B.P(0,0,2.35,.5,.10)])
def _(m): ishiita(m,4.7,(-1.45,0.,1.45),rng(523),1,45);return m,dict(aod=.4,rays=24)
if __name__=='__main__':
    I.HERE=H;I.meta()
    for n in ARG or I.PART: I.bake(n)
