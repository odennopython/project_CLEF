#!/usr/bin/env python3
"""場面の部品を作り直す（docs/81）。kata.py [名前…]：形を作って w/（CHOSO_KIT）へ。名前が無ければ全部"""
import sys,os; from nuno import *; from bake_kit import D,K,C,B,Tr,Rx,Ry,Rz,Sc,rope,pole,pot,mound,knot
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
    Wd,Hd=3.02,2.62; n,q=66,46; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); f=vn2(4,4.); cut=np.floor((X_+Wd/2)/Wd*7); lim=2.02+(.34,.52,.27,.46,.38,.55,.22)[0]*0+np.take(A([.30,.50,.24,.47,.36,.54,.20]),cut.astype(int).clip(0,6)); gap=np.abs(((X_+Wd/2)/Wd*7)%1-.5)>.465
    keep=(Y_<lim+.05*f(X_*2,Y_*0))&~(gap&(Y_>2.02))&~(((X_-.62)/.15)**2+((Y_-1.05)/.24)**2<1+.6*f(X_*2,Y_*2))
    L_=math.hypot(1.70,.35); y=R[...,1]; t=np.clip(y/1.96,0,1); P0=np.stack([R[...,0]*.965,2.515-.35*t-np.maximum(0,y-1.96),-.85+1.70*t+.045*(y>1.96)],-1); u=R[:,0,0]; pin=np.zeros(R.shape[:2],bool); j=int(round(1.96/Hd*q)); pin[:,0]=True; P0[:,0,1]+=.004-.03*np.abs(np.sin(u*9)); tie=[np.argmin(abs(u-v)) for v in(-1.02,-.55,-.08,.40,.88,1.42)]; pin[tie,j]=True
    def hit(P,w):   # 手前の横木に乗る
        d=P[:,1:]-A([2.125,.85]); l=np.hypot(d[:,0],d[:,1]); c=(l<.045)&(w>0); P[c,1:]=A([2.125,.85])+d[c]/np.maximum(l[c],1e-6)[:,None]*.045
    X=tarasu(R,P0,keep,pin,(.06,0,.14),9,260,16,.08,hit); st=lambda i,j: 'linen' if int((X_[i,j]+Wd/2)/Wd*14)%4 in(1,) else 'burlap'
    X=narasu(X,keep,2,4); nuu(m,X,keep,610,'burlap',.008,.004,st); [m.tube([X[i,j]+A([0,.0,.0])+A([0,.05*math.cos(a),.05*math.sin(a)]) for a in np.arange(7)/6*2*pi],.006,4,'thatch') for i in tie]
    [m.box((r.uniform(-.02,.02),.80,.10+.17*i),(1.32,.018,.082),'greywood',ch=.005,j=.004) for i in range(4)]; [m.beam((x,0,z),(x,.79,z),.06,.06,'greywood') for x in(-1.2,1.2) for z in(.08,.62)]
    # 台の前掛け：台の縁に留め、襞を寄せて垂らす。右の裾は捲れている
    Wd,Hd=3.3,.70; n,q=72,16; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); keep=(Y_<Hd-.04+.06*f(X_*2,Y_*0+5))&~((X_>1.05)&(Y_>.30+(X_-1.05)*.2)); P0=np.stack([R[...,0]*.765,.775-R[...,1],.70+.02*np.sin(R[...,0]*17)+0*R[...,1]],-1); pin=np.zeros(R.shape[:2],bool); pin[:,0]=True
    X=tarasu(R,P0,keep,pin,(0,0,.10),5,160,12,.06); X=narasu(X,keep,2,6); nuu(m,X,keep,310,'dyed',.007,.004,lambda i,j: 'dyed' if Y_[i,j]>.10 else 'linen')
    m.push(Tr(.55,.82,.35)); m.lathe([(.07,0),(.075,.015),(.018,.03),(.013,.33),(0,.34)],8,'bronze'); m.beam((-.20,.33,0),(.20,.30,0),.012,.014,'bronze')
    for s,y in((-1,.16),(1,.13)): m.push(Tr(s*.20,y,0)); m.lathe([(0,0),(.05,.006),(.066,.022)],10,'bronze'); m.lathe([(.066,.022),(.05,.010),(0,.004)],10,'bronze'); [m.tube([(.06*math.cos(a),.022,.06*math.sin(a)),(0,.17,0)],.002,3,'iron') for a in(0,2.1,4.2)]; m.S.pop()
    m.S.pop()
    for x in(-.9,-.6,-.3): m.push(Tr(x,.82,.34)); pot(m,[(0,0),(.05,0),(.10,.04),(.115,.08)],11,'clay',.008); m.push(Tr(0,.045,0)); mound(m,.10,.10,.07,'salt',int(x*9)+20,9,3); m.S.pop(); m.S.pop()
    return m,dict(aod=.6,ang=55,tone=yogore(9,.5))
@KN('loom_warp')
def _(m):
    r=rng(5); m.gs=.9
    for x in(-.66,.66): m.beam((x,-.03,.20),(x*.98,1.62,-.10),.065,.075,'plank',ch=.007); m.beam((x,-.03,-.28),(x,1.15,-.02),.05,.05,'plank')
    m.beam((-.66,.55,.10),(.66,.55,.10),.05,.05,'plank'); m.tube([(-.78,1.565,-.09),(.78,1.565,-.09)],.034,9,'plank'); m.tube([(-.50,1.565,-.09),(.50,1.565,-.09)],[.062,.058],14,'linen',rough=.05); [m.tube([(-.50+s,1.565,-.09),(-.49+s,1.565,-.09)],[.064,.064],14,'dyed') for s in(.10,.86)]
    # 織りかけ：上の巻き棒から垂れ、縞が入り、下の縁は織りむら。経糸はそのまま錘まで
    Wd,Hd=1.0,.62; n,q=20,18; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); f=vn2(8,6.); keep=Y_<Hd-.06+.07*f(X_*1.3,Y_*0); lay=lambda x,y: np.stack([x,y,-.055+.17*(1.5-y)/1.3],-1); P0=lay(R[...,0]*.93,1.54-R[...,1]*.985); pin=np.zeros(R.shape[:2],bool); pin[:,0]=True; pin[::6,-1]=True
    X=tarasu(R,P0,keep,pin,(0,0,.20),3,160,12,.05); col=lambda i,j: 'dyed' if (j in(3,4,6,11,12,14)) else 'leather' if j in(8,9) else 'linen'; 
    for a in range(n+1): X[a,:,2]+=.004*math.sin(a*2.1)
    X=narasu(X,keep,1,3); nuu(m,X,keep,2000,'linen',.007,.002,col)
    for i in range(24): x=-.45+.9*i/23; b=r.random()<.16; m.tube([lay(x,1.02),lay(x+(.05 if b else 0),.62 if b else .26)],.0028,3,'thatch',cap=False)
    m.tube([lay(-.60,.86)+A([0,0,.012]),lay(.60,.845)+A([0,0,.012])],.011,6,'plank')
    for i in range(7): x=-.39+.13*i; m.push(Tr(*lay(x,.19)),Rx(pi/2)); m.lathe([(.013,-.016),(.05,-.018),(.055,0),(.05,.018),(.013,.016),(.013,-.016)],9,'clay'); m.S.pop()
    return m,dict(aod=.4,ang=55,tone=yogore(4,.6))
@KN('boat_half')
def _(m):
    # 舳先側が残った小舟。折れた艫は地面に埋まり、舳先が少し上がって左へ傾く。中の腰掛け・肋・抜けた外板が見える
    f=k.hullf(4.3,.74,.56,.30,.14,2.5,.45); r=rng(3); m.push(Tr(-.05,-.27,-.55),Ry(.06),Rz(.26),Rx(-.075)); nz=vn2(12,7.); us0=.23
    def kp(s): return lambda u,v: u>us0+.05*math.sin(v*17+s)+.05*float(nz(v*2,s)) and not(s>0 and .46<u<.60 and .40<v<.62) and not(s>0 and u<.42 and v>.80) and not(s<0 and .33<u<.44 and .18<v<.42)
    for s in(-1,1):
        k.strakes(m,f,15,5,s,.030,.020,kp(s),'greywood' if s<0 else 'tarwood'); m.tube([f(u,1.02,s,.012)+A([0,.015,0]) for u in np.linspace(.27 if s<0 else .43,.985,9)],.030,6,'greywood')
        for u in(.34,.44,.54,.64,.74,.84): m.tube([f(u,v,s,-.035) for v in(.02,.25,.55,(.98 if not(s>0 and u<.42) else .74))],.020,5,'plank')
    m.tube([(0,-.02,z) for z in np.linspace(-1.35,1.75,5)],.042,6,'tarwood'); m.tube([f(.985,v,1)*A([0,1,1])+A([0,0,.02]) for v in(0,.4,.8,1.05,1.26)],[.05,.058,.06,.058,.045],8,'tarwood')
    for u in(.50,.72): y=f(u,.74,1); m.box((0,y[1],y[2]),(y[0]*.96,.016,.10),'greywood',j=.006,rz=.0 if u>.6 else .05)
    for a,b in((.12,.35),(-.14,.3),(.0,.42)): m.box((a,.045,-.25+b*.6),(.055,.010,.62),'greywood',j=.006)
    p=f(.985,1.1,1)*A([0,1,1]); m.tube([p+A([.05*math.cos(a),.0,.05*math.sin(a)+.02]) for a in np.arange(9)/8*2*pi],.012,5,'thatch'); m.tube([p+A([.03,-.03,.06]),p+A([.06,-.35,.10]),p+A([.12,-.62,.10])],.012,5,'thatch'); m.S.pop()
    for x,z,a,L_ in((.72,-1.2,.5,.42),(-.62,-1.42,2.2,.5),(.95,.35,1.2,.36)): m.push(Tr(x,.012,z),Ry(a),Rx(.03)); m.box((0,0,0),(.05,.010,L_),'greywood',j=.008,ch=.003); m.S.pop()
    return m,dict(aod=.6)
@KN('scythe_hooks')
def _(m):
    # 道具掛け：前は掛け板だけで宙に浮いていた。二本の柱と控えで地面に立てる
    m.gs=1.1; [m.tube([(s*.43,-.35,-.05),(s*.425,.7,-.045),(s*.42,1.62,-.05)],[.036,.032,.027],8,'greywood',rough=.08,seed=s+4) for s in(-1,1)]; [m.tube([(s*.42,1.05,-.06),(s*.40,-.12,-.42)],.018,6,'greywood',rough=.08) for s in(-1,1)]; m.beam((-.44,.42,-.045),(.44,.45,-.045),.035,.030,'greywood'); [m.tube([(s*.425+.048*math.cos(a),1.43+.004*i,-.035+.050*math.sin(a)) for i,a in enumerate(np.arange(13)*pi/3)],.008,4,'thatch') for s in(-1,1)]
    m.box((0,1.45,-.005),(.50,.050,.014),'plank',ch=.004); X=(-.33,-.13,.06,.24,.40); [m.tube([(x,1.46,.0),(x,1.47,.07),(x,1.49,.08)],.007,4,'iron') for x in X]
    m.tube([(X[0],1.48,.055),(X[0],.95,.05)],[.014,.016],7,'plank'); m.tube([(X[0],.96,.05),(X[0],.86,.06),(X[0]+.06,.78,.07),(X[0]+.13,.82,.08),(X[0]+.12,.88,.08)],[.010,.009,.008,.006,.002],6,'iron')
    m.tube([(X[1],1.48,.055),(X[1],1.33,.05)],.014,7,'plank'); m.tube([(X[1],1.33,.05),(X[1]-.01,1.24,.05),(X[1]+.07,1.12,.05),(X[1]+.18,1.10,.05),(X[1]+.25,1.17,.05)],[.010,.020,.024,.018,.003],5,'iron',flat=.2,up=(0,0,1)); m.push(Tr(X[3],1.24,.06),Rx(pi/2)); k.coil(m,.13,.010,2,3,seed=2,n=5,seg=12); m.S.pop(); m.tube([(X[3],1.48,.07),(X[3]+.01,1.38,.08)],.010,5,'thatch'); m.push(Tr(X[4],1.48,.06)); m.tube([(0,0,0),(0,-.25,0)],.012,6,'plank'); m.box((0,-.33,0),(.05,.09,.008),'iron',ch=.003); m.S.pop(); return m,dict(aod=.3)
@KN('koshikake')
def _(m):
    # 座る者の腰の高さ（.38m）に合わせた、丸太の腰掛けと藁の円座
    m.lathe([(.0,-.06),(.185,-.06),(.178,.10),(.172,.225),(.160,.245),(0,.242)][:4]+[(.160,.245)],13,'bark',wob=.05,seed=2); m.lathe([(.165,.243),(.0,.248)],13,'timber'); m.push(Tr(0,.238,0)); k.coil(m,.155,.020,4,1,seed=5,n=5,seg=13); m.S.pop(); return m,dict(aod=.2)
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
def _(m): top=lambda x,z: .10*math.exp(-((x-.1)**2/.05+z**2/.03)); otosu(m,1.05,.80,.70,top,'burlap',330,5,.3,(0,0),lambda x,y: 'dyed' if abs(abs(x)-.38)<.035 else 'burlap',res=.036,th=.018); return m,dict(aod=.2,ang=68,tone=yogore(6,.65))
@KN('moufu_2')
def _(m): top=lambda x,z: .06*math.exp(-((x+.15)**2/.08+z**2/.05)); otosu(m,1.35,.95,.76,top,'dyed',330,8,-.2,(0,0),lambda x,y: 'linen' if abs(abs(y)-.33)<.03 else 'dyed',lambda x,y: (x-.68)**2+(y+.3)**2<.05*(1+.5*np.sin(np.arctan2(y+.3,x-.68)*7)),res=.045,th=.016); return m,dict(aod=.2,ang=68,tone=yogore(8,.55))
@KN('clothes')
def _(m):
    # 脱いで落とした上着：身頃と両袖の形のまま、皺になる
    ax=lambda x: np.abs(x); b=lambda x,y: (ax(x)>.185)&(y>-.20)|(ax(x)<.045)&(y<-.24); top=lambda x,z: .05*math.exp(-((x)**2/.03+(z-.05)**2/.05)); X,keep,X_,Y_=otosu(m,.92,.76,.74,top,'dyed',300,12,.3,(0,0),lambda x,y: 'dyed',b,res=.030,th=.010); [oru(m,X,keep&(np.abs(X_-s*.045)<.026)&(Y_<.30),'linen',.006,40,-1) for s in(-1,1)]; [oru(m,X,keep&(np.abs(X_-s*.045)<.026)&(Y_<.30),'linen',.006,40,1) for s in(-1,1)]; return m,dict(aod=.15,ang=68,tone=yogore(9,.6))
@KN('cloth_burnt')
def _(m):
    top=lambda x,z: .05*math.exp(-((x-.1)**2/.02+(z+.05)**2/.03)); an=lambda x,y: (np.hypot(x,y)>.33+.08*np.sin(np.arctan2(y,x)*5+1))|(np.hypot(x-.10,y+.08)<.075*(1+.4*np.sin(np.arctan2(y+.08,x-.10)*6))); otosu(m,.86,.76,.80,top,'dyed',240,14,.1,(0,0),None,an,res=.030,th=.008); r=rng(2); [m.box((r.uniform(-.34,.34),.008,r.uniform(-.3,.3)),(.018,.008,.009),'tarwood',ry=i*1.3,j=.004) for i in range(6)]; return m,dict(aod=.12,ang=68)
@KN('bed_straw')
def _(m):
    r=rng(12); m.push(Tr(0,-.02,0)); mound(m,1.0,.5,.17,'thatch',5,24,4); m.S.pop(); k.straw(m,(0,.08,0),.95,.48,90,r,.34,.05); top=lambda x,z: .16*max(0,1-((x-.22)/1.05)**2-(z/.55)**2)+.012
    otosu(m,1.25,1.25,.84,top,'dyed',330,4,.12,(-.22,.10),lambda x,y: 'linen' if abs(y+.50)<.035 or abs(y+.40)<.018 else 'dyed',res=.05,th=.016); m.tube([(.62,.15,-.32),(.66,.16,0),(.63,.15,.33)],[.075,.07,.077],9,'bark',rough=.06); return m,dict(aod=.35,ang=62,tone=yogore(12,.6))
@KN('banner')
def _(m):
    m.mats=['burlap']; m.tube([(0,-.5,-.12),(.02,2.4,-.14),(-.03,5.0,-.1)],[.055,.05,.04],6,'wood'); m.tube([(-.82,4.62,-.05),(0,4.68,-.05),(.8,4.58,-.05)],.034,6,'wood'); m.lathe([(.05,4.98),(.075,5.02),(.03,5.1),(.045,5.16),(.0,5.36)],6,'iron'); m.tube([(-.75,4.6,-.04),(0,5.0,-.08),(.74,4.57,-.04)],.012,3,'thatch',up=(0,0,1))
    Wd,Hd=1.50,3.55; n,q=30,70; R=grid(Wd,Hd,n,q); X_,Y_=mid(R); f=vn2(2,3.); t=(X_+Wd/2)/Wd*6; cut=np.take(A([3.05,2.45,3.3,2.7,3.45,2.9]),t.astype(int).clip(0,5)); keep=(Y_<cut+.12*f(X_*3,0*Y_))&~((np.abs(t%1-.5)>.43)&(Y_>2.05+.35*f(X_*2+3,0*Y_)))&~(np.hypot(X_-.30,(Y_-1.75)*.65)<.15*(1+.35*f(X_*3,Y_*3))); pin=np.zeros(R.shape[:2],bool); pin[:,0]=True; u=R[:,0,0]; P0=np.stack([R[...,0]*.92,4.60-R[...,1],0*R[...,0]-.02],-1); P0[:,0,1]+=.05*(1-(u/.75)**2)-.02*np.abs(np.sin(u*17)); P0[:,0,2]+=.022*np.sin(u*19)
    X=tarasu(R,P0,keep,pin,(.16,0,.62),6,240,14,.08); X=narasu(X,keep,2,6,.008); nuu(m,X,keep,430,'burlap',.012,.006,lambda i,j: 'dyed' if j<6 or abs(X_[i,j])<.17 and j>=6 and Y_[i,j]<2.3 else 'burlap'); return m,dict(aod=.7,ang=64,tone=yogore(3,.5,1.9))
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
        [oru(m,X,keep&(np.abs(X_-a)<.045),'dyed' if s<0 else 'linen',.010,46,(1 if s>0 else -1)) for a in((-.55,) if s<0 else (.55,))]; a=(np.abs(X_-.35*s)<.20)&(np.abs(Y_-2.15)<.17)&keep; oru(m,X,a,'linen',.010,20,(1 if s>0 else -1))
    m.sheet(lambda u,v: A([(-W+2*W*u)*(v*.98+.02),H*(1-v)+.02,-D_+.10*math.sin(u*13)*v+.04*math.sin(u*29)*v]),18,8,'burlap',.015)
    m.sheet(lambda u,v: A([-W*v*(1-.42*u),(H-.02)*(1-v)+.03,D_-.35*u*v+.07*math.sin(u*14+v*3)*v]),9,8,'burlap',.015); m.sheet(lambda u,v: A([W*v*(1-.36*u),(H-.02)*(1-v)+.03,D_+.28*u*v+.07*math.sin(u*13+v*3)*v]),9,8,'burlap',.015,lambda u,v: not(v>.8 and u>.5))
    for z in st:
        for s in(-1,1): m.tube([(s*W*.98,.06,z),(s*(W+.12),-.12,z*1.03)],.02,5,'thatch'); m.tube([(s*(W+.05),.16,z*1.02),(s*(W-.02),-.2,z*1.02)],.025,5,'wood')
    m.sheet(lambda u,v: A([-1.05+.8*u,.10+.04*math.sin(u*7+v*5),-1.6+2.0*v]),6,8,'dyed',.05); m.box((.95,.2,-1.55),(.4,.2,.28),'plank',j=.01,ch=.02); return m,dict(aod=1.,ang=62,tone=yogore(21,.5,.7))
if __name__=='__main__':
    for n in(sys.argv[1:] or N): print(k.safe(n),flush=True)
    import json; json.dump(XK,open(os.environ['CHOSO_KIT']+'/x.json','w'))
