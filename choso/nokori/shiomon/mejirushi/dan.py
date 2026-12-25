"""登りの途中で息をつぐ段、四つ。一つずつ、石も由来も違う。 python dan.py [名…] → kitc/
 dan_kane  雪の急な縁：落ちて斜面に刺さった鐘楼の隅。切石の段が二つ
 dan_kuro  黒い下り：束で折れた玄武岩の柱。高い束と低い束
 dan_michi 黒の横切り：鉱車を曳き上げた、片側だけ石を積んだ坂道。轍が残る
 dan_tana  並び立つ灯の壁：岩棚。先に登った人の鉄の杭と、切れた綱
原点＝棚の上の面の中心。y=0 が上の面、+z＝谷の側（dan_michi だけ、世界の向きのまま。原点は道の東の端 (1859.5, 73.0, 205)）"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from dougu import *
from toride import _b,_p
I.PART.clear();I.HERE=H;I.MAT.clear()
I.MAT.update({'v_dan_kane':dict(tex='stone',scale=.55,bump=1.1,tint=[1.02,1.0,.97],soil=.35,note='落ちた鐘楼の切り石'),'v_dan_kuro':dict(tex='basalt',scale=.42,bump=1.15,tint=[1.38,1.33,1.26],soil=.3,note='折れた柱の岩'),'v_dan_tsumi':dict(tex='basalt',scale=.62,bump=1.2,tint=[1.62,1.53,1.42],soil=.5,note='鉱車の道の積み石'),'v_dan_tana':dict(tex='rock',scale=.24,bump=1.2,tint=[.92,.9,.86],soil=.2,note='雪の壁の岩棚')});B.MATS.update(I.MAT)
JI=json.load(open(H+'/dan_ji.json'))
def ji(k):                                      # 世界の座標 → 地面の高さ
    d=JI[k];G=A(d['h'],float);nz,nx=G.shape
    def f(x,z):
        u=min(max((x-d['x0'])*4,0),nx-1.001);v=min(max((z-d['z0'])*4,0),nz-1.001);i,j=int(u),int(v);a,b=u-i,v-j;return float(G[j,i]*(1-a)*(1-b)+G[j,i+1]*a*(1-b)+G[j+1,i]*(1-a)*b+G[j+1,i+1]*a*b)
    return f
# 置き場：世界の x,z、上の面の高さ、向き
OKI=dict(dan_kane=(-1092.35,-1732.55,272.0,-pi/2,'a'),dan_kuro=(2132.1,10.75,180.0,0.,'b'),dan_michi=(1859.5,205.0,73.0,0.,'c'),dan_tana=(-387.15,-1943.0,324.0,-pi/2-.10,'d'))
def loc(n):                                     # 部品の中の (x,z) → 地面の高さ（上の面から）
    X,Z,Y,a,k=OKI[n];g=ji(k);c,s=math.cos(a),math.sin(a);return lambda x,z:g(X+x*c+z*s,Z-x*s+z*c)-Y
def yuki(m,x0,x1,z0,z1,top,sd,oku=.24,te=-.02,s=.10,uchi=None):
    """石の上に残った雪。山の側（-z）ほど厚く吹き溜まり、縁は風で痩せて、石が見える"""
    f=B.vn2(sd,1.);N=lambda a,b:float(f(A([a]),A([b]))[0]);nx,nz=int((x1-x0)/s),int((z1-z0)/s);T=np.zeros((nx+1,nz+1));V=np.zeros((nx+1,nz+1,3))
    for i in range(nx+1):
        for j in range(nz+1):
            x=x0+(x1-x0)*i/nx;z=z0+(z1-z0)*j/nz;u=j/nz;q_=u+1.15*N(x*.62+sd,z*.4)+.5*N(x*1.9,z*1.6+sd);t=te+oku*max(0,1-q_*1.35)**1.5+.16*N(x*.8+3,z*.8)+.06*N(x*2.3,z*2.3+7);e=min(x-x0,x1-x,z1-z)+.10*N(x*2.7,z*2.7+3)
            if uchi: e=min(e,uchi(x,z)+.08*N(x*3.1+5,z*3.1))
            t=min(t,-.02+e*.8);T[i,j]=t;V[i,j]=(x,top(x,z)+max(t,-.03)+.012*N(x*6,z*6)*(t>0),z)
    n=np.cross(np.gradient(V,axis=0),np.gradient(V,axis=1));n/=np.linalg.norm(n,axis=-1)[...,None]+1e-9;n*=np.where(n[...,1:2]<0,-1,1);F=[]
    for i in range(nx):
        for j in range(nz):
            q=[i*(nz+1)+j,i*(nz+1)+j+1,(i+1)*(nz+1)+j+1,(i+1)*(nz+1)+j]
            if max(T[i,j],T[i,j+1],T[i+1,j+1],T[i+1,j])>.0: F+=[(q[0],q[1],q[2]),(q[0],q[2],q[3])]
    raw(m,'snow',V.reshape(-1,3),F,np.zeros((V.size//3,2)),n.reshape(-1,3))
def kane(m):
    r=rng(701);g=loc('dan_kane')
    def tsumu(cx,w,z0,z1,top,ph,kake_=()):         # 切石の積み：外の三面だけを石で、芯は一つの塊
        y=top;k=ph
        while y>top-6.5:
            h=.50 if k else .30;k+=1;o=.03*(k%2);hs=h/2
            for side in(0,1,2):                 # 0 谷の面、1・2 両の脇
                L=(2*w if side==0 else z1-z0);u=-(.34 if k%2 else 0)
                while u<L-.05:
                    a=max(u,0);b_=min(L,u+r.uniform(.72,1.12));u=b_
                    if L-b_<.28: b_=L;u=L
                    c=(a+b_)/2;hl=(b_-a)/2-.010
                    if side==0: x,z=cx-w+c,z1-.24;H_=(hl,hs-.008,.27)
                    else: x,z=cx+(1 if side==1 else -1)*(w-.24),z0+c;H_=(.27,hs-.008,hl)
                    if y<g(x,z+.2)-.6 or g(x,z)>y+.1: continue
                    if r.random()<.09 and k>ph+2: continue      # 抜け落ちた石
                    if any(math.hypot(x-kx,(y-ky)*1.2)+abs(z-kz)*.6<kr for kx,ky,kz,kr in kake_): continue      # 落ちた時に欠けた角
                    x+=(x-cx)/w*abs(r.normal(0,.035));z+=abs(r.normal(0,.045))
                    m.push(Tr(x+r.normal(0,.012),y-hs+r.normal(0,.006),z+r.normal(0,.012)),Ry(r.normal(0,.012)));kiriishi(m,(0,0,0),H_,r,'v_dan_kane' if r.random()>.2 else 'stone');m.S.pop()
            y-=h
        m.box((cx,top-3.35,(z0+z1)/2),(w-.36,3.2,(z1-z0)/2-.36),'v_dan_kane',ch=.02)
        u=cx-w
        while u<cx+w-.05:                       # 上の面の敷石
            b_=min(cx+w,u+r.uniform(.62,.98));b_=cx+w if cx+w-b_<.3 else b_;q=z0
            while q<z1-.55:
                e=min(z1-.50,q+r.uniform(.6,1.1));e=z1-.50 if z1-.5-e<.3 else e;kiriishi(m,((u+b_)/2,top-.10+r.normal(0,.007),(q+e)/2),((b_-u)/2-.012,.10,(e-q)/2-.012),r,'v_dan_kane');q=e
            u=b_
    m.push(Rx(.035),Rz(-.022));tsumu(0,1.95,-1.75,1.75,0,0,((2.0,-.75,1.6,.85),(-2.0,-3.2,1.5,.9)));m.S.pop()
    m.push(Tr(3.05,0,.4),Ry(.10),Rz(.02),Tr(-3.05,0,-.4));tsumu(3.05,1.18,-1.05,1.95,-2.05,1,((4.2,-2.5,1.8,.7),));m.S.pop()
    # 鐘楼の窓の弧の付け根が、谷の側の角に一つだけ残る
    for i in range(5):
        t=.10+i*.215;R=1.45;x=-1.62+R*(1-math.cos(t));y=.02+R*math.sin(t);m.push(Tr(x,y+.10,1.38),Rz(-t));kiriishi(m,(0,0,0),(.27,.155,.30-.012*i),r,'v_dan_kane');m.S.pop()
    kiriishi(m,(-1.60,.02,1.38),(.33,.09,.34),r,'stone')
    # 割れて転がった石
    for x,z,s in((-2.9,.9,.36),(1.5,2.75,.42),(4.75,1.3,.33),(.2,3.3,.27),(-1.4,3.0,.31)):
        y=g(x,z);m.push(Tr(x,y+s*.35,z),Ry(r.uniform(0,3)),Rx(r.normal(.3,.2)),Rz(r.normal(0,.3)));kiriishi(m,(0,0,0),(s*1.2,s*.62,s*.8),r,'v_dan_kane');m.S.pop()
    yuki(m,-1.93,1.93,-1.85,1.70,lambda x,z:-.035*z-.022*x+.005,31,.42)
    yuki(m,1.98,4.1,-1.0,1.9,lambda x,z:-2.045+.02*(x-3.05),37,.34)
    for x0,x1,z,s_ in((-2.6,2.2,2.0,41),(1.9,4.6,2.3,43)): yuki(m,x0,x1,z-.25,z+1.0,lambda x,z:g(x,z)+.03,s_,.34,.05)      # 根もとの吹き溜まり
    return m,dict(aod=.8,rays=24)
def _hako(x,z,R,r,i): return (x,z)
def kuro(m):
    r=rng(713);g=loc('dan_kuro');R=.44;dx=R*math.sqrt(3);dz=R*1.5
    f=B.vn2(5,1.);N=lambda a,b:float(f(A([a]),A([b]))[0])
    for j in range(-6,6):
        for i in range(-9,6):
            x=i*dx+(j%2)*dx/2;z=j*dz-.1;hi=abs(x)<1.98 and -1.75<z<1.75;lo=-5.0<x<-2.2 and -.35<z<2.75;ue=-1.75<x<1.75 and -3.6<z<=-1.75
            y0=g(x,z)
            if hi: top=.0+r.normal(0,.016)
            elif lo: top=-2.45+r.normal(0,.016)
            elif ue: top=3.35+r.normal(0,.016)
            else:                               # 束の外側：不揃いに折れた柱
                near=min(max(abs(x)-1.98,0)+max(abs(z)-1.75,0),max(abs(x+3.6)-1.4,0)+max(abs(z-1.2)-1.55,0)+0)
                if near>1.15 or r.random()<.18: continue
                base=0 if max(abs(x)-1.98,0)+max(abs(z)-1.75,0)<=near+.01 else -2.45
                top=base-.35-1.25*near*r.uniform(.7,1.8)
                if z<-1.75: top=min(top,y0+r.uniform(.05,.45))
            if top<y0+.06 and not(hi or lo or ue): continue
            bot=min(y0,g(x,z+.5))-.7;tl=(r.normal(0,.010),r.normal(0,.010));ph=pi/6+r.normal(0,.03);ring_=[(math.cos(ph+q*pi/3),math.sin(ph+q*pi/3)) for q in range(6)];rr=R*r.uniform(.955,.995);y=top;k=0;sx=sz=0
            wob=[r.uniform(.94,1.04) for _ in range(6)]
            while y>bot:                        # 横の割れ目ごとに、少しずれる
                h=min(r.uniform(.45,1.15),y-bot) if y-bot>.5 else y-bot+.01;e=.022;a=[(x+sx+rr*wob[q]*c,z+sz+rr*wob[q]*s) for q,(c,s) in enumerate(ring_)]
                kt=[r.uniform(0,.10) if (k==0 and r.random()<.35) else 0 for _ in range(6)]
                P=[(px+(px-x)*-e/R,y-kt[q]*(.3 if hi or lo or ue else 1.6),pz+(pz-z)*-e/R) for q,(px,pz) in enumerate(a)]+[(px,y-e-kt[q]*(.3 if hi or lo or ue else 1.6),pz) for q,(px,pz) in enumerate(a)]+[(px,y-h+.012,pz) for px,pz in a];m.hull([A(p,float) for p in P],'v_dan_kuro' if (i*5+j*3+k)%7 else 'basalt');y-=h;k+=1;sx+=r.normal(0,.010);sz+=r.normal(0,.010)
    # 折れて寝た柱：束の足もとに三本
    for x,z,q,L in((1.4,2.9,.25,1.5),(-1.5,3.5,2.1,1.1),(-4.6,3.5,.9,1.3)):
        y=g(x,z)+R*.62;m.push(Tr(x,y,z),Ry(q),Rz(r.normal(0,.12)));m.hull([A([s_*L*(1-.06*(k_%2)),math.sin(k_*pi/3)*R*.86,math.cos(k_*pi/3)*R*.86]) for s_ in(-1,1) for k_ in range(6)],'v_dan_kuro');m.S.pop()
    return m,dict(aod=.7,rays=24)
# 鉱車の道：東の端から西へ、世界の x に沿って。内の縁は地面へ、外の縁は積み石
ML=18.3;MW=3.0
def my(u): return 11.0*u/ML                    # 端からの長さ → 上がり
def mz(u):                                      # 内の縁の z（拠点 205 から）
    return float(np.interp(u,[0,3,6,9,12,15,16.8,18.3],[-1.35,-1.25,-1.40,-1.45,-1.35,-1.55,-2.2,-3.0]))
def michi(m):
    r=rng(727);g=loc('dan_michi');f=B.vn2(9,1.);N=lambda a,b:float(f(A([a]),A([b]))[0]);W=MW
    nu,nw=74,14;P=[]
    for i in range(nu+1):                       # 踏み固めた上の面。轍が二本、真ん中に曳く人の足の窪み
        u=ML*i/nu;row=[]
        for j in range(nw+1):
            t=j/nw;z=mz(u)-.35+(W-.05)*t;d=0
            for c in(.30,.74): d+=.085*math.exp(-((t-c)/.045)**2)
            d+=.035*math.exp(-((t-.52)/.10)**2);y=my(u)-d+.030*N(u*1.7,t*4)+.018*N(u*5.,t*9)+(.10*max(0,.12-t)/.12);row.append((-u,y,z))
        P.append(row)
    grid(m,'v_dan_tsumi',P,np.zeros((nu+1,nw+1,2)),flip=0)
    u=-.2                                       # 外の面：上は小さく下は大きい、据わりの悪い野面の石
    cols=[]
    y_top=lambda u:my(u)
    lev=0.
    for k in range(14):
        h=.20+.028*k;u=-.1-(k%2)*.3
        while u<ML+.1:
            w=r.uniform(.34,.62)+.03*k;c=u+w/2;u+=w
            if c>ML+.15: break
            yc=my(min(max(c,0),ML))-lev-h/2;zc=mz(min(max(c,0),ML))+W-.42+.055*k*.6+r.normal(0,.03);gy=g(-c,zc+.25)
            if yc+h/2<gy-.45: continue
            if k==0 and 7.2<c<9.0: continue     # 縁石が落ちた所
            if 0<k<3 and 7.7+.3*k<c<8.7-.2*k: continue
            m.push(Tr(-c,yc,zc),Ry(r.normal(0,.05)),Rz(-math.atan2(11.,ML)*(1. if k<2 else .55)+r.normal(0,.03)),Rx(-.10));kiriishi(m,(0,0,0),(w/2*1.03,h/2*1.06,.30+.02*k),r,'v_dan_tsumi' if r.random()>.25 else 'basalt');m.S.pop()
        lev+=h
    for i in range(12):                         # 芯
        u0,u1=ML*i/12,ML*(i+1)/12;c=(u0+u1)/2;m.push(Tr(-c,my(c)-3.2,mz(c)+W/2-.45),Rz(-math.atan2(11.,ML)*0));m.box((0,3.2-1.05,0),(ML/24+.05,.62,W/2-.42),'v_dan_tsumi');m.S.pop()
    for c,s in((8.0,.30),(8.7,.24),(7.5,.20),(9.3,.17)):    # 落ちた縁石
        z=mz(c)+W+1.1+(c*7%1)*.9;y=g(-c,z);m.push(Tr(-c,y+s*.4,z),Ry(c),Rx(.4),Rz(.2));kiriishi(m,(0,0,0),(s*1.2,s*.7,s*.8),r,'v_dan_tsumi');m.S.pop()
    for c in(.6,17.4):                          # 上と下の口に、綱を掛けた石の杭。綱の跡が首を細くした
        x,z=-c,mz(c)+W-.35;y=my(c);m.lathe([(.0,y+.92),(.13,y+.90),(.17,y+.78),(.125,y+.60),(.115,y+.52),(.17,y+.38),(.21,y+.1),(.24,y-.5)],8,'v_dan_tsumi',wob=.05,seed=int(c*10)) if False else m.tube([(x,y-.5,z),(x,y+.36,z),(x+.01,y+.50,z),(x+.01,y+.62,z),(x,y+.74,z),(x-.01,y+.92,z)],[.23,.19,.135,.13,.18,.13],8,'v_dan_tsumi',rough=.06,seed=int(c*10))
    return m,dict(aod=.7,rays=24)
def tana(m):
    r=rng(739);g=loc('dan_tana');f=B.vn2(21,1.);f2=B.vn2(23,1.)
    def fn(p):
        p=A(p);x,y,z=p[0],p[1],p[2];sh=x.shape;n=np.reshape(f(x.ravel()*.9+y.ravel()*.35,z.ravel()*.9-y.ravel()*.3),sh);n2=np.reshape(f2(x.ravel()*2.3+y.ravel()*.6,z.ravel()*2.3+y.ravel()*.9),sh);n3=np.reshape(f(x.ravel()*.6+31,y.ravel()*1.6+z.ravel()*.5),sh)
        # 山から突き出た一続きの岩。上は割れて平ら、谷の面は横の層で段々に痩せ、下で地面へ入る
        R=[(0.,1.95,.02),(.72,1.72,.05),(1.5,1.62,.10),(2.42,1.86,-.05),(3.55,1.90,.0),(4.62,1.62,.06),(5.42,1.95,.0)];d=np.full(sh,-9.)      # 谷の側の輪郭：角の向きと、芯からの距離（不揃いの七角）
        for q,k,ln in R: d=np.maximum(d,x*np.cos(q)+z*np.sin(q)-(k+.20*n+ln*n3)+(.10+.16*np.sin(q))*np.clip(-y-.75,0,9)*(.55+.45*n3))
        d=d+.10*np.clip(np.sin(y*3.1+1.3*n3+.4*x),-.2,1)*(y<-.25);d=np.maximum(d*.82,y)
        step=np.abs(np.mod(y*1.35+.55*n+.18*x,1)-.5);wa=np.abs(x*.8+z*.35+.35*n3-.55)       # 横の割れ目と、縦の大きな割れ
        return d+.045*n2-.0+.085*np.exp(-(step/.06)**2)*(y<-.16)+.16*np.exp(-(wa/.05)**2)*np.clip(-y*.5,0,1)
    def cut(p): return (lambda p:np.maximum(fn(p),p[1]+.012+.018*np.sin(p[0]*2.1)*np.cos(p[2]*1.7)))(A(p))
    m.sdf(cut,(-2.6,-5.6,-2.4),(2.6,.25,2.6),.095,6400,'v_dan_tana')
    yuki(m,-1.75,1.72,-1.75,1.55,lambda x,z:-.006,51,.46,uchi=lambda x,z:min(k-x*math.cos(q)-z*math.sin(q) for q,k in((0,1.8),(.72,1.6),(1.5,1.5),(2.42,1.75),(3.55,1.78),(4.62,2.4),(5.42,1.9)))-.12);yuki(m,-2.0,2.0,1.1,2.4,lambda x,z:max(g(x,z)+.03,-6),53,.3,.04)
    # 鉄の杭と、上から切れて垂れた綱
    m.tube([(.42,-.25,.92),(.40,.30,.95),(.36,.62,1.00)],[.030,.028,.026],6,'iron',seed=3);m.tube([(.36+.075*math.cos(t),.60,1.0+.075*math.sin(t)) for t in np.linspace(0,2*pi,9)[:-1]],.014,5,'iron',closed=True)
    maki(m,(.385,.42,.965),(-.05,1,.05),.03,3,r,w=.028);m.tube([(.40,.42,1.0),(.55,.16,1.25),(.62,.03,1.52),(.66,-.10,1.80),(.67,-.55,1.93),(.63,-1.25,1.95),(.66,-1.9,1.93)],[.022]*6+[.034],5,'thatch',rough=.1,seed=4)
    m.tube([(.62,.035,1.45),(.95,.02,1.30),(1.10,.022,.95),(.86,.02,.72)],[.022,.022,.022,.03],5,'thatch',rough=.1,seed=5)
    return m,dict(aod=.9,rays=24)
DS=dict(dan_kane=('落ちて斜面に刺さった鐘楼の隅。切石の段が二つ、息をつげる',kane),dan_kuro=('束で折れた黒い柱の岩。高い束と低い束が段になる',kuro),dan_michi=('鉱車を曳き上げた坂道。片側だけ石を積み、轍が残る',michi),dan_tana=('雪の壁の岩棚。鉄の杭に、切れた綱が残る',tana))
_t=.035*1.75
COL=dict(dan_kane=[_b(0,0,1.93,1.73,-.06,-7),_b(3.05,.45,1.16,1.48,-2.1,-7),_b(-1.55,1.38,.30,.30,.62,-1)],
 dan_kuro=[_b(0,0,2.1,1.85,-.05,-8),_b(-3.6,1.2,1.45,1.6,-2.5,-8),_b(0,-2.65,1.75,.9,3.3,-3)],
 dan_michi=[_b(-ML*(i+.5)/12,mz(ML*(i+.5)/12)+MW/2-.37,ML/24,MW/2-.02,my(ML*i/12)-.45,-3+my(ML*i/12)-3.2) for i in range(12)],
 dan_tana=[_b(0,.05,1.9,1.8,-.06,-1.2),_b(-.75,.1,.8,1.2,-1.1,-6),_b(1.05,-.2,.65,1.2,-1.1,-6)])
def _mp():
    L=[];n=9
    for i in range(n):
        a,b=ML*i/n,ML*(i+1)/n;za,zb=mz(a)+MW/2-.37,mz(b)+MW/2-.37;c=(a+b)/2;L.append(_p(-c,(za+zb)/2,MW/2,math.hypot(b-a,zb-za)/2+.12,my(a)-.03,my(b)-.03,round(math.atan2(-(b-a),zb-za),4)))
    return L
PLT=dict(dan_kane=[_p(0,0,1.95,1.75,_t,-_t),_p(3.05,.45,1.18,1.5,-2.05)],dan_kuro=[_p(0,0,2.1,1.85,0),_p(-3.6,1.2,1.45,1.6,-2.45),_p(0,-2.65,1.75,.95,3.35)],dan_michi=_mp(),dan_tana=[_p(0,.05,1.9,1.8,-.012)])
for n,(d,f) in DS.items(): I.PART[n]=dict(f=f,size=(1,1,1),desc=d,col=COL[n],plat=PLT[n])
if __name__=='__main__': I.meta();[I.bake(n) for n in ARG0 or I.PART]
