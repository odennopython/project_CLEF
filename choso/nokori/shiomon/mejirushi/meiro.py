"""6 溶ける迷路：昔の地面の台。溶けて細った塩の脚・宙に残った庭（戸口・枯れ木・柵）・裏から下がる井戸の筒。 python meiro.py [名…] → kitc/
原点＝脚の中心の地面。+x＝戸口の側、-x＝井戸の側（置く時に、初めて見える南西から横に並ぶ向きへ回す）"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from dougu import *
I.PART.clear();I.HERE=H;I.MAT.clear();I.MAT.update({'v_shio_kabe':dict(tex='salt',scale=.24,bump=.9,tint=[1.08,1.06,1.02],soil=0,note='壁と縄に噴いた塩'),'v_tokeshio':dict(uvtex='v_tokeshio',bump=1.1,detail='rock',detailScale=1.2,soil=.75,note='溶けて流れ、また固まった塩'),'v_mukashi':dict(tex='peat',scale=.30,bump=1.2,tint=[.98,.95,.90],soil=0,note='昔の地面の土'),'v_mukashi_iwa':dict(tex='rock',scale=.22,bump=1.1,tint=[.95,.86,.76],soil=0,note='昔の地面の下の岩')});B.MATS.update(I.MAT)
TOP=26.0;IX=-7.6;IZ=2.6                                 # 昔の地面の高さ、井戸の x
f1=B.vn2(21,1.);f2=B.vn2(34,1.);N1=lambda a,b:float(f1(A([a]),A([b]))[0]);N2=lambda a,b:float(f2(A([a]),A([b]))[0])
# 上の板の縁：割れ口の角を結んだ多角形。丸い傘に見せない。二か所は大きく欠け落ちている
KADO=A([(-.12,1.16),(.42,.98),(.80,1.10),(1.22,.80),(1.62,.93),(1.95,.86),(2.20,.62),(2.48,.98),(2.98,1.14),(3.42,1.02),(3.86,1.12),(4.32,.74),(4.72,.88),(5.02,.60),(5.36,.93),(5.80,.99)])
_x=np.cos(KADO[:,0])*KADO[:,1];_z=np.sin(KADO[:,0])*KADO[:,1]
def rin(t):
    d=A([math.cos(t),math.sin(t)]);n=len(KADO)
    for i in range(n):
        a=A([_x[i],_z[i]]);b=A([_x[(i+1)%n],_z[(i+1)%n]]);e=b-a;D=d[0]*-e[1]+d[1]*e[0]
        if abs(D)<1e-9: continue
        u=(a[0]*-e[1]+a[1]*e[0])/D;v=(d[0]*a[1]-d[1]*a[0])/D
        if u>0 and -1e-6<=v<=1+1e-6: return u+.018*N2(t*9,3)
    return 1.
# (半径, 高さ, 縁の形が効く割合)
PR=[(5.6,-1.6,.0),(4.6,-.2,.0),(3.9,1.2,.0),(3.35,2.7,.0),(2.85,4.6,.0),(2.4,6.6,.0),(1.95,8.8,.0),(1.58,11.,.0),(1.30,13.2,.0),(1.16,15.2,.0),(1.22,16.9,.02),(1.62,18.5,.10),(2.6,19.9,.28),(4.5,20.9,.6),(6.8,21.35,.9),(9.0,21.7,1.),(10.3,22.1,1.),(10.75,22.9,1.),(10.6,23.7,1.),(10.95,24.4,1.),(10.75,25.2,1.),(10.6,25.8,1.),(10.45,TOP-.02,1.)]
kage=lambda t,z=0:0
def yuka(x,z): return TOP+.16*N1(x*.35,z*.35)+.05*N2(x,z)-.22*math.exp(-((x-6.1)**2+(z-1.2)**2)/5)       # 昔の地面。戸口の前は、人の足で窪んだまま
def osu(p):                                 # 井戸の穴：軸に近い点を、石の筒の下へ押しのける
    d=math.hypot(p[0]-IX,p[2]-IZ)
    return p if d>=1.04 else (IX+(p[0]-IX)/max(d,1e-3)*1.04,p[1],IZ+(p[2]-IZ)/max(d,1e-3)*1.04)
def ana(m):                                 # 筒の中に掛かる面を抜く
    n=0;X=[]
    for nm,p,*q in m.X: t=p.reshape(-1,3,3);c=t.mean(1);k=~((np.hypot(c[:,0]-IX,c[:,2]-IZ)<.99)&(c[:,1]>20.));n+=int((~k).sum());w=np.repeat(k,3);X.append((nm,p[w],*[v[w] for v in q]))
    m.X=X
    print('穴',n)
def dai(m):
    r=rng(201);n=60;q=np.array([p[:2] for p in PR]);S=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];ns=74;P=[];M_=[]
    bend=lambda y:(.55*math.sin(y*.16)*min(1,max(0,y)/6)*(1-max(0,y-15)/12 if y>15 else 1),.42*math.sin(y*.21+1.7)*min(1,max(0,y)/6)*(1-max(0,y-15)/12 if y>15 else 1))      # 脚は真っ直ぐでない
    for i in range(ns+1):
        s=S[-1]*i/ns;R=np.interp(s,S,q[:,0]);y=np.interp(s,S,q[:,1]);w=np.interp(s,S,[p[2] for p in PR]);row=[];bx,bz=bend(y)
        for j in range(n+1):
            t=(j%n)/n*2*pi;R_=R*(1+(rin(t)-1)*w)
            if y<20: R_*=1+.10*abs(math.sin(t*4.5+1.1*N1(y*.12,t)))**.7*min(1,(20-y)/4)-.07;R_+=.10*N1(t*2.6,y*.5)-(.085+.03*N2(y,1))*max(0,math.sin((y+.35*N1(t,y*.2))*2*pi/1.38))**6*min(1,max(0,y)/2)         # 縦の溶け溝と、潮ごとの横の線
            else: R_+=(.42*N1(t*5.2,y*.7)+.26*N2(t*11,y*1.3))*min(1,(y-20)/2)+.20*(1 if int((y+.18*N1(t*3,2))/.42)%2 else -.5)*(y>22.6)
            yy=y+((.95*N1(math.cos(t)*R*.42+9,math.sin(t)*R*.42)-.9*max(0,N2(math.cos(t)*R*.22,math.sin(t)*R*.22+5))) if 20.4<y<23.4 else 0);x=math.cos(t)*R_+bx;z=math.sin(t)*R_+bz
            if i==ns: yy=yuka(x,z)
            row.append(osu((x,yy,z)) if y>20 else (x,yy,z))
        P.append(row);M_.append(y)
    k1=next(i for i,y in enumerate(M_) if y>20.7);k2=next(i for i,y in enumerate(M_) if y>23.9)
    for mt,a,b in(('v_tokeshio',0,k1),('v_mukashi_iwa',k1,k2),('v_mukashi',k2,ns)): g=A(P[a:b+1]);nn=np.cross(g[1,0]-g[0,0],g[0,1]-g[0,0]);s0=S[-1]/ns;uu=np.dstack([np.broadcast_to(np.arange(n+1)[None]/n*6.,g.shape[:2]),np.broadcast_to(7.8-(np.arange(a,b+1)[:,None]*s0)/3.,g.shape[:2])]) if mt=='v_tokeshio' else np.zeros((*g.shape[:2],2));grid(m,mt,g,uu,flip=int(nn@A([1,0,0])<0))
    e=A(P[-1]);c=e[:-1].mean(0);G=[e]                                  # 上の面
    for q_ in(.93,.86,.78,.70,.62,.54,.38,.22,.08): G.append(A([osu((c[0]+(p[0]-c[0])*q_,yuka(c[0]+(p[0]-c[0])*q_,c[2]+(p[2]-c[2])*q_),c[2]+(p[2]-c[2])*q_)) for p in e]))
    grid(m,'v_mukashi',G,np.zeros((10,n+1,2)),flip=int(np.cross(G[1][0]-G[0][0],G[0][1]-G[0][0])[1]<0));tp=G[-1][:-1];o=tp.mean(0);[m.add(A([tp[i],tp[(i+1)%n],o]),[(0,2,1)] if np.cross(tp[(i+1)%n]-tp[i],o-tp[i])[1]<0 else [(0,1,2)],'v_mukashi') for i in range(n)]
    ana(m)
    E=lambda t,y:(lambda s:(np.interp(s,S,q[:,0])*(1+(rin(t)-1)*np.interp(s,S,[p[2] for p in PR])),y))(np.interp(y,q[:,1],S))
    for i in range(46):                         # 板の裏から下がる根。何本かは塩が付いて白い
        t=r.uniform(0,2*pi);y=r.uniform(21.6,24.8);R=E(t,y)[0]-.1;L=r.uniform(.5,2.8);x,z=math.cos(t)*R,math.sin(t)*R;w=r.uniform(.025,.075);p=[(x+math.cos(t)*.35*u+r.normal(0,.10)*u,y-L*u**1.15,z+math.sin(t)*.35*u+r.normal(0,.10)*u) for u in(0,.3,.65,1.)];m.tube(p,[w,w*.8,w*.5,.008],5,'bark',rough=.15,seed=i)
        if i%4==0: q_=A(p[1]);m.tube([q_,q_+A([math.cos(t+1)*.3,-.35*L,math.sin(t+1)*.3]),q_+A([math.cos(t+1)*.35,-.7*L,math.sin(t+1)*.4])],[w*.6,w*.4,.006],4,'bark')
    for i in range(58):                         # 塩の氷柱：板の裏ほど長い
        t=r.uniform(0,2*pi);y=r.uniform(19.4,23.6);R=E(t,y)[0]-.05;tsurara(m,(math.cos(t)*R,y,math.sin(t)*R),r.uniform(.4,2.6)*(1-.5*(y<20.5)),r.uniform(.07,.19),r,'v_shio_kabe',7)
    for i in range(15): t=r.uniform(0,2*pi);R=r.uniform(4.4,5.6);mori(m,'v_shio_kabe',math.cos(t)*R,-.12,math.sin(t)*R,r.uniform(.6,1.5),r.uniform(.2,.65),r,(1.3,.9),n=12,k=4,rough=.2)
    for i in range(16):                         # 落ちた昔の地面の塊
        t=(2.2 if i<9 else 5.0)+r.normal(0,.30);R=r.uniform(5.4,8.2);m.rubble((math.cos(t)*R,.05,math.sin(t)*R),r.uniform(.22,.72),12,'v_mukashi_iwa',seed=i*3)
    return m,dict(aod=3.2,rays=30)
# ---- 宙に残った庭
def niwa(m):
    r=rng(202);h=yuka
    # 戸口：家は壁の根だけになり、戸の枠と半開きの戸が立っている。敷居は減っている
    dx,dz=5.9,3.6;a0=.10;m.push(Tr(dx,h(dx,dz)-.05,dz),Ry(a0))
    for s in(-1,1):
        y=-.3
        while y<2.75: hh=min(r.uniform(.34,.62),2.8-y);m.push(Tr(s*(.92+r.normal(0,.012)),y+hh/2,0),Ry(r.normal(0,.02)));kiriishi(m,(0,0,0),(.23+r.uniform(-.02,.06),hh/2-.008,.33),r,'v_cut' if r.random()>.25 else 'stone');m.S.pop();y+=hh
    m.box((.03,2.98,0),(1.35,.20,.36),'v_cut',rz=.012,ch=.05,j=.02);m.box((0,.02,.05),(.74,.10,.42),'v_cut',ch=.05,j=.015);m.box((0,-.02,.78),(1.0,.09,.40),'stone',ry=.06,ch=.05,j=.02)
    tm=lambda x:5.75-1.02*abs(x-.1)*(1 if x>0 else .92);g=np.random.default_rng(8);kake=lambda x:(-.0 if x>-1.5 else -1.35*min(1,(-1.5-x)/.6))-.0+.12*math.sin(x*7)
    ishi(m,(1.12,0),(3.35,0),lambda u:tm(1.12+u)+kake(1.12+u),.56,r,2,0,-.4,0.,(0,1),8);ishi(m,(-3.2,0),(-1.12,0),lambda u:max(.5,tm(-3.2+u)+kake(-3.2+u)),.56,r,3,0,-.4,.4,(1,0),8);ishi(m,(-1.14,0),(1.14,0),lambda u:tm(-1.14+u)+kake(-1.14+u),.54,r,1,0,3.14,.2,(0,0),5)
    x=-3.15
    while x<3.3:                                # 妻の頂の石。勾配に沿わせ、所々落ちている
        l=r.uniform(.26,.50);c=x+l/2;yt=max(.5,tm(c)+kake(c));sl=math.atan2(max(.5,tm(c+.1)+kake(c+.1))-max(.5,tm(c-.1)+kake(c-.1)),.2)
        if r.random()>.16 and abs(sl)<1.1: m.push(Tr(c,yt-.07,r.normal(0,.02)),Rz(sl+r.normal(0,.05)),Ry(r.normal(0,.05)));kiriishi(m,(0,0,0),(l/2+.02,r.uniform(.08,.13),r.uniform(.27,.33)),r,'v_cut' if r.random()>.4 else 'stone');m.S.pop()
        x+=l*math.cos(sl) if abs(sl)<1.1 else .15
    m.box((2.15,1.62,.27),(.24,.34,.05),'blackstone');m.box((2.15,2.05,.30),(.42,.09,.10),'v_cut',ch=.02);m.box((2.15,1.20,.32),(.44,.08,.14),'v_cut',ch=.02)
    m.tube([(-.95,4.05,-.4),(-.95,4.02,.78)],[.10,.085],6,'timber_grey',rough=.1);m.tube([(1.35,3.95,-.35),(1.36,3.92,.62)],[.10,.08],6,'timber_grey',rough=.1)
    m.push(Tr(.66,0,.0),Ry(-.95));[ita(m,(-.13-i*.262,.12+r.uniform(0,.03),0),(-.13-i*.262+r.normal(0,.006),2.62-r.uniform(0,.05)-(.5 if i==4 else 0),0),.25,r,'timber' if i%2 else 'timber_grey',.05) for i in range(5)];[m.beam((-1.28,y,.045),(-.02,y+.02,.045),.13,.05,'timber') for y in(.55,2.05)];m.tube([(-1.12+math.cos(a)*.07,1.28+math.sin(a)*.07,.075) for a in np.linspace(0,2*pi,9)[:-1]],.014,4,'iron',closed=True);m.S.pop();m.S.pop()
    ca,sa=math.cos(a0),math.sin(a0);W=lambda u,v:(dx+u*ca+v*sa,dz-u*sa+v*ca)
    for (u0,v0,u1,v1,ha,hb) in((3.1,-.3,3.1,-3.4,1.9,.35),(-3.0,-.3,-3.0,-2.6,.75,.22)):
        p,q=W(u0,v0),W(u1,v1);g=np.random.default_rng(int(u0*9+77));bs=min(h(*p),h(*q));m.push(Tr(0,bs,0));ishi(m,p,q,lambda s_,L=math.dist(p,q),A0=ha,B0=hb,g=g:A0+(B0-A0)*s_/L+.10*math.sin(s_*5+A0*9),.46,r,int(u0*3)%5,1,-.3,0.,(0,1),4);m.S.pop()
    for i in range(14): u,v=r.uniform(-3.6,2.8),r.uniform(-3.2,-.6);x,z=W(u,v);m.rubble((x,h(x,z)+.02,z),r.uniform(.10,.30),12,'v_cut' if i%2 else 'stone',seed=i+60)
    # 枯れ木：風に曲がった一本。枝の先に、まだ紐が結ばれている
    T0=A((.9,h(.9,5.0)-.2,5.0))
    TIPS=[]
    def eda(p,d,L,R,k):
        d=A(d,float);d/=np.linalg.norm(d);n=5;P=[p];v=d.copy()
        for i in range(n): v=v+r.normal(0,.13,3)+A([.035,.03 if k>1 else -.02,-.02]);v/=np.linalg.norm(v);P.append(P[-1]+v*L/n)
        m.tube(P,[R*(1-.62*i/n) for i in range(n+1)],8 if k==3 else 6 if k==2 else 4,'bark',rough=.12,seed=int(r.integers(9999)))
        if k==0: TIPS.append(P[-1]);return
        for i in range({3:4,2:3,1:2}[k]):
            j=min(n,2+i%4 if k==3 else 1+i+r.integers(0,2));w=r.normal(size=3);w-=v*(w@v);w/=np.linalg.norm(w);eda(P[j],v*.75+w*.85+A([.06,.25,-.08]),L*r.uniform(.48,.70),R*(1-.62*j/n)*.72,k-1)
    eda(T0,(.10,1,-.05),6.3,.46,3)
    for i in range(5): t=i*1.3+.4;m.tube([T0+A([0,.45,0]),T0+A([math.cos(t)*.7,.26,math.sin(t)*.7]),T0+A([math.cos(t)*1.7,.06,math.sin(t)*1.7])],[.27,.17,.04],6,'bark',rough=.15,seed=i)
    for q_ in TIPS[4:14:4]: q_=A(q_);nuno(m,q_+A([-.17,.01,0]),q_+A([.17,.0,.04]),r.uniform(1.1,2.0),r,'linen',4,8,.16)
    # 柵：崖になった縁に沿う。端の一本は、横木ごと宙へ垂れている
    L=[(-5.6+i*1.45,-6.0-.10*(i-1.5)**2) for i in range(5)]
    for i,(x,z) in enumerate(L): y=h(x,z);m.tube([(x,y-.4,z),(x+r.normal(0,.05),y+.55,z+r.normal(0,.03)),(x+r.normal(0,.09),y+1.1+r.uniform(-.15,.12),z+r.normal(0,.06))],[.075,.065,.055],6,'timber_grey',rough=.12,seed=i)
    for i in range(4):
        (x0,z0),(x1,z1)=L[i],L[i+1]
        for y in(.45,.88):
            if (i,y)==(1,.88): continue
            m.tube([(x0-.12,h(x0,z0)+y+r.normal(0,.04),z0+.05),(x1+.12,h(x1,z1)+y+r.normal(0,.04),z1+.05)],[.045,.04],5,'timber_grey',rough=.12,seed=int(i*9+y*10))
    x,z=L[-1];y=h(x,z);nawa(m,(x,y+.8,z),(x+1.3,y-1.4,z-1.5),-.05,.022,7);m.tube([(x+1.2,y-1.3,z-1.5),(x+1.45,y-2.5,z-1.55)],[.06,.055],6,'timber_grey',rough=.1)
    # 腰掛け：沖を向いた石の台と板
    x,z=2.4,-4.6;y=h(x,z);m.box((x-.62,y+.18,z),(.17,.24,.21),'v_cut',ry=.1,ch=.04,j=.02);m.box((x+.62,y+.18,z+.05),(.18,.24,.20),'stone',ry=-.1,ch=.04,j=.02);ita(m,(x-.98,y+.45,z),(x+1.0,y+.46,z+.05),.40,r,'timber_grey',.07)
    # 枯れた草の株と、塩に焼けた畝の跡
    for i in range(30):
        t=r.uniform(0,2*pi);q=9.*math.sqrt(r.random());x,z=math.cos(t)*q*1.05,math.sin(t)*q*.82
        if abs(x-IX)<1.7 and abs(z-IZ)<1.7 or 2.5<x<9.3 and .2<z<4.4: continue
        y=h(x,z)-.02;c=r.integers(6,12)
        for k in range(c): a=k*2.4+r.random();l=r.uniform(.18,.50);w=.011;b=A((x+r.normal(0,.07),y,z+r.normal(0,.07)));e=b+A([math.cos(a)*l*.55,l,math.sin(a)*l*.55]);md=(b+e)/2+A([0,l*.12,0]);s_=A([-math.sin(a)*w,0,math.cos(a)*w]);m.add(A([b-s_,b+s_,md-s_*.8,md+s_*.8,e]),[(0,1,3),(0,3,2),(2,3,4),(0,3,1),(0,2,3),(2,4,3)],'thatch')
    for i in range(5): x0=-3.6+i*.62;m.tube([(x0+.10*math.sin(t*3+i),h(x0,-3.4+t*2.9)-.05,-3.4+t*2.9) for t in np.linspace(0,1,7)],[.05,.17,.19,.18,.19,.15,.05],6,'v_mukashi',rough=.15,seed=i)
    return m,dict(aod=1.5,rays=28)
# ---- 井戸：上は庭の井桁、下は宙へ出た石の筒。縄は今も地面まで下りている
KH=5.6
def ido(m):
    r=rng(203);x0=IX;y1=yuka(x0,IZ);Ri,Ro=.78,1.16;yb=16.6;y=yb;k=0
    while y<y1+.78:                             # 石を輪に積む。下ほど欠けて、終わりは歯抜け
        hh=r.uniform(.36,.50);n=11;o=r.uniform(0,.6);lack=max(0,(yb+2.0-y)/2.2)
        for i in range(n):
            if r.random()<lack*.62: continue
            a0,a1=o+i/n*2*pi+.012,o+(i+1)/n*2*pi-.012;e=r.uniform(-.05,.05);jj=r.normal(0,.010,(8,3));V=[(x0+math.cos(a)*(R+(e if R>1 else 0)),y+q*(hh-.015),math.sin(a)*(R+(e if R>1 else 0))) for a in(a0,a1) for R in(Ri,Ro) for q in(0,1)];m.hull(A(V)+jj,'v_cut' if r.random()>.3 else 'stone')
        y+=hh;k+=1
    top=y;m.tube([(x0+math.cos(a)*1.22,top-.95,math.sin(a)*1.22) for a in np.linspace(0,2*pi,21)[:-1]],.05,5,'iron',closed=True);[m.tube([(x0+math.cos(a)*(Ro+.06),q,math.sin(a)*(Ro+.06)) for a in np.linspace(0,2*pi,21)[:-1]],.05,5,'iron',closed=True) for q in(18.9,21.4)]
    for sx in(-1,1):                             # 風車を載せた櫓：井桁の外に踏ん張る四本の脚
        for s_ in(-1,1): maruta(m,(x0+sx*1.35,top-.95,s_*1.42),(x0+sx*.42,top+KH-.35,s_*.46),.125,.085,r,'timber_grey',7,.10,1)
    for q_,h_ in((.30,1.55),(.62,3.2),(.93,4.75)):
        w=1.35-.93*q_;z_=1.42-.96*q_
        for s_ in(-1,1): m.beam((x0-w-.14,top+h_-.0,s_*z_),(x0+w+.14,top+h_+r.normal(0,.05),s_*z_),.11,.07,'timber_grey');m.beam((x0+s_*w,top+h_-.12,-z_-.14),(x0+s_*w,top+h_-.12+r.normal(0,.05),z_+.14),.10,.07,'timber')
    for s_ in(-1,1): m.beam((x0-1.0,top+1.7,s_*1.0),(x0+.72,top+3.15,s_*.80),.085,.05,'timber_grey');m.beam((x0+s_*.98,top+1.6,-1.0),(x0+s_*.74,top+3.1,.76),.085,.05,'timber_grey')
    m.tube([(x0,top+KH,-1.05),(x0,top+KH,1.42)],[.15,.12],9,'timber_tar',rough=.05);[m.box((x0,top+KH-.24,z_),(.36,.13,.13),'timber') for z_ in(-.42,.42)];[m.tube([(x0-.17,top+KH-.1,z_),(x0,top+KH+.2,z_),(x0+.17,top+KH-.1,z_)],.035,5,'iron') for z_ in(-.42,.42)]
    m.lathe([(0,-.05),(.62,-.05),(.66,.0),(.62,.05),(0,.05)],14,'timber') if 0 else [m.beam((x0+math.cos(a)*.10,top+KH+math.sin(a)*.10,-.80),(x0+math.cos(a)*.78,top+KH+math.sin(a)*.78,-.80),.10,.06,'timber') for a in np.linspace(0,2*pi,9)[:-1]];m.tube([(x0+math.cos(a)*.74,top+KH+math.sin(a)*.74,-.80) for a in np.linspace(0,2*pi,17)[:-1]],.06,5,'timber_grey',closed=True)      # 歯車
    m.tube([(x0+.70,top+KH-.2,-.80),(x0+.55,top+1.75,-.86)],.018,4,'thatch');m.tube([(x0-.70,top+KH-.2,-.80),(x0-.35,top+1.75,-.86)],.018,4,'thatch')      # 下の巻き軸へ回す綱
    m.tube([(x0,top+1.55,-1.5),(x0,top+1.58,1.62)],[.15,.145],9,'timber_grey',rough=.05);[m.tube([(x0+math.cos(a)*.185,top+1.565+math.sin(a)*.185,z) for a in np.linspace(0,2*pi,10)[:-1]],.032,4,'thatch',closed=True) for z in np.arange(-.42,.42,.066)]
    m.tube([(x0,top+1.58,1.6),(x0+.42,top+1.30,1.66),(x0+.42,top+1.30,2.02)],[.04,.04,.045],5,'iron')
    globals()['KUR']=(top+KH)
    global WT;WT=top+1.5
    m.tube([(x0+.19,top+1.40,.05),(x0+.19,top+1.62,.0),(x0+.02,top+1.74,-.02)],.06,6,'thatch',rough=.1)
    for i in range(30): a=r.uniform(0,2*pi);q=r.uniform(yb,yb+2.);tsurara(m,(x0+math.cos(a)*(Ro-.1),q,math.sin(a)*(Ro-.1)),r.uniform(.3,1.7),.08,r,'v_shio_kabe',6)
    m.tube([(x0+.19+math.cos(a)*.98,.02+.05*math.sin(a*3),math.sin(a)*.98) for a in np.linspace(0,2*pi,19)[:-1]],.17,6,'v_shio_kabe',closed=True,rough=.25,seed=4)                             # 桶の真下、しずくが積んだ塩
    m.apply(lambda v:v+A([0,0,IZ]));return m,dict(aod=1.4,rays=28)
def kuruma(m):
    """風車の羽根。原点は軸。六枚の枠に布を張ったが、一枚は枠ごと無く、残りは破れ方が違う"""
    r=rng(207);m.lathe([(0,-.16),(.30,-.14),(.34,0),(.26,.16),(.10,.24),(0,.25)],12,'timber_tar',at=None) if 0 else m.hull(A([(math.cos(a)*R,math.sin(a)*R,z) for a in np.linspace(0,2*pi,11)[:-1] for R,z in((.30,-.15),(.34,.0),(.16,.24))]),'timber_tar')
    for i in range(6):
        a=i/6*2*pi+.12+r.normal(0,.03);d=A([math.cos(a),math.sin(a),0]);t=A([-math.sin(a),math.cos(a),0]);L=(4.3,4.1,1.7,4.35,4.2,3.9)[i];m.tube([d*.1,d*L*.5+A([0,0,r.normal(0,.05)]),d*L],[.075,.062,.04],6,'timber_grey',rough=.07,seed=i)
        if i==2: m.hull(A([d*L+t*o+d*q for o,q in((-.04,-.1),(.04,-.1),(-.03,.28),(.02,.45),(.045,.1))]+[d*L+A([0,0,.05])]),'timber');continue
        tw=lambda u:.42-.20*u;pt=lambda u,v:d*(1.05+(L-1.2)*u)+(t*math.cos(tw(u))+A([0,0,1])*math.sin(tw(u)))*(v*(1.28-.22*u))
        for v in(.0,.5,1.0): m.tube([pt(u,v) for u in np.linspace(0,1,5)],[.03]*5,4,'timber_grey')
        for u in np.linspace(0,1,8): m.tube([pt(u,-.12),pt(u,1.04)],[.026,.02],4,'timber')
        yabu=[(r.uniform(.2,1),r.uniform(.2,.95),r.uniform(.10,.28)) for _ in range((1,2,0,4,1,3)[i])];b0=(0,.05,0,.45,.0,.22)[i]
        m.sheet(lambda u,v:pt(u,v)+A([0,0,.035+.16*math.sin(pi*u)*math.sin(pi*v)]),16,7,'linen' if i%2 else 'canvas' if 'canvas' in B.MATS else 'linen',.010,keep=lambda u,v:u>=b0*(1-.4*v) and all(math.hypot((u-p)*2.2,v-q)>w for p,q,w in yabu))
        for k in range(3): u=r.uniform(.3,1);p=pt(u,1.);m.tube([p,p+A([r.normal(0,.1),-.35,.1]),p+A([r.normal(0,.15),-.8,.05])],.010,3,'thatch')
        [tsurara(m,pt(u,.0),r.uniform(.1,.3),.03,r,'v_shio_kabe',4) for u in r.uniform(.1,.9,3)]
    return m,dict(aod=.9,rays=22)
def oke(m):
    r=rng(204);yo=.12;bx=0.;N=13
    for i in range(N):
        a=i/N*2*pi;w=2*pi/N*.485;V=[(bx+math.cos(a+s*w)*(R+o),yo-.92+q*.98+(.0 if q else 0),math.sin(a+s*w)*(R+o)) for s in(-1,1) for q,R in((0,.50),(1,.60)) for o in(-.028,.028)];m.hull(A(V)+r.normal(0,.004,(8,3)),'timber' if i%3 else 'timber_grey')
    m.push(Tr(bx,0,0));m.lathe([(.5,yo-.80),(0,yo-.79)],12,'timber');m.lathe([(0,yo-.90),(.5,yo-.90)],12,'timber');[m.lathe([(R+.028,q-.04),(R+.055,q-.035),(R+.055,q+.035),(R+.028,q+.04)],16,'iron') for q,R in((yo-.74,.52),(yo-.20,.575))];m.lathe([(.56,yo-.13),(.3,yo-.10),(0,yo-.12)],14,'v_shio_kabe');m.S.pop();m.tube([(bx+math.cos(a)*.60,yo+.0+.92*math.sin(a),0) for a in np.linspace(0,pi,11)],.028,5,'iron')
    for i in range(16): a=r.uniform(0,2*pi);tsurara(m,(bx+math.cos(a)*.60,yo-.02-r.uniform(0,.85),math.sin(a)*.60),r.uniform(.15,.7),.045,r,'v_shio_kabe',5)
    return m,dict(aod=.8,rays=24)
DS=dict(shio_mukashi_dai=('昔の地面の台。溶けて細った塩の脚に、土と岩の板が一枚残る',dai),shio_mukashi_niwa=('昔の地面に残った庭。戸口と枯れ木と柵',niwa),shio_mukashi_oke=('釣瓶の桶。原点は塩の面',oke),shio_mukashi_kuruma=('昔の井戸の風車。原点は軸',kuruma),shio_mukashi_ido=('昔の井戸。石の筒が板の裏へ抜け、縄が地面まで下りている',ido))
COL={k:[] for k in DS};PLT={k:[] for k in DS}
q=np.array([p[:2] for p in PR])
for y in np.arange(-1.2,20.,2.): R=float(np.interp(y+1.,q[:,1],q[:,0]));COL['shio_mukashi_dai'].append(dict(x=0,z=0,r=round(R*.97,2),h=round(y+2.,2),b=round(y,2)))
ex=lambda z,sg_:max([math.cos(t)*10.4*rin(t)*sg_ for t in np.linspace(0,2*pi,200) if abs(math.sin(t)*10.4*rin(t)-z)<.35]+[0])
for z in np.arange(-7.5,8,1.5):
    e0,e1=-ex(z,-1)+.25,ex(z,1)-.25
    if e1-e0<1: continue
    seg=[(e0,e1)] if abs(z-IZ)>1.6 else [(e0,IX-.85),(IX+.85,e1)]
    for a,b in seg: COL['shio_mukashi_dai'].append(dict(x=round((a+b)/2,2),z=float(z),w=round((b-a)/2,2),l=.76,h=TOP-.08,b=21.4));PLT['shio_mukashi_dai'].append(dict(x=round((a+b)/2,2),z=float(z),a=0,w=round((b-a)/2,2),l=.76,y0=TOP,y1=TOP))
c=COL['shio_mukashi_niwa'];ca,sa=math.cos(.10),math.sin(.10)
for u,w,hh in((-2.15,1.05,2.6),(2.2,1.12,4.1)): c.append(dict(x=round(5.9+u*ca,2),z=round(3.6-u*sa,2),w=w,l=.30,a=.10,h=TOP+hh,b=TOP-.3))
c.append(dict(x=5.9,z=3.6,w=1.2,l=.30,a=.10,h=TOP+5.4,b=TOP+2.75))
c+=[dict(x=.9,z=5.0,r=.48,h=TOP+4.,b=TOP-.3),dict(x=round(5.9+3.1*ca-1.85*sa,2),z=round(3.6-3.1*sa-1.85*ca,2),w=.25,l=1.55,a=.10,h=TOP+1.1,b=TOP-.3)]
c=COL['shio_mukashi_ido']
for i in range(8): a=i/8*2*pi;c.append(dict(x=round(IX+math.cos(a)*.98,2),z=round(IZ+math.sin(a)*.98,2),r=.26,h=TOP+.78,b=17.6))

for n,(d,f) in DS.items(): I.PART[n]=dict(f=f,size=(1,1,1),desc=d,col=COL[n],plat=PLT[n])
OKE_=dict(ky=round(float(yuka(IX,IZ))+.78+.18+KH,2),kz=round(IZ+1.62,2),kx=IX,x=round(IX+.19,2),z=IZ,yt=round(float(yuka(IX,IZ))+.78+1.95,2),y1=round(float(yuka(IX,IZ))+.78+.10,2))
if __name__=='__main__': json.dump(OKE_,open(H+'/kitc/tsurube.json','w')); I.meta();[I.bake(n) for n in ARG0 or I.PART]
