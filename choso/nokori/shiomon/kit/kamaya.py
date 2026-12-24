"""釜屋：葺いた屋根・石の壁・木の骨（v_kama_koya）と、釜と道具（v_kama）。 python kamaya.py [名前…]
座標は釜屋の床（正面＝庭の向き +z、東＝+x が山側の石の壁、北＝-z が裏の石の壁）。床 y=0"""
import os,sys;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);ARG=sys.argv[1:];sys.argv=['x']
import ibara as I;from ibara import *
I.PART.clear();MATK={
 'v_kaya':dict(uvtex='thatch',bump=1.25,detail='bark',detailScale=1.3,soil=.45,tint=[.80,.82,.82],note='釜屋の茅葺き。目は軒へ流れる',ft=[.80,.82,.82]),
 'v_kaya_shio':dict(uvtex='thatch',bump=1.2,detail='salt',detailScale=.9,soil=.25,tint=[1.38,1.42,1.45],note='塩を吹いて白茶けた茅',ft=[1.36,1.40,1.42]),
 'v_kaya_susu':dict(uvtex='thatch',bump=1.1,detail='bark',detailScale=1.3,soil=.2,tint=[.34,.30,.26],note='煤で黒い、屋根の裏の茅',ft=[.36,.32,.28]),
 'v_kama_tetsu':dict(tex='iron',scale=.7,metal=.55,bump=.8,tint=[.42,.36,.33],note='塩で焼けた平釜の鉄'),
 'v_hai':dict(tex='clay' if 0 else 'stone',scale=.9,bump=.5,tint=[.74,.72,.70],note='灰と、焼けた土')}
I.MAT.update(MATK);B.MATS.update(MATK)
def kaya(m,x0,x1,E,T,s,nc,r,th=.30,ana=(),ura=1,verge=1):
    """片流れの茅葺き。E=(z,y) 軒、T=(z,y) 棟側（z は出の大きさ）。s は前(+1)後(-1)。段ごとに、小口の厚みと乱れた縁を作る。ana=[(x,段,幅)] は葺き落ちた所"""
    E=A(E,float);T=A(T,float);L=np.hypot(*(T-E));d=(T-E)/L;nz,ny=(-d[1]*-1,-d[0]*-1) if 0 else (d[1],-d[0]);NN=A([nz,ny]);NN=NN if NN[1]>0 else -NN       # 面の外向き (z,y)
    nx=int((x1-x0)/.42)+1;X=np.linspace(x0,x1,nx+1);dl=L/nc;U0=r.uniform(1,3)
    pt=lambda x,l,h:(x,E[1]+d[1]*l+NN[1]*h,s*(E[0]+d[0]*l+NN[0]*h));nami=B.vn2(int(r.integers(99)),2.6)
    for k in range(nc):
        j_=r.normal(0,.045,nx+1)+.09*A([float(nami(A([x]),A([k*1.7]))[0]) for x in X])*2;bite=np.zeros(nx+1);lo=k*dl
        for _ in range(int(nx/9)): c=r.integers(1,nx);bite[max(0,c-1):c+2]+=r.uniform(.05,.20)
        l0=lo+j_+bite*(k>0);thk=.12+r.uniform(-.02,.03);up=.20;b0=-.20 if k==0 else 0.;hh=lambda f:th*(.62+.38*f)          # 段の先は前へ出て、奥は次の段の下へ入る
        rows=[[pt(x,l0[i]+(.10 if k==0 else .05),up+b0+.02) for i,x in enumerate(X)],[pt(x,l0[i]-.012+(.05 if k==0 else 0),up+b0*.45+thk*.45+.02) for i,x in enumerate(X)],[pt(x,l0[i]+.012+r.normal(0,.006),up+thk+.045) for i,x in enumerate(X)],[pt(x,l0[i]+dl*.48,up+thk*.72+.03+r.normal(0,.012)) for i,x in enumerate(X)],[pt(x,lo+dl*1.22,up+.012) for i,x in enumerate(X)]]
        vv=[0,.09-b0*.6,.18-b0,.18-b0+dl*.5,.18-b0+dl*1.25];uo=r.uniform(0,2.);wt=r.uniform(0,2.5);U=[[((x+uo)/1.55+U0*.2,(-v+wt)/1.55+2.6) for x in X] for v in vv]
        # 葺き落ち：その幅の区切りを抜く
        cut=[(a-w/2,a+w/2) for a,c_,w in ana if c_==k];seg=[];st=0
        for i in range(nx):
            if any(a<(X[i]+X[i+1])/2<b for a,b in cut):
                if i>st: seg.append((st,i))
                st=i+1
        seg.append((st,nx)) if st<nx else 0
        for a,b in seg:
            mat='v_kaya_shio' if r.random()<(.16+.30*(k==0)) else 'v_kaya';P=A(rows);grid(m,mat,P[:,a:b+1],A(U)[:,a:b+1],flip=s>0)
        # ほつれて垂れる茎
        for _ in range(int((x1-x0)*(3.4 if k==0 else 1.1))):
            i=r.integers(0,nx);x=r.uniform(X[i],X[i+1])
            if any(a<x<b for a,b in cut): continue
            p=A(pt(x,l0[i]+.03,(up+r.uniform(.03,thk)) if k else r.uniform(.03,up+thk*.8)));g=r.uniform(.10,.38) if k==0 else r.uniform(.06,.18);w=r.uniform(.008,.022);q=p+A([r.normal(0,.05),-g*(.9 if k==0 else .35),s*g*(.25 if k==0 else .45)]);u=r.uniform(1,3,2);n_=A([0,.4,s*.9]);raw(m,'v_kaya',[p-[w,0,0],p+[w,0,0],q],[(0,2,1) if s<0 else (0,1,2),(0,1,2) if s<0 else (0,2,1)],[(u[0],u[1]),(u[0]+w*1.3,u[1]),(u[0],u[1]+g/1.55)],A([n_,n_,n_])/1.)
    if ura:                                                             # 裏：煤けた茅。落ちた所は抜ける
        nl=nc;Pu=[];Uu=[]
        for l in range(nl+1): Pu.append([pt(x,L*l/nl+(.10 if l==0 else 0),-.02+r.normal(0,.012)) for x in X]);Uu.append([(x/1.55+3,-L*l/nl/1.55+4.4) for x in X])
        P=A(Pu);U=A(Uu)
        for l in range(nl):
            st=0
            for i in range(nx+1):
                hole=i<nx and any(c_ in(l,) and a-w/2<(X[i]+X[i+1])/2<a+w/2 for a,c_,w in ana)
                if hole or i==nx:
                    if i>st: grid(m,'v_kaya_susu',P[l:l+2,st:i+1],U[l:l+2,st:i+1],flip=s<0)
                    st=i+1
    if verge:                                                           # けらば：妻の側の、束ねた厚い縁
        for x,e in((x0,-1),(x1,1)): q=[A(pt(x+e*.02,L*t-.05,.14+.03*math.sin(t*9))) for t in np.linspace(0,1.01,7)];m.tube(q,A([.17,.19,.185,.19,.18,.185,.16]),7,'thatch',rough=.14,seed=int(x*9+99));[m.tube([q[k]+A([e*math.cos(a)*.0+math.sin(a)*.195,math.cos(a)*.195*abs(d[0]),-s*0+math.cos(a)*.0]) for a in np.linspace(0,2*pi,7)],.011,4,'thatch',cap=False) for k in(1,3,5)]
def ishi(m,p0,p1,top,w,r,name=0,capst=1,shio=.5):
    """荒石の壁。p0→p1（x,z）。左右の面はなだらかに波打ち、頂には不揃いの石。端は隅の石"""
    p0=A(p0,float);p1=A(p1,float);L=np.linalg.norm(p1-p0);d=(p1-p0)/L;n=A([-d[1],d[0]]);nu=max(4,int(L/.5));nv=6;f=B.vn2(int(r.integers(99)),1.4)
    us=np.linspace(0,L,nu+1);tp=A([top(u) for u in us])
    for s in(-1,1):
        P=[];U=[]
        for j in range(nv+1):
            t=j/nv;y=-.35+(tp+.35)*t;o=w/2*(1.10-.16*t)+A([.10*float(f(A([u]),A([j*.55+s*7]))[0]) for u in us])+r.normal(0,.012,nu+1);P.append([(p0[0]+d[0]*u+n[0]*s*o[i],y[i],p0[1]+d[1]*u+n[1]*s*o[i]) for i,u in enumerate(us)]);U.append([((u if s>0 else L-u)/2.1+.3+name*.37,-y[i]/2.1+2.4) for i,u in enumerate(us)])
        grid(m,'v_rubble',P,U,flip=s>0)
    if capst:
        u=.0
        while u<L-.1:
            l=min(r.uniform(.34,.78),L-u);l=L-u if L-u-l<.25 else l;y=float(np.interp(u+l/2,us,tp));q=p0+d*(u+l/2);m.box((q[0],y+.05,q[1]),(l/2-.012,r.uniform(.09,.15),w/2*r.uniform(.92,1.06)),'v_cut',ry=math.atan2(-d[1],d[0]),rx=r.normal(0,.03),rz=r.normal(0,.03),ch=.028,j=.022,seed=int(u*77+L));u+=l
    for e,pe in((0,p0),(1,p1)):                                          # 端：長手と小口を交互に
        y=-.35;k=0;H_=float(tp[0 if e==0 else -1])
        while y<H_-.05:
            h=min(r.uniform(.26,.40),H_+.02-y);l=.30 if k%2 else .46;q=pe+(d if e==0 else -d)*(l-.05);m.box((q[0],y+h/2,q[1]),(l,h/2-.007,w/2*1.10+(.03 if k%2 else 0)),'v_cut',ry=math.atan2(-d[1],d[0]),ch=.026,j=.018,seed=int(k*13+L*5+e*7));y+=h;k+=1
def shio_ne(m,x,z,R,r,h=.34):
    """柱の根もとに噴いた塩"""
    with m.push(Tr(x,0,z)): m.lathe([(R*1.55,-.03),(R*1.38,h*.22),(R*1.13,h*.62),(R*1.01,h)],8,'salt',wob=.16,seed=int(abs(x*31+z*7)))
PX=(-7.,-2.4,2.4,7.)
KY=[B.C(x,z,.18,4.3) for x in PX for z in(-5.5,5.5) if not(z<0) and x<7]+[B.C(-7.,-5.5,.2,4.3)]
@D('v_kama_koya',(17,11,15),'釜屋の屋根と骨と石の壁',KY+[B.B(7.1,0,.36,5.85,3.0,-1),B.B(1.6,-5.6,5.4,.36,3.0,-1)],[])
def _(m):
    r=rng(301)
    # 石の壁：東（山側）は軒近くまで、北（裏）は低く、西の三分の一は崩れて柵になる
    ishi(m,(7.1,5.7),(7.1,-5.95),lambda u:3.0+.10*math.sin(u*1.3)-.5*max(0,1-u/1.4),.70,r,0);ishi(m,(6.75,-5.6),(-3.75,-5.6),lambda u:2.95+.09*math.sin(u*1.7+1)-1.9*max(0,(u-8.6)/1.9)**1.3,.70,r,1)
    for x in(-6.8,-6.1,-5.4,-4.7): m.tube([(x,-.3,-5.6+r.normal(0,.03)),(x+r.normal(0,.05),1.35+r.uniform(-.12,.15),-5.62)],[.05,.038],6,'timber_grey',rough=.08)
    for y in(.55,1.08): m.tube([(-7.,y+r.normal(0,.02),-5.52),(-5.4,y+r.normal(0,.03),-5.54),(-3.6,y+.03,-5.5)],[.04,.045,.035],6,'timber_grey',rough=.08)
    # 柱・梁・小屋組み
    for x in PX:
        for z in(-5.5,5.5):
            sk=r.normal(0,.05,2);m.tube([(x,-.4,z),(x+sk[0]*.5,1.4,z+sk[1]*.4),(x+sk[0],2.9,z),(x+sk[0]*.3,4.35,z)],[.205,.185,.172,.165],8,'timber_grey',rough=.045,seed=int(x*7+z));shio_ne(m,x,z,.205,r,r.uniform(.24,.5));m.hull([(x+a*.30+r.normal(0,.03),y_,z+b*.28+r.normal(0,.03)) for a in(-1,1) for b in(-1,1) for y_ in(-.3,.07)],'stone')
            for q,e in((-1 if x>-7 else 0,'x'),(1 if x<7 else 0,'x')):
                if q: m.beam((x+q*.10,3.25,z),(x+q*.98,4.18,z),.11,.15,'timber_grey',ch=.014,j=.01)
            m.beam((x,3.15,z-np.sign(z)*.10),(x,4.22,z-np.sign(z)*1.12),.12,.16,'timber_tar',ch=.014,j=.01)
        a=r.uniform(.22,.42);m.tube([(x,4.28,-6.25),(x+r.normal(0,.04),4.38+a*.6,-3.1),(x+r.normal(0,.05),4.40+a,0),(x+r.normal(0,.04),4.38+a*.6,3.1),(x,4.28,6.25)],[.15,.185,.20,.185,.15],8,'timber_tar',rough=.05,seed=int(x*3+50))      # 曲がった梁
        for z in(-1.95,1.95): m.beam((x,4.55+a*.75,z),(x+r.normal(0,.02),8.05,z),.19,.19,'timber_tar',ch=.018,j=.01);m.beam((x,5.0+a,z*1.0),(x,6.15,z*2.12),.11,.14,'timber_tar',ch=.012)
        m.beam((x,7.0,-2.1),(x,7.0+r.normal(0,.03),2.1),.14,.20,'timber_tar',ch=.014);m.beam((x,8.05,-2.35),(x,8.08,2.35),.14,.18,'timber_tar',ch=.014);m.beam((x,8.1,0),(x,9.52,0),.14,.14,'timber_tar',ch=.012)
    for z in(-5.5,5.5): m.beam((-7.75,4.20,z),(.2,4.17,z),.19,.24,'timber_grey',ch=.02,j=.012);m.beam((-.2,4.18,z+.01),(7.75,4.21,z),.18,.23,'timber_grey',ch=.02,j=.012)
    for z in(-1.95,1.95): m.beam((-7.6,7.16,z),(7.6,7.18,z),.16,.20,'timber_tar',ch=.016);m.beam((-4.9,8.12,z*1.05),(4.9,8.12,z*1.05),.13,.16,'timber_tar',ch=.014)
    m.beam((-4.9,9.55,0),(4.9,9.58,0),.15,.18,'timber_tar',ch=.014)
    E,T=(6.75,3.72),(1.72,7.44);d=norm(A(T)-A(E))
    ana={1:[(-4.4,2,1.7),(-4.0,3,.9),(3.4,1,.9)],-1:[(5.0,3,1.2)]}
    for s in(-1,1):
        x=-7.45
        while x<7.6: a=A(E)-d*.16;b=A(T);w=r.normal(0,.02);m.tube([(x+w,a[1]-.10,s*a[0]),(x,(a[1]+b[1])/2-.09,s*(a[0]+b[0])/2),(x-w,b[1]-.10,s*b[0])],[.050,.058,.046],6,'timber_tar',rough=.08,seed=int(x*11));x+=r.uniform(.80,1.0)
        for k in range(9): q=A(E)+(A(T)-A(E))*(k+.25)/9;m.tube([(-7.8,q[1]-.035+r.normal(0,.01),s*q[0]),(-2.5,q[1]-.03,s*q[0]),(2.6,q[1]-.04,s*q[0]),(7.8,q[1]-.03,s*q[0])],[.021,.024,.022,.02],5,'timber_tar',cap=False)
        kaya(m,-7.95,7.95,E,T,s,7,r,ana=ana[s]);kaya(m,-5.1,5.1,(2.42,8.02),(.02,9.86),s,3,r,verge=1)
        # 湯気の抜ける、棟の下の格子
        for x in np.arange(-4.7,4.8,.42): m.beam((x,7.30,s*1.86),(x+r.normal(0,.015),8.06,s*1.98),.07,.03,'timber_tar',ch=.006)
        tsurara(m,-7.6,7.6,E[1]-.02,s*(E[0]-.04),r,34)
        m.beam((-7.9,E[1]-.13,s*(E[0]-.10)),(7.9,E[1]-.12,s*(E[0]-.10)),.09,.11,'timber_grey',ch=.012,j=.01)
    # 棟：押さえの束と、割り竹の代わりの木、縄
    m.tube([(x,9.98+.03*math.sin(x*2),0) for x in np.linspace(-5.2,5.2,9)],[.13,.17,.18,.17,.18,.17,.18,.17,.13],8,'thatch',rough=.10,seed=8)
    for x in np.arange(-4.4,4.6,1.1): m.beam((x-.10,9.62,-.52),(x+.10,10.34,.12),.06,.05,'timber_grey',ch=.006);m.beam((x+.10,9.62,.52),(x-.10,10.34,-.12),.06,.05,'timber_grey',ch=.006)
    # 妻：上は開き、下は茨を編んだ囲い
    for e in(-1,1):
        x=e*7.35;zs=np.linspace(-4.6,4.6,12)
        for z in zs: h=float(np.interp(abs(z),[1.72,6.75],[7.2,3.55]));m.beam((x,4.35,z),(x+r.normal(0,.02),min(h-.05,5.9),z),.05,.04,'timber_tar')
        for y in np.arange(4.5,5.75,.16):
            q=[(x+e*.035*(1 if (i+int(y*6))%2 else -1),y+r.normal(0,.02),z) for i,z in enumerate(zs) if abs(z)<np.interp(y,[3.55,7.2],[6.6,1.72])];len(q)>2 and m.tube(q,r.uniform(.014,.024),4,'bark',cap=False)
    return m,dict(aod=1.6,rays=28)
def kago(m,x,y,z,R,h,r,shio=1):
    """塩を垂らす籠：先の細い編み籠。口まで塩"""
    with m.push(Tr(x,y,z),Ry(r.uniform(0,6)),Rx(r.normal(0,.04))):
        for k in range(12): t=(k+.5)/12;q=R*(.10+.90*t**.8);m.tube([(math.sin(a)*q*(1+.03*(i%2*2-1)*(k%2*2-1)),h*t,math.cos(a)*q*(1+.03*(i%2*2-1)*(k%2*2-1))) for i,a in enumerate(np.linspace(0,2*pi,17))],h/12*.56,4,'thatch',cap=False,flat=.6)
        m.lathe([(.01,.02),(R*.42,h*.30),(R*.80,h*.70),(R*.95,h*.98)],10,'timber_tar')
        if shio: mori(m,'salt',0,h*.96,0,R*.94,h*.40,r,rough=.05,p=1.7)
        for a in(0,2.09,4.19): m.tube(B.rope((math.sin(a)*R,h*.98,math.cos(a)*R),(0,h*1.95,0),0,3),.010,4,'thatch',cap=False)
@D('v_kama',(16,5,12),'平釜とかまど、煙の道、塩を垂らす籠、柴の山、三本釘の札板',[B.B(0,-.6,2.4,1.9,.84,-1),B.B(4.9,-.6,2.5,.6,1.3,-1),B.B(-5.2,-4.1,1.45,.95,1.14,-1),B.B(5.9,2.9,.55,1.6,.8,-1)],[B.P(0,-.6,2.4,1.9,1.10),B.P(-5.2,-4.1,1.45,.95,1.4)])
def _(m):
    r=rng(77)
    # かまど：荒石と土。前(+z)に焚き口二つ。側はわずかに下が広い
    def men_(a,b,n,holes=()):                            # 一面を、段ごとの石で積む
        a=A(a,float);b=A(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;ry=math.atan2(-d[1],d[0]);y=-.2;k=0
        while y<.90:
            h=r.uniform(.17,.27);h=.92-y if .92-y-h<.12 else h;u=-.02
            while u<L:
                l=min(r.uniform(.26,.60),L+.02-u);l=L+.02-u if L-u-l<.16 else l;c=u+l/2
                if not any(abs(c-p)<w and y+h*.5<t for p,w,t in holes): q=a+d*c;o=.05*(.9-y);m.box((q[0]+n[0]*o,y+h/2,q[1]+n[1]*o),(l/2-.010,h/2-.009,.20+r.uniform(-.02,.03)),'v_cut' if r.random()>.2 else 'stone',ry=ry+r.normal(0,.02),ch=.03,j=.02,seed=int(c*91+y*57+a[0]*7))
                u+=l
            y+=h;k+=1
    x0,x1,z0,z1=-2.28,2.28,-2.38,1.18;HO=((1.13,.36,.60),(3.43,.36,.60))
    men_((x0,z1),(x1,z1),(0,1),HO);men_((x1,z1),(x1,z0),(1,0));men_((x1,z0),(x0,z0),(0,-1));men_((x0,z0),(x0,z1),(-1,0))
    # 石の目を埋めた焼け土の芯。焚き口の奥は暗い洞
    m.box((0,.42,-1.05),(2.16,.44,1.16),'v_hai',ch=.03,j=.02)
    for a_,b_ in((x0,x0+1.13-.50),(x0+1.13+.50,x0+3.43-.50),(x0+3.43+.50,x1)): m.box(((a_+b_)/2,.42,.62),((b_-a_)/2-.05,.44,.53),'v_hai')
    for s in(-1,1): m.box((s*2.2,.40,-.6),(.05,.42,1.72),'v_hai')
    for p,w,t in HO:
        X=x0+p
        for s in(-1,1): m.box((X+s*(w+.075),.28,z1+.02),(.115,.31,.27),'v_cut',ch=.03,j=.02,seed=int(X*9+s+50))
        m.box((X,.70,z1+.05),(w+.24,.115,.27),'v_cut',ch=.03,j=.02,rz=r.normal(0,.02),seed=int(X*5+9));m.box((X,.79,z1-.28),(w+.1,.04,.3),'v_hai')
        for s in(-1,1): m.box((X+s*(w+.10),.3,z1-.42),(.10,.34,.36),'blackstone')
        m.box((X,.30,z1-.86),(w+.1,.34,.06),'blackstone')
        mori(m,'v_hai',X,.0,z1-.22,.40,.17,r,(1,1.3))
        mori(m,'v_hai',X+.05,-.012,z1+.66,.80,.115,r,(1,.8),n=18,rough=.16,p=1.1)
        for _ in range(5): a=r.normal(0,.35);q=A([X+r.normal(0,.14),.13+r.uniform(0,.11),z1-.30]);m.tube([q,q+A([math.sin(a)*.4,.02+r.uniform(-.03,.05),.55+r.uniform(0,.35)])],[.034,.026],6,'bark',rough=.12,seed=int(r.integers(999)))
    # 土の縁と、平釜：板を継いで鋲で留めた鉄。隅に塩の殻
    m.box((0,.955,-.6),(2.42,.055,1.92),'v_hai',ch=.035,j=.025);PXX,PZZ=2.08,1.58;c=-.6
    for s in(-1,1): m.beam((-PXX-.05,1.20,c+s*PZZ),(PXX+.05,1.20,c+s*PZZ),.05,.40,'v_kama_tetsu',ch=.012,j=.012);m.beam((s*PXX,1.20,c-PZZ),(s*PXX,1.20,c+PZZ),.05,.40,'v_kama_tetsu',ch=.012,j=.012);m.beam((-PXX-.11,1.41,c+s*(PZZ+.03)),(PXX+.11,1.41,c+s*(PZZ+.03)),.13,.035,'v_kama_tetsu',ch=.01,j=.008);m.beam((s*(PXX+.03),1.41,c-PZZ),(s*(PXX+.03),1.41,c+PZZ),.13,.035,'v_kama_tetsu',ch=.01,j=.008)
    for s in(-1,1):
        for x in(-1.38,-.69,0,.69,1.38): m.box((x,1.20,c+s*(PZZ+.030)),(.045,.20,.012),'v_kama_tetsu',ch=.006);[m.box((x+q*.028,y,c+s*(PZZ+.046)),(.011,.011,.008),'v_kama_tetsu') for q in(-1,1) for y in(1.08,1.20,1.32)]
        for z in(-.8,0,.8): m.box((s*(PXX+.030),1.20,c+z),(.012,.20,.045),'v_kama_tetsu',ch=.006)
    raw(m,'v_kansui',[(-PXX,1.27,c-PZZ),(PXX,1.27,c-PZZ),(PXX,1.27,c+PZZ),(-PXX,1.27,c+PZZ)],[(0,2,1),(0,3,2)],np.zeros((4,2)))
    f=B.vn2(9,1.);nx,nz=34,26;X=np.linspace(-PXX+.02,PXX-.02,nx+1);Z=np.linspace(c-PZZ+.02,c+PZZ-.02,nz+1);V=[];ix={};F=[]             # 塩の花：縁から張り出し、真ん中に薄い浮き島
    hf=lambda x,z:(lambda e,n:(.30-e)*1.0+n*.42+.34*math.exp(-(((x+.75)/.62)**2+((z-c-.35)/.42)**2))-.13)(min(PXX-abs(x),PZZ-abs(z-c)),float(f(A([x*1.7]),A([z*1.7]))[0]))
    G=A([[hf(x,z) for z in Z] for x in X])
    for i in range(nx):
        for j in range(nz):
            if G[i:i+2,j:j+2].max()>0:
                q=[]
                for a,b in((i,j),(i,j+1),(i+1,j+1),(i+1,j)):
                    if (a,b) not in ix: ix[a,b]=len(V);V.append((X[a],1.262+min(.085,max(-.01,G[a,b]*.16))+(.012*r.random() if G[a,b]>.05 else 0),Z[b]))
                    q.append(ix[a,b])
                F+=[(q[0],q[1],q[2]),(q[0],q[2],q[3])]
    m.add(V,F,'salt')
    for _ in range(34): e=r.integers(4);t=r.uniform(-1,1);x,z=((t*PXX,c+PZZ) if e==0 else (t*PXX,c-PZZ) if e==1 else (PXX,c+t*PZZ) if e==2 else (-PXX,c+t*PZZ));R=r.uniform(.04,.13);m.push(Tr(x,1.40,z));m.lathe([(R*1.3,-.05),(R,.03),(R*.5,R*.45),(.002,R*.6)],6,'salt',wob=.25,seed=int(t*999+e+2000));m.S.pop()
    # 梁から釜を吊る鉄の鉤
    for x in(-1.55,0,1.55):
        for s in(-1,1): z=c+s*1.22;m.tube([(x,4.62,z*.9+c*.1),(x+.01,3.0,z),(x,1.52,c+s*1.40),(x,1.38,c+s*1.50),(x,1.34,c+s*1.60),(x,1.42,c+s*1.66)],[.022,.020,.022,.024,.022,.012],6,'v_kama_tetsu',cap=False);m.tube([(x+math.sin(a)*.045,4.60+math.cos(a)*.07,z*.9+c*.1) for a in np.linspace(0,2*pi,8)],.014,5,'v_kama_tetsu',cap=False)
        m.beam((x,4.62,-2.6),(x,4.60,1.6),.13,.16,'timber_tar',ch=.014,j=.01)
    # 煙の道：山側の壁を抜けて、岩の煙出しへ登る
    for k in range(9):
        t=k/9;x=2.45+t*5.1;y=.50+t*.62;m.box((x+.27,y,-.6),(.285,.34+r.uniform(-.02,.03),.44+r.uniform(-.03,.04)),'v_hai' if k%3==1 else 'v_cut',rz=.12+r.normal(0,.02),ch=.035,j=.022,seed=k*7+3);k%2==0 and m.box((x+.27,y+.37,-.6),(.30,.045,.50),'stone',rz=.12,ch=.02,j=.02,seed=k*3)
    # 塩を垂らす籠：柱と石の壁の間に渡した棒から三つ。下の樋へ苦汁が落ちる
    m.beam((5.9,2.42,1.05),(5.92,2.40,4.9),.11,.13,'timber_grey',ch=.012,j=.01)
    for z in(1.2,4.72): m.tube([(5.9,-.3,z),(5.93,2.52,z)],[.075,.06],7,'timber_grey',rough=.06);shio_ne(m,5.9,z,.08,r,.2)
    for z,R,h in((1.85,.34,.78),(2.95,.36,.82),(4.05,.33,.74)): kago(m,5.9,2.36-h*1.95,z,R,h,r)
    for s in(-1,1): m.beam((5.9+s*.36,.56,1.35),(5.9+s*.36,.56,4.6),.06,.30,'timber_tar',ch=.01,j=.008)
    m.box((5.9,.44,2.97),(.34,.03,1.62),'timber_tar');raw(m,'v_kansui',[(5.56,.56,1.4),(6.24,.56,1.4),(6.24,.56,4.55),(5.56,.56,4.55)],[(0,2,1),(0,3,2)],np.zeros((4,2)));[m.box((5.9,.2,z),(.42,.22,.09),'timber_grey',ch=.012,j=.01) for z in(1.6,2.97,4.35)]
    for s in(-1,1): m.beam((5.9-.36,.56,2.97+s*1.64),(5.9+.36,.56,2.97+s*1.64),.06,.30,'timber_tar',ch=.01)
    # 柴の山：残りは僅か。奥の一列は使い切ってある
    for x in(-6.5,-3.9): m.tube([(x,-.2,-4.95),(x+r.normal(0,.04),1.75,-4.98)],[.05,.04],6,'timber_grey')
    for k,(x,y,z) in enumerate(((-5.9,.24,-3.55),(-4.6,.24,-3.6),(-5.8,.25,-4.1),(-4.5,.24,-4.15),(-5.9,.24,-4.65),(-4.55,.25,-4.62),(-5.3,.68,-3.8),(-5.15,.70,-4.42),(-4.2,.66,-4.4),(-6.1,.66,-4.35),(-5.1,1.12,-4.15))): mari(m,(x,y,z),(r.uniform(.62,.76),r.uniform(.21,.26),r.uniform(.24,.30)),r,('v_shiba','v_shiba','v_shiba_shio')[r.integers(3)],ry=r.normal(0,.12)+(pi/2 if k in(1,) else 0),rz=r.normal(0,.05))
    mari(m,(-2.95,.24,2.05),(.66,.22,.26),r,'v_shiba',ry=.7,rz=.05)
    # 三本釘の札板：庭の側の柱に。札は一枚だけ残る
    with m.push(Tr(-2.4-.205,1.62,5.5),Ry(-pi/2)):
        m.box((0,0,0),(.34,.115,.018),'timber_grey',ch=.006,j=.004);[m.tube([(x,.045,.0),(x+.004,.050,.075)],[.007,.009],5,'iron') for x in(-.22,0,.22)]
        m.box((.222,-.085,.052),(.052,.085,.009),'timber_red',rz=.06,ch=.004);m.tube([(.222,.055,.055),(.205,.01,.056),(.222,-.01,.058),(.238,.01,.056),(.224,.055,.055)],.004,4,'thatch',cap=False)
        [m.tube([(x+math.sin(a)*.012,-.02-.10*k_,.022),(x+math.sin(a)*.016,-.05-.10*k_,.021)],.0015,3,'bone') for x,a,k_ in()]
    return m,dict(aod=1.1,rays=28)
if __name__=='__main__':
    I.HERE=H;I.meta()
    for n in ARG or I.PART: I.bake(n)
