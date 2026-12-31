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
    """船の墓：乗り手を葬った、舟の形の積み石の塚。低く閉じた縁石、塚の背に名の札を一人一枚（七枚）、足もとに花、舳先に小さな火の皿。
    陸に形の残る船（ship_broken）は津波の写真に見えたので、これへ替える。櫂を立てた前の形は、魚を捕る石の囲いに見えた"""
    q=rng(7); W=lambda z: 1.75*math.sqrt(max(0,1-(abs(z)/6.3)**2.3))
    n=58
    for i in range(n):   # 縁石：隙間なく、低く、丈を揃えて据える
        a=2*pi*i/n; z=6.6*math.sin(a); x=2.15*math.cos(a)*(1-.16*abs(math.sin(a))**4); ishi(m,x,-.10+q.uniform(-.02,.02),z,.36*q.uniform(.95,1.06),.17,.24*q.uniform(.95,1.06),300+i,-math.atan2(6.6*math.cos(a),-2.15*math.sin(a)))
    V=lambda x,z: .62*max(0,1-(x/max(.2,W(z)))**2)**.8*(1-.35*(abs(z)/6.3)**2)
    zz=np.linspace(-6.1,6.1,25); xx=np.linspace(-1,1,9)
    P=[(x*W(z)*1.02,-.05+V(x*W(z),z)*(.93) if abs(x)<1 else -.15,z) for z in zz for x in xx]; F=[f for a in range(24) for b in range(8) for p in [a*9+b] for f in((p,p+9,p+1),(p+1,p+9,p+10))]; m.add(P,F,'peat')   # 塚の土
    for i in range(150):   # 塚に積んだ丸い石
        z=q.uniform(-5.9,5.9); x=q.uniform(-.96,.96)*W(z)
        if abs(x)<.32 and min(abs(z-(-4.2+1.4*k_)) for k_ in range(7))<.30: continue
        ishi(m,x,-.08+V(x,z)*.93,z,.21*q.uniform(.75,1.25),.12*q.uniform(.8,1.1),.19*q.uniform(.75,1.2),1000+i,q.uniform(0,6))
    for i in range(7):   # 名の札：一人一枚。丈も傾きも少しずつ違う。上は丸く、名を五字ずつ刻む
        z=-4.2+1.4*i; h=.80+.16*q.uniform(-1,1); m.push(Tr(0,V(0,z)*.93-.35,z),Ry(pi/2+q.uniform(-.06,.06)),Rz(q.uniform(-.035,.035)),Rx(q.uniform(-.05,.05)))
        m.ext(A([(-.17,0),(.17,0),(.185,h+.10),(.13,h+.25),(0,h+.31),(-.13,h+.25),(-.185,h+.10)]),(),-.035,.035,'stone' if i%3==1 else 'greywood',bev=.012)
        for s in(-1,1): [m.box((q.uniform(-.012,.012),h+.10-.105*j,s*.037),(.045,.010,.004),'tarwood') for j in range(5)]
        m.S.pop()
        if i%2==0:   # 手向けの花：短い茎の束
            for l in range(7):
                a=l*2.4; b=(.30+.05*math.cos(a),V(.3,z)*.93+.02,z+.10+.05*math.sin(a)); t=(b[0]+.12*math.cos(a),b[1]+.20+.03*(l%3),b[2]+.12*math.sin(a)); m.tube([b,t],[.006,.005],4,'thatch',cap=False); m.push(Tr(*t)); m.lathe([(0,-.012),(.030,.004),(.036,.022),(.012,.014),(0,.018)],6,'linen',wob=.12,seed=l+i*9); m.S.pop()
    # 舳先の火の皿：石の台に、油の皿。火は awase.mjs が灯りの一覧へ足す（TOMOSHIBI）
    ishi(m,0,-.10,7.15,.34,.26,.30,77,.3); m.push(Tr(0,.36,7.15)); m.lathe([(0,0),(.09,.0),(.15,.045),(.16,.075),(.13,.055),(0,.040)],14,'clay'); m.S.pop()
    return m,dict(aod=.6,ang=50)
def XY(W,D,H,kx,kz,r): R=H+D*.62; return dict(col=[C(x,z*D,.18,H) for x in(-W,0,W) for z in(-1,1)]+[B(kx,kz-.05,1.1,.85,1.1)],plat=[k.P(0,-(D+.4)/2,W+.9,(D+.4)/2,round(H-.1,2),round(R+.2,2)),k.P(0,(D+.4)/2,W+.9,(D+.4)/2,round(R+.2,2),round(H-.1,2))],size=[2*W+1.9,R+.3,2*D+1.2],r=r,cl=2.2)
XK={'ship_broken':dict(col=[B(0,-4.0,.30,1.3,1.2),B(0,0,.30,3.0,1.2),B(0,3.9,.30,1.2,1.2),C(0,7.15,.3,.5)],plat=[k.P(0,-3,1.1,2.8,.42),k.P(0,2.8,1.1,2.8,.42)],size=[4.6,1.6,14.4],r=7.6,cl=2.0),
    'roof_ruin':XY(3.4,2.5,2.35,-1.5,-1.0,5.9),'tile_roof_sunk':XY(2.7,2.1,2.15,.9,-.6,5.0)}
if __name__=='__main__':
    for n,f in(('roof_ruin',yane),('tile_roof_sunk',sunk),('ship_broken',haka)): setattr(k,'m_'+n,f); k.K[n]['tris']=None; k.K[n]['mat']='greywood'; print(k.safe(n),flush=True)
    json.dump(XK,open(os.environ['CHOSO_KIT']+'/x.json','w'))
