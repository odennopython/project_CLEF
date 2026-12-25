"""10 塩税の砦：門楼・秤の柱・大きな梁・塩の皿・棺の皿。 python toride.py [名…] → kitc/
置き場の中の向き：+z＝街道（西）、+x＝南。y=0 が門の地面（3.6m）。動く三つ（梁・皿二つ）は、それぞれの支点・吊り元が原点"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from dougu import *
I.PART.clear();I.HERE=H;I.MAT.clear();I.MAT.update({'v_shio_kabe':dict(tex='salt',scale=.24,bump=.9,tint=[1.08,1.06,1.02],soil=0,note='壁と縄に噴いた塩')});B.MATS.update(I.MAT)
RF=12.4;PV=31.6;LA=14.5;TS=18.27                 # 門楼の屋根・支点の高さ・梁の片側・皿までの綱
HW,HD,HA=7.0,4.0,1.72                           # 門楼の半幅・半奥・通り道の半幅
bat=lambda y:1-.012*np.clip(y,0,RF)             # 上ほど痩せる
ARCH=lambda x:3.55+1.95*math.sqrt(max(0,1-(abs(x)/HA)**2.0))*(1.0)
def men(m,mat,F,nu,nv,flip=None,to=None):
    """F(u,v)→点 の面。表は to の向き"""
    P=[[F(i/nu,j/nv) for j in range(nv+1)] for i in range(nu+1)];q=A(P);n=np.cross(q[-1,0]-q[0,0],q[0,-1]-q[0,0]);grid(m,mat,P,[[(0,0)]*(nv+1)]*(nu+1),flip=int(n@A(to,float)<0))
def mon(m):
    r=rng(101);f1=B.vn2(3,1.);f2=B.vn2(11,1.);N1=lambda a,b:float(f1(A([a]),A([b]))[0]);N2=lambda a,b:float(f2(A([a]),A([b]))[0])
    dn=lambda a,y:.07*N1(a*.55,y*.5)+.030*N2(a*1.7,y*1.6)+(.035 if int(y/1.55)%3==0 else 0)       # 積みの波と、段ごとの出入り
    y0=-.9;ny=17
    for s in(-1,1):                             # 二つの胴。外の三面と通り道の面
        K_=[(s*HA,HD,s*HW,HD,(0,0,1)),(s*HW,HD,s*HW,-HD,(s,0,0)),(s*HW,-HD,s*HA,-HD,(0,0,-1))]
        for xa,za,xb,zb,to in K_:
            n=int(math.hypot(xb-xa,zb-za)/.62)
            def F(u,v,xa=xa,za=za,xb=xb,zb=zb,to=to):
                y=y0+(RF-y0)*v;x=xa+(xb-xa)*u;z=za+(zb-za)*u;k=bat(y);x=x*k if abs(x)>HA+.01 else x;z*=k;e=min(u,1-u);d=dn(x*1.3+z*1.7+s*9,y)*min(1,e*6+.15);return(x+to[0]*d,y,z+to[2]*d)
            men(m,'masonry',F,n,ny,to=to)
        men(m,'masonry',lambda u,v:(s*(HA+.02-.05*N1(u*4,v*3)),y0+(3.6-y0)*v,HD*(.98-1.96*u)),12,6,to=(-s,0,0))
    for z,to in((HD,1),(-HD,-1)):               # 通り道の上の壁。下の縁は弧
        men(m,'masonry',lambda u,v:(lambda x:(x,(lambda yb:yb+(RF-yb)*v)(ARCH(x)),(z+to*(dn(x,ARCH(x)+(RF-ARCH(x))*v)*.8*min(1,v*4)))*bat(ARCH(x)+(RF-ARCH(x))*v)))((u*2-1)*(HA+.05)),14,13,to=(0,0,to))
    men(m,'masonry',lambda u,v:(lambda t:(HA*math.cos(t),3.55+1.95*math.sin(t),HD*(.93-1.86*v)))(pi*u),16,8,to=(0,-1,0))
    men(m,'cobble',lambda u,v:((u*2-1)*HW*bat(RF)*1.0,RF-.05+.05*N1(u*9,v*5),(v*2-1)*HD*bat(RF)),14,8,to=(0,1,0))
    for sx in(-1,1):                            # 隅の石。長手と小口を交互に、欠けも
        for sz in(-1,1):
            y=y0;k=0
            while y<RF-.2:
                h=min(r.uniform(.42,.72),RF-y);lx,lz=(r.uniform(.62,.95),r.uniform(.34,.46)) if k%2 else(r.uniform(.34,.46),r.uniform(.62,.95));c=(sx*(HW*bat(y)-lx/2+.07),y+h/2,sz*(HD*bat(y)-lz/2+.07))
                if r.random()>.09 or y<2: m.push(Tr(*c),Ry(r.normal(0,.014)),Rz(sx*.082+r.normal(0,.008)),Rx(-sz*.047));kiriishi(m,(0,0,0),(lx/2+.03,h/2-.012,lz/2+.03),r,'v_cut' if r.random()>.3 else 'stone');m.S.pop()
                y+=h;k+=1
    for z,s in((HD,1),(-HD,-1)):                # 通り口の迫石。まん中の石だけ大きく、皿二つの印
        n=15
        for i in range(n):
            t0,t1=[pi*(i+e)/n for e in(.03,.97)];Ro=.62+(.26 if i==7 else r.uniform(-.05,.07));o=.10+r.uniform(0,.05)+(.09 if i==7 else 0);V=[(math.cos(t)*(HA-.03+q),3.55+math.sin(t)*(1.92+q*1.02),z*bat(5)+s*e) for t in(t0,t1) for q in(0,Ro) for e in(-.35,o)];m.hull(A(V)+r.normal(0,.008,(8,3)),'v_cut')
        for sx in(-1,1):
            y=-.3
            while y<3.5: h=min(r.uniform(.45,.75),3.55-y);m.push(Tr(sx*(HA+.27),y+h/2,z*bat(y)+s*.02),Ry(r.normal(0,.01)));kiriishi(m,(0,0,0),(.30+r.uniform(-.03,.09),h/2-.012,.16),r,'v_cut');m.S.pop();y+=h
        if s>0:
            for sx in(-1,1): m.tube([(sx*.20+math.cos(a)*.13,5.86+math.sin(a)*.13,HD*bat(5)+.215) for a in np.linspace(0,2*pi,13)[:-1]],.022,5,'v_cut',closed=True)
    for y,o in((7.35,.13),(10.55,.10)):         # 帯の石
        for z,s in((HD,1),(-HD,-1)):
            x=-HW*bat(y)
            while x<HW*bat(y)-.1:
                L=min(r.uniform(.8,1.6),HW*bat(y)-x)
                if r.random()>.07: m.box((x+L/2,y+r.normal(0,.012),z*bat(y)+s*.04),(L/2-.012,.12,o+r.uniform(0,.03)),'v_cut',ch=.025,j=.012,seed=int(x*50+y))
                x+=L
        for s in(-1,1):
            z=-HD*bat(y)
            while z<HD*bat(y)-.1: L=min(r.uniform(.8,1.5),HD*bat(y)-z);m.box((s*(HW*bat(y)+.04),y+r.normal(0,.012),z+L/2),(o+r.uniform(0,.03),.12,L/2-.012),'v_cut',ch=.025,j=.012,seed=int(z*50+y));z+=L
    zF=HD*bat(RF);xF=HW*bat(RF)
    # 街道側：石の腕木で張り出した胸壁。隙間から下が見える
    n=11
    for i in range(n):
        x=-xF+.35+i*(2*xF-.7)/(n-1);z=zF
        if i==8: continue
        for k,(d,h) in enumerate(((.28,.42),(.55,.40),(.82,.36))): m.box((x+r.normal(0,.015),11.15+k*.42+h/2-.2,z+d/2-.1),(.17+r.uniform(0,.03),h/2,d/2+.1),'v_cut',ch=.04,j=.015,seed=i*9+k)
    def muna(a,b,z_or_x,ax,top,out,seed,skip=()):    # 胸壁：a→b、鋸の歯。高さも幅も揃わず、欠けた歯がある
        q=a;k=0;g=np.random.default_rng(seed)
        while q<b-.2:
            w=min(g.uniform(1.05,1.55) if k%2==0 else g.uniform(.62,.86),b-q);h=(g.uniform(1.75,2.15) if k%2==0 else g.uniform(.72,.92))
            if k in skip: h=g.uniform(.25,.5)
            y=RF-.12;c=0
            while y<RF+h-.05:
                hh=min(g.uniform(.34,.52),RF+h-y);u=q+.012
                while u<q+w-.05:
                    l=min(g.uniform(.45,.85),q+w-u);l=q+w-u if q+w-u-l<.2 else l;p=(u+l/2,y+hh/2,z_or_x) if ax==0 else(z_or_x,y+hh/2,u+l/2);t=.24+g.uniform(-.02,.03);e=(l/2-.010,hh/2-.008,t) if ax==0 else(t,hh/2-.008,l/2-.010);m.box((p[0]+g.normal(0,.012),p[1],p[2]+g.normal(0,.012)),e,'v_cut' if g.random()<.55 else 'stone',rx=g.normal(0,.01),rz=g.normal(0,.01),ch=.03,j=.018,seed=int(u*31+y*7+seed));u+=l
                y+=hh
            q+=w;k+=1
    m.box((0,RF-.14,zF+.42),(xF,.10,.45),'stone',ch=.03,j=.01);muna(-xF-.1,xF+.1,zF+.62,0,0,1,5,(8,));muna(-xF,-1.3,-zF+.12,0,0,1,6,(2,));muna(1.5,xF,-zF+.12,0,0,1,7);muna(.10,zF+.3,-xF+.10,1,0,1,8);muna(-zF+.3,-.05,xF-.10,1,0,1,9,(2,));muna(2.72,zF+.3,xF-.10,1,0,1,13)
    for x in(-4.6,-4.05,4.35): m.box((x,8.9,zF+.30),(.10,.75,.06),'blackstone');[m.box((x+s*.20,8.9,zF+.34),(.08,.86,.12),'v_cut',ch=.02,j=.01,seed=int(x*9+s)) for s in(-1,1)];m.box((x,9.82,zF+.35),(.30,.11,.14),'v_cut',ch=.02);m.box((x,8.02,zF+.36),(.32,.09,.17),'v_cut',ch=.02)
    # 検めの窓：通り口の南。低い小窓と石の台、分銅の跡
    x=3.75;z=HD*bat(1.4);m.box((x,1.72,z+.04),(.48,.42,.06),'blackstone');[m.box((x+s*.60,1.72,z+.09),(.12,.56,.12),'v_cut',ch=.02,j=.01,seed=s+5) for s in(-1,1)];m.box((x,2.32,z+.10),(.78,.13,.14),'v_cut',ch=.03);m.box((x,1.16,z+.30),(.86,.11,.40),'v_cut',ch=.03,j=.012);[m.box((x+s*.55,.92,z+.16),(.10,.16,.20),'v_cut',ch=.03) for s in(-1,1)]
    m.beam((x-.42,2.18,z+.12),(x-.40,1.86,z+.55),.78,.045,'timber_grey');[m.tube([(x+q,1.27,z+.36+w),(x+q,1.27+h,z+.36+w)],[R,R*.8],7,'iron') for q,w,R,h in((-.5,.05,.085,.17),(-.28,.0,.065,.13),(-.10,.08,.05,.10))]
    # 積み込みの足場：屋根から皿へ張り出す。太さの違う梁三本と、壁から突く突っ張り。先の板は折れて無い
    for s_ in(-1,1):
        zc=1.32*s_;m.push(Tr(0,0,zc))
        for i,z in enumerate((-1.15,.1,1.2)):
            L=9.45-(.5 if i==1 else 0)-(.30*(s_>0)*(i==2));maruta(m,(s_*3.2,RF+.02,z),(s_*L,RF+.05+r.normal(0,.03),z+r.normal(0,.05)),.17+.02*i,.13,r,'timber_grey',7,.05,1)
            if i!=1: maruta(m,(s_*(HW*bat(9.2)-.1),9.2,z*.9),(s_*(L-.7),RF-.12,z),.15,.12,r,'bark' if i else 'timber_grey',7,.06,1);shime(m,(s_*(L-.75),RF-.06,z),(1,0,0),r,.045,'thatch',4,.085,.45)
        for k in range(15):
            x=6.05+k*.235
            if k in((3,) if s_>0 else(6,)): continue
            l=1.42+r.uniform(-.06,.16);ita(m,(s_*x,RF+.22+r.normal(0,.008),-l),(s_*x+r.normal(0,.02),RF+.22,l+r.uniform(-.3,.05)*(k>12)),.215,r,'timber_grey' if r.random()<.7 else 'timber',.06)
        for z in(-1.42,1.45): m.tube([(s_*7.9,RF-.1,z),(s_*7.95,RF+1.15+r.uniform(-.1,.2),z+r.normal(0,.05))],[.07,.055],6,'timber_grey',rough=.08);nawa(m,(s_*7.95,RF+1.05,z),(s_*(xF-.1),RF+1.1,z*1.05),.16,.03)
        m.tube([(s_*9.2,RF+.20,-.9),(s_*9.25,RF-.9,-.95),(s_*9.23,RF-1.9,-.9)],[.035,.03,.04],5,'thatch')
        m.S.pop()
    # 街道側に垂れた長い布二枚。片方は半ばで千切れている
    for x,l,w,mt in((-3.05,7.4,1.25,'linen'),(5.45,4.1,1.15,'linen')): m.tube([(x-w*.62,RF+.18,zF+1.02),(x+w*.62,RF+.12,zF+1.03)],.06,6,'timber_grey');[m.tube([(x+q*w*.45,RF+.15,zF+1.02),(x+q*w*.45,RF+.3,zF+.4)],.03,4,'thatch') for q in(-1,1)];nuno(m,(x-w/2,RF+.12,zF+1.05),(x+w/2,RF+.08,zF+1.06),l,r,mt,7,16,.16)
    # 塩：胸壁の下の垂れ、頭の上の溜まり、壁の足もと
    for i in range(44): x=r.uniform(-xF+.35,xF-.35);tsurara(m,(x,11.02+r.uniform(-.05,.05),zF+r.uniform(.25,.75)),r.uniform(.25,1.5)*(.5+abs(N1(x*.7,3))*1.6),r.uniform(.05,.13),r,'v_shio_kabe')
    for i in range(12): x=r.uniform(-xF,xF);mori(m,'v_shio_kabe',x,RF+.0,r.uniform(-zF+.6,zF-.2),r.uniform(.4,1.1),r.uniform(.08,.26),r,(1.5,.9),n=11,k=4,rough=.2)
    for x,z,R,h in((-6.6,4.6,1.7,1.0),(-5.2,4.7,1.2,.55),(6.8,4.5,1.9,1.35),(5.6,4.9,1.1,.45),(7.4,.5,1.3,.8),(-7.4,-1.5,1.5,.7),(-2.5,4.35,.7,.30)): mori(m,'v_shio_kabe',x,-.05,z,R,h,r,(1.35,.8),n=16,k=6,rough=.17)
    for x in(-5.7,-5.35,-4.8,5.0,5.4,5.75): tsurara(m,(x,10.44,zF+.20),r.uniform(1.2,2.8),.14,r,'v_shio_kabe',7)
    return m,dict(aod=1.6,rays=24)
# ---- 秤の柱：南は一本の古い帆柱、北は継いだ三本、後ろに突っ張り
def hashira(m):
    r=rng(102);C_=[]
    a,b=A((3.7,RF-.3,-1.45)),A((.55,PV-.4,-.05));maruta(m,a,b,.82,.50,r,'bark',11,.22,4);d=(b-a)/np.linalg.norm(b-a);L=np.linalg.norm(b-a)
    for t in(.06,.27,.33,.61,.86): q=a+(b-a)*t;R=(.82-.32*t)*1.07;T=fr(q,d);m.tube([(T@A([math.cos(e)*R,math.sin(e)*R,0,1.]))[:3] for e in np.linspace(0,2*pi,15)[:-1]],.075,5,'iron',closed=True)
    tsugi(m,[(-3.8,RF-.3,1.5),(-2.75,RF+6.,1.15),(-1.6,RF+12.4,.55),(-.55,PV-.2,.05)],[.60,.54,.46,.36],r,'timber_grey',9,.075)
    tsugi(m,[(.6,RF-.2,-3.1),(.25,RF+8.2,-1.75),(.0,PV-2.2,-.35)],[.42,.36,.28],r,'bark',8,.065);maruta(m,(-2.6,RF-.2,3.0),(-1.75,RF+10.6,.75),.27,.18,r,'bark',7,.2,3)
    for sx,sz in((3.7,-1.45),(-3.8,1.5),(.6,-3.1),(-2.6,3.0)): [m.rubble((sx+r.normal(0,.6),RF+.12,sz+r.normal(0,.55)),r.uniform(.28,.55),12,'stone',seed=int(sx*9+k*5+40)) for k in range(6)]        # 足もとを噛ませた石
    X=lambda y,o0,o1,R0,R1,z=.15:maruta(m,(3.7-3.15*(y-RF)/(PV-RF)+.55+o0,y,z-1.45*(1-(y-RF)/(PV-RF))),(-3.8+3.25*(y-RF)/(PV-RF)-.5-o1,y+r.uniform(-.35,.35),z+1.5*(1-(y-RF)/(PV-RF))),R0,R1,r,'timber_grey',7,.07,2)
    for y,R in((RF+4.3,.20),(RF+8.9,.25),(RF+13.1,.17),(RF+16.2,.14)): X(y,r.uniform(.1,.7),r.uniform(.1,.9),R,R*.8);[maki(m,(s*(3.7 if s>0 else 3.8)+(-s*3.2)*(y-RF)/(PV-RF),y,-s*1.47*(1-(y-RF)/(PV-RF))),(-s*.17,1,s*.077),.62-.018*(y-RF),int(r.integers(4,7)),r,.06) for s in(-1,1)]
    maruta(m,(3.1,RF+4.4,-.95),(-1.9,RF+8.7,.95),.15,.12,r,'timber_grey',6,.08,1);maruta(m,(-1.95,RF+9.1,.9),(1.35,RF+12.9,-.3),.13,.10,r,'timber_grey',6,.08,1)
    y=RF+8.95                                   # 中ほどの足場。板は半分しか残っていない
    for i in range(11):
        if i in(3,8,9): continue
        ita(m,(-2.1+i*.40,y+.32+r.normal(0,.012),-1.7+r.uniform(-.1,.2)),(-2.1+i*.40+r.normal(0,.02),y+.30,1.5+r.uniform(-.5,.3)),.35,r)
    for z in(-1.4,1.1): maruta(m,(-2.5,y+.18,z),(2.4,y+.2,z+.1),.10,.09,r,'timber_grey',6,.03,0)
    nawa(m,(-2.4,y+1.35,1.3),(2.3,y+1.25,1.35),.28,.03);[m.tube([(x,y+.1,1.3),(x+r.normal(0,.04),y+l,1.33)],[.06,.05],5,'timber_grey') for x,l in((-2.4,1.45),(2.3,1.4))];nuno(m,(-1.5,y+1.18,1.32),(.7,y+1.05,1.34),.95,r,'burlap',7,6,.10)
    for x0,x1,y0,y1,z0,z1 in((1.0,.6,RF,y+1.4,1.55,1.45),(-.9,-.2,y+.3,PV-1.2,.95,.35)):      # 梯子二つ。桟は抜け、上のは縄で継いである
        n=int((y1-y0)/.36);[maruta(m,(x0+s*.28,y0,z0),(x1+s*.25,y1,z1),.06,.05,r,'timber_grey',6,.05,0) for s in(-1,1)]
        for i in range(1,n):
            if r.random()<.11: continue
            t=i/n;x=x0+(x1-x0)*t;m.tube([(x-.36+r.normal(0,.02),y0+(y1-y0)*t,z0+(z1-z0)*t+.05),(x+.36+r.normal(0,.03),y0+(y1-y0)*t+r.normal(0,.03),z0+(z1-z0)*t+.05)],.032,5,'timber_grey',rough=.12)
    # 頭：鉄の受け（刃の支点）と、目盛の弧。まん中の印は、棺の側へ打ち直してある
    m.box((0,PV-.62,0),(.92,.26,.62),'iron',ch=.05,j=.015);[m.hull(A([(x,y,s*z) for x,y in((-.62,PV-.5),(.62,PV-.5),(.30,PV+.42),(-.30,PV+.42)) for z in(.62,.88)]),'iron') for s in(-1,1)];maki(m,(0,PV-1.15,0),(0,1,0),.74,6,r,.075)
    Ra=5.1;c=A((0,PV,-.95));arc=[c+A((math.sin(t)*Ra,math.cos(t)*Ra,0)) for t in np.linspace(-.62,.62,25)];m.tube(arc,.085,6,'iron',rough=.05);m.tube([c+A((math.sin(t)*(Ra-.62),math.cos(t)*(Ra-.62),0)) for t in np.linspace(-.60,.60,19)],.05,5,'iron')
    for i,t in enumerate(np.linspace(-.56,.56,17)): l=.62 if i%4==0 else .30;m.tube([c+A((math.sin(t)*(Ra-.62),math.cos(t)*(Ra-.62),0)),c+A((math.sin(t)*(Ra+l-.3),math.cos(t)*(Ra+l-.3),0))],.035,4,'iron')
    t=.20;m.hull(A([c+A((math.sin(t+a)*q,math.cos(t+a)*q,z)) for a,q in((-.040,Ra+.62),(.040,Ra+.62),(0,Ra-.30)) for z in(-.05,.05)]),'nail_new')                            # 新しい印（+x＝棺の側）
    m.hull(A([c+A((math.sin(a)*q,math.cos(a)*q,z)) for a,q in((-.03,Ra+.34),(.03,Ra+.22),(0,Ra-.25)) for z in(-.04,.04)]),'iron')                                       # 古い印は叩き潰してある
    for s in(-1,1): e=c+A((s*math.sin(.6)*Ra,math.cos(.6)*Ra,0));m.tube([e,(s*1.7,PV+1.4,-.95),(s*.62,PV-.45,-.80)],[.07,.075,.085],6,'iron')
    for x,z,sx in((HW*.80,HD*.72,1),(-HW*.80,HD*.72,-1),(HW*.78,-HD*.7,1),(-HW*.78,-HD*.72,-1)): nawa(m,(sx*.7,PV-1.2,.1*np.sign(z)),(x,RF+.5,z),.55,.055,16,seed=int(x*3+z));maki(m,(x,RF+.55,z),(0,1,0),.10,4,r,.04)
    for t,l,s in((.42,1.7,1),(.60,1.1,1),(.36,2.2,-1),(.70,.8,-1)): a=A((s*.7,PV-1.2,.1));b=A((s*HW*.8,RF+.5,HD*.72));p=a+(b-a)*t-A([0,.55*4*t*(1-t),0]);q=a+(b-a)*(t+.05)-A([0,.55*4*(t+.05)*(.95-t),0]);nuno(m,p,q,l,r,'linen' if s>0 else 'burlap',4,8,.16)
    for i in range(20): s=r.choice([-1,1]);t=r.uniform(.1,.9);x=s*3.75-s*3.2*t;tsurara(m,(x,RF+(PV-RF)*t-.35,-s*1.47*(1-t)+r.normal(0,.2)),r.uniform(.2,.9),.07,r,'v_shio_kabe',5)
    return m,dict(aod=1.5,rays=24)
# ---- 梁：竜骨二本を抱き合わせ、鉄で締めた。原点は支点
def hari(m):
    r=rng(103);h=lambda x:.10*math.sin(x*.9)-.0032*x*x
    for s,(z,mt) in(( -1,(-.24,'bark')),(1,(.25,'timber_grey'))): maruta(m,(0,.05,z*.9),(s*8.4,h(8.4),z),.66,.50,r,mt,10,.10,2);maruta(m,(s*7.0,h(7)-.02,-z*.6),(s*LA,h(LA),-z*.3),.48,.34,r,'timber_grey' if s<0 else 'bark',9,.10,2)
    for s in(-1,1): maruta(m,(0,.48,s*.1),(s*6.2,.42+h(6.2),-s*.12),.34,.26,r,'timber_grey',8,.06,1);maruta(m,(s*-.6,-.42,.05),(s*5.4,-.40+h(5.4),.05),.36,.24,r,'timber_grey',8,.06,1)
    for x in(-13.9,-10.8,-8.0,-7.3,-4.9,-2.2,-1.0,.9,2.6,5.3,7.2,7.9,11.2,13.8):
        if abs(x) in(7.3,7.2,8.0,7.9,4.9): shime(m,(x,h(x),0),(1,0,0),r,.075,'thatch',int(r.integers(4,8)),.135)
        else: shime(m,(x,h(x),0),(1,0,0),r,.075,'iron')
    m.tube([(0,0,-.98),(0,0,.98)],.17,9,'iron');m.box((0,.0,0),(.52,.72,.60),'iron',ch=.06,j=.02)
    # 指す針：柱の目盛の弧の前で、傾きだけ振れる
    m.tube([(0,.6,-.62),(.0,2.6,-.66),(.01,4.75,-.70)],[.15,.10,.055],6,'iron');m.hull(A([(-.20,4.55,-.72),(.20,4.55,-.72),(0,5.55,-.72),(-.20,4.55,-.64),(.20,4.55,-.64),(0,5.55,-.64),(0,4.35,-.68)]),'iron')
    T=A((0,3.0,.15));maruta(m,(0,.5,.12),T,.24,.16,r,'timber_grey',8,.03,1)                                      # 束から端へ張った控え
    for s in(-1,1):
        for x,R in((13.6,.075),(9.2,.05)): nawa(m,T-A([0,.2+.02*x,0]),(s*x,h(x)+.40,.05),.20,R,16,seed=int(s*x));maki(m,(s*x,h(x),0),(1,0,0),.60 if x<10 else .46,4,r,.06)
    maki(m,T-A([0,.4,0]),(0,1,0),.18,7,r,.06)
    for x,l,mt in((-11.9,2.6,'linen'),(-6.1,1.5,'burlap'),(-3.6,2.1,'linen'),(4.2,1.2,'linen'),(9.8,3.1,'burlap'),(12.6,1.4,'linen')): nuno(m,(x-.4,h(x)-.42,.12),(x+.45,h(x)-.45,.10),l,r,mt,5,9,.24)
    for s in(-1,1):                             # 端の鉄の輪
        x=s*LA;m.tube([(x-.05*s,h(LA)-.30-.36+.40*math.cos(a),.40*math.sin(a)) for a in np.linspace(0,2*pi,17)[:-1]],.085,6,'iron',closed=True);m.tube([(x-.35*s,h(LA)+math.sin(e)*.40,math.cos(e)*.40) for e in np.linspace(0,2*pi,15)[:-1]],.10,6,'iron',closed=True)
    for i in range(26): x=r.uniform(-LA,LA);tsurara(m,(x,h(x)-.45,r.normal(0,.15)),r.uniform(.2,.95),.075,r,'v_shio_kabe',5)
    return m,dict(aod=1.2,rays=24)
def sara(m,r,naka,seed,kuchi=0.):                        # 皿：桶の底のように板を並べ、鉄で締めた。縁は反り、綱は五本とも違う継ぎ方
    R=4.05;y0=-TS;n=13
    for i in range(n):                          # 底板
        x=-R+.31+i*(2*R-.62)/(n-1);l=math.sqrt(max(.2,(R-.10)**2-x*x));y=lambda z:y0+.10*((x*x+z*z)/R**2);[ita(m,(x+r.normal(0,.01),y(a),a),(x+r.normal(0,.01),y(b),b),(2*R-.62)/(n-1)*.95,r,'timber' if r.random()<.3 else 'timber_grey',.09) for a,b in((-l,-.02),(.02,l))]
    for z in(-2.4,0,2.4): l=math.sqrt(R*R-z*z);maruta(m,(-l,y0-.16,z),(l,y0-.14,z+r.normal(0,.05)),.16,.13,r,'timber_grey',7,.05,1)
    N=26
    for i in range(N):                          # 立ち上がりの板。二枚抜けている
        if i in(seed%N,(seed*7)%N): continue
        a=(i+.5)/N*2*pi;w=2*pi/N*.485
        if abs((a-kuchi+pi)%(2*pi)-pi)<.30: continue
        t=.62+r.uniform(-.06,.10);V=[(math.cos(a+s*w)*(R+o+.22*h),y0+.02+t*h,math.sin(a+s*w)*(R+o+.22*h)) for s in(-1,1) for h in(0,1) for o in(-.05,.05)];m.hull(A(V)+r.normal(0,.006,(8,3)),'timber_grey')
    for y,o in((.12,.10),(.46,.17)): m.tube([(math.cos(a)*(R+o),y0+y+.02*math.sin(a*4+seed),math.sin(a)*(R+o)) for a in np.linspace(kuchi+(.32 if y>.2 else 0),kuchi+2*pi-(.32 if y>.2 else 2*pi/40),39)],.055,5,'iron',closed=y<.2)
    m.tube([(.36*math.cos(a),-.97+.36*math.sin(a),0) for a in np.linspace(0,2*pi,15)[:-1]],.08,6,'iron',closed=True)
    for i in range(5):
        a=i/5*2*pi+.35+r.normal(0,.05);e=A((math.cos(a)*(R+.10),y0+.55,math.sin(a)*(R+.10)));t=A((math.cos(a)*.10,-1.29,math.sin(a)*.10));w=.062+.014*(i%3)
        if i==(seed%5):                         # 一本だけ、途中から鎖
            q=t+(e-t)*.56;nawa(m,t,q,-.0,w,10,seed=i+seed);maki(m,q,e-t,.10,5,r,.05);B.chain(m,[q+(e-q)*k for k in np.linspace(0,1,18)],r=.13,w=.040)
        else:
            nawa(m,t,e,0,w,18,seed=i+seed)
            if i%2==0: q=t+(e-t)*r.uniform(.3,.6);maki(m,q,e-t,w*1.2,6,r,.05);nuno(m,q,q+A([.35,-.05,.10]),r.uniform(.8,1.9),r,'linen',4,7,.16)
        maki(m,e+(t-e)*.02,(0,1,0),.10,4,r,.05)
    naka(m,r,y0,R)
    for i in range(34): a=r.uniform(0,2*pi);q=R+r.uniform(-.25,.12);tsurara(m,(math.cos(a)*q,y0-.10,math.sin(a)*q),r.uniform(.2,1.4)*(.4+.6*abs(math.sin(a*2+seed))),r.uniform(.05,.11),r,'v_shio_kabe',6)
    return m,dict(aod=1.3,rays=24)
def shio(m):
    def naka(m,r,y0,R):
        lay=[(3.10,13,0),(2.1,9,0),(.9,4,0),(2.85,12,.62),(1.75,8,.62),(.6,3,.62),(2.45,11,1.24),(1.3,6,1.24),(2.0,9,1.86),(.8,4,1.86),(1.5,7,2.48),(.3,2,2.48),(.95,5,3.08),(.35,2,3.66)]
        for q,n,h in lay:
            for i in range(n):
                a=i/n*2*pi+h*2.1+r.normal(0,.10);x=math.cos(a)*q;z=math.sin(a)*q;fukuro(m,(x+r.normal(0,.05),y0+.13+h+r.normal(0,.02),z+r.normal(0,.05)),-a+pi/2+r.normal(0,.35),r.uniform(1.35,1.72),r.uniform(.84,1.04),r.uniform(.68,.84),r,'linen' if r.random()<.62 else 'burlap',rx=r.normal(0,.06),rz=r.normal(0,.07),shio=int(r.random()<.20+.13*h))
        mori(m,'v_shio_kabe',.1,y0+4.05,0,1.15,.62,r,(1.2,1.),n=14,k=5,rough=.22);[mori(m,'v_shio_kabe',math.cos(a)*q,y0+h,math.sin(a)*q,.62,.30,r,(1.3,.9),n=10,k=3,rough=.25) for a,q,h in((.7,1.7,3.05),(2.9,1.6,3.1),(4.6,2.2,2.45),(5.7,2.3,2.4))]
        fukuro(m,(3.55,y0+.62,-1.3),.9,1.5,.9,.72,r,'burlap',rz=-.55);mori(m,'v_shio_kabe',2.4,y0+.10,-2.0,.9,.45,r,(1.2,1.),n=13,k=4,rough=.2);mori(m,'v_shio_kabe',-1.2,y0+.1,2.9,.75,.35,r,(1.4,.8),n=12,k=4,rough=.2)
        for a,b in(((-3.6,.55,-1.9),(3.7,.5,1.5)),((-3.2,.55,2.5),(3.1,.55,-2.6))):      # 荷を締めた縄
            a=A(a)+A([0,y0,0]);b=A(b)+A([0,y0,0]);m.tube([a+(b-a)*t+A([0,4.15*math.sin(pi*t)**.62,0]) for t in np.linspace(0,1,17)],.055,5,'thatch',rough=.12)
    return sara(m,rng(104),naka,8,pi)
def hitsugi_sara(m):
    def naka(m,r,y0,R):
        k=0                                     # 塩袋と同じ縄で、同じ締め方で積んだ棺。大きさは人の数だけ違う
        for h,L,RR in((0,(-2.75,-1.85,-.95,.0,.9,1.8,2.65),1.10),(.63,(-2.35,-1.45,-.5,.45,1.4,2.3),1.08),(1.26,(-1.9,-.95,.0,1.0,1.9),1.05),(1.89,(-1.5,-.5,.45,1.4),1.0),(2.52,(-.95,.05,1.0),.0),(3.15,(-.45,.55),.0),(3.78,(.05,),.0)):
            for x in L:
                for s in((-1,1) if RR and abs(x)<2.6 else (0,)):
                    if h==0 and s==1 and abs(x)<2: s=.55
                    l=r.uniform(1.75,2.12) if r.random()>.16 else r.uniform(1.0,1.3);aki=.26 if h>3.7 else 0.;hitsugi(m,(x+r.normal(0,.03),y0+.12+h,s*RR+r.normal(0,.06)),pi/2*(1 if r.random()<.5 else -1)+r.normal(0,.05),l,.80 if l>1.4 else .52,.56 if l>1.4 else .40,r,('timber_tar','timber_tar','timber','timber_grey')[k%4],rz=r.normal(0,.015),aki=aki);k+=1
        for x,l,k_,e in((-1.75,2.05,0,-.05),(-.72,1.75,1,.04),(.38,2.1,2,-.03),(1.42,1.2,3,.09)):     # 街道の側に立てかけた四つ。蓋がこちらを向く
            c,s_=math.cos(.20),math.sin(.20);T=np.eye(4);T[:3,0]=A([math.sin(e),-math.cos(e)*c,math.cos(e)*s_]);T[:3,1]=A([0,s_,c]);T[:3,2]=np.cross(T[:3,0],T[:3,1]);T[:3,3]=(x,y0+.12+l*.49,2.62+.0*k_);hitsugi(m,None,0,l,.84 if l>1.4 else .54,.50 if l>1.4 else .36,r,('timber_tar','timber','timber_tar','timber_grey')[k_],T=T)
        for a,b,hh in(((-3.7,.5,-.9),(3.7,.5,-.7),3.55),((-3.6,.5,1.0),(3.6,.5,.9),3.35)): a=A(a)+A([0,y0,0]);b=A(b)+A([0,y0,0]);m.tube([a+(b-a)*t+A([0,hh*math.sin(pi*t)**.55,0]) for t in np.linspace(0,1,17)],.055,5,'thatch',rough=.12)
        for x,z in((-2.6,2.3),(2.5,-2.3),(2.6,2.1)): mori(m,'v_shio_kabe',x,y0+.10,z,.55,.26,r,(1.3,.9),n=11,k=4,rough=.2)
    return sara(m,rng(105),naka,3,0.)
def h_toku(m):
    r=rng(3);h=lambda x:.10*math.sin(x*.9)-.0032*x*x;m.tube([(x,h(x),0) for x in(-LA,-8,0,8,LA)],[.42,.72,.92,.70,.42],6,'bark',flat=.9);m.tube([(0,.6,-.6),(0,5.5,-.7)],[.2,.12],4,'iron')
    for s in(-1,1): m.tube([(0,3,.1),(s*13.6,h(13.6)+.4,0)],.09,3,'thatch')
    for x,l in((-11.9,2.6),(-3.6,2.1),(4.2,1.2),(9.8,3.1)): m.add(A([(x-.4,h(x)-.4,0),(x+.45,h(x)-.4,0),(x+.1,h(x)-.4-l,0)]),[(0,1,2),(0,2,1)],'linen')
    return m,dict(aod=1.,rays=16)
def s_toku(m,tane,L,mt):
    R=4.05;m.lathe([(0,-TS-.22),(R-.1,-TS-.18),(R+.14,-TS+.62),(R+.02,-TS+.60),(R-.2,-TS+.10),(0,-TS+.12)],14,'timber_grey')
    for i in range(5): a=i/5*2*pi+.35;m.tube([(math.cos(a)*.1,-1.27,math.sin(a)*.1),(math.cos(a)*(R+.1),-TS+.55,math.sin(a)*(R+.1))],.085,3,'thatch',cap=False)
    m.lathe([(R*q,-TS+h) for q,h in L],11,mt,wob=.05,seed=tane);return m,dict(aod=1.3,rays=20)
def sh_toku(m): m,o=s_toku(m,4,((.95,.1),(.92,.6),(.76,1.2),(.62,1.9),(.44,2.6),(.36,3.3),(.12,4.3),(0,4.6)),'linen');return m,o
def hi_toku(m):
    R=4.05;m,o=s_toku(m,5,((.0,.1),),'timber') if 0 else s_toku(m,5,((.5,.05),(.0,.1)),'timber_tar');r=rng(9)
    for h,x,z in((0,3.0,2.0),(.63,2.6,1.95),(1.26,2.2,1.9),(1.89,1.75,1.8),(2.52,1.4,1.0),(3.15,.95,1.),(3.78,.45,1.)): m.box((r.normal(0,.08),-TS+.12+h+.30,r.normal(0,.08)),(x,.30,z),('timber_tar','timber')[int(h*10)%2],j=.10,seed=int(h*9))
    for x,l in((-1.75,2.05),(-.72,1.75),(.38,2.1)): m.box((x,-TS+.12+l*.5,2.75),(.38,l*.5,.2),'timber_tar',rx=-.2)
    return m,o
DS=dict(shio_hakari_mon=('塩税の門楼。人を量った大天秤の足もと。通り道は幅3.4m',mon),shio_hakari_hashira=('大天秤の柱。古い帆柱と、継いだ丸太三本',hashira),shio_hakari_hari=('大天秤の梁。原点は支点',hari),shio_hakari_shio=('塩袋の皿。原点は吊り元、皿は18.27m下',shio),shio_hakari_hitsugi=('棺の皿。原点は吊り元、皿は18.27m下',hitsugi_sara),shio_hakari_hari_toku=('大天秤の梁（遠く）',h_toku),shio_hakari_shio_toku=('塩袋の皿（遠く）',sh_toku),shio_hakari_hitsugi_toku=('棺の皿（遠く）',hi_toku))
def _b(x,z,w,l,h,b=-3): return dict(x=round(x,3),z=round(z,3),w=round(w,3),l=round(l,3),h=round(h,3),b=round(b,3))
def _p(x,z,w,l,y0,y1=None,a=0): return dict(x=round(x,3),z=round(z,3),a=a,w=round(w,3),l=round(l,3),y0=round(y0,3),y1=round(y0 if y1 is None else y1,3))
COL={k:[] for k in DS};PLT={k:[] for k in DS};c=COL['shio_hakari_mon'];p=PLT['shio_hakari_mon']
for s in(-1,1): c+=[_b(s*4.30,0,2.58,3.92,6.),_b(s*4.0,0,2.28,3.62,RF-.05,5.8)];c+=[_b(5.86,-1.6,.28,1.5,RF+1.3,RF-.3),_b(5.86,3.2,.28,.5,RF+1.3,RF-.3)] if s>0 else [_b(-5.86,1.9,.28,1.8,RF+1.3,RF-.3)];p+=[_p(s*7.78,1.32*s,1.75,1.45,RF+.25)]
c+=[_b(0,0,1.75,3.6,RF-.05,5.45),_b(0,4.02,6.0,.28,RF+1.35,RF-1.2),_b(-3.6,-3.28,2.3,.28,RF+1.35,RF-.3),_b(3.7,-3.28,2.2,.28,RF+1.35,RF-.3)];p+=[_p(0,0,5.95,3.75,RF)]
c=COL['shio_hakari_hashira'];p=PLT['shio_hakari_hashira']
for a,b_,R0,R1 in(((3.7,RF-.3,-1.45),(.55,PV-.4,-.05),.82,.5),((-3.8,RF-.3,1.5),(-.55,PV-.2,.05),.66,.42),((.6,RF-.2,-3.1),(0,PV-2.2,-.35),.44,.3)):
    a=A(a);b_=A(b_)
    for i in range(6): q=a+(b_-a)*(i+.5)/6;h=(b_-a)[1]/6;c.append(dict(x=round(q[0],3),z=round(q[2],3),r=round(R0+(R1-R0)*(i+.5)/6+.05,3),h=round(q[1]+h/2,3),b=round(q[1]-h/2,3)))
p+=[_p(-1.35,-.1,.95,1.55,RF+9.28),_p(1.1,-.1,.75,1.5,RF+9.28)];c+=[_b(0,0,.92,.85,PV+.2,PV-.9)]
MECH_={}
OBI=[(-3.24,2.2),(-1.62,3.62),(0,4.02),(1.62,3.62),(3.24,2.2)]
for n,B_ in(('shio_hakari_shio',[(0,0,3.0,2.2,1.25),(0,0,2.2,3.0,1.25),(0,0,2.25,2.25,2.5),(0,0,1.3,1.3,3.7)]),('shio_hakari_hitsugi',[(0,-.55,3.1,1.55,.75),(0,.1,2.75,2.1,1.35),(0,0,2.3,2.05,2.0),(0,0,1.85,1.95,2.6),(0,0,1.4,1.05,3.8),(-.2,2.75,2.1,.28,1.9)])):
    MECH_[n]=dict(ita=[dict(x=x,z=0,w=.82,l=l,y=.12) for x,l in OBI],kabe=[dict(x=x,z=z,w=w,l=l,y=h,h=h) for x,z,w,l,h in B_])
    PLT[n]=[_p(x,0,.82,l,-TS+.12) for x,l in OBI];COL[n]=[_b(x,z,w,l,-TS+h,-TS) for x,z,w,l,h in B_]
for n,(d,f) in DS.items(): I.PART[n]=dict(f=f,size=(1,1,1),desc=d,col=COL[n],plat=PLT[n])
if __name__=='__main__': json.dump(MECH_,open(H+'/kitc/tenbin.json','w'));I.meta();[I.bake(n) for n in ARG0 or I.PART]
