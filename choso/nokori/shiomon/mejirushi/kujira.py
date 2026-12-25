"""4 鯨の胎：背骨・綱で継いだ首・口を開けた頭骨と塩の舌・二本組みの大柱・給餌の梁と桶。 python kujira.py [名…] → kitc/
座標はすべて拠点（shio_whale）の中の x,z と、絶対の高さ y で書き、最後に置き場 ORG を引く"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));K=H+'/../shiomon/kit';sys.path[:0]=[H,K];ARG0=sys.argv[1:];sys.argv=['x']
import ibara as I;from ibara import *
from bake_kit import smin,cap,ell,fbm,noise,bez
from dougu import *
I.PART.clear();I.HERE=H;I.MAT.clear()
I.MAT.update({'v_hone':dict(tex='bone',scale=.42,bump=1.05,tint=[.84,.77,.66],soil=.25,note='潮と日に晒された大きな骨'),'v_hige':dict(tex='thatch',scale=.9,bump=1.1,tint=[.34,.27,.20],soil=0,note='鯨の髭板。黒い毛の板'),'v_shio_shita':dict(tex='salt',scale=.22,bump=.8,tint=[1.12,1.10,1.06],soil=0,note='注がれた塩水が固まった舌'),'v_kansui':dict(tex='ice',scale=.16,bump=.12,tint=[.085,.092,.085],soil=0,note='濃い塩水')});B.MATS.update(I.MAT)
G0=-.2;BK=3.6                                   # 回廊の底、土手の上
# 背の線：尾は地に付き、肋の上を通って首の付け根まで
SP=bez([(1.6,.1,-60.5),(1.2,1.1,-55.),(.5,3.4,-47.),(.1,5.6,-39.5),(0,7.3,-31.),(-.05,8.55,-20.),(0,9.05,-8.),(.05,9.0,2.),(.25,8.5,11.),(.05,7.75,20.),(0,7.2,28.),(-.1,7.05,31.6)],400)
NK=bez([(-.1,7.05,31.6),(-.5,6.2,36.),(-1.6,5.35,41.),(-3.2,5.15,46.),(-4.9,5.7,51.),(-6.2,6.9,55.4)],200)
def at(P,s):                                    # 線の上、弧の長さ s の点と向き
    q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];f=lambda u:A([np.interp(u,q,P[:,k]) for k in range(3)]);d=f(min(s+.3,q[-1]))-f(max(s-.3,0));return f(s),d/np.linalg.norm(d),q[-1]
def tsui(m,p,d,R,L,H_,W,r,k,roll=0,kake=0,tris=540,yaw=0):
    """椎骨ひとつ：砂時計の胴、上へ薄い棘、左右へ平たい翼。寸法も欠けも一つずつ違う"""
    o=r.uniform(0,40,3);lean=r.uniform(.15,.42);wl,wr=W*r.uniform(.86,1.1,2);wy=r.uniform(-.10,.16,2);bl=r.uniform(.30,.44)*L;hh=H_*r.uniform(.9,1.1);cut=hh*(r.uniform(.35,.6) if kake else 1.)
    def f(q):
        x,y,z=q;w=noise([c+a for c,a in zip(q,o)],2.2);rr=R*(1-.16*np.cos(np.clip(z/(L*.5),-1,1)*pi*.5)**2);d=np.maximum(np.sqrt((x/1.10)**2+(y/.94)**2)-rr,np.abs(z)-L/2)*.9+.0
        d=np.maximum(d,-(np.sqrt(x*x+y*y+(np.abs(z)-L*.5-R*1.15)**2)-R*1.28))       # 両の面は浅く窪む
        if H_>.05:
            d=smin(d,ell(q,(0,R*1.08,-.05*L),(R*.62,R*.55,L*.36)),.14);d=np.maximum(d,-(np.sqrt((x/1.)**2+((y-R*1.14)/1.15)**2)-R*.26))
            yy=np.clip((y-R)/hh,0,1.05);zc=-lean*hh*yy;bd=np.maximum(np.maximum(np.abs(x)-(.17*R+.05*yy),np.abs(z-zc)-bl*(1+.35*yy**3)),np.maximum(R*.9-y,y-R-cut-.12*np.sin(z*5+o[0])))*.82;d=smin(d,bd,.12)
        for s,wd,oy in((-1,wl,wy[0]),(1,wr,wy[1])):
            t=np.clip((s*x-R*.7)/wd,0,1.1);hz=L*(.24+.16*t**2)*(1-.5*np.clip(t-.92,0,1)*6);d=smin(d,np.maximum(np.maximum(np.abs(y+.10*R-oy*t+.12*t*t)-.13*R-.035,np.abs(z-.05*L*np.sin(o[1])-.14*t*L)-hz),np.maximum(R*.6-s*x,s*x-R*.7-wd))*.82,.12)
        return d+.05*R*w+.018*noise(q,9)
    b=A([R*1.1+max(wl,wr)+.25,0,L/2+lean*max(hh,.1)+bl*1.4+.15]);m.push(fr(p,d,roll,yaw));m.sdf(f,(-b[0],-R*1.25,-b[2]),(b[0],R+max(cut,.2)+.35,b[2]),max(.055,R*.088),tris,'v_hone');m.S.pop()
# ---- 1・2 背骨
def sen(m,s0,s1,a,b,r,k0):
    _,_,L=at(SP,0);s=s0;k=k0
    while s<s1:
        p,d,_=at(SP,s);t=s/L;R=.30+.78*math.sin(pi*min(1,t*1.02+.06))**.8 if t<.6 else .30+.78*math.sin(pi*min(1,t*1.02+.06))**.35*.98;R=float(np.clip(R,.32,1.08));l=1.35*R+.42;H_=float(np.interp(t,(0,.12,.3,.55,.8,1),(.1,.7,2.0,2.5,1.9,1.1)));W=float(np.interp(t,(0,.12,.4,.7,1),(.15,.75,1.35,1.25,.8)));ka=k in(7,12,19,27);tsui(m,p-A([0,R*.55,0]),d,R,l,H_,W,r,k,roll=r.normal(0,.05)+(.22 if k==12 else 0),kake=ka,yaw=r.normal(0,.04));s+=l+.16+.10*R;k+=1
    return k
SL=at(SP,0)[2];SM=float(np.interp(-12.,SP[:,2],np.r_[0,np.cumsum(np.linalg.norm(np.diff(SP,axis=0),axis=1))]))
def michi(m,z0,z1,r,ana=()):
    """棘の西側に渡した、人の歩く板。毎日の足で真ん中が減り、長さも幅も揃わない。所々が落ちている"""
    z=z0
    while z<z1:
        L=r.uniform(2.6,4.6);e=min(z+L,z1+.4);y=lambda q:float(np.interp(q,SP[:,2],SP[:,1]));xc=lambda q:float(np.interp(q,SP[:,2],SP[:,0]))
        for i,o in enumerate((-.62,-.98,-1.32)):
            if any(a<(z+e)/2<b for a,b in ana) or r.random()<.10*(i==2)*2: continue
            j=r.uniform(-.25,.35,2);ita(m,(xc(z)+o+r.normal(0,.02),y(z+j[0])+.13+.015*i,z+j[0]),(xc(e)+o+r.normal(0,.02),y(e+j[1])+.10+.015*i,e+j[1]),r.uniform(.28,.36),r)
        q=e-.3
        if q<z1:                                # 板を骨へ縛る縄
            for o in(-.5,-1.45): m.tube([(xc(q)+o,y(q)+.20,q-.1),(xc(q)+o,y(q)+.21,q+.1),(xc(q)+o+.04,y(q)-.45,q+.12),(xc(q)+o+.04,y(q)-.45,q-.1)],.03,4,'thatch',closed=True)
            nawa(m,(xc(q)-1.5,y(q)+.19,q),(xc(q)-.3,y(q)+.19,q),-.01,.028,4)
        z=e
def tesuri(m,zs,r):                             # 棘から棘へ渡した手すりの縄と、結んだ布の切れ
    y=lambda q:float(np.interp(q,SP[:,2],SP[:,1]));L=[(float(np.interp(q,SP[:,2],SP[:,0]))-.10,y(q)+1.05+r.uniform(-.12,.12),q) for q in zs]
    for a,b in zip(L,L[1:]): nawa(m,a,b,r.uniform(.10,.32),.028,8,seed=int(a[2]*9+900))
    for a in L[1::2]: l=r.uniform(.4,.9);nuno(m,(a[0]-.03,a[1],a[2]-.12),(a[0]-.03,a[1]-.02,a[2]+.14),l,r,'burlap' if r.random()<.5 else 'linen',3,5,.10)
def se_a(m): r=rng(41);sen(m,.2,SM,0,0,r,0);michi(m,-52.,-12.6,r,((-37.2,-33.4),));tesuri(m,[-44,-39.5,-32,-27.2,-22,-17.4,-13],r);return m,dict(aod=1.6,rays=24)
def se_b(m): r=rng(42);sen(m,SM+.15,SL-.5,0,0,r,20);michi(m,-12.2,30.2,r,((8.2,12.4),));tesuri(m,[-12,-7.6,-3,1.8,6.5],r);tesuri(m,[14,18.6,23,28.6],r);return m,dict(aod=1.6,rays=24)
# ---- 3 首：綱に通した九つの椎骨。梁から吊ってある
def kubi(m):
    r=rng(43);_,_,L=at(NK,0);k=0;s=1.1;Q=[]
    while s<L-.9:
        R=.86-.10*math.sin(k*1.7);l=1.15+r.uniform(-.15,.2);p,d,_=at(NK,s);p=p+A([r.normal(0,.10),r.normal(0,.08),0]);tsui(m,p-A([0,R*.55,0]),d,R,l,.55+.3*(k%3==1),.62,r,k,roll=r.normal(0,.16),yaw=r.normal(0,.10),tris=420);Q.append((p,d,R));s+=l+r.uniform(.75,1.35);k+=1
    for o,y in((-.52,.10),(.55,.04),(0,-1.0)): m.tube([at(NK,t)[0]+A([o+.05*math.sin(t*3),y+.05*math.sin(t*2.2+o),0]) for t in np.linspace(0,L,40)],.065,6,'thatch',rough=.12,seed=int(o*9+30))
    y0=lambda s:at(NK,s)[0]
    for a,b in((.2,3.5),(3.3,6.9),(6.6,10.2),(12.6,16.2),(16.,19.4),(19.2,22.6),(22.4,L-.2)):    # 渡した板。真ん中の一間は落ちている
        for o in(-.40,.02,.42):
            if r.random()<.12: continue
            p=y0(a+r.uniform(-.2,.2))+A([o,.16,0]);q=y0(b+r.uniform(-.2,.2))+A([o+r.normal(0,.03),.14,0]);ita(m,p,q,r.uniform(.30,.38),r)
        for s_ in(a+.35,b-.35): c=y0(s_);nawa(m,c+A([-.75,.21,0]),c+A([.78,.21,0]),-.01,.03,5)
    ita(m,y0(9.9)+A([.10,.17,0]),y0(12.9)+A([.06,.15,0]),.36,r,'timber');c=y0(12.4);ita(m,c+A([-.45,.12,0]),c+A([-.6,-1.9,.9]),.32,r)                           # 折れて垂れた一枚
    for i,(p,d,R) in enumerate(Q): maki(m,p-A([0,R*.55,0])+d*r.uniform(-.2,.2),d,R*1.06,int(r.integers(2,4)),r,.05) if i%2 else None
    for (z,o) in((37.6,-.5),(43.2,.45),(48.6,-.45),(53.6,.4)):                                # 梁から下りてくる吊り綱
        s_=float(np.interp(z,NK[:,2],np.r_[0,np.cumsum(np.linalg.norm(np.diff(NK,axis=0),axis=1))]));p=y0(s_);t=hari_at(z)-A([0,.5,0]);nawa(m,t,p+A([o,.1,0]),0,.055,12,seed=int(z));maki(m,p+A([o,.35,0]),(0,1,0),.05,4,r,.035);l=r.uniform(1.,2.2);nuno(m,(p+(t-p)*.34+A([0,0,-.02])),(p+(t-p)*.34+A([.5,-.1,.12])),l,r,'linen',4,7,.2)
    return m,dict(aod=1.4,rays=24)
# ---- 6 梁：太さの違う丸太を五本継ぎ、先は痩せて垂れる
HP=bez([(2.5,15.0,12.6),(1.4,17.4,20.),(.2,19.9,28.),(-1.9,23.0,40.),(-4.2,24.9,53.),(-6.0,24.6,64.5),(-7.0,22.6,72.6)],240)
hq=np.r_[0,np.cumsum(np.linalg.norm(np.diff(HP,axis=0),axis=1))]
def hari_at(z): return A([np.interp(z,HP[:,2],HP[:,k]) for k in range(3)])
RH=lambda z:float(np.interp(z,(12,20,28,40,53,64,72.8),(.50,.66,.74,.60,.46,.34,.20)))
OKE=A([-7.05,14.6,72.8])
def hari(m):
    r=rng(46);Z=[12.6,21.4,31.6,42.6,53.2,63.4,72.6];tsugi(m,[hari_at(z) for z in Z],[RH(z) for z in Z],r,'bark',9,.06)
    for z0,z1,o in((16.,37.,.62),(25.,48.,-.60)): a,b=hari_at(z0),hari_at(z1);mid=hari_at((z0+z1)/2);x=A([o,.30,0]);c=[a+x,(a+mid)/2+x*1.25,mid+x*1.2,(mid+b)/2+x*1.2,b+x];[maruta(m,c[i],c[i+1],.27-.02*i,.25-.02*i,r,'timber_grey',7,.05,1) for i in range(4)]       # 添え木
    p=hari_at(28.);T=p+A([.1,5.1,-.4]);maruta(m,p+A([0,-.3,0]),T,.30,.17,r,'timber_grey',7,.10,2);maruta(m,p+A([.9,.2,-.2]),T-A([0,1.2,0]),.16,.12,r,'timber_grey',6,.05,0)      # 束と控え
    for z,R in((13.4,.07),(18.6,.05),(41.,.06),(52.6,.07),(63.,.055),(72.,.05)): q=hari_at(z);nawa(m,T-A([0,.25+.15*(z%3),0]),q+A([0,RH(z)*.8,0]),.12+abs(z-28)*.012,R,16,seed=int(z*3));maki(m,q,(0,-.1,1),RH(z)*1.06,int(r.integers(3,6)),r,.055)
    maki(m,T-A([0,.35,0]),(0,1,0),.18,8,r,.055)
    for z,l in((22.,1.6),(34.5,2.3),(46.,1.3),(57.4,2.6),(65.6,1.1)): q=hari_at(z)-A([0,RH(z)*1.1,0]);nuno(m,q+A([.0,.05,-.45]),q+A([.0,.0,.5]),l,r,'linen' if z<50 else 'burlap',5,9,.28)
    for z in np.arange(30.5,66,1.15):           # 足がかり：打ち込んだ横木。長さはばらばら、抜けた所もある
        if r.random()<.10: continue
        q=hari_at(z);y=RH(z)*.92;w=r.uniform(.42,.62);m.tube([q+A([-w,y+r.normal(0,.02),r.normal(0,.05)]),q+A([w*r.uniform(.7,1.),y+r.normal(0,.03),r.normal(0,.05)])],[.055,.045],5,'timber_grey',rough=.1)
    # 重し：枝を編んだ籠に、石と、折れた錨
    c=hari_at(12.8)+A([.1,-3.1,-.3]);
    for i in range(14):
        a=i/14*2*pi+r.normal(0,.05);e=A([math.cos(a)*1.45,0,math.sin(a)*1.25]);m.tube([c+e*.72-A([0,1.5,0]),c+e*1.02-A([0,.6,0]),c+e*1.06+A([0,.4,0]),c+e*.96+A([r.normal(0,.06),1.35+r.uniform(-.25,.35),r.normal(0,.06)])],[.085,.075,.07,.045],5,'timber_grey',rough=.12,seed=i)
    for y in(-1.2,-.75,-.25,.3,.8): R=float(np.interp(y,(-1.5,-.6,.4,1.3),(.74,1.03,1.07,.98)));m.tube([c+A([math.cos(a)*1.47*R+.05*math.sin(a*7),y+.06*math.sin(a*3+y*4),math.sin(a)*1.27*R+.05*math.cos(a*7)]) for a in np.linspace(0,2*pi,22)[:-1]],.075,5,'timber_grey',closed=True,rough=.12)
    for i in range(21): a=i*2.4;q=1.0*math.sqrt((i%7)/7);y=-1.15+.62*(i//7)+.75*(i>16);m.rubble(c+A([math.cos(a)*q*1.1,y,math.sin(a)*q*.95]),r.uniform(.44,.62),12,'stone',seed=i+3,sq=(1,.85,.95))
    for sx,sz in((-1,-1),(1,-1),(-1,1),(1,1)): nawa(m,c+A([sx*1.2,1.1,sz*1.0]),hari_at(13.6 if sz>0 else 13.)+A([0,-.2,0]),.05,.065,7,seed=sx*3+sz+9)
    # 桶：傾いて、口から濃い塩水が落ちる
    r2=rng(47);tip=hari_at(72.4);m.push(Tr(*OKE),Ry(.35),Rx(-.62));N=17;Rb,Rt,Hb=.92,1.22,2.35
    for i in range(N):
        a=i/N*2*pi;w=2*pi/N*.5;t=Hb+r2.uniform(-.05,.09)-(.42 if i==11 else 0);f=lambda q,y,o:(math.cos(q)*(Rb+(Rt-Rb)*y/Hb+o),y-Hb*.5,math.sin(q)*(Rb+(Rt-Rb)*y/Hb+o));V=A([f(a+s*w*.965,y,o) for s in(-1,1) for y in(0,t) for o in(-.045+r2.normal(0,.008),.045+r2.normal(0,.008))]);m.hull(V,'timber' if i%4 else 'timber_grey')
    m.tube([(math.cos(a)*.93,-Hb*.5+.05,math.sin(a)*.93) for a in(0,1)],.01,3,'iron') if 0 else None
    m.lathe([(.90,-Hb*.5+.12),(.0,-Hb*.5+.13)],16,'timber');m.lathe([(.0,-Hb*.5+.02),(.90,-Hb*.5+.03)],16,'timber')
    for y,o in((.22,.05),(1.05,.055),(1.86,.05)): R=Rb+(Rt-Rb)*y/Hb;m.lathe([(R+.045,y-.06-Hb*.5),(R+.085,y-.055-Hb*.5),(R+.085,y+.055-Hb*.5),(R+.045,y+.06-Hb*.5)],20,'iron',wob=.01)
    m.S.pop();TR=Tr(*OKE)@Ry(.35)@Rx(-.62);g=lambda x,y,z:(TR@A([x,y,z,1.]))[:3]
    low=min((g(math.cos(a)*1.2,Hb*.5,math.sin(a)*1.2) for a in np.linspace(0,6.28,60)),key=lambda q:q[1]);hi=[g(math.cos(a)*1.27,Hb*.36,math.sin(a)*1.27) for a in(.0,pi)]
    n=10;rim=[low+ (g(0,Hb*.5,0)-low)*t for t in(.02,.55)];d_=(g(0,Hb*.5,0)-low);side=np.cross(d_/np.linalg.norm(d_),[0,1,0]);side/=np.linalg.norm(side)
    m.lathe([(0,0)],3) if 0 else None;lv=[low+A([0,.03,0])+side*(1.02*math.sin(a))*(1)+(A([d_[0],0,d_[2]])/np.linalg.norm([d_[0],d_[2]]))*(1.0-1.0*math.cos(a)) for a in np.linspace(0,2*pi,18)[:-1]];cen=np.mean(lv,0);m.add(np.vstack([lv,[cen]]),[(i,17,(i+1)%17) for i in range(17)]+[((i+1)%17,17,i) for i in range(17)],'v_kansui')
    m.tube([low+A([0,.05,0])+d_*.12,low+A([0,.0,0])-d_*.05,low-A([0,.6,0])-d_*.10,low-A([0,2.4,0])-d_*.12,low-A([0,5.,0])-d_*.12,low-A([0,8.6,0])-d_*.11],[.15,.14,.10,.070,.055,.05],7,'v_tsurara2',flat=1.5,rough=.10,seed=5)
    for _ in range(16): u=r2.uniform(-.75,.75);l=r2.uniform(.25,1.5)*(1.2-abs(u));q=low+side*u+d_*(u*u*.36)-A([0,.03,0]);m.tube([q+A([0,.08,0]),q-A([0,l*.4,0]),q-A([r2.normal(0,.03),l,0])],[.07,.05,.008],5,'v_shio_shita',rough=.15,seed=int(u*99+200))
    for e in hi: m.tube([e,e+(tip-e)*.5+A([.05,0,0]),tip-A([0,.12,0])],.05,6,'thatch',rough=.1)
    b=g(0,-Hb*.5+.1,-1.0);nawa(m,b,hari_at(67.2)-A([0,.3,0]),.3,.045,12);maki(m,tip-A([0,.1,0]),(-.1,-.35,1),.27,7,r2,.06)       # 尻を引く綱で傾ける
    return m,dict(aod=1.4,rays=24)
I.MAT['v_tsurara2']=dict(tex='salt',scale=.5,bump=.4,tint=[1.1,1.06,.98],soil=0,note='落ちる塩水の筋');B.MATS.update(I.MAT)
# ---- 5 大柱：両岸の土手から二本ずつ、背骨の上で組む。太さも継ぎ方も四本とも違う
ASHI=[((12.4,BK-.5,20.6),(-.5,18.6,27.3),(.62,.52,.40)),((-12.3,BK-.5,21.4),(.55,18.9,27.4),(.50,.56,.36)),((12.2,BK-.5,34.4),(-.6,18.8,28.5),(.56,.44,.42)),((-12.4,BK-.5,34.0),(.5,18.5,28.7),(.66,.50,.34))]
def yagura(m):
    r=rng(45);LG=[]
    for i,(a,b,R) in enumerate(ASHI):
        a=A(a);b=A(b);d=(b-a)/np.linalg.norm(b-a);kn=.42+.1*(i%3-1);P=[a,a+(b-a)*kn+A([.15*(i-1.5),.12,.1*(i%2)]),b+d*r.uniform(1.4,2.6)];tsugi(m,P,R,r,'bark' if i!=1 else 'timber_grey',9,.06);LG.append(lambda t,a=a,b=b:a+(b-a)*t);s=a;[m.rubble((a[0]+r.normal(0,.6),BK+.05,a[2]+r.normal(0,.6)),r.uniform(.30,.62),12,'stone',seed=i*9+k) for k in range(5)]
    for t in(0,1): c=A([0,18.7,27.35+t*1.25]);[maki(m,c+A([.0,o,0]),(0,1,.0),.78,5,r,.065) for o in(-.4,.1,.55)]                    # 組んだ頭の巻き
    X=lambda i,j,t,u,R0,R1,mt='timber_grey':maruta(m,LG[i](t)+(LG[i](t)-LG[j](u))*.05,LG[j](u)+(LG[j](u)-LG[i](t))*.05,R0,R1,r,mt,7,.10,2)
    for q in((0,2,.30,.36,.20,.17),(1,3,.42,.37,.22,.16),(0,2,.62,.58,.17,.15),(1,3,.66,.63,.18,.14),(0,2,.30,.60,.15,.12),(3,1,.40,.65,.16,.12),(0,1,.78,.76,.20,.18),(2,3,.80,.77,.17,.20)): X(*q);[maki(m,LG[i](t),LG[i](1)-LG[i](0),.50-.1*t,int(r.integers(3,6)),r,.055) for i,t in((q[0],q[2]),(q[1],q[3]))]
    y=16.35                                     # 見張りの床。片側は板が抜けている
    for z in(26.2,29.7): maruta(m,(-2.7,y-.14,z),(2.6,y-.18,z+.1),.13,.11,r,'timber_grey',6,.04,0)
    for i in range(14):
        x=-2.55+i*.385
        if i in(4,11): continue
        ita(m,(x,y+r.normal(0,.012),25.6+r.uniform(-.3,.2)),(x+r.normal(0,.02),y+r.normal(0,.012),30.3+r.uniform(-.5,.35)),.34,r)
    for x,z,l in((-2.5,25.9,1.3),(-2.5,30.,1.05),(2.35,30.1,1.2),(2.4,25.8,.7)): m.tube([(x,y-.4,z),(x+r.normal(0,.05),y+l,z)],[.075,.06],6,'timber_grey',rough=.08)
    nawa(m,(-2.5,y+1.0,25.9),(-2.5,y+.95,30.),.18,.03);nawa(m,(-2.5,y+.95,30.),(2.35,y+1.0,30.1),.25,.03);nuno(m,(-2.5,y+.92,26.7),(-2.5,y+.86,29.3),.85,r,'burlap',8,6,.10)
    # 梯子：背骨の板から床へ
    for x in(-1.62,-1.02): maruta(m,(x,7.1,25.0),(x+.05,y+1.1,25.35),.065,.055,r,'timber_grey',6,.03,0)
    for i in range(26):
        if i in(9,17): continue
        q=7.5+i*.35;m.tube([(-1.74+r.normal(0,.03),q,25.0+.035*(q-7)),(-.88+r.normal(0,.04),q+r.normal(0,.03),25.0+.035*(q-7))],.036,5,'timber_grey',rough=.12)
    # 東の土手の巻き胴。綱は梁の尻へ
    w=A([14.6,BK,24.6])*1.0;
    for s in(-1,1): maruta(m,w+A([-.75,-.4,s*1.15]),w+A([.15,1.75,s*1.1]),.13,.10,r,'timber_grey',6,.03,0);maruta(m,w+A([.85,-.4,s*1.15]),w+A([-.12,1.75,s*1.1]),.12,.10,r,'timber_grey',6,.03,0)
    m.tube([w+A([0,1.42,-1.45]),w+A([0,1.42,1.5])],[.20,.19],9,'timber_grey',rough=.05);[m.tube([w+A([math.cos(a)*.24,1.42+math.sin(a)*.24,z]) for a in np.linspace(0,2*pi,11)[:-1]],.045,4,'thatch',closed=True) for z in np.arange(-.75,.55,.085)]
    for a in(.4,.4+pi/2,.4+pi,.4+1.5*pi): m.tube([w+A([0,1.42,1.38]),w+A([math.cos(a)*1.05,1.42+math.sin(a)*1.05,1.42])],[.05,.04],5,'timber_grey')
    nawa(m,w+A([-.2,1.5,0]),(2.6,14.9,13.2),.7,.055,18)
    for (a,b,s,l,mt) in((( 12.2,9.,30.5),(7.2,12.2,29.8),.5,2.1,'linen'),((-9.6,7.6,23.),(-6.,11.8,25.),.4,1.5,'burlap')): nawa(m,a,b,s,.04,10);a=A(a);b=A(b);[nuno(m,a+(b-a)*t-A([0,s*4*t*(1-t),0]),a+(b-a)*(t+.16)-A([0,s*4*(t+.16)*(1-t-.16),0]),l*r.uniform(.6,1.1),r,mt,4,7,.18) for t in(.18,.42,.66)]
    for x,z in((12.6,33.),(-12.1,22.8),(12.1,19.6)): nawa(m,(x*.45,13.4,27.9),(x*1.28,BK+.05,z+3*(1 if z>25 else -1)),.25,.045,12)      # 控え綱
    return m,dict(aod=1.6,rays=24)
# ---- 4 頭骨：上顎を持ち上げて口を開けた頭。舌は塩
AT=A([-7.,BK,65.4]);S_=1.80;UE=math.radians(25)
def atama(m):
    ca,sa=math.cos(UE),math.sin(UE);jy,jz=1.45,-3.25
    def ch(p,P_,R,k=.12):
        d=9.
        for a,b,ra,rb in zip(P_[:-1],P_[1:],R[:-1],R[1:]): d=smin(d,cap(p,a,b,ra,rb,1.),k)
        return d
    def f(p):
        x0,y0,z0=p;dy,dz=y0-jy,z0-jz;y=jy+dy*ca-dz*sa;z=jz+dy*sa+dz*ca;x=x0;P2=[x,y,z];ax=np.abs(x);q=[ax,y,z];t=[ax,y*1.25,z];ty=lambda c:(c[0],c[1]*1.25,c[2])
        d=ell(P2,(0,2.55,-3.1),(1.75,1.05,1.35));up=ch(t,[ty(c) for c in((.62,3.05,-2.3),(.72,3.35,-.6),(.66,3.30,1.2),(.44,2.75,3.),(.16,1.85,4.9))],(.56,.52,.42,.31,.15))
        d=smin(d,up,.16);d=smin(d,ch(t,[ty(c) for c in((.17,3.35,-1.0),(.17,3.66,.6),(.14,3.2,2.7),(.05,2.0,5.05))],(.2,.21,.18,.12)),.05)
        d=smin(d,ch(q,[(1.15,3.0,-2.6),(2.0,2.75,-2.1),(2.35,2.1,-2.5),(2.15,1.35,-3.2)],(.5,.42,.4,.42)),.28);d=smin(d,ch(q,[(1.0,3.05,-1.2),(1.75,2.75,-1.0),(2.3,2.35,-1.25)],(.34,.27,.22)),.15)
        d=np.maximum(d,-ell(P2,(0,3.75,-1.35),(.34,.55,.75)));d=np.maximum(d,-ell(P2,(0,2.55,-4.4),(.38,.36,.7)));d=smin(d,ell(q,(.55,2.2,-4.35),(.3,.42,.32)),.1)
        d=np.maximum(d,-(np.sqrt((x-.42)**2+(y-3.52)**2+((z-1.5)/1.6)**2)-.20))                                            # 上顎に一つ、抜けた穴
        d=np.maximum(d,z-3.45-.30*np.sin(x*4+1)-.22*noise([x*1.,y*1.,z*0+3],3.))
        a0=np.abs(x0);Q=[a0,y0,z0];d=smin(d,ch(Q,[(1.98,1.75,-3.1),(1.95,.75,-3.35),(1.98,-.35,-3.2)],(.46,.42,.5)),.25)
        J=bez([(2.05,.95,-3.2),(2.5,.62,-1.6),(2.62,.44,.4),(2.25,.36,2.4),(1.15,.30,4.6)],9);d=np.minimum(d,ch([a0,y0-.10*np.sin(z0*.9)*(x0>0),z0],J,np.interp(np.arange(9),(0,2,5,8),(.42,.34,.30,.18)),.04))
        return d+.045*fbm(p,1.1,4)+.012*noise(p,6)
    m.push(Tr(*AT),Sc(S_));m.sdf(f,(-3.2,-.4,-5.4),(3.2,6.6,5.6),.062,7200,'v_hone')
    r=rng(44);cl=[(.62,3.05,-2.0),(.72,3.35,-.6),(.66,3.30,1.2),(.44,2.75,3.),(.16,1.85,4.7)];C=bez(cl,60)       # 髭板：上顎の縁から垂れる黒い毛の板。前ほど短く、抜けて疎ら
    up=lambda c:(c[0],jy+(c[1]-jy)*ca+(c[2]-jz)*sa,jz-(c[1]-jy)*sa+(c[2]-jz)*ca)
    for s in(-1,1):
        for i in range(3,47):
            if r.random()<.24+.30*(i in range(26,33)): continue
            c=C[i];a=A(up((c[0]+.16,c[1]-.30,c[2])));a[0]*=s;l=float(np.interp(i,(3,20,40,57),(.55,1.25,.95,.35)))*r.uniform(.35,1.1);w=r.uniform(.05,.10);e=a+A([s*.12*l+r.normal(0,.04),-l,-.10*l+r.normal(0,.05)]);z_=A([0,.02,w]);md=(a+e)/2+A([s*.07,0,0]);m.add(A([a-z_,a+z_,md-z_*.9,md+z_*.9,e+z_*r.uniform(-.6,.6)]),[(0,2,1),(1,2,3),(2,4,3),(0,1,2),(1,3,2),(2,3,4)],'v_hige')
    m.S.pop()
    # 舌：注がれ続けた塩水が、顎のあいだに固まり、唇を越えて海へ垂れた。段々は、日ごとの縁
    f1=B.vn2(5,1.);f2=B.vn2(8,1.);n1=lambda a,b:float(f1(A([a]),A([b]))[0]);n2=lambda a,b:float(f2(A([a]),A([b]))[0]);X=AT[0];Zs=np.r_[np.arange(60.6,73.4,.30),np.arange(73.4,75.4,.16),np.arange(75.4,86.6,.32)];NX=26;P=[];U=[]
    for z in Zs:
        c=float(np.interp(z,(60.6,62,65,68.6,71,73.2,74.2,76,79,83,86.6),(3.55,3.95,4.45,5.15,4.95,4.55,3.5,1.9,.75,-.25,-1.5)));w=float(np.interp(z,(60.6,63,67,71,73.4,75,79,83,86.6),(1.2,2.6,3.5,2.7,1.9,1.6,2.3,3.1,2.3)))*(1+.12*n1(z*.5,2.));xs=X+.45*math.sin((z-60)*.21)*(z>70)*min(1,(z-70)/6)*2;row=[];ur=[]
        for j in range(NX+1):
            u=j/NX*2-1;e=abs(u);y=c-(.55+.35*(z>74))*e**2.6-(2.2 if z<73 else 1.5)*max(0,e-.86)*4;y+=.10*n1(u*2.2,z*.8)+.05*n2(u*5,z*2.);q=y*3.1+.8*n1(u*1.7+9,z*.45);y+=(.10 if z<74 else .13)*(math.sin(q*2*pi)*.35-.0)*(1-e**4);dy=.45*math.exp(-((z-72.2)**2+(u*w)**2)/.55)          # 落ちる所は窪む
            row.append((xs+u*w*(1+.07*n2(z*.8,u+3)),y-dy,z+.10*n1(u*3,z)));ur.append((0,0))
        P.append(row);U.append(ur)
    grid(m,'v_shio_shita',P,U,flip=int(np.cross(A(P[1][9])-A(P[0][9]),A(P[0][10])-A(P[0][9]))[1]<0))
    for i in range(46):                         # 顎の縁と唇から垂れる塩の氷柱
        if i<26: z=r.uniform(73.0,75.2);s=r.choice([-1,1]);x=X+s*r.uniform(1.3,2.3);y=float(np.interp(z,(73,74.2,75.2),(4.1,3.3,2.5)))-.3;L=r.uniform(.5,1.9)
        else: s=r.choice([-1,1]);z=r.uniform(63,71.5);x=X+s*float(np.interp(z,(63,67,71.5),(4.5,4.5,3.4)));y=float(np.interp(z,(63,71.5),(4.35,4.15)))-.35;L=r.uniform(.12,.45)
        m.tube([(x,y+.25,z),(x+r.normal(0,.03),y-L*.4,z+.02),(x+r.normal(0,.04),y-L,z)],[.13,.07,.01],6,'v_shio_shita',rough=.14,seed=i)
    for i in range(17): a=r.uniform(0,6.28);q=r.uniform(2.,5.5);x=X+math.cos(a)*q*.9;z=80+math.sin(a)*q;mori(m,'v_shio_shita',x,-.95+r.uniform(0,.2),z,r.uniform(.35,1.1),r.uniform(.2,.6),r,(1.3,.9),n=10,k=3,rough=.18)
    return m,dict(aod=2.4,rays=30)
_r=lambda v:round(float(v),3)
def _box(o,x,z,w,l,h,b,a=0): return dict(x=_r(x-o[0]),z=_r(z-o[2]),w=_r(w),l=_r(l),h=_r(h-o[1]),b=_r(b-o[1]),**({'a':a} if a else {}))
def _pl(o,x,z,w,l,y0,y1,a=0): return dict(x=_r(x-o[0]),z=_r(z-o[2]),a=_r(a),w=_r(w),l=_r(l),y0=_r(y0-o[1]),y1=_r(y1-o[1]))
def atari():
    C={n:[] for n in ORG};P={n:[] for n in ORG};sy=lambda q:float(np.interp(q,SP[:,2],SP[:,1]));sx=lambda q:float(np.interp(q,SP[:,2],SP[:,0]))
    for n,z0,z1,ana in(('shio_kujira_se_a',-60.,-12.,((-37.2,-33.4),)),('shio_kujira_se_b',-12.,31.6,((8.2,12.4),))):
        o=ORG[n];z=z0
        while z<z1-.1:
            e=min(z+2.4,z1);c=(z+e)/2;t=(c+60)/92;R=float(np.interp(t,(0,.12,.3,.7,1),(.35,.6,1.0,1.08,.8)));y0,y1=sy(z),sy(e);H_=float(np.interp(t,(0,.12,.3,.55,.8,1),(.1,.7,2.0,2.5,1.9,1.1)));lo=min(y0,y1)
            C[n].append(_box(o,sx(c),c,R*1.05,(e-z)/2,lo-.10,lo-2.*R));C[n].append(_box(o,sx(c)+.05,c,.22,(e-z)/2,lo+H_*.92,lo-.10))
            hole=any(a<c<b for a,b in ana);P[n].append(_pl(o,sx(c)+(-.95 if not hole else -.62),c,.66 if not hole else .72,(e-z)/2+.05,y0+(.16 if not hole else 0),y1+(.16 if not hole else 0)));P[n].append(_pl(o,sx(c)+.75,c,.5,(e-z)/2+.05,y0-.12,y1-.12));z=e
    o=ORG['shio_kujira_kubi'];L=at(NK,0)[2]
    for a,b in((.2,3.5),(3.3,6.9),(6.6,10.2),(9.9,12.9),(12.6,16.2),(16.,19.4),(19.2,22.6),(22.4,L-.2)): p,q=at(NK,a)[0],at(NK,b)[0];c=(p+q)/2;d=q-p;P['shio_kujira_kubi'].append(_pl(o,c[0],c[2],.62 if (a,b)!=(9.9,12.9) else .34,math.hypot(d[0],d[2])/2+.05,p[1]+.19,q[1]+.19,math.atan2(d[0],d[2])))
    for s_ in np.arange(1.6,L-1,3.): p=at(NK,s_)[0];C['shio_kujira_kubi'].append(_box(o,p[0],p[2],.72,.62,p[1]+.02,p[1]-1.4))
    o=ORG['shio_kujira_yagura']
    for a,b,R in ASHI:
        a=A(a);b=A(b)
        for i in range(6): q=a+(b-a)*(i+.5)/6;h=(b-a)[1]/6;rr=float(np.interp((i+.5)/6,(0,.5,1),R))+.06;C['shio_kujira_yagura'].append(dict(x=_r(q[0]-o[0]),z=_r(q[2]-o[2]),r=_r(rr),h=_r(q[1]+h/2-o[1]),b=_r(q[1]-h/2-o[1])))
    y=16.35;P['shio_kujira_yagura'].append(_pl(o,.05,27.95,2.55,2.2,y+.03,y+.03));C['shio_kujira_yagura'].append(_box(o,-1.32,25.15,.34,.10,y-.1,7.6));C['shio_kujira_yagura'].append(_box(o,0,27.9,.62,1.0,19.2,17.9))
    o=ORG['shio_kujira_hari'];Z=np.arange(12.8,72.4,3.)
    for a,b in zip(Z,Z[1:]): p,q=hari_at(a),hari_at(b);c=(p+q)/2;d=q-p;R=RH(c[2]);l=math.hypot(d[0],d[2])/2;y=math.atan2(d[0],d[2]);C['shio_kujira_hari'].append(_box(o,c[0],c[2],R*.9,l,min(p[1],q[1])+R*.8,c[1]-R,_r(y)));P['shio_kujira_hari'].append(_pl(o,c[0],c[2],max(.42,R*.8),l+.05,p[1]+RH(a)*.95,q[1]+RH(b)*.95,y))
    c=hari_at(12.8);C['shio_kujira_hari'].append(_box(o,c[0]+.1,c[2]-.3,1.35,1.2,c[1]-1.9,c[1]-4.6))
    o=ORG['shio_kujira_atama'];X,Y,Z0=AT;S=S_
    for s in(-1,1): C['shio_kujira_atama']+=[_box(o,X+s*2.0*S,Z0-3.2*S,.42*S,.45*S,Y+2.3*S,Y-1.),_box(o,X+s*2.35*S,Z0-1.4*S,.32*S,1.5*S,Y+.92*S,Y-1.),_box(o,X+s*2.35*S,Z0+1.6*S,.30*S,1.5*S,Y+.72*S,Y-1.),_box(o,X+s*1.45*S,Z0+3.7*S,.45*S,.7*S,Y+.50*S,Y-1.)]
    C['shio_kujira_atama']+=[_box(o,X,Z0-2.9*S,1.6*S,1.3*S,Y+3.55*S,Y+1.9*S),_box(o,X,Z0-1.0*S,1.05*S,.8*S,Y+4.35*S,Y+2.95*S),_box(o,X,Z0+.6*S,.85*S,.8*S,Y+5.0*S,Y+3.9*S),_box(o,X,Z0+1.9*S,.62*S,.6*S,Y+5.35*S,Y+4.6*S)]
    P['shio_kujira_atama']+=[_pl(o,X,Z0-2.9*S,1.4*S,1.2*S,Y+3.5*S,Y+3.7*S),_pl(o,X,Z0-.2*S,.75*S,1.6*S,Y+3.9*S,Y+5.05*S),_pl(o,X,Z0+2.0*S,.5*S,.65*S,Y+5.1*S,Y+5.4*S)]
    T=((60.8,3.6),(63.,4.05),(66.,4.6),(69.,5.1),(71.5,4.85),(73.3,4.5),(74.6,3.0),(76.,1.9),(79.,.75),(83.,-.25),(86.2,-1.3))
    for (a,ya),(b,yb) in zip(T,T[1:]): c=(a+b)/2;w=float(np.interp(c,(60.6,63,67,71,73.4,75,79,83,86.6),(1.2,2.6,3.5,2.7,1.9,1.6,2.3,3.1,2.3)))*.82;P['shio_kujira_atama'].append(_pl(o,X+(.45*math.sin((c-60)*.21)*min(1,(c-70)/6)*2 if c>70 else 0),c,w,(b-a)/2+.04,ya,yb))
    return C,P
ORG=dict(shio_kujira_se_a=(0,G0,-36.),shio_kujira_se_b=(0,G0,10.),shio_kujira_kubi=(-3.,G0,44.),shio_kujira_yagura=(0,BK,28.),shio_kujira_hari=(-2.5,BK,42.),shio_kujira_atama=tuple(AT))
DS=dict(shio_kujira_se_a='鯨の背骨の後ろ半分。尾は地に付き、人の渡した板を歩いて登れる',shio_kujira_se_b='鯨の背骨の前半分。肋の先が脇に触れる。板が一間落ちている',shio_kujira_kubi='綱に通して吊った首の骨。土手の切れ目を渡る',shio_kujira_yagura='両岸の土手から四本の継ぎ丸太を組んだ大柱。見張りの床と梯子と巻き胴',shio_kujira_hari='給餌の梁。五本継ぎの丸太の先で、桶が骨の口へ塩水を注ぐ',shio_kujira_atama='口を開けた鯨の頭骨。注がれた塩水が顎のあいだで舌になり、海へ垂れている')
F=dict(shio_kujira_se_a=se_a,shio_kujira_se_b=se_b,shio_kujira_kubi=kubi,shio_kujira_yagura=yagura,shio_kujira_hari=hari,shio_kujira_atama=atama)
def wrap(n):
    def g(m): e=F[n](m);o=A(ORG[n],float);m.apply(lambda v:v-o);return e
    return g
COL_,PLT_=atari()
for n in F: I.PART[n]=dict(f=wrap(n),size=(1,1,1),desc=DS[n],col=COL_[n],plat=PLT_[n])
if __name__=='__main__': I.meta();[I.bake(n) for n in ARG0 or I.PART]
