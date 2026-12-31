#!/usr/bin/env python3
"""場面の部品を作り直す（docs/81）。kata.py [名前…]：形を作って w/（CHOSO_KIT）へ。名前が無ければ全部"""
import sys,os; from nuno import *; from bake_kit import D,K,C,B,Tr,Rx,Ry,Rz,Sc,rope,pole,pot,mound,knot,circ
N={}; k.moto_boil=k.m_boil_oven; D('koshikake',(.4,.3,.4),'bark','丸太の腰掛けと藁の円座'); XK={'koshikake':dict(col=[],plat=[],size=[.4,.3,.4],r=.36,cl=.15)}
def KN(n,f=None):
    def w(g): N[n]=1; setattr(k,'m_'+n,g); return g
    return w(f) if f else w
@KN('monohoshi')
def _(m):
    for s in(-1,1): m.tube([(s*1.93,-.3,0),(s*1.90,.9,.01),(s*1.88,2.0,0)],[.040,.034,.026],7,'bark',rough=.08,seed=s+12); m.tube([(s*1.88,1.80,0),(s*1.95,1.93,.10)],.014,5,'bark'); m.tube([(s*1.88,1.80,0),(s*1.80,1.93,-.09)],.014,5,'bark'); m.tube([(s*1.90+.030*math.cos(a),1.79+.012*(i//6),.030*math.sin(a)) for i,a in enumerate(np.arange(13)*pi/3)],.007,4,'thatch')
    m.tube([(-2.05,1.875,0),(-.7,1.85,0),(.7,1.845,0),(2.04,1.88,0)],[.021,.019,.018,.015],7,'bark',rough=.05); W=(.10,0,.42)
    fuku(m,'kosode',-1.12,1.868,0,1.,'linen','dyed',3,430,W); fuku(m,'tenugui',-.26,1.862,0,1.,'linen','dyed',4,120,W); fuku(m,'momohiki',.22,1.84,.02,1.,'dyed','burlap',5,240,W,ts='linen'); fuku(m,'happi',1.00,1.862,0,.86,'burlap','dyed',6,330,W,ts='linen'); fuku(m,'sodenashi',1.66,1.84,.02,.92,'linen','dyed',7,110,W,hang=(-.12,)); return m,dict(aod=.4,ang=62,tone=yogore(3,.55,1.0))
def tsuna_(m,W): m.tube(rope((-1.12,1.60,0),(1.12,1.60,0),.08,11),.007,5,'thatch'); [m.tube([(s*1.10+.040*math.cos(a),1.585+.006*i,.040*math.sin(a)) for i,a in enumerate(np.arange(13)*pi/3)],.007,4,'thatch') for s in(-1,1)]
@KN('clothes_line')
def _(m):
    for s in(-1,1): m.tube([(s*1.12,-.3,0),(s*1.115,.8,.02),(s*1.10,1.66,.02)],[.040,.034,.028],8,'greywood',rough=.08,seed=s+20)
    tsuna_(m,0); W=(-.12,0,.40); fuku(m,'happi',-.50,1.565,0,1.0,'dyed','linen',11,400,W,ts='burlap'); fuku(m,'tenugui',.27,1.535,0,.86,'linen','dyed',12,110,W); fuku(m,'momohiki',.74,1.55,.01,.90,'linen','burlap',13,230,W,ts='dyed'); return m,dict(aod=.4,ang=62,tone=yogore(5,.55,.9))
@KN('clothesline')
def _(m):
    for s in(-1,1): m.tube([(s*1.14,-.3,0),(s*1.13,.8,.02),(s*1.12,1.66,.02)],[.036,.031,.027],8,'greywood',rough=.08,seed=s+22)
    tsuna_(m,0); W=(.12,0,.42); fuku(m,'kosode',-.42,1.555,0,.88,'burlap','dyed',21,390,W,ts='linen'); fuku(m,'sodenashi',.36,1.53,0,1.0,'dyed','linen',22,110,W); fuku(m,'tenugui',.80,1.56,0,.70,'linen','dyed',23,100,W); return m,dict(aod=.4,ang=62,tone=yogore(7,.55,.9))
@KN('stall_a')
def _(m):
    r=rng(11); [pole(m,(x,-.25,z),(x*.99,2.5 if z<0 else 2.15,z),.05,.042,seed=int(x*3+z*5)+9) for x in(-1.4,1.4) for z in(-.85,.85)]; [m.tube([(-1.55,y,z),(0,y-.04,z),(1.55,y,z)],.034,7,'greywood',rough=.06) for y,z in((2.48,-.85),(2.13,.85))]
    # 日除け：奥と手前の横木に渡し、余りをたるませる。手前は垂れになって短冊に裂ける。左の隅は結びが解けて落ちる
    Wd,Hd=3.02,2.62; n,q=66,46; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); f=vn2(4,4.); cut=np.floor((X_+Wd/2)/Wd*7); lim=2.02+.20+.07*np.abs(np.sin((X_+Wd/2)/Wd*3*pi)); gap=np.zeros(X_.shape,bool)
    keep=(Y_<lim+.05*f(X_*2,Y_*0))&~(gap&(Y_>2.02))
    L_=math.hypot(1.70,.35); y=R[...,1]; t=np.clip(y/1.96,0,1); P0=np.stack([R[...,0]*.965,2.515-.35*t-np.maximum(0,y-1.96),-.85+1.70*t+.045*(y>1.96)],-1); u=R[:,0,0]; pin=np.zeros(R.shape[:2],bool); j=int(round(1.96/Hd*q)); pin[:,0]=True; P0[:,0,1]+=.004-.03*np.abs(np.sin(u*9)); tie=[np.argmin(abs(u-v)) for v in(-1.45,-1.02,-.55,-.08,.40,.88,1.42)]; pin[tie,j]=True
    def hit(P,w):   # 手前の横木に乗る
        d=P[:,1:]-A([2.125,.85]); l=np.hypot(d[:,0],d[:,1]); c=(l<.045)&(w>0); P[c,1:]=A([2.125,.85])+d[c]/np.maximum(l[c],1e-6)[:,None]*.045
    X=tarasu(R,P0,keep,pin,(.06,0,.14),9,260,16,.08,hit); st=lambda i,j: 'linen' if abs(X_[i,j]-.42)<.36 else 'burlap'
    X=narasu(X,keep,2,4); nuu(m,X,keep,610,'burlap',.008,.004,st); [m.tube([X[i,j]+A([0,.0,.0])+A([0,.05*math.cos(a),.05*math.sin(a)]) for a in np.arange(7)/6*2*pi],.006,4,'thatch') for i in tie]
    [m.box((r.uniform(-.02,.02),.80,.10+.17*i),(1.32,.018,.082),'greywood',ch=.005,j=.004) for i in range(4)]; [m.beam((x,0,z),(x,.79,z),.06,.06,'greywood') for x in(-1.2,1.2) for z in(.08,.62)]
    # 台の前掛け：台の縁に留め、襞を寄せて垂らす。右の裾は捲れている
    Wd,Hd=3.3,.70; n,q=72,16; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); keep=(Y_<Hd-.04+.06*f(X_*2,Y_*0+5))&~((X_>1.05)&(Y_>.30+(X_-1.05)*.2)); P0=np.stack([R[...,0]*.765,.775-R[...,1],.70+.02*np.sin(R[...,0]*17)+0*R[...,1]],-1); pin=np.zeros(R.shape[:2],bool); pin[:,0]=True
    X=tarasu(R,P0,keep,pin,(0,0,.10),5,160,12,.06); X=narasu(X,keep,2,6); nuu(m,X,keep,310,'dyed',.007,.004,lambda i,j: 'dyed' if Y_[i,j]>.10 else 'linen')
    m.push(Tr(.55,.82,.35)); m.lathe([(.07,0),(.075,.015),(.018,.03),(.013,.33),(0,.34)],8,'bronze'); m.beam((-.20,.33,0),(.20,.30,0),.012,.014,'bronze')
    for s,y in((-1,.16),(1,.13)): m.push(Tr(s*.20,y,0)); m.lathe([(0,0),(.05,.006),(.066,.022)],10,'bronze'); m.lathe([(.066,.022),(.05,.010),(0,.004)],10,'bronze'); [m.tube([(.06*math.cos(a),.022,.06*math.sin(a)),(0,.17,0)],.002,3,'iron') for a in(0,2.1,4.2)]; m.S.pop()
    m.S.pop()
    for x in(-.9,-.6,-.3): m.push(Tr(x,.82,.34)); pot(m,[(0,0),(.05,0),(.10,.04),(.115,.08)],11,'clay',.008); m.push(Tr(0,.045,0)); mound(m,.10,.10,.07,'salt',int(x*9)+20,9,3); m.S.pop(); m.S.pop()
    for i,x in enumerate((-1.12,-.86,-.60,.86,1.10)):   # 奥の横木に吊るす開き
        y=1.44-.05*(i%2); m.tube([(x,2.40,-.70),(x,y+.20,-.70)],.005,3,'thatch',cap=False); m.push(Tr(x,y,-.70),Ry(pi/2+.3*(i-2)),Rz(pi/2)); k.fishd(m,.40,i+2,True,'bone'); m.S.pop()
    for i,(x,z,h_) in enumerate(((.98,.30,.20),(1.16,.42,.15),(.86,.50,.13))): m.push(Tr(x,.82,z)); m.lathe([(.0,.0),(h_*.42,.0),(h_*.36,h_*.55),(h_*.16,h_*.92),(0,h_)],10,'salt',wob=.06,seed=i); m.S.pop()
    m.push(Tr(.02,.82,.20)); pot(m,[(0,0),(.075,0),(.125,.08),(.115,.17),(.07,.215),(.085,.24)],14,'clay_dark',.010); m.lathe([(.098,.205),(.090,.250),(0,.262)],12,'linen'); m.S.pop()
    return m,dict(aod=.6,ang=55,tone=yogore(9,.5))
@KN('loom_warp')
def _(m):
    r=rng(5); m.gs=.9
    for x in(-.66,.66): m.beam((x,-.03,.20),(x*.98,1.62,-.10),.065,.075,'plank',ch=.007); m.beam((x,-.03,-.28),(x,1.15,-.02),.05,.05,'plank')
    m.beam((-.66,.55,.10),(.66,.55,.10),.05,.05,'plank'); m.tube([(-.78,1.565,-.09),(.78,1.565,-.09)],.034,9,'plank'); m.tube([(-.50,1.565,-.09),(.50,1.565,-.09)],[.062,.058],14,'linen',rough=.05); [m.tube([(-.50+s,1.565,-.09),(-.49+s,1.565,-.09)],[.064,.064],14,'dyed') for s in(.10,.86)]
    # 織りかけ：上の巻き棒から垂れ、縞が入り、下の縁は織りむら。経糸はそのまま錘まで
    Wd,Hd=1.0,.62; n,q=12,16; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); f=vn2(8,6.); keep=Y_<Hd-.06+.07*f(X_*1.3,Y_*0); lay=lambda x,y: np.stack([x,y,-.055+.17*(1.5-y)/1.3],-1); P0=lay(R[...,0]*.93,1.54-R[...,1]*.985); pin=np.zeros(R.shape[:2],bool); pin[:,0]=True; pin[::6,-1]=True
    X=tarasu(R,P0,keep,pin,(0,0,.20),3,160,12,.05); col=lambda i,j: 'dyed' if (j in(3,4,6,11,12,14)) else 'leather' if j in(8,9) else 'linen'; 
    for a in range(n+1): X[a,:,2]+=.004*math.sin(a*2.1)
    X=narasu(X,keep,1,3); nuu(m,X,keep,560,'linen',.007,.002,col)
    for i in range(20): x=-.45+.9*i/19; b=r.random()<.16; m.tube([lay(x,1.02),lay(x+(.05 if b else 0),.62 if b else .26)],.0028,3,'thatch',cap=False)
    m.tube([lay(-.60,.86)+A([0,0,.012]),lay(.60,.845)+A([0,0,.012])],.011,6,'plank')
    for i in range(7): x=-.39+.13*i; m.push(Tr(*lay(x,.19)),Rx(pi/2)); m.lathe([(.013,-.016),(.05,-.018),(.055,0),(.05,.018),(.013,.016),(.013,-.016)],7,'clay'); m.S.pop()
    return m,dict(aod=.4,ang=55,tone=yogore(4,.6))
@KN('boat_half')
def _(m):
    # 舳先側が残った小舟。折れた艫は地面に埋まり、舳先が少し上がって左へ傾く。中の腰掛け・肋・抜けた外板が見える
    f=k.hullf(4.3,.74,.56,.30,.14,2.5,.45); r=rng(3); m.push(Tr(-.05,-.17,-.55),Ry(.06),Rz(.16),Rx(-.045)); nz=vn2(12,7.); us0=.23
    def kp(s): return lambda u,v: u>us0+.04 and not(s>0 and .46<u<.60 and .40<v<.62) and not(s<0 and .33<u<.44 and .18<v<.42)
    for s in(-1,1):
        k.strakes(m,f,15,5,s,.030,.020,kp(s),'greywood' if s<0 else 'tarwood'); m.tube([f(u,1.02,s,.012)+A([0,.015,0]) for u in np.linspace(.27,.985,9)],.030,6,'greywood')
        for u in(.34,.44,.54,.64,.74,.84): m.tube([f(u,v,s,-.035) for v in(.02,.25,.55,.98)],.020,5,'plank')
    m.tube([(0,-.02,z) for z in np.linspace(-1.35,1.75,5)],.042,6,'tarwood'); m.tube([f(.985,v,1)*A([0,1,1])+A([0,0,.02]) for v in(0,.4,.8,1.05,1.26)],[.05,.058,.06,.058,.045],8,'tarwood')
    for u in(.50,.72): y=f(u,.74,1); m.box((0,y[1],y[2]),(y[0]*.96,.016,.10),'greywood',j=.006,rz=.0 if u>.6 else .05)
    # 艫：横に渡した板で閉じる（二枚に割れた尖りに見えていた）。櫂は腰掛けの上に渡す
    q=f(us0+.035,1.02,1); [m.box((0,q[1]*(.12+.25*i_),q[2]),(f(us0+.035,.12+.25*i_,1)[0]*.985+.012,q[1]*.128,.016),'greywood',j=.004) for i_ in range(4)]; m.box((0,q[1]+.012,q[2]),(q[0]+.03,.018,.030),'greywood',j=.004)
    for e_,(x0,x1) in enumerate(((-.16,.10),(.14,-.12))): a_=A([x0,q[1]+.05,q[2]-.35]); b_=A([x1,q[1]+.07+.02*e_,1.05]); m.tube([a_,a_*.5+b_*.5,b_],[.020,.021,.019],7,'plank'); c_=a_+(a_-b_)/np.linalg.norm(a_-b_)*.02; m.tube([c_,c_+(a_-b_)*.10,c_+(a_-b_)*.24,c_+(a_-b_)*.27],[.022,.070,.074,.045],6,'plank',flat=.18,up=(1,0,0))
    for a,b in((.12,.35),(-.14,.3),(.0,.42)): m.box((a,.045,-.25+b*.6),(.055,.010,.62),'greywood',j=.006)
    p=f(.985,1.1,1)*A([0,1,1]); m.tube([p+A([.05*math.cos(a),.0,.05*math.sin(a)+.02]) for a in np.arange(9)/8*2*pi],.012,5,'thatch'); m.tube([p+A([.03,-.03,.06]),p+A([.06,-.35,.10]),p+A([.12,-.62,.10])],.012,5,'thatch'); m.S.pop()
    for x,z,a,L_ in((.72,-1.2,.5,.42),(-.62,-1.42,2.2,.5),(.95,.35,1.2,.36)): m.push(Tr(x,.012,z),Ry(a),Rx(.03)); m.box((0,0,0),(.05,.010,L_),'greywood',j=.008,ch=.003); m.S.pop()
    return m,dict(aod=.6)
@KN('reed_boat')
def _(m):
    # 葦舟：三本の束を並べて縛り、舳先と艫だけを反らせる。下に丸太のころを二本かませる
    r=rng(9); L_=1.95; y=lambda t: .30+.62*max(0,abs(t)-.42)**1.75*2.1+.0*t; w=lambda t: (1-abs(t)**3.2)
    for x0,yy,R in((-.255,.05,.175),(.255,.05,.175),(0,-.045,.185),(-.33,.21,.095),(.33,.21,.095)):
        P=[(x0*(.14+.86*w(t)),y(t)+yy*(.3+.7*w(t)),t*L_) for t in np.linspace(-1,1,17)]; m.tube(P,[R*(.30+.70*w(t)**.8)*(1+.02*math.sin(i*2.1)) for i,t in enumerate(np.linspace(-1,1,17))],8,"thatch",rough=.05,seed=int(x0*20)+30)
        for i in range(7 if R>.1 else 4):   # 茎の筋
            a=2.399*i+.5; m.tube([(x0*(.14+.86*w(t))+math.cos(a)*R*(.31+.70*w(t)**.8),y(t)+yy*(.3+.7*w(t))+math.sin(a)*R*(.31+.70*w(t)**.8),t*L_) for t in np.linspace(-.97,.97,9)],.0085,3,'thatch' if i%4 else 'bark',cap=False)
    for t in(-.86,-.64,-.42,-.20,.02,.24,.46,.68,.88):   # 縛り縄は舟をひと巻きする
        k_=(.30+.70*w(t)**.8)*(1 if abs(t)<.6 else .86); ax=(.255*(.14+.86*w(t))+.185*k_+.015); cy=y(t)+.05; m.tube([(math.cos(a)*ax,cy+math.sin(a)*(.235*k_+.03)+(.10*k_*abs(math.cos(a))**2),t*L_+.01*math.sin(a*3)) for a in np.arange(12)/12*2*pi],.015,4,"burlap",closed=True)
    for s in(-1,1): e=(0,y(s*.98)+.02,s*L_*.98); m.tube([e,(0,e[1]+.13,s*L_*1.05),(.02,e[1]+.20,s*L_*1.04)],[.05,.035,.012],7,'thatch',rough=.1)
    for z in(-.62,.66): m.tube([(-.80,.055,z),(.80,.06,z+.05)],[.085,.078],9,'timber',rough=.05,seed=int(z*9)+7)
    return m,dict(aod=.45,ang=60)
@KN('sack_stack')
def _(m):
    # 塩の袋を五つ、互い違いに積む。両端は耳に絞って縛り、真ん中に縫い目が走る。重みで下がつぶれる
    for i,(x,y,z,a,h) in enumerate(((-.42,0,.02,.06,.27),(.42,0,-.02,-.09,.27),(-.24,.235,.02,.14,.28),(.28,.235,-.02,-.12,.28),(.03,.475,.0,.32,.29))):
        r=rng(i+3); f=vn2(i+4,3.); m.push(Tr(x,y,z),Ry(a)); T=(-1.,-.93,-.86,-.80,-.66,-.40,-.10,.22,.50,.70,.81,.87,.94,1.); W_=(.17,.15,.055,.24,.70,.95,1.02,1.,.93,.68,.24,.055,.15,.18); n=18; V=[]
        for t,w in zip(T,W_):
            for j in range(n):
                c=2*pi*j/n; mu=1 if abs(t)<.78 else .5; e=1+.05*float(f(t*3,c))*mu+(.07*math.sin(c*7+i) if .55<abs(t)<.9 else 0); yy=math.sin(c); V.append((t*.43,h*(.50 if abs(t)<.75 else .56)+(yy*h*.52*w*e if yy>0 else max(yy*1.25,-.94)*h*.52*w*e),math.cos(c)*.29*w*e*(1.10 if yy<0 else 1)))
        F=[g for a_ in range(len(T)-1) for j in range(n) for g in((a_*n+j,a_*n+(j+1)%n,(a_+1)*n+(j+1)%n),(a_*n+j,(a_+1)*n+(j+1)%n,(a_+1)*n+j))]+[(0,j+1,j) for j in range(1,n-1)]+[((len(T)-1)*n,(len(T)-1)*n+j,(len(T)-1)*n+j+1) for j in range(1,n-1)]; V=A(V); F=A(F)
        F=F if np.einsum('ij,ij',V[F[:,0]]-V.mean(0),np.cross(V[F[:,1]]-V.mean(0),V[F[:,2]]-V.mean(0)))>0 else F[:,::-1]; m.add(V,F,'burlap')
        for s in(-1,1): [m.tube([(s*(.372+.008*l),h*.56+.026*math.sin(c),.026*math.cos(c)) for c in np.arange(8)/8*2*pi],.0085,4,'thatch',closed=True) for l in(0,1)]
        P9=[(t*.43,h*.5+h*.52*w+.004,.05*math.sin(i)) for t,w in zip(T[3:11],W_[3:11])]; m.tube(P9,.007,4,'thatch'); [m.tube([(p[0],p[1]+.004,p[2]-.022),(p[0]+.012,p[1]+.004,p[2]+.022)],.0045,3,'thatch',cap=False) for p in P9[1:-1]]; m.S.pop()
    return m,dict(aod=.4,ang=72,tone=yogore(31,.6,.12,('burlap',)))
@KN('lantern_post_b')
def _(m):
    # 灯り柱：腕木の先の鉤に、籠の灯籠が下がる。灯の位置（-.42, 2.27, 0）は本体の値に合わせる
    r=rng(7); m.tube([(.34,-.45,0),(.38,.9,.01),(.36,2.0,.0),(.42,3.06,.02)],[.085,.075,.068,.055],10,'bark',rough=.08,seed=3); m.tube([(.42,3.05,.02),(.43,3.12,.02)],[.056,.030],9,'timber')
    m.tube([(.52,2.86,.02),(.05,2.90,.0),(-.52,2.86,.0)],[.040,.036,.028],8,'timber',rough=.05,seed=5); m.tube([(.37,2.36,.0),(.12,2.66,.0),(-.02,2.87,.0)],[.026,.024,.022],7,'timber'); [m.tube([(.40+.075*math.cos(a),2.83+.012*i,.075*math.sin(a)) for i,a in enumerate(np.arange(16)*pi/3.2)],.011,4,'thatch') for _ in(0,)]
    m.tube([(-.42,2.90,.0),(-.42,2.80,.0),(-.42,2.72,.0)],.008,5,'iron'); m.tube([(-.42+.035*math.sin(a),2.70+.035*math.cos(a),0) for a in np.arange(9)/9*2*pi],.007,4,'iron',closed=True); [m.tube([(-.42+.045*math.cos(a),2.875+.045*math.sin(a),.0) for a in np.arange(9)/9*2*pi],.009,4,'thatch',closed=True)]
    m.push(Tr(-.42,0,0)); m.lathe([(.0,2.50),(.150,2.48),(.165,2.485),(.155,2.505),(.05,2.60),(.028,2.655),(.0,2.665)],8,'iron'); m.lathe([(.0,2.085),(.13,2.085),(.14,2.105),(.13,2.125),(.0,2.125)],8,'iron')
    for i in range(8): a=2*pi*(i+.5)/8; m.tube([(.118*math.cos(a),2.12,.118*math.sin(a)),(.128*math.cos(a),2.49,.128*math.sin(a))],.0085 if i%2 else .006,4,'iron')
    m.tube([(.124*math.cos(a),2.30,.124*math.sin(a)) for a in np.arange(16)/16*2*pi],.006,4,'iron',closed=True); m.lathe([(0,2.12),(.045,2.12),(.043,2.20),(.02,2.205),(0,2.20)],9,'wax'); m.S.pop()
    for i in range(7): a=.4+i*.9; m.push(Tr(.35+.20*math.cos(a),-.03,.20*math.sin(a)),Ry(i*1.7)); w=r.uniform(.08,.13); k.pebble_(m,w,w*.6,w*.9,r,'stone',10); m.S.pop()
    return m,dict(aod=.4,ang=50)
@KN('bell_tree')
def _(m):
    # 二股の幹に渡した綱へ、人の頭より大きな鐘。幹は節と折れ枝があり、先は裂けて尖る
    r=rng(5); bz=k.bez; m.tube(bz([(0,-.3,0),(.07,.5,.03),(-.06,.9,-.02),(0,1.15,0)],8),[.34,.27,.22,.20,.19,.185,.19,.21],12,'bark',rough=.16,seed=2)
    for s in(-1,1):
        P9=bz([(s*.03,1.02,0),(s*.36,1.42,.07),(s*.66,1.95,-.04),(s*.60,2.75,-.12)],9); m.tube(P9,np.linspace(.16,.05,9),10,'bark',rough=.16,seed=s+3); e=A(P9[-1]); [m.tube([e+A([0,-.06,0]),e+A([.05*math.cos(q),.10,.05*math.sin(q)]),e+A([.10*math.cos(q),.24+.05*q,.09*math.sin(q)])],[.036,.024,.003],4,'timber' if q<2 else 'bark') for q in(.4,2.5,4.4)]
        for j_,(h_,a,l) in enumerate(((3,.5,.34),(5,2.2,.46),(6,-1.0,.40))): p=A(P9[h_]); d=A([s*math.cos(a)*.6,.55,math.sin(a)]); m.tube([p,p+d*l*.5+A([0,.02,0]),p+d*l+A([0,.10,0])],[.045,.026,.006],5,'bark',rough=.12,seed=j_+9); m.tube([p+d*l*.55,p+d*l*.7+A([.12*s,.12,.05])],[.014,.003],3,'bark',cap=False)
    for i in range(6): a=.3+i*1.05; m.tube([(math.sin(a)*.22,.10,math.cos(a)*.22),(math.sin(a)*.48,.02,math.cos(a)*.48),(math.sin(a+.25)*.92,-.12,math.cos(a+.25)*.92)],[.11,.075,.02],7,'bark',rough=.14,seed=i)
    for i,(y,a) in enumerate(((.42,.6),(.78,2.8),(.98,5.0))): m.push(Tr(.22*math.cos(a),y,.22*math.sin(a)),Ry(-a),Rz(-pi/2)); m.lathe([(.075,-.02),(.062,.03),(.03,.045),(0,.02)],8,'bark',wob=.1); m.S.pop()
    m.tube([(-.58,2.02,-.03),(-.2,1.93,.0),(.2,1.93,.0),(.58,2.04,-.03)],.024,7,'thatch'); [m.tube([(s*.60+math.cos(a)*.105,2.02+.02*l,-.03+math.sin(a)*.105) for a in np.arange(9)/9*2*pi],.022,5,'thatch',closed=True) for s in(-1,1) for l in(0,1)]
    m.push(Tr(0,1.29,.0),Rz(.05)); m.lathe([(.285,0),(.292,.022),(.262,.075),(.215,.21),(.192,.36),(.150,.455),(.07,.500),(0,.505)],22,'bronze'); m.lathe([(0,.45),(.14,.36),(.19,.16),(.285,0)],22,'bronze'); [m.lathe([(R_,y),(R_+.010,y+.008),(R_,y+.018)],22,'bronze') for R_,y in((.246,.105),(.200,.30))]; m.tube([(.045*math.cos(a),.545+.05*math.sin(a),0) for a in np.arange(9)/9*2*pi],.016,5,'iron',closed=True); [m.tube([(x,.66,0),(x*.6,.56,.0)],.013,4,'thatch') for x in(-.04,.04)]; m.tube([(0,.40,0),(.01,.02,.0)],.013,6,'iron'); m.lathe([(0,-.075),(.045,-.045),(.048,-.01),(.0,.03)],9,'iron'); m.tube([(0,-.07,0),(.02,-.25,.02),(.0,-.40,.03)],[.010,.010,.007],4,'thatch'); m.S.pop(); return m,dict(aod=.5,ang=58)
@KN('crane_frame')
def _(m):
    # 釣り秤：石の籠の側が下がり、空の板の側が上がる
    r=rng(3); [m.beam((s*.42,-.3,z),(0,2.55,0),.10,.10,'plank',ch=.01) for s in(-1,1) for z in(-.45,.45)]; m.push(Tr(0,2.50,0),Rz(-.18)); m.tube([(-1.35,0,0),(0,.02,0),(1.35,0,0)],[.045,.065,.045],9,'plank',rough=.04); m.S.pop(); m.tube([(0,2.72,0),(0,2.45,0)],.03,7,'iron'); k.lashing(m,(0,2.5,0),2,.085,.12,4,.014)
    # 上がった側：二本の綱で下げた空の板は、横から処刑台に見えた。三本で下げた木の皿に、量りかけの穀の袋を載せる
    x,y=-1.32,2.74; [m.tube([(x,y,0),(x+math.cos(a)*.31,y-1.05,math.sin(a)*.31)],.011,5,'thatch') for a in(.5,2.6,4.7)]; m.push(Tr(x,y-1.10,0)); m.lathe([(0,-.02),(.22,-.02),(.34,.05),(.33,.07),(0,.01)],9,'plank'); [(m.push(Tr(a,.0,b),Ry(a*9),Sc(1.,.80,.9)),m.lathe([(0,0),(R*.8,.01),(R,.16),(R*.35,.38),(0,.43)],7,'burlap',wob=.05,seed=int(b*50)+9),m.S.pop()) for a,b,R in((-.07,.08,.17),(.12,-.07,.14))]; m.S.pop()
    x,y=1.32,2.26; [m.tube([(x,y,0),(x+math.cos(a)*.29,y-1.02,math.sin(a)*.29)],.011,5,'thatch') for a in(.5,2.6,4.7)]; m.push(Tr(x,y-1.40,0)); m.lathe([(0,0),(.22,.0),(.29,.18),(.31,.40)],12,'thatch',wob=.02); m.lathe([(.30,.40),(0,.12)],12,'thatch',wob=.02); [m.tube([((.235+.03*l)*math.cos(a),.09+.13*l,(.235+.03*l)*math.sin(a)) for a in np.arange(12)/12*2*pi],.012,4,'thatch',closed=True) for l in(0,1,2)]
    for i in range(8): a=i*2.4; R_=.17 if i<6 else .05; m.push(Tr(math.cos(a)*R_,.24+.10*(i%3),math.sin(a)*R_),Ry(i)); w=r.uniform(.09,.13); k.pebble_(m,w,w*.8,w*.9,r,'stone',12); m.S.pop()
    m.S.pop(); return m,dict(aod=.5)
@KN('crate_open')
def _(m):
    # 空箱：蓋は脇の地面へ外してある。中に藁
    r=rng(2); m.gs=.9
    with m.push(Tr(-.2,0,-.1),Ry(.12)): k.kiko(m,.92,.54,.68,r,lid='off'); k.straw(m,(0,.12,0),.38,.27,60,r,.26,.14)
    with m.push(Tr(.62,.045,.36),Ry(.55),Rx(-.03)): k.lidp(m,.92,.68,r,0)
    k.straw(m,(-.1,.01,.5),.42,.22,30,r); return m,dict(aod=.45)
@KN('salt_rakes')
def _(m):
    # 熊手掛け：低い柵に、歯を上にした塩かきを三本立て掛ける
    [m.tube([(s*.62,-.3,0),(s*.61,1.12,.0)],[.038,.030],8,'greywood',rough=.07,seed=s+5) for s in(-1,1)]; [m.tube([(-.70,y,.0),(.70,y+.02,.0)],.024,7,'greywood',rough=.05) for y in(.98,.45)]; [m.tube([(s*.62+.05*math.cos(a),.97+.006*i,.05*math.sin(a)) for i,a in enumerate(np.arange(13)*pi/3)],.009,4,'thatch') for s in(-1,1)]
    for i,(x,l,t,wd) in enumerate(((-.36,1.72,.05,.26),(.02,1.60,-.04,.22),(.38,1.80,.03,.30))):
        a=A([x-t,.0,.42]); b=A([x+t,l,-.12]); m.tube([a,(a+b)/2,b],[.019,.018,.017],7,'plank'); m.push(Tr(*b),Rx(-.30)); m.beam((-wd,0,0),(wd,0,0),.050,.040,'plank',ch=.006); [m.tube([(-wd+.03+(2*wd-.06)*j/6,.0,.0),(-wd+.03+(2*wd-.06)*j/6,.05,.07),(-wd+.03+(2*wd-.06)*j/6,.03,.15)],[.011,.010,.004],4,'plank') for j in range(7)]; m.S.pop()
    return m,dict(aod=.35,ang=50)
@KN('scythe_hooks')
def _(m):
    # 縄の輪は掛けない（首の輪に見えうる）。その釘は空けておく
    # 道具掛け：前は掛け板だけで宙に浮いていた。二本の柱と控えで地面に立てる
    m.gs=1.1; [m.tube([(s*.43,-.35,-.05),(s*.425,.7,-.045),(s*.42,1.62,-.05)],[.036,.032,.027],8,'greywood',rough=.08,seed=s+4) for s in(-1,1)]; [m.tube([(s*.42,1.05,-.06),(s*.40,-.12,-.42)],.018,6,'greywood',rough=.08) for s in(-1,1)]; m.beam((-.44,.42,-.045),(.44,.45,-.045),.035,.030,'greywood'); [m.tube([(s*.425+.048*math.cos(a),1.43+.004*i,-.035+.050*math.sin(a)) for i,a in enumerate(np.arange(13)*pi/3)],.008,4,'thatch') for s in(-1,1)]
    m.box((0,1.45,-.005),(.50,.050,.014),'plank',ch=.004); X=(-.33,-.13,.06,.24,.40); [m.tube([(x,1.46,.0),(x,1.47,.07),(x,1.49,.08)],.007,4,'iron') for x in X]
    m.tube([(X[0],1.48,.055),(X[0],.95,.05)],[.014,.016],7,'plank'); m.tube([(X[0],.96,.05),(X[0],.86,.06),(X[0]+.06,.78,.07),(X[0]+.13,.82,.08),(X[0]+.12,.88,.08)],[.010,.009,.008,.006,.002],6,'iron')
    m.tube([(X[1],1.48,.055),(X[1],1.33,.05)],.014,7,'plank'); m.tube([(X[1],1.33,.05),(X[1]-.01,1.24,.05),(X[1]+.07,1.12,.05),(X[1]+.18,1.10,.05),(X[1]+.25,1.17,.05)],[.010,.020,.024,.018,.003],5,'iron',flat=.2,up=(0,0,1)); m.push(Tr(X[4],1.48,.06)); m.tube([(0,0,0),(0,-.25,0)],.012,6,'plank'); m.box((0,-.33,0),(.05,.09,.008),'iron',ch=.003); m.S.pop(); return m,dict(aod=.3)
@KN('koshikake')
def _(m):
    # 座る者の腰の高さ（.38m）に合わせた、丸太の腰掛けと藁の円座
    m.lathe([(.0,-.06),(.185,-.06),(.178,.10),(.172,.225),(.160,.245),(0,.242)][:4]+[(.160,.245)],11,'bark',wob=.05,seed=2); m.lathe([(.165,.243),(.0,.248)],11,'timber'); m.push(Tr(0,.238,0)); k.coil(m,.150,.030,2,1,seed=5,n=5,seg=12); m.S.pop(); return m,dict(aod=.2)
@KN('boil_oven')
def _(m):
    # 裾を地面の下まで伸ばす（斜めの所で脚が浮いていた）
    m,o=k.moto_boil(m); r=rng(2); O=A([(-1.85,-1.3),(-1.53,-1.3),(-1.53,-.28),(-1.85,-.28)])
    for a,b in((-1.85,-1.41),(-.89,-.26),(.26,.89),(1.41,1.85)): m.box(((a+b)/2,-.75,.82),((b-a)/2,.48,.17),'masonry',ch=.02)
    m.box((0,-.75,-.92),(1.85,.48,.12),'masonry',ch=.02); [m.box((s*1.72,-.75,-.14),(.13,.48,.70),'masonry',ch=.02) for s in(-1,1)]; return m,o
def otosu(m,w,h,shi,top,mat,tris,seed,yaw=0,at=(0,0),bun=None,ana=None,res=.04,steps=200,tone=None,th=.012,o=.03):
    """脱いだ・投げた布：狭めて置いた布を、下の物（top(x,z)＝高さ）の上へ落とす。余りが皺になる"""
    n,q=int(w/res),int(h/res); R=grid(w,h,n,q); X_,Y_=mid(R); Y_=Y_-h/2; f=vn2(seed,3.); g=vn2(seed+9,1.6); keep=(np.abs(X_)<w/2-.02-.03*(f(X_*2,Y_*2)+1)*.5)&(np.abs(Y_)<h/2-.02-.03*(f(Y_*2,X_*2)+1)*.5); keep=keep if ana is None else keep&~ana(X_,Y_)
    x=R[...,0]*shi; z=(R[...,1]-h/2)*shi; x,z=x+.05*g(R[...,0]*1.5,R[...,1]*1.5),z+.05*g(R[...,1]*1.5+5,R[...,0]*1.5); T=np.vectorize(top); P0=np.stack([x,T(x,z)+.02+(.055+.10*np.maximum(-.4,f(R[...,0]*1.6,R[...,1]*1.6))+.05*g(R[...,0]*4,R[...,1]*4))*(1-shi)*3.2,z],-1); pin=np.zeros(R.shape[:2],bool)
    def hit(P,w_):
        t=np.array([top(a,b) for a,b in P[:,[0,2]]]) if hit.t%4==0 else hit.c; hit.c=t; hit.t+=1; c=P[:,1]<t+o*.4+.004
        if hit.p is not None: P[c,0]=hit.p[c,0]*.93+P[c,0]*.07; P[c,2]=hit.p[c,2]*.93+P[c,2]*.07   # 触れた所は、ほとんど滑らない
        P[:,1]=np.maximum(P[:,1],t+o*.4); hit.p=P.copy()
    hit.t=0; hit.c=None; hit.p=None; X=tarasu(R,P0,keep,pin,(0,0,0),seed,steps,8,.16,hit,.94); c,q_=math.cos(yaw),math.sin(yaw); X=X@A([[c,0,-q_],[0,1,0],[q_,0,c]])+A([at[0],0,at[1]]); X=narasu(X,keep,2,seed,.004); nuu(m,X,keep,tris,mat,th,.004,(lambda i,j: bun(X_[i,j],Y_[i,j])) if bun else None); return X,keep,X_,Y_
@KN('canvas_heap')
def _(m):
    top=lambda x,z: max(.0,.34*math.exp(-((x+.12)**2/.10+(z)**2/.09))+.20*math.exp(-((x-.42)**2/.05+(z-.18)**2/.06))+.10*math.exp(-((x+.02)**2/.5+(z-.1)**2/.3))); otosu(m,2.55,2.15,.70,top,'linen',760,3,.2,(0,0),lambda x,y: 'burlap' if abs(y-.55)<.13 else 'linen',res=.055); m.tube([(-1.0,.05,-.50),(0,.09,-.35),(.90,.07,.45)],[.045,.05,.042],8,'greywood',rough=.05); m.tube(rope((.75,.03,-.35),(-.45,.03,.80),-.0,7)+A([0,.02,0]),.011,5,'thatch'); return m,dict(aod=.4,ang=68,tone=yogore(4,.6))
@KN('moufu')
def _(m): top=lambda x,z: .10*math.exp(-((x-.1)**2/.05+z**2/.03)); otosu(m,1.05,.80,.70,top,'burlap',265,5,.3,(0,0),lambda x,y: 'dyed' if abs(abs(x)-.38)<.035 else 'burlap',res=.036,th=.018); return m,dict(aod=.2,ang=68,tone=yogore(6,.65))
@KN('moufu_2')
def _(m): top=lambda x,z: .06*math.exp(-((x+.15)**2/.08+z**2/.05)); otosu(m,1.35,.95,.76,top,'dyed',270,8,-.2,(0,0),lambda x,y: 'linen' if abs(abs(y)-.33)<.03 else 'dyed',lambda x,y: (x-.68)**2+(y+.3)**2<.05*(1+.5*np.sin(np.arctan2(y+.3,x-.68)*7)),res=.045,th=.016); return m,dict(aod=.2,ang=68,tone=yogore(8,.55))
@KN('clothes')
def _(m):
    # 脱いで落とした上着：身頃と両袖の形のまま、皺になる
    ax=lambda x: np.abs(x); b=lambda x,y: (ax(x)>.185)&(y>-.20)|(ax(x)<.045)&(y<-.24); top=lambda x,z: .05*math.exp(-((x)**2/.03+(z-.05)**2/.05)); X,keep,X_,Y_=otosu(m,.92,.76,.74,top,'dyed',190,12,.3,(0,0),lambda x,y: 'dyed',b,res=.030,th=.010); [oru(m,X,keep&(np.abs(X_-s*.045)<.026)&(Y_<.30),'linen',.006,14,-1) for s in(-1,1)]; [oru(m,X,keep&(np.abs(X_-s*.045)<.026)&(Y_<.30),'linen',.006,14,1) for s in(-1,1)]; return m,dict(aod=.15,ang=68,tone=yogore(9,.6))
@KN('cloth_burnt')
def _(m):
    top=lambda x,z: .05*math.exp(-((x-.1)**2/.02+(z+.05)**2/.03)); an=lambda x,y: (np.hypot(x,y)>.33+.08*np.sin(np.arctan2(y,x)*5+1))|(np.hypot(x-.10,y+.08)<.075*(1+.4*np.sin(np.arctan2(y+.08,x-.10)*6))); otosu(m,.86,.76,.80,top,'dyed',240,14,.1,(0,0),None,an,res=.030,th=.008); r=rng(2); [m.box((r.uniform(-.34,.34),.008,r.uniform(-.3,.3)),(.018,.008,.009),'tarwood',ry=i*1.3,j=.004) for i in range(6)]; return m,dict(aod=.12,ang=68)
@KN('bed_straw')
def _(m):
    r=rng(12); m.push(Tr(0,-.02,0)); mound(m,1.06,.54,.17,'thatch',5,26,4); m.S.pop(); k.straw(m,(0,.07,0),1.0,.50,150,r,.34,.06); top=lambda x,z: .185*max(0,1-math.hypot(x/1.08,z/.56))**.62*(1 if True else 0)+.085*math.exp(-((z-.05*math.sin(x*3))/.15)**2)*max(0,min(1,(.55-x)*4))*max(0,min(1,(x+1.0)*3))+.006
    otosu(m,1.30,1.22,.90,top,'dyed',700,4,.06,(-.22,.02),lambda x,y: 'linen' if abs(y+.48)<.03 or abs(y+.40)<.014 else 'dyed',res=.040,th=.014,steps=300,o=.012); m.tube([(.70,.17,-.27),(.74,.185,0),(.71,.17,.28)],[.070,.082,.072],10,'linen',rough=.07); [m.tube([(x+.078*math.cos(a),.18+.078*math.sin(a),z) for a in np.arange(8)/8*2*pi],.009,4,'burlap',closed=True) for x,z in((.71,-.24),(.72,.25))]; return m,dict(aod=.3,ang=66,tone=yogore(12,.6))
@KN('tent')
def _(m):
    H=2.55; W=2.15; D_=2.35; st=(-2.1,-.7,.75,2.1)
    for z in(-D_+.05,D_-.05): m.tube([(0,-.3,z),(.03,H+.28,z)],.05,8,'wood')
    m.tube([(0,H+.02,-D_-.2),(0,H-.05,0),(0,H,D_+.25)],.04,8,'wood'); sl=math.hypot(H,W)
    # 斜面：棟に掛け、裾は杭の四か所だけで留める。間はたるみ、杭へ向かう引き皺が出る。継ぎ目の帯と当て布
    for s in(-1,1):
        Wd,Hd=2*D_*1.01,sl*1.014; n,q=62,40; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); f=vn2(20+s,3.); hole=(np.hypot((X_+.85),(Y_-1.75)*.8)<.42*(1+.45*f(X_,Y_))) if s>0 else (np.hypot((X_-1.05),(Y_-1.45)*.8)<.24*(1+.45*f(X_,Y_))); keep=~hole&(Y_<Hd-.05+.05*f(X_,0*Y_))&~((s>0)&(X_>1.75+.10*f(Y_*2,X_*0))&(Y_>2.35)); t=R[...,1]/Hd; u=R[...,0]*(2*D_/Wd); P0=np.stack([s*(W*t+.02),(H+.03)*(1-t)+.05*t-.03*np.sin((u/D_+1)*pi/2)*(1-t),u],-1); pin=np.zeros(R.shape[:2],bool); pin[:,0]=True; [pin.__setitem__((np.argmin(np.abs(u[:,-1]-z)),slice(-2,None)),True) for z in st]
        def hit(P,w): P[:,1]=np.maximum(P[:,1],.02)
        X=tarasu(R,P0,keep,pin,(-s*.05,0,.02),30+s,200,14,.06,hit); X=narasu(X,keep,2,30+s,.008); nuu(m,X,keep,720,'burlap',.015,.006,lambda i,j: 'linen' if abs(X_[i,j]-.78)<.44 and s<0 or abs(X_[i,j]+1.75)<.40 and s>0 else 'burlap'); 
        [oru(m,X,keep&(np.abs(X_-a)<.045),'dyed' if s<0 else 'linen',.010,46,(1 if s>0 else -1)) for a in((-.55,) if s<0 else (.55,))]; a=(np.abs(X_+.25*s+.05)<.17)&(np.abs(Y_-(1.05 if s>0 else 2.3))<.13)&keep; oru(m,X,a,'linen',.010,20,(1 if s>0 else -1))
    m.sheet(lambda u,v: A([(-W+2*W*u)*(v*.98+.02),H*(1-v)+.02,-D_+.10*math.sin(u*13)*v+.04*math.sin(u*29)*v]),18,8,'burlap',.015)
    m.sheet(lambda u,v: A([-W*v*(1-.42*u),(H-.02)*(1-v)+.03,D_-.35*u*v+.07*math.sin(u*14+v*3)*v]),9,8,'burlap',.015); m.sheet(lambda u,v: A([W*v*(1-.36*u),(H-.02)*(1-v)+.03,D_+.28*u*v+.07*math.sin(u*13+v*3)*v]),9,8,'burlap',.015,lambda u,v: not(v>.8 and u>.5))
    for z in st:
        for s in(-1,1): m.tube([(s*W*.98,.06,z),(s*(W+.12),-.12,z*1.03)],.02,5,'thatch'); m.tube([(s*(W+.05),.16,z*1.02),(s*(W-.02),-.2,z*1.02)],.025,5,'wood')
    m.sheet(lambda u,v: A([-1.05+.8*u,.10+.04*math.sin(u*7+v*5),-1.6+2.0*v]),6,8,'dyed',.05); m.box((.62,.2,-1.60),(.36,.2,.26),'plank',j=.01,ch=.02); return m,dict(aod=1.,ang=62,tone=yogore(21,.5,.7))
def taba(m,H,R,r,n=30,ho=True,core='thatch',ne=.60):
    """刈った葦・藁の一束：茎が一本ずつ見え、ne の高さで縄に括られ、上は穂がひらく。根もとは刈り口が揃う"""
    prof=lambda t: R*(1-.42*math.exp(-((t-ne)/.20)**2)+.55*max(0,t-ne)**1.2)
    m.lathe([(0,.03),(prof(0)*.88,.03),(prof(.3)*.82,H*.3),(prof(ne)*.80,H*ne),(prof(.85)*.70,H*.85),(0,H*.88)],8,core)
    for i in range(n):
        a=2.399*i; q=1 if i<n*.72 else .75; w=r.uniform(-.10,.10); T=(0,.33,ne,1.); top=H*r.uniform(.90,1.06); m.tube([(math.cos(a+w*t*2)*prof(t)*q*(1+(.10 if t==1. else 0)*r.random()),(top if t==1. else H*t)+(r.uniform(0,.03) if t==0 else 0),math.sin(a+w*t*2)*prof(t)*q) for t in T],[.0115,.0105,.009,.0045],3,'reed' if False else ('thatch' if i%5 else 'bark'),cap=False)
        if ho and i%2==0: c=A([math.cos(a+w*2)*prof(1.)*q,top-.02,math.sin(a+w*2)*prof(1.)*q]); d=A([math.cos(a),0,math.sin(a)]); m.tube([c,c+d*.02+A([0,.09,0]),c+d*.07+A([0,.20,0]),c+d*.13+A([0,.26,0])],[.006,.022,.017,.003],4,'linen' if i%4 else 'thatch',cap=False,rough=.2,seed=i)
    for k_,y in enumerate((-.018,.012)): m.tube([(math.cos(a)*prof(ne)*1.10,H*ne+y+.006*math.sin(a*3+k_),math.sin(a)*prof(ne)*1.10) for a in np.arange(9)/9*2*pi],.013,4,'burlap',closed=True)
    m.tube([(prof(ne)*1.1,H*ne,.0),(prof(ne)*1.35,H*ne-.07,.03),(prof(ne)*1.2,H*ne-.16,.05)],.010,4,'burlap')
@KN('reed_sheaves')
def _(m):
    r=rng(6)
    for x,z,a,b in((-.40,-.10,-.17,.05),(.34,-.20,.15,.08),(.02,.26,-.02,-.15)): m.push(Tr(x,0,z),Rz(a),Rx(-b),Ry(x*5)); taba(m,1.62*r.uniform(.94,1.05),.20,r,28); m.S.pop()
    m.push(Tr(-.60,.155,.62),Ry(-.18),Rz(-pi/2)); taba(m,1.45,.16,r,24); m.S.pop(); return m,dict(aod=.4,ang=60)
@KN('warataba')
def _(m): r=rng(11); m.push(Tr(0,.125,-.5),Rx(pi/2)); taba(m,.98,.125,r,26,False,ne=.5); m.S.pop(); m.push(Tr(.27,.095,.46),Ry(pi+.22),Rx(pi/2)); taba(m,.92,.095,r,20,False,ne=.5); m.S.pop(); return m,dict(aod=.25,ang=60)
def wari(m,p,R,L_,rz,r,q=4):
    """割り薪一本：木口（白い）、割り面（木地）、外の丸み（皮）。z に沿う"""
    m.push(Tr(*p),Rz(rz),Ry(r.uniform(-.03,.03))); w=pi*2/q; T=[-w/2+w*i/3 for i in range(4)]; O=[(0,-R*.42)]+[(math.sin(t)*R*r.uniform(.94,1.04),math.cos(t)*R-R*.42) for t in T]; h=L_/2; n=len(O); d=[r.uniform(-.012,.012) for _ in O]
    v=lambda i,s: (O[i][0],O[i][1],s*h+d[i]); quad=lambda a,b,mt: m.add(A([v(a,1),v(b,1),v(b,-1),v(a,-1)]),A([(0,2,1),(0,3,2)]),mt)
    quad(0,1,'timber'); [quad(i,i+1,'bark') for i in(1,2,3)]; quad(4,0,'timber'); 
    for s in(1,-1): V=A([v(i,s) for i in range(n)]); F=A([(0,i,i+1) for i in range(1,n-1)]); m.add(V,F[:,::-1] if s>0 else F,'bone')
    m.S.pop()
def maru(m,p,R,L_,r,n=7):
    """丸太の薪一本：皮の胴と、明るい木口"""
    m.push(Tr(*p),Rz(r.uniform(0,6)),Ry(r.uniform(-.02,.02))); O=[(math.cos(2*pi*i/n)*R*r.uniform(.94,1.05),math.sin(2*pi*i/n)*R*r.uniform(.94,1.05)) for i in range(n)]; h=L_/2; V=A([(x,y,s*h) for s in(1,-1) for x,y in O]); m.add(V,A([f for i in range(n) for f in((i,n+(i+1)%n,(i+1)%n),(i,n+i,n+(i+1)%n))]),'bark')
    for s in(1,-1): F=A([(0,i,i+1) for i in range(1,n-1)]); m.add(A([(x*.97,y*.97,s*(h+.001)) for x,y in O]),F if s>0 else F[:,::-1],'bone')
    m.S.pop()
@KN('woodpile')
def _(m):
    r=rng(8)
    for x in(-.90,.90): m.tube([(x,-.25,.0),(x*1.01,.55,.0),(x*1.03,1.06 if x<0 else .74,0)],[.040,.036,.030],8,'bark',rough=.08,seed=int(x*3)+5)
    y=.075; j=0
    while y<.92:
        x=-.80+.07*(j%2)
        while x<.82:
            w=r.uniform(.066,.082)
            if (y<.92 and -.82<x<-.40+.05*math.sin(y*20)) or (y<.60 and .22+.04*math.sin(y*17)<x<.84): (maru(m,(x,y,r.uniform(-.03,.03)),w*.98,.52,r) if r.random()<.80 else wari(m,(x,y,r.uniform(-.03,.03)),w*1.25,.52,r.choice((0,pi))+r.uniform(-.12,.12),r,2))
            x+=w*2.02
        y+=.112; j+=1
    for x in(-.33,.17): [m.tube([(x,-.25,z),(x*1.02,(.80 if x<0 else .52),z)],[.034,.028],7,'bark',rough=.08,seed=int(x*9+z*9)+20) for z in(-.17,.17)]
    k.straw(m,(-.08,.02,.05),.20,.22,14,r,.25,.02)
    for x,z,a in((-.35,.50,.5),(.30,.55,-.9),(.72,.46,1.9)): m.push(Tr(x,.05,z),Ry(a)); wari(m,(0,0,0),.10,.48,pi+.2,r,4); m.S.pop()
    return m,dict(aod=.35,ang=40)
@KN('reed_doll')
def _(m):
    # 藁の人形：束ねた裾、括った胴と手首、麻布で包んだ頭。顔の真ん中に、鏡を抜いた丸い座が残る
    r=rng(7); m.tube([(0,-.25,-.02),(0,1.62,-.02)],.026,6,'bark')
    m.lathe([(.235,.04),(.185,.45),(.105,.93),(.135,1.12),(.155,1.30),(.075,1.43),(0,1.44)],12,'thatch',wob=.05,seed=3)
    for i in range(30): a=2.399*i; e=r.uniform(-.06,.05); m.tube([(math.cos(a)*R_,y+(e if y<.2 else 0),math.sin(a)*R_*.88) for R_,y in((.29,.05),(.215,.45),(.118,.93),(.148,1.12),(.165,1.30),(.085,1.42))],[.014,.013,.010,.012,.012,.007],3,'thatch' if i%6 else 'bark',cap=False)
    for s in(-1,1):
        m.tube([(s*.10,1.36,0),(s*.32,1.17,.05),(s*(.45+.03*s),.90,.12)],[.066,.052,.044],7,'thatch')
        for i in range(7): a=2.399*i; c,q=math.cos(a),math.sin(a); m.tube([(s*(.10+.01*c),1.36+.068*q,.068*c),(s*.32+.03*q,1.17+.045*q,.05+.055*c),(s*(.45+.03*s)+.046*q,.90,.12+.046*c),(s*(.49+.03*s)+.075*q,.76+r.uniform(-.03,.03),.15+.075*c)],[.007,.007,.006,.002],3,'thatch',cap=False)
        m.tube([(s*(.445+.03*s)+.053*math.cos(a),.91+.02*math.sin(a),.115+.053*math.sin(a)) for a in np.arange(8)/8*2*pi],.011,4,'dyed',closed=True)
    egg_=lambda p,q,mt,n,k_: (m.push(Tr(*p),Sc(*q)),m.lathe([(math.sin(a),-math.cos(a)) for a in np.linspace(.08,pi-.08,k_)],n,mt,wob=.05,seed=4),m.S.pop()); egg_((0,1.60,0),(.118,.165,.118),'burlap',14,9)
    m.push(Tr(0,1.605,.100),Rx(pi/2-.06)); m.lathe([(.064,-.03),(.062,.014),(.054,.017),(.048,.006),(0,.004)],14,'burlap'); m.S.pop(); [m.tube([(math.cos(a)*r_,y,math.sin(a)*r_) for a in np.arange(11)/11*2*pi],.010,3,'thatch',closed=True) for y,r_ in((1.755,.052),(1.715,.092))]
    for y,R_ in((.93,.128),(.965,.130),(1.43,.095),(1.455,.095)): m.tube([(math.cos(a)*R_,y+.006*math.sin(a*2),math.sin(a)*R_*.92) for a in np.arange(11)/11*2*pi],.012,4,'dyed',closed=True)
    m.sheet(lambda u,v: A([.03+.09*u+.02*math.sin(v*7),.95-.42*v,.125+.10*v+.016*math.sin(u*7+v*5)]),3,6,'dyed',.006); k.straw(m,(0,.02,0),.42,.38,12,r,.3,.02); return m,dict(aod=.35,ang=60)
D('hai_yama',(2.6,1.0,2.2),'masonry','三方を石で囲った灰置き場。灰が山になって手前へ崩れ、円匙が二本刺さる'); XK['hai_yama']=dict(col=[],plat=[],size=[2.6,.95,1.9],r=1.5,cl=.6)
@KN('hai_yama')
def _(m):
    # 灰置き場：三方を石で囲い、灰を山に溜めて、開いた手前へ崩れ出る。円匙が二本刺さり、炭と曲がった釘が混じる
    r=rng(4); f=vn2(4,5.); g=vn2(9,16.)
    def kabe(x0,z0,x1,z1,dan):
        L_=math.hypot(x1-x0,z1-z0); a=math.atan2(-(z1-z0),x1-x0)
        for l in range(dan):
            x=-.12*(l%2); 
            while x<L_-.02:
                w=r.uniform(.24,.38); a0=max(x,0); b0=min(x+w,L_); x+=w
                if b0-a0<.07 or (l==dan-1 and r.random()<.35): continue
                t=(a0+b0)/2/L_; m.push(Tr(x0+(x1-x0)*t,-.10+.17*l+.085,z0+(z1-z0)*t),Ry(a+r.uniform(-.03,.03))); m.box((0,0,0),((b0-a0)/2-.006,.080,.135*r.uniform(.92,1.06)),'masonry',ch=.018,j=.010,rx=r.uniform(-.02,.02)); m.S.pop()
    kabe(-1.12,-.95,1.12,-.95,6); kabe(-1.18,-.85,-1.22,.42,5); kabe(1.18,-.85,1.22,.30,4)
    def h(x,z):
        w=1+.10*math.sin(math.atan2(z+.30,x+.08)*5+1)+.06*math.sin(math.atan2(z+.30,x+.08)*9); y=-.08
        for a_,b_,R,H in((-.12,-.34,1.18,.98),(.42,.10,.72,.50),(-.55,.28,.62,.36),(.02,.60,.60,.22)): d=math.hypot(x-a_,z-b_)/(R*w); y=max(y,H*(1.05-math.sqrt(d*d+.022)*1.05))
        return y+.030*float(f(x*2,z*2))+.012*float(g(x,z))-.03
    n,q=42,36; xs=np.linspace(-1.10,1.10,n+1); zs=np.linspace(-.86,1.12,q+1); V=A([(x*(1+.10*max(0,z-.35)),max(h(x*(1+.10*max(0,z-.35)),z),-.06),z) for z in zs for x in xs]); F=[]
    for j_ in range(q):
        for i_ in range(n):
            a=j_*(n+1)+i_; Q=(a,a+n+1,a+n+2,a+1)
            if V[list(Q),1].max()>-.02: F+=[(Q[0],Q[1],Q[2]),(Q[0],Q[2],Q[3])]
    m.add(V,A(F),'stone')
    for i_ in range(46): x,z=r.uniform(-.95,.95),r.uniform(-.5,1.05); m.push(Tr(x,max(h(x,z),0)+.006,z),Ry(r.uniform(0,3)),Rz(r.uniform(-.5,.5))); m.box((0,0,0),(r.uniform(.02,.075),.014,.016),'tarwood',j=.007); m.S.pop()
    for i_ in range(9): x,z=r.uniform(-.7,.7),r.uniform(.45,.98); y=max(h(x,z),0)+.008; a=r.uniform(0,6); c,s_=math.cos(a)*.06,math.sin(a)*.06; m.tube([(x-c,y,z-s_),(x,y+.018,z),(x+c*.7+s_*.4,y+.004,z+s_*.7-c*.4)],[.006,.0055,.003],4,'iron')
    for x,z,a,b,L_ in((-.42,.10,.24,.14,1.30),(.50,.05,-.30,.18,1.02)):   # 突き立てた円匙。長いのと短いの
        y=h(x,z); m.push(Tr(x,y-.02,z),Rz(a),Rx(b)); m.tube([(0,.12,0),(0,L_*.6,.01),(0,L_,0)],[.021,.019,.019],8,'plank'); m.tube([(-.085,L_,0),(.085,L_,0)],.019,7,'plank'); m.tube([(0,.06,0),(0,.30,0)],[.030,.024],7,'iron'); m.box((0,.06,.0),(.13,.13,.008),'iron',ch=.004); m.S.pop()
    g_=vn2(3,3.); return m,dict(aod=.45,ang=70,tone=lambda P_,N,I,iv,names: np.clip(.78+.16*g_(P_[:,0],P_[:,2]+P_[:,1]),.4,1))
D('nabe_ro',(1.7,1.25,1.4),'masonry','石で囲った炉に載せた大鍋。口から灰と燃えさしが見え、匙が立つ',col=[C(0,0,.62,.9)]); XK['nabe_ro']=dict(col=[C(0,0,.62,.9)],plat=[],size=[1.7,1.25,1.4],r=1.1,cl=.7)
@KN('nabe_ro')
def _(m):
    r=rng(5)
    for l in range(4):   # 目地をずらした石の輪。手前が焚き口
        n=9; y=-.10+.16*l
        for i in range(n):
            a=2*pi*(i+.5*(l%2))/n; 
            if l<3 and abs((a-pi/2+pi)%(2*pi)-pi)<.52: continue
            m.push(Tr(math.cos(a)*.56,y+.08,math.sin(a)*.52),Ry(-a+r.uniform(-.05,.05))); m.box((0,0,0),(.125,.076,.195*r.uniform(.94,1.02)),'masonry',ch=.022,j=.012,rx=r.uniform(-.03,.03)); m.S.pop()
    m.box((0,.445,.55),(.30,.06,.09),'masonry',ch=.02,j=.01); m.push(Tr(0,.0,.0)); mound(m,.52,.62,.12,'salt',4,16,3); m.S.pop()
    for a,x in((.3,-.08),(-.4,.10),(1.0,.02)): m.push(Tr(x,.10,.36),Ry(a)); m.tube([(0,0,-.28),(0,.03,.30)],[.040,.034],7,'tarwood',rough=.10); m.S.pop()
    m.push(Tr(0,.40,0)); pot(m,[(.02,.0),(.20,.012),(.36,.09),(.455,.24),(.47,.40),(.445,.50),(.50,.55)],26,'iron',.018); m.lathe([(.452,.43),(.30,.437),(0,.432)],20,'bronze'); [m.tube([(s*.45,.42,-.08),(s*.56,.45,-.06),(s*.56,.45,.06),(s*.45,.42,.08)],.018,6,'iron') for s in(-1,1)]
    m.tube([(.16,.40,.10),(.30,.62,.20),(.47,.95,.33)],[.016,.014,.013],6,'iron'); m.tube([(.455,.915,.32),(.50,1.02,.355)],.020,6,'plank'); m.S.pop()
    return m,dict(aod=.4,ang=45)
D('hiyoke',(2.4,1.6,1.9),'burlap','四本の柱に渡した布の屋根。後ろへ低く流し、綱で杭に引く'); XK['hiyoke']=dict(col=[],plat=[],size=[2.4,1.6,1.9],r=1.5,cl=.9)
@KN('hiyoke')
def _(m):
    # 四本の柱に渡した布の屋根。後ろへ低く、真ん中がたるむ。前は縁を折って垂らし、後ろの隅は綱で杭へ引く
    F_=(1.46,.82); B_=(1.02,-.80)
    for s in(-1,1):
        for (h,z),w in((F_,.034),(B_,.030)): m.tube([(s*1.10,-.3,z),(s*1.08,h*.5,z),(s*1.07,h,z)],[w,w*.92,w*.82],8,'bark',rough=.08,seed=int(s*3+z*9)+30); [m.tube([(s*1.07,h-.05,z),(s*1.07+.03*q,h+.10,z+.03*q)],.013,4,'bark') for q in(-1,1)]
        m.tube([(s*1.07,F_[0]-.02,F_[1]),(s*1.20,.66,F_[1]+.34),(s*1.30,.0,F_[1]+.62)],.007,4,'thatch'); m.tube([(s*1.29,.12,F_[1]+.58),(s*1.32,-.15,F_[1]+.66)],.020,5,'bark'); m.tube([(s*1.07,B_[0]-.02,B_[1]),(s*1.24,.0,B_[1]-.62)],.007,4,'thatch'); m.tube([(s*1.23,.12,B_[1]-.58),(s*1.26,-.15,B_[1]-.66)],.020,5,'bark')
    for h,z in(F_,B_): m.tube([(-1.24,h+.03,z),(0,h-.01,z),(1.24,h+.035,z)],[.027,.030,.023],7,'bark',rough=.05)
    L_=math.hypot(F_[0]-B_[0],F_[1]-B_[1]); fr,bk=.17,.22; Wd,Hd=2.16,(L_+fr+bk)*1.03; n,q=44,44; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); f=vn2(14,4.); keep=(Y_<Hd-.03+.03*f(X_*2,Y_*0))&(Y_>.02+.02*f(X_*3,Y_*0+4))&(np.hypot(X_+.55,(Y_-1.25)*.9)>.10*(1+.5*f(X_*2,Y_*2))); u=R[...,0]; t=R[...,1]
    j1=int(round(fr/Hd*q)); j2=int(round((Hd-bk)/Hd*q)); tt=np.clip((t-t[0,j1])/(t[0,j2]-t[0,j1]),0,1); y=F_[0]+.04+(B_[0]-F_[0])*tt; z=F_[1]+(B_[1]-F_[1])*tt; y=np.where(t<t[0,j1],y-(t[0,j1]-t),np.where(t>t[0,j2],y-(t-t[0,j2]),y)); z=np.where(t<t[0,j1],F_[1]+.045,np.where(t>t[0,j2],B_[1]-.045,z)); P0=np.stack([u*.975,y,z],-1); pin=np.zeros(R.shape[:2],bool); pin[:,j1]=True; pin[:,j2]=True
    X=tarasu(R,P0,keep,pin,(.04,0,.06),17,240,14,.07); X=narasu(X,keep,2,7); nuu(m,X,keep,700,'burlap',.010,.005,lambda i,j: 'linen' if abs(X_[i,j]-.50)<.30 else 'burlap'); oru(m,X,keep&(np.abs(X_-.16)<.04),'dyed',.008,40,1)
    return m,dict(aod=.6,ang=62,tone=yogore(33,.55))
D('zou_inoru',(.95,1.75,.85),'stone','台座に立つ祈りの像。頭巾を被り、胸の前で椀を捧げる。顔は磨り減っている',col=[C(0,0,.36,1.6)]); XK['zou_inoru']=dict(col=[C(0,0,.36,1.6)],plat=[],size=[.95,1.75,.85],r=1.,cl=1.2)
@KN('zou_inoru')
def _(m):
    from bake_kit import body
    m.box((0,.10,0),(.42,.20,.36),'stone',ch=.025,j=.008); m.box((0,.36,0),(.34,.07,.29),'stone',ch=.022,j=.006); m.push(Tr(0,.42,0))
    q=[((0,.04,0),(0,.55,0),.215,.165,.82),((0,.55,0),(0,.86,0),.155,.165,.80),((0,.93,.0),(0,.99,.01),.075,.07),((0,1.10,.028),(0,1.17,.018),.074,.084),((0,1.17,-.025),(0,.95,-.045),.112,.125,.92),((0,1.24,-.01),(0,1.20,-.03),.085,.10)]
    for s in(-1,1): q+=[((s*.155,.86,0),(s*.205,.64,.03),.062,.060),((s*.205,.64,.03),(s*.07,.70,.19),.058,.044),((s*.07,.70,.19),(s*.045,.715,.215),.034,.030),((s*.20,.66,.03),(s*.215,.36,.02),.050,.034,.7)]+[((s*x,.05,z),(s*x*.72,.56,z*.80),.026,.012,1.,.018) for x,z in((.05,.178),(.13,.145),(.20,.06))]
    body(m,q,'stone',.0125,2600,.026,((.004,20.),),(((-.030,1.135,.112),(-.024,1.133,.100),.012,.011),((.030,1.135,.112),(.024,1.133,.100),.012,.011)))
    m.push(Tr(0,.725,.215)); pot(m,[(.0,.0),(.03,.0),(.055,.022),(.072,.055)],14,'stone',.010); m.S.pop(); m.S.pop(); return m,dict(aod=.35,ang=58)
@KN('net_rack')
def _(m):
    # 網干し：上の棹から垂らした網。目は菱、重さで中ほどがたるみ、右下は破れて糸が垂れる。浮きは上の縁に並ぶ
    r=rng(3)
    for s in(-1,1): [m.tube([(s*2.05+s*.10*q,-.3,q*.42),(s*2.05,1.35,q*.12),(s*2.05-s*.02*q,2.62,-q*.10)],[.062,.055,.045],8,'timber',rough=.08,seed=s*3+q+9) for q in(-1,1)]; m.tube([(s*2.05+.075*math.cos(a),2.36+.006*i,.085*math.sin(a)) for i,a in enumerate(np.arange(19)*pi/3)],.011,4,'thatch')
    m.tube([(-2.35,2.44,0),(0,2.38,.0),(2.38,2.46,0)],[.052,.048,.044],9,'timber',rough=.05,seed=5)
    Wd,Hd=4.3,1.95; n,q=26,12; R=grid(Wd,Hd,n,q); f=vn2(5,2.); keep=np.ones((n,q),bool); u=R[...,0]; v=R[...,1]; P0=np.stack([u*.90,2.36-v,.02+.16*np.sin(u*2.6)*v/Hd],-1); pin=np.zeros(R.shape[:2],bool); pin[::3,0]=True; pin[-1,0]=True; pin[0,4]=True; pin[-1,5]=True; P0[0,4]=(-1.98,1.55,.05); P0[-1,5]=(1.98,1.40,.05)
    X=tarasu(R,P0,keep,pin,(.10,0,.55),7,240,14,.0); lost=lambda i,j: (i-20)**2/20.+(j-9)**2/7.<1.; e=lambda a,b: m.tube([X[a],X[b]],.0065,3,'thatch',cap=False)
    for i in range(n+1):
        for j in range(q+1):
            if (i+j)%2 or lost(i,j): continue
            for di in(-1,1):
                a=(i+di,j+1)
                if 0<=a[0]<=n and a[1]<=q and not lost(*a): e((i,j),a)
                b=(i+di,j-1)
                if 0<=b[0]<=n and b[1]>=0 and lost(*b) is False and j>0 and False: e((i,j),b)
    m.tube([X[i,0] for i in range(n+1)],.012,4,'thatch'); L=[i for i in range(n+1) if not lost(i,q)]; [m.tube([X[i,q]+A([0,-.004,0]) for i in c],.011,4,'thatch') for c in np.split(L,np.where(np.diff(L)>1)[0]+1) if len(c)>1]
    for i in range(1,n,3): p=X[i,0]; m.push(Tr(p[0],p[1]-.045,p[2]+.055),Rz(pi/2+r.uniform(-.2,.2))); m.lathe([(.012,-.065),(.036,-.05),(.040,0),(.036,.05),(.012,.065)],7,'plank'); m.S.pop()
    for i,j in((16,8),(17,7),(19,6),(21,6),(23,7),(24,9),(16,10)): p=X[i,j]; l=r.uniform(.18,.5); m.tube([p,p+A([.02,-l*.5,.03]),p+A([-.03,-l,.02])],[.006,.006,.004],3,'thatch',cap=False)
    return m,dict(aod=.4,ang=50)
D('ishi_ami',(1.1,.75,.9),'thatch','引き揚げた網の袋。中は丸い石ばかり。口を縄で絞ってある'); XK['ishi_ami']=dict(col=[],plat=[],size=[1.1,.75,.9],r=.72,cl=.4)
@KN('ishi_ami')
def _(m):
    r=rng(8); S_=[(-.26,.13,.05,.17),(.10,.15,.14,.19),(.30,.11,-.12,.15),(-.06,.13,-.20,.17),(-.02,.36,.0,.16),(.20,.32,.02,.13),(-.22,.33,-.06,.12),(.32,.09,.20,.11)]; S_=[(x*.86,y*.92,z*.95,R) for x,y,z,R in S_]
    for i,(x,y,z,R) in enumerate(S_): m.push(Tr(x,y,z),Ry(i*1.7),Sc(1,.82,.92)); m.lathe([(math.sin(a)*R,-math.cos(a)*R) for a in np.linspace(.08,pi-.08,7)],10,'rock',wob=.07,seed=i); m.S.pop()
    kao=S_[1]
    for dx,dy,w,h_ in((-.06,.035,.022,.012),(.06,.035,.022,.012),(0,-.055,.045,.008)): m.push(Tr(kao[0]+dx,kao[1]+dy,kao[2]+kao[3]*.88)); m.box((0,0,0),(w,h_,.014),'tarwood',ch=.003); m.S.pop()
    def sf(a,t):   # 網の面：石の塊を包む袋。上で絞る
        R=(.47-.10*t)*(1-max(0,t-.62)**1.3*3.3)*(1+.05*math.sin(a*3+t*4)); R=max(R,.035); return A([math.cos(a)*R*1.06,.005+.62*t**1.05+.012*math.sin(a*5+t*6),math.sin(a)*R*.98])
    n,q=22,9
    for i in range(n):
        for s in(-1,1): m.tube([sf(2*pi*(i+s*t*4.5)/n,t) for t in np.linspace(0,.93,q+1)],.0062,3,'thatch',cap=False)
    m.tube([sf(2*pi*i/16,0) for i in range(16)],.013,4,'thatch',closed=True); [m.tube([(.06*math.cos(a),.585+.014*l,.05*math.sin(a)) for a in np.arange(9)/9*2*pi],.014,5,'burlap',closed=True) for l in range(3)]
    for i in range(7): a=i*.9; m.tube([(.03*math.cos(a),.60,.03*math.sin(a)),(.07*math.cos(a),.70,.07*math.sin(a)),(.15*math.cos(a),.68+.03*math.sin(i),.13*math.sin(a))],[.010,.010,.006],4,'thatch',cap=False)
    m.tube([(.05,.60,.03),(.30,.42,.40),(.50,.015,.55),(.85,.015,.48),(1.0,.015,.70)],.016,5,'burlap'); return m,dict(aod=.35,ang=55)
@KN('grave_plank')
def _(m):
    # 墓：人の丈に石を積んだ低い塚と、頭に立てた舟板
    r=rng(16); m.push(Tr(0,-.05,.12)); mound(m,.40,.84,.17,'peat',4,20,4); m.S.pop()
    for i in range(16): a=2*pi*i/16; m.push(Tr(math.sin(a)*.42,-.03,.12+math.cos(a)*.88),Ry(i*1.9)); w=r.uniform(.085,.13); k.pebble_(m,w*1.05,w*.85,w,r,'stone',13); m.S.pop()
    for i in range(13): t=-.62+1.36*i/12; m.push(Tr((-1)**i*.13+r.uniform(-.05,.05),.10-.06*abs(t),.12+t),Ry(i*1.3),Rx(r.uniform(-.12,.12))); w=r.uniform(.12,.16); k.pebble_(m,w*1.1,w*.80,w,r,'stone',13); m.S.pop()
    m.push(Tr(0,-.3,-.78),Rx(-.10),Rz(.05)); m.ext(A([(-.15,0),(.14,0),(.17,1.0),(.16,1.42),(.05,1.60),(-.09,1.56),(-.17,1.35),(-.18,.9)]),[circ(.0,1.30,.035,10)],-.020,.020,'greywood',bev=.006); m.box((0,.95,.024),(.20,.03,.010),'greywood',ch=.003); [m.box((x,1.12+.012*(i%2),.022),(.006,.05,.004),'tarwood') for i,x in enumerate((-.09,-.05,-.01,.03,.07))]; m.S.pop()
    m.tube([(.0,.98,-.80),(.10,.85,-.72),(.02,.72,-.74),(-.10,.85,-.72),(.0,.98,-.80)],.007,5,'thatch'); return m,dict(aod=.35,ang=48)
for n_,M_ in(('chair_broken',{'tarwood':'plank','timber_tar':'timber'}),('firepan',{'ash':'tarwood'}),('fish_rack',{'fish':'bone'}),('tally_desk',{'tarwood':'plank','timber_tar':'timber'})):
    def _(m,g=getattr(k,'m_'+n_),M_=M_): m,o=g(m); m.mats=[M_.get(a,a) for a in m.mats]; return m,o
    KN(n_,_)
for n_ in('voice_jars','jar_broken','tsubo','urns_wall'):
    def _(m,g=getattr(k,'m_'+n_)): m,o=g(m); m.mats=['clay_dark' if a=='clay' else a for a in m.mats]; return m,o
    KN(n_,_)
# ───── 首吊り・見せしめに見える形をやめる（docs/83 の洗い、12/31）。大きさ・当たり・立てる所は元の部品と同じ
def _nimotsu(m,x,y,z,hw,hh,seed,ry=0.):   # 縄で縛った木箱
    r=rng(seed); m.push(Tr(x,y,z),Ry(ry)); m.box((0,hh,0),(hw,hh,hw),'plank',ch=.012,j=.01)
    for s in(-1,1):
        for t in(-1,1): m.box((s*hw*.96,hh,t*hw*.96),(.045,hh*1.01,.045),'tarwood',ch=.006); m.box((0,hh+s*hh*.86,t*hw*1.01),(hw,.05,.018),'greywood',ch=.005,j=.006); m.box((t*hw*1.01,hh+s*hh*.86,0),(.018,.05,hw),'greywood',ch=.005,j=.006)
    q=hw+.035
    for a in(0,1): P=[(-q,0,.10),(-q,hh*2+.02,.06),(q,hh*2+.02,-.08),(q,0,-.05),(-q,0,.10)]; m.tube([(z_,y_,x_) if a else (x_,y_,z_) for x_,y_,z_ in P],.020,5,'thatch',rough=.05)
    m.S.pop()
@KN('ori_bashira')
def _(m):
    """関の門：前は、人の姿を入れた檻を二つ吊る見せしめの柱だった。荷を吊る形に替えても「絞首台」と言われたので、横木から物を下げるのを一切やめ、
    二本の貫と額の板が通った門に。荷は、左の柱から張り出した棚に積む（当たりの箱は元の檻と同じ所）"""
    r=rng(10050)
    for s in(-1,1): m.beam((s*3.35,-.8,0),(s*3.25,7.9,.02),.46,.46,'greywood',j=.02); [m.beam((s*3.3,1.5,0),(s*3.3,.0,q),.20,.22,'tarwood',j=.01) for q in(-1.0,1.0)]; [m.box((s*3.28,y,0),(.26,.06,.26),'iron',ch=.01) for y in(2.0,6.6)]; m.box((s*3.25,7.93,.02),(.34,.05,.34),'tarwood',ch=.02)
    m.beam((-4.5,7.15,0),(4.4,7.22,.02),.40,.38,'greywood',j=.02); m.beam((-4.0,5.95,0),(3.95,6.0,.01),.22,.36,'tarwood',j=.015); m.beam((-3.3,5.2,0),(3.3,5.22,0),.16,.22,'tarwood',j=.015)
    for x in np.linspace(-2.75,2.75,9):   # 二本の貫の間の格子。真ん中は額
        if abs(x)<1.0: continue
        m.box((x,5.60,.0),(.055,.30,.05),'greywood',ch=.006,j=.006); m.box((x,6.58,.0),(.055,.42,.05),'greywood',ch=.006,j=.006)
    m.box((0,6.10,.17),(.95,.78,.045),'plank',ch=.02,j=.01); [m.box((0,6.10+q*.76,.22),(1.02,.06,.03),'tarwood',ch=.01) for q in(-1,1)]; [m.box((q*.97,6.10,.22),(.06,.80,.03),'tarwood',ch=.01) for q in(-1,1)]; m.box((0,6.10,.225),(.07,.42,.012),'iron',ch=.006); m.tube([(math.cos(a)*.34,6.18+math.sin(a)*.30,.23) for a in np.arange(14)/14*2*pi],.028,4,'iron',closed=True)
    m.beam((-3.3,2.80,-.36),(-.86,2.80,-.36),.14,.16,'tarwood',j=.01); m.beam((-3.3,2.80,.36),(-.86,2.80,.36),.14,.16,'tarwood',j=.01); [m.beam((-3.2,1.45,q*.12),(-1.15,2.74,q*.36),.13,.14,'greywood',j=.01) for q in(-1,1)]; [m.box((x,2.90,0),(.135,.028,.52),'plank',ch=.006,j=.006) for x in np.arange(-3.0,-.8,.29)]
    m.push(Tr(-1.45,0,0)); _nimotsu(m,0,2.93,0,.47,.50,1); _nimotsu(m,.02,3.95,.0,.45,.47,2,.12); m.S.pop()
    for i,(x,z,R) in enumerate(((-2.35,-.12,.27),(-2.45,.26,.22))): m.push(Tr(x,2.93,z),Ry(i*1.3),Sc(1.,.86,.85)); m.lathe([(0,-.02),(R*.7,.0),(R,.16),(R*.98,.34),(R*.72,.52),(R*.22,.60),(R*.30,.68),(0,.69)],9,'burlap',wob=.05,seed=i+4); m.S.pop()
    m.push(Tr(1.25,.0,1.6),Ry(.5),Rx(.10)); _nimotsu(m,0,.0,0,.46,.42,3); m.S.pop()
    for i in range(7): a=r.uniform(0,6.3); m.push(Tr(1.25+math.cos(a)*r.uniform(.7,1.2),.05,1.6+math.sin(a)*r.uniform(.6,1.0)),Ry(a),Rz(r.normal(0,.08))); m.box((0,0,0),(.34,.016,.06),'plank',ch=.004,j=.004); m.S.pop()
    for s in(-1,1): m.push(Tr(s*3.3,0,0)); [ (m.push(Ry(q),Tr(0,.10,.52)),k.pebble_(m,.34,.26,.26,r,'rock',9),m.S.pop()) for q in np.arange(6)*pi/3+r.uniform(0,1)]; k.tume_(m,r,.55,.45,8); m.S.pop()
    [k.grow(m,(s*3.3+q,.0,.6),(0,1,0),.3,'foot') for s in(-1,1) for q in(-.7,.7)]; return m,dict(aod=.9,rays=22)
@KN('shaft_head')
def _(m,g=k.m_shaft_head):
    """塩坑の櫓：真ん中に縄が一本垂れる形は絞首台に見えた。縄を二本にし、滑車のすぐ下に大きな釣瓶を止める"""
    T_=m.tube
    def tube(P,r_,*a,**w):
        q=A(P); t=a[1] if len(a)>1 else w.get('mat')
        if t=='thatch' and np.ptp(q[:,1])>1.2: return
        return T_(P,r_,*a,**w)
    m.tube=tube; m,o=g(m); m.tube=T_
    for z in(-.24,.24): m.tube([(0,3.2,z*.35),(0,2.75,z*.8),(0,2.32,z)],.016,5,'thatch')
    m.push(Tr(0,1.78,0)); m.lathe([(0,0),(.25,0),(.31,.52),(.28,.52),(.0,.10)],12,'plank'); [m.lathe([(.27+.05*y,y*.52-.02),(.285+.05*y,y*.52-.02),(.285+.05*y,y*.52+.02),(.27+.05*y,y*.52+.02)],12,'iron') for y in(.18,.80)]; m.tube([(0,.50,-.29),(0,.60,-.24),(0,.60,.24),(0,.50,.29)],.018,5,'iron'); m.lathe([(0,.44),(.27,.40)][::-1],9,'salt') ; m.S.pop(); return m,o
@KN('stall_c')
def _(m,g=k.m_stall_c):
    """吊るし売りの棚：空の紐が並ぶ横木をやめ、鉤の全部に干物を下げる"""
    m,o=g(m); r=rng(13)
    for i,x in enumerate(np.linspace(-.85,.85,7)):
        l=r.uniform(.12,.5)
        if i in(1,4): continue
        m.push(Tr(x+.03,1.97-l,0),Ry(1.+.3*(i%2)),Rz(-pi/2),Tr(.24,0,0)); k.fishd(m,.46,i,0); m.S.pop()
    return m,o
@KN('rope_rack')
def _(m):
    """十二本の綱：前は細長い輪が横木に並び、首の輪に見えた。吊るのをやめ、二段の棚に寝かせた巻き綱に。一つ分だけ空く"""
    r=rng(24); [m.beam((s*1.0,-.3,z),(s*1.0,1.65 if z<0 else 1.12,z),.07,.07,'greywood',ch=.007) for s in(-1,1) for z in(-.05,.20)]; m.box((0,1.50,-.045),(1.08,.07,.018),'greywood',ch=.006,j=.004)
    for y in(.40,.98): m.box((0,y,.08),(1.06,.020,.18),'greywood',ch=.006,j=.004)
    i=0
    for y in(.42,1.0):
        for q in range(3):
            x=-.66+.66*q+r.uniform(-.04,.04)
            for l in range(2):
                i+=1
                if i==8: continue
                R=.135+.018*r.random(); t=.020; cx,cz=x+r.uniform(-.02,.02),.08+r.uniform(-.015,.015); y0=y+t+l*t*4.1
                for h in range(2): m.tube([(cx+math.cos(a)*(R-.012*h),y0+h*t*1.9+.006*math.sin(a*2+i),cz+math.sin(a)*(R-.012*h)*.95) for a in np.arange(11)/11*2*pi],t,4,'thatch',closed=True)
                a=r.uniform(.6,2.4); m.tube([(cx+math.cos(a)*R,y0+t*1.6,cz+math.sin(a)*R),(cx+math.cos(a)*(R+.05),y0,cz+math.sin(a)*(R+.03)),(cx+math.cos(a)*(R+.06),y0-.09,cz+math.sin(a)*(R+.04))],.012,4,'thatch') if l==0 and q!=1 else None
    return m,dict(aod=.3)
@KN('beacon_mark')
def _(m,g=k.m_beacon_mark):
    """澪標：横木から下がる縄の輪だけを外し、短い布の印に"""
    T_=m.tube
    def tube(P,r_,*a,**w):
        q=A(P); t=a[1] if len(a)>1 else w.get('mat')
        if t in('thatch','rope','hemp') and q[:,1].min()>1.2 and np.ptp(q[:,1])>.25 and abs(q[:,0]).max()>.15: return
        return T_(P,r_,*a,**w)
    m.tube=tube; m,o=g(m); m.tube=T_
    for i,(x,l) in enumerate(((.30,.34),(.38,.46),(.45,.28))): m.sheet(lambda u,v,x=x,l=l,i=i: A([x+.05*(u-.5),3.33-l*v,.03*math.sin(v*4+i)+.02]),2,5,'burlap',.004)
    return m,o
if __name__=='__main__':
    for n in(sys.argv[1:] or N): print(k.safe(n),flush=True)
    import json; json.dump(XK,open(os.environ['CHOSO_KIT']+'/x.json','w'))
