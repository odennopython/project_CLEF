#!/usr/bin/env python3
"""塩焚き小屋と、船の墓（docs/111）。屋根だけが地面に残った家（roof_ruin・tile_roof_sunk）は地震や津波で潰れた家に、柱と竈だけの跡は津波で土台だけ残った町に見えた。立ったままの、傷みの無い小屋へ替える。
決まり：倒れた物・散った板・家財・伏せた屋根・家の土台だけの跡を置かない。kuchi.py → w/（CHOSO_KIT）。詰めるのは yaku.py"""
import sys,os,json; from nuno import *; from bake_kit import Tr,Rx,Ry,Rz,Sc,mound,circ,B,C
def hashira(m,x,z,h,r,sd,na=(0,0)):
    """立ったまま痩せた柱：根もとは太く、上ほど細り、木口は雨で削げて尖る"""
    q=rng(sd); P=[(x+na[0]*t*h+.02*math.sin(t*7+sd),-.6+(h+.6)*t,z+na[1]*t*h+.02*math.cos(t*6+sd)) for t in np.linspace(0,1,9)]; R=[r*(1.12-.30*t-.62*max(0,t-.80)/.20*(.75+.25*q.random())) for t in np.linspace(0,1,9)]
    m.tube(P,R,9,'greywood',rough=.16,seed=sd); return P[-1]
def ishi(m,x,y,z,w,h,d,sd,a=0):
    m.push(Tr(x,y,z),Ry(a)); k.pebble_(m,w,h,d,rng(sd),'stone',26 if w>.24 else 16); m.S.pop()
def kamado(m,X,Z,sd,w=1.25,d=.85,taka=2.1):
    """石の竈と煙出し。据わったまま、上の石から痩せる"""
    q=rng(sd)
    for l in range(4):
        y=-.05+l*.27; s=1-.05*l; n=15-l
        for i in range(n):
            a=2*pi*(i+.5*(l%2))/n; x=math.cos(a)*w*s; z=math.sin(a)*d*s
            if l in(1,2) and z>0 and abs(abs(x)-.50)<.23: continue   # 焚き口二つ
            ishi(m,X+x,y+.10,Z+z,.25*q.uniform(.85,1.12),.165,.20*q.uniform(.9,1.15),sd+l*40+i,-a+pi/2)
    m.push(Tr(X,.10,Z)); mound(m,w*.80,d*.72,.80,'peat',sd,16,4); m.S.pop()
    for s in(-.5,.5): m.push(Tr(X+s,1.03,Z+.08)); m.lathe([(.36,.0),(.37,.07),(.30,.09),(.27,.02),(0,-.08)],14,'stone',wob=.05,seed=sd+int(s*9)); m.S.pop()
    n=int(taka/.24)
    m.push(Tr(X,.85,Z-.62)); m.lathe([(.50,0),(.46,n*.12),(.40,n*.24-.42),(.24,n*.24-.40),(.20,n*.24-.75),(0,n*.24-.80)],12,'stone',wob=.09,seed=sd+3); m.S.pop()   # 芯：石の間が透けない
    for l in range(n):   # 煙出し：奥の壁ぎわに積んだ四角い筒
        y=.95+l*.24; g=.42-.011*l; kake=l>n-3
        for i,(x,z,a) in enumerate(((-g,0,pi/2),(g,0,pi/2),(0,-g,0),(0,g,0),(-g*.95,-g*.95,.4),(g*.95,g*.95,.4))):
            if kake and q.random()<.42+.2*(l-(n-2)): continue
            ishi(m,X+x,y,Z-.62+z,.26*q.uniform(.85,1.1),.135,.15*q.uniform(.9,1.2),sd+400+l*9+i,a+q.uniform(-.12,.12))
def koya(m,W,D,H,sd,kx,kz,taka):
    """塩焚き小屋：六本の柱に板屋根が載る。壁は無く、奥に竈。傷みも欠けも無い。柱と竈だけにした前の形は、津波で土台だけ残った町に見えた（初見の二人とも）"""
    q=rng(sd); X=[-W,0,W]
    for i,x in enumerate(X):
        for s in(-1,1): m.tube([(x+q.uniform(-.03,.03),-2.0,s*D),(x,H*.5,s*D),(x,H+.05,s*D)],[.17,.15,.14],9,'greywood',rough=.08,seed=sd+i*2+s)
    for s in(-1,1): m.tube([(-W-.75,H+.10,s*D),(0,H+.08,s*D),(W+.75,H+.10,s*D)],[.13,.14,.13],8,'greywood',rough=.08,seed=sd+20+s)   # 桁
    R=H+D*.62
    for i,x in enumerate(X):
        m.tube([(x,H+.12,-D-.25),(x,H+.16,0),(x,H+.12,D+.25)],[.12,.13,.12],8,'greywood',rough=.08,seed=sd+30+i); m.beam((x,H+.15,0),(x,R-.05,0),.16,.16,'greywood')
        for s in(-1,1): m.beam((x,H+.10,s*(D+.05)),(x,R-.04,0),.12,.15,'greywood'); m.beam((x,H-.55,s*D),(x,H+.08,s*(D-.62)),.09,.10,'greywood')
    m.tube([(-W-.95,R+.02,0),(0,R+.0,0),(W+.95,R+.02,0)],[.12,.12,.12],8,'greywood',rough=.08,seed=sd+40)
    a=math.atan2(R-H,D); L=math.hypot(R-H,D)+.75; n=int((2*W+1.8)/.34)
    for s in(-1,1):   # 板屋根：三段に葺き重ねる。板の端だけ、わずかに不揃い
        for c in range(3):
            for i in range(n):
                x=-W-.9+(i+.5)*(2*W+1.8)/n; t0=c*L/3-.10; l=L/3+.22; t=t0+l/2; y=R+.14-math.sin(a)*t+.035*(2-c); z=s*math.cos(a)*t
                m.box((x,y,z),((2*W+1.8)/n*.49,.020,l/2+q.uniform(-.03,.03)),'greywood',rx=s*a+q.uniform(-.008,.008),ch=.004)
        for c in(.38,.80): t=L*c; m.beam((-W-.85,R+.22-math.sin(a)*t,s*math.cos(a)*t),(W+.85,R+.22-math.sin(a)*t,s*math.cos(a)*t),.09,.05,'greywood')   # 押さえの木
    m.box((0,R+.24,0),(W+.95,.03,.16),'greywood',ch=.006)
    kamado(m,kx,kz,sd+50,1.05,.75,taka)
def yane(m): koya(m,3.4,2.5,2.35,51,-1.5,-1.0,1.1); return m,dict(aod=1.2,ang=45)
def sunk(m): koya(m,2.7,2.1,2.15,151,.9,-.6,.8); return m,dict(aod=1.2,ang=45)
def haka(m):
    """船の墓：土に呑まれた竜骨を、丸い石で舟の形に囲み、乗り手の櫂を立てて弔った所。陸に形の残る船（ship_broken）は津波の写真に見えたので、これへ替える。船の側は膝より低く、人が立てた物だけが高い"""
    q=rng(7); m.tube([(.05*math.sin(z),-.16+.30*math.sin((z+8)/16*pi*3)**2*(.4+.6*abs(z)/8),z) for z in np.linspace(-7.6,7.2,17)],[.17]*17,8,'greywood',rough=.12,seed=3)
    m.tube([(0,-.2,6.9),(.02,.25,7.5),(.03,.75,7.85),(.02,1.15,8.0)],[.17,.16,.12,.05],8,'greywood',rough=.14,seed=4)
    for i,z in enumerate((-5.4,-3.5,-2.6,-.4,1.7,2.5,4.6)):
        for s in(-1,1):
            h=q.uniform(.16,.62)*(1 if (i+s)%3 else .5); w=1.95*math.sqrt(max(.1,1-(z/8.2)**2)); m.tube([(s*w*.80,-.4,z),(s*w*.97,h*.35,z+.03),(s*w*1.03,h,z+.05)],[.085,.075,.03],7,'greywood',rough=.16,seed=i*3+s)
    n=46
    for i in range(n):   # 舟の形の石の列：人の手で等しく置き、年月で少し沈む
        a=2*pi*i/n; z=9.4*math.sin(a); x=3.15*math.cos(a)*(1-.10*abs(math.sin(a))**3); 
        if i in(12,33): continue
        ishi(m,x+q.uniform(-.05,.05),.05+q.uniform(-.05,.05),z,.30*q.uniform(.85,1.1),.24,.27*q.uniform(.85,1.1),300+i,a)
    def kai(x,z,h,na,sd):   # 立てた櫂：水掻きを上に。根もとは石で締める
        m.push(Tr(x,-.45,z),Rz(na),Ry(sd*.7)); m.tube([(0,0,0),(.01,h*.5,0),(0,h,0)],[.034,.031,.028],7,'greywood',rough=.05,seed=sd); m.ext(A([(-.03,h-.05),(.03,h-.05),(.085,h+.20),(.092,h+.62),(.05,h+.74),(-.05,h+.74),(-.092,h+.62),(-.085,h+.20)]),(),-.014,.014,'greywood',bev=.005)
        m.tube([(.036*math.cos(t),h*.72+.012*t/pi,.036*math.sin(t)) for t in np.linspace(0,6*pi,25)],.008,4,'thatch',cap=False); m.S.pop()
        for j in range(5): a=j/5*2*pi+sd; ishi(m,x+.17*math.cos(a),.0,z+.17*math.sin(a),.13,.11,.12,sd*50+j,a)
    for i,(x,z,h,na) in enumerate([(-.9,-6.1,1.75,.03),(.7,-4.5,2.05,-.02),(-.75,-1.6,1.9,.015),(.85,.6,2.15,-.03),(-.8,3.4,1.7,.04),(.75,5.3,1.95,-.015)]): kai(x,z,h+.45,na,11+i)
    # 名の札：舳先の前に立てた一枚。刻みの跡が五つ
    m.push(Tr(0,-.4,9.0),Rx(-.03)); m.ext(A([(-.16,0),(.16,0),(.17,1.45),(.10,1.62),(-.08,1.60),(-.17,1.42)]),(),-.025,.025,'greywood',bev=.007); [m.box((x,1.30-.01*(i%2),.028),(.009,.07,.005),'tarwood') for i,x in enumerate((-.10,-.05,0,.05,.10))]; m.S.pop()
    # 碇：札の脇に据えて、石で押さえる
    m.push(Tr(-1.0,.10,8.3),Rz(.16),Ry(.5)); m.tube([(0,-.2,0),(0,1.05,0)],[.050,.042],8,'iron',rough=.08); m.tube([(-.42,.22,0),(-.27,-.02,0),(0,-.12,0),(.27,-.02,0),(.42,.22,0)],[.02,.045,.058,.045,.02],7,'iron',rough=.08); m.tube([(-.30,.86,0),(.30,.90,0)],.045,7,'greywood'); m.tube([(.09*math.cos(t),1.15+.09*math.sin(t),0) for t in np.arange(10)/10*2*pi],.018,5,'iron',closed=True); m.S.pop()
    for j in range(6): a=j/6*2*pi; ishi(m,-1.0+.30*math.cos(a),.02,8.3+.24*math.sin(a),.17,.14,.15,900+j,a)
    return m,dict(aod=.5,ang=50)
def XY(W,D,H,kx,kz,r): R=H+D*.62; return dict(col=[C(x,z*D,.18,H) for x in(-W,0,W) for z in(-1,1)]+[B(kx,kz-.05,1.1,.85,1.1)],plat=[k.P(0,-(D+.4)/2,W+.9,(D+.4)/2,round(H-.1,2),round(R+.2,2)),k.P(0,(D+.4)/2,W+.9,(D+.4)/2,round(R+.2,2),round(H-.1,2))],size=[2*W+1.9,R+.3,2*D+1.2],r=r,cl=2.2)
XK={'ship_broken':dict(col=[C(0,8.0,.2,1.1),C(0,9.0,.18,1.2),C(-1.0,8.3,.35,1.2)]+[C(x,z,.10,2.1) for x,z in((-.9,-6.1),(.7,-4.5),(-.75,-1.6),(.85,.6),(-.8,3.4),(.75,5.3))],plat=[],size=[6.6,2.4,19],r=9.8,cl=2.4),
    'roof_ruin':XY(3.4,2.5,2.35,-1.5,-1.0,5.9),'tile_roof_sunk':XY(2.7,2.1,2.15,.9,-.6,5.0)}
if __name__=='__main__':
    for n,f in(('roof_ruin',yane),('tile_roof_sunk',sunk),('ship_broken',haka)): setattr(k,'m_'+n,f); k.K[n]['tris']=None; k.K[n]['mat']='greywood'; print(k.safe(n),flush=True)
    json.dump(XK,open(os.environ['CHOSO_KIT']+'/x.json','w'))
