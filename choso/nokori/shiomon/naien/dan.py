"""対の石段の部品。原点は戦いの場の真ん中（y は場の高さ Y0）。 python dan.py [名…] → kitc/<名>.npz
東の段：一度も使われていない。角が立ち、目地がそろう。下の端だけ、基礎ごと折れて沈む
西の段：真ん中が二筋、深く擦り減っている。上の三段だけ残って、あとは割れて流れた。流れた石にも、擦り減りが残る"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));K=H+'/../shiomon/kit';sys.path[:0]=[H,K];ARG=sys.argv[1:];sys.argv=['x']
import ibara as I;from ibara import *;import tochi as TC
from tochi import TOP,FUCHI,RI,TR,KATA,XW,XM0,XM1,XE
I.PART.clear();I.HERE=H;I.MAT.clear();M='stone';hh=lambda x,z:float(TC.at(x,z))
if os.path.exists(H+'/kitc/meta.json'): os.remove(H+'/kitc/meta.json')
def ita(m,w,dep,h,r,kubomi=(),kake=.0,kado=.014,mat=M,ends=(0,0)):
    """段の石ひとつ。原点は上の面の真ん中、+z が鼻。kubomi=[(x,深さ,幅)]。kake は鼻の欠けの多さ。ends は端の割れ（斜めに折れる量）"""
    nx=max(3,int(w/(.12 if kubomi else .16 if kake>.3 else .30)));X=np.linspace(-w/2,w/2,nx+1);L=dep/2;zz=[-L,-L*.45,.10*L,L*.62,L-.055];V=[];bite=np.zeros(nx+1)
    for _ in range(int(r.poisson(kake*w))): c=r.uniform(-w/2,w/2);bite+=r.uniform(.03,.12)*np.exp(-((X-c)/r.uniform(.05,.17))**2)
    for i,x in enumerate(X):
        du=lambda z:-sum(d*math.exp(-((x-a)/s)**2)*(.55+.55*(z+L)/dep) for a,d,s in kubomi);e=kado*(1+.5*r.random())+bite[i]*.6;ex=(ends[0]*(1-i/nx) if ends[0] else 0),(ends[1]*i/nx if ends[1] else 0)
        sh=lambda z,y:x+(ex[0]*(.5+z/dep+.5*(y/h))-ex[1]*(.5-z/dep+.5*(y/h)))
        ring=[(sh(z,0),du(z)+r.normal(0,.0018),z) for z in zz]+[(sh(L,0),du(L)-.15*e,L-e),(sh(L,-e),du(L)-e,L-bite[i]*.25),(sh(L,-h*.55),-h*.55,L-r.normal(.004,.004)),(sh(L,-h),-h,L-.01),(sh(-L,-h),-h,-L)];V+=ring
    n=10;F=[]
    for i in range(nx):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;F+=[(a,b,b+n),(a,b+n,a+n)]
    for j in range(1,n-1): F.append((0,j+1,j));q=nx*n;F.append((q,q+j,q+j+1))
    V=A(V);T=V[A(F)];F=F if (np.cross(T[:,0],T[:,1])*T[:,2]).sum()>0 else [f[::-1] for f in F];m.add(V,F,mat)
def koishi(m,x,z,R,r,mat=M,y=None):
    v=r.normal(size=(int(r.integers(10,17)) if R>.13 else 8,3));v/=np.linalg.norm(v,axis=1)[:,None];q=A([1.2,.72,.95])*r.uniform(.8,1.2,3);a=r.uniform(0,6.28);c,s=math.cos(a),math.sin(a);v=v*q*R;v=np.stack([v[:,0]*c+v[:,2]*s,v[:,1],-v[:,0]*s+v[:,2]*c],1);y=hh(x,z) if y is None else y;m.hull(A([x,y+R*.34,z])+v,mat)
def wari(r,x0,x1,a,b):
    """x0〜x1 を a〜b の長さの石へ割る"""
    o=[x0]
    while o[-1]<x1-.01: l=r.uniform(a,b);o.append(x1 if x1-o[-1]-l<a*.7 else o[-1]+l)
    return list(zip(o[:-1],o[1:]))
def sode(m,x0,x1,z1,r,ware=()):
    """袖の石：段の脇を下る低い壁。腹は切石二段、上に笠石。ware は抜けた所（z の区間）"""
    w=x1-x0;cx=(x0+x1)/2;z=FUCHI-.35
    while z<z1:
        l=r.uniform(.85,1.25);zc=z+l/2;y=TOP-KATA*max(0,zc-FUCHI);nuk=any(a<zc<b for a,b in ware);sl=math.atan(KATA) if zc>FUCHI+.2 else 0;fz=zc>z1-2.6
        if not nuk:
            for s in(0,1): kiriishi(m,(cx+r.normal(0,.012),y-.62+s*.44-.10,zc),(w/2-.10,.215,l/2-.010),r,'stone')
            kiriishi(m,(cx,y-1.25,zc),(w/2-.02,.40,l/2-.006),r,'masonry')
            with m.push(Tr(cx+r.normal(0,.01)+(r.normal(0,.07) if fz else 0),y+.42,zc),Rx(sl+(r.normal(0,.05) if fz else 0)),Rz(r.normal(0,.012))): kiriishi(m,(0,0,0),(w/2+.05,.105,l/2/math.cos(sl)-.008),r)
        else:
            kiriishi(m,(cx,y-.62,zc),(w/2-.02,.44,l/2-.006),r,'masonry');[koishi(m,cx+r.uniform(-.4,.4),zc+r.uniform(-.4,.4),r.uniform(.10,.24),r,y=y-.20) for _ in range(5)]
        z+=l
def higashi(m):
    r=rng(4411);n=19
    for k in range(n):
        z=FUCHI+k*TR;y=TOP-(k+1)*RI;dame=max(0,(k-13)/5.)
        for a,b in wari(r,XM1+.02,XE-.02,1.25,2.3):
            c=(a+b)/2
            if y<hh(c,z+TR/2)-.16 or r.random()<dame*.55: continue
            s=dame*r.uniform(.2,1.);lg=1.*(r.random()<.10*(1-dame)*(k>5))      # 使われないまま、二か所だけ霜で割れた
            with m.push(Tr(c,y-s*.10-.05*lg,z+TR/2+.02+s*.10),Ry(r.normal(0,.035)*dame),Rz(r.normal(0,.05)*dame),Rx(r.normal(.03,.05)*dame)): ita(m,b-a-.010,TR+.05,RI+.03,r,kake=.05+.8*dame,kado=.011)
    sode(m,XE,XE+.95,FUCHI+9.6,r,ware=((FUCHI+5.2,FUCHI+6.6),));sode(m,XM0,XM1,FUCHI+8.4,r)
    # 下の端：折れて散った石。ここだけ瓦礫
    for _ in range(26):
        x=r.uniform(XM1,XE);z=FUCHI+14*TR+r.gamma(2.,.95)
        with m.push(Tr(x,hh(x,z)+r.uniform(.02,.12),z),Ry(r.normal(0,.5)),Rx(math.atan(.45)+r.normal(0,.16)),Rz(r.normal(0,.14))): ita(m,r.uniform(.6,1.5),TR+.05,RI,r,kake=.8,ends=(r.uniform(0,.2),r.uniform(0,.2)))
    for _ in range(90): koishi(m,r.uniform(XM1,XE+1.5),FUCHI+15*TR+r.normal(0,1.9),.05+.20*r.random()**2.2,r)
    for a_,b_ in((12.7,FUCHI+9.6),(-4.1,FUCHI+8.6)):
        for _ in range(9): x=a_+r.normal(0,.7);z=b_+.5+r.normal(0,.8);m.push(Tr(x,hh(x,z)+r.uniform(0,.15),z),Ry(r.uniform(0,6.28)),Rx(r.normal(0,.3)),Rz(r.normal(0,.3)));kiriishi(m,(0,0,0),(r.uniform(.25,.52),r.uniform(.12,.21),r.uniform(.2,.34)),r,'stone');m.S.pop()
        for _ in range(26): koishi(m,a_+r.normal(0,.9),b_+.5+r.normal(0,1.),.06+.2*r.random()**1.8,r)
    # 段の奥に溜まった砂と小石：踏まれないから、崩れずに残る
    for _ in range(70): k=int(r.integers(0,13));koishi(m,XM1+.2+(XE-XM1-.4)*r.beta(.5,.5),FUCHI+k*TR+r.uniform(.04,.14),r.uniform(.02,.055),r,y=TOP-(k+1)*RI)
    return m,dict(aod=.8,rays=26)
class Suteru:      # 描かない受け皿（形は二つの部品に分けるが、乱数の並びは同じにする）
    def __init__(s): s.S=[0]
    def __getattr__(s,k): import contextlib;return (lambda *a,**q:contextlib.nullcontext()) if k=='push' else (lambda *a,**q:None)
class Tsumi(list):
    def pop(s,*a): return None
def nishi(m,gare=0):
    s0=Suteru();s0.S=Tsumi();ms,mk=(s0,m) if gare else (m,s0);m=ms
    r=rng(9127);W1,W2=-15.2,-9.0                       # 人の通った二筋
    for k in range(4):
        z=FUCHI+k*TR;y=TOP-(k+1)*RI
        for a,b in wari(r,XW+.02,XM0-.02,.9,1.9):
            c=(a+b)/2;dan_=k+.9*math.exp(-((c-W1)/2.0)**2)+1.0*math.exp(-((c-W2)/1.7)**2)+r.normal(0,.25)
            if dan_>2.9: continue
            s=max(0,dan_-1.5)/1.4;ku=[(w-c,.105,.50) for w in(W1,W2)]+[(w-c+.55,.055,.36) for w in(W1,W2)]
            with m.push(Tr(c,y-s*.11,z+TR/2+.02+s*.12),Ry(r.normal(0,.05)*s),Rz(r.normal(0,.05)*s),Rx(r.normal(.10,.05)*s)): ita(m,b-a-.018,TR+.05,RI+.03,r,ku,kake=.35+.7*s,kado=.022)
    # 塊のまま滑った段：三段から四段が継がったまま、傾いて止まる
    for x,t,n,w,ry,rz in((-12.3,4.9,4,2.6,.16,.10),(-18.0,6.6,3,2.1,-.22,-.13),(-6.6,8.2,3,1.9,.30,.09)):
        z=FUCHI+t;y=hh(x,z)+.34
        with m.push(Tr(x,y,z),Ry(ry),Rx(.10),Rz(rz)):
            for k in range(n):
                for a,b in wari(r,-w/2,w/2,.8,1.4): m.push(Tr((a+b)/2,(n/2-k)*RI,(k-n/2+.5)*TR));ita(m,b-a-.02,TR+.06,RI+.16,r,[(r.uniform(-.3,.3),.085,.42)],kake=.7,kado=.024);m.S.pop()
    # 流れた段の石：筋に沿って、鼻を下へ向けて重なる。どれも真ん中が窪む
    sx=lambda t,j:(-15.6+.22*t) if j==0 else (-8.8-.16*t);D=[];q=0
    while len(D)<104 and q<4000:
        q+=1;t=1.9+12.6*r.beta(1.25,1.15);j=int(r.integers(2)) if r.random()<.8 else 2;x=(sx(t,j)+r.normal(0,1.1+.10*t)) if j<2 else r.uniform(XW-3-.5*t,XM0-.6);z=FUCHI+t;w=r.uniform(.55,1.65)
        if any(math.hypot(x-a,z-b)<.34*(w+c) for a,b,c in D) or x>XM0-.5: continue
        D.append((x,z,w));gx=(hh(x+.6,z)-hh(x-.6,z))/1.2;gz=(hh(x,z+.6)-hh(x,z-.6))/1.2;g=math.hypot(gx,gz);a=math.atan2(-gx,-gz)+(r.normal(0,.45) if r.random()<.72 else r.uniform(-1.6,1.6));tl=math.atan(g)*math.cos(a-math.atan2(-gx,-gz))
        with m.push(Tr(x,hh(x,z)+r.uniform(.06,.24),z),Ry(a),Rx(tl+r.normal(0,.20)),Rz(r.normal(0,.17))): ita(m,w,TR+.05,RI,r,[(r.uniform(-.25,.25)*w,r.uniform(.05,.11),.40)] if r.random()<.75 else (),kake=1.1,kado=.026,ends=(r.uniform(0,.22),r.uniform(0,.22)))
    m=mk
    # 割れ石と下地の荒石：段の石の後ろ（上の側）に溜まり、裾で広がる
    for i in range(330):
        if i<200: x,z,w=D[r.integers(len(D))];x+=r.normal(0,.55);z+=r.normal(-.35,.5)
        else: t=1.7+14*r.beta(2.,1.2);x=r.uniform(XW-4-.8*t,XM0-.3);z=FUCHI+t
        koishi(m,x,z,.05+.30*r.random()**2.4,r,mat='stone' if r.random()<.6 else 'rock')
    # 隙間を埋める割れ栗：大きい石の上の側に堰き止められ、筋に沿って流れ、裾へ行くほど広い
    W0=[(x+r.normal(0,.5*w+.1),z-r.gamma(1.6,.22),.07+.20*r.random()**1.8) for x,z,w in(D[int(i)] for i in r.integers(len(D),size=430))]
    for i in range(520): t=1.75+13.5*r.beta(1.05,1.2);j=int(r.integers(2));W0.append((sx(t,j)+r.normal(0,.7+.13*t),FUCHI+t,.07+.24*r.random()**1.9))
    for x,z,R in W0:
        if XW-5<x<XM0-.15 and z>FUCHI+1.75: koishi(m,x,z,R,r,mat='stone' if r.random()<.7 else 'rock')
    for _ in range(230): a=r.uniform(-.1,1.9);d=r.uniform(1.5,17);koishi(m,XW-d*math.cos(a-.35),FUCHI+d*math.sin(a-.35)*.9,.09+.50*r.random()**2.3,r,mat='rock' if r.random()<.6 else 'stone')
    m=mk if gare else ms
    return m,dict(aod=.8,rays=24)
MI=(-15.2,-9.0);SH=.15          # 人の通った二筋。敷居の高さ
def hashira(m,x,z,r,kizu=0,uchi=1):
    """段の口に立つ石の柱。kizu は、段の側の角が手で擦れて丸く窪んだ深さ(m)。uchi は段の側の向き（+1/-1）"""
    h=1.42;w=.27;n=16;rows=[]
    for k in range(n+1):
        y=-.35+(h+.35)*k/n;t=math.exp(-((y-1.08)/.17)**2)*kizu+(.45*kizu if y>1.3 else 0);row=[]
        for sx,sz in((-1,-1),(1,-1),(1,1),(-1,1)):
            for c in(0,1):
                e=.018 if not kizu else .034;px=sx*w;pz=sz*w;a=sx*e if (c==0)!=(sx*sz>0) else 0;b=sz*e if (c==0)==(sx*sz>0) else 0;q=t if sx==uchi and sz<0 else t*.30 if sx==uchi or sz<0 else 0;row.append((px-a-sx*q*.8,y,pz-b-sz*q))
        rows.append(row)
    W_=len(rows[0]);V=[p for q in rows for p in q];F=[]
    for k in range(n):
        for a in range(W_): b=(a+1)%W_;p=k*W_;F+=[(p+a,p+W_+a,p+W_+b),(p+a,p+W_+b,p+b)]
    c=len(V);V.append((0,h+.05,0));F+=[(n*W_+a,c,n*W_+(a+1)%W_) for a in range(W_)]
    V=A(V);T=V[A(F)];F=F if (np.cross(T[:,0],T[:,1])*T[:,2]).sum()>0 else [f[::-1] for f in F]
    with m.push(Tr(x,TOP,z)): m.add(V,F,M)
def fuchi(m):
    """場の縁の敷居（高さ15cm）と、段の口の柱。場の中から見える：東は一本の真っすぐな線、西は二か所が U の字に擦り減る"""
    r=rng(77)
    for a,b in wari(r,XW-.1,XE+.95,1.1,1.9):
        c=(a+b)/2;w=c<XM0
        if any(abs(c-x)<.0 for x in MI): continue
        with m.push(Tr(c+(0 if not w else r.normal(0,.01)),TOP+SH-(0 if not w else r.uniform(0,.012)),FUCHI-.25),Ry(r.normal(0,.004 if not w else .014))): ita(m,b-a-.010,.58,RI+.16,r,[(q-c,SH-.012,.52) for q in MI]+[(-9.0+1.0-c,.05,.4)] if w else (),kake=.6 if w else .04,kado=.026 if w else .010)
    for x,k,u in((XW-.05,.095,1),(XM0-.10,.115,-1),(XM1+.10,0.,1),(XE+.02,0.,-1)): hashira(m,x,FUCHI-.98,r,k,u)
    return m,dict(aod=.6,rays=26)
def heri(m,x,out,Zs,seed):
    """落ちる側の縁：欠けた縁石。外へずり落ちかけた石、抜けた跡、割れ残り。覗けば谷"""
    r=rng(seed)
    for z0,z1 in Zs:
        for a,b in wari(r,z0,z1,.7,1.5):
            c=(a+b)/2;u=r.random()
            if u<.24:      # 抜けた跡：下地の割れ石だけ
                for _ in range(5): R_=r.uniform(.05,.13);koishi(m,x+out*r.uniform(-.30,-.02),r.uniform(a,b),R_,r,y=TOP-.03)
                continue
            s=r.uniform(.4,1.) if u<.46 else 0.       # ずり落ちかけ
            with m.push(Tr(x+out*(.02+s*.20),TOP+.11-s*.07,c),Ry(out*pi/2+r.normal(0,.02+.12*s)),Rx(s*r.uniform(.10,.24)),Rz(r.normal(0,.02+.05*s))): ita(m,b-a-.014,r.uniform(.40,.52),.40,r,(),kake=1.5,kado=.03,ends=(r.uniform(0,.12)*(u>.8),0))
    return m,dict(aod=.6,rays=24)
L_=13*TR/2;plat=[dict(x=(XM1+XE)/2,z=FUCHI+L_,a=0,w=(XE-XM1)/2,l=L_,y0=TOP-RI*.5,y1=TOP-RI*13.5)]
def ncol(x0,x1,t1,ware=()): return [dict(x=(x0+x1)/2,z=FUCHI-.35+i+.5,w=(x1-x0)/2,l=.5,h=TOP-KATA*max(0,i+.15)+(-.12 if any(a<i+.15<b for a,b in ware) else .50),b=TOP-KATA*max(0,i+.15)-2.4) for i in range(int(t1))]
sp=lambda y,x0,x1,z,l:dict(x=(x0+x1)/2,z=z,a=0,w=(x1-x0)/2,l=l,y0=y,y1=y,t=1)
I.PART['oto_mina_higashi']=dict(f=higashi,size=(18,10,14),desc='内苑の南、対の石段の東。一度も使われず、角が立つ',col=ncol(XE,XE+.95,9.6,((4.9,6.9),))+ncol(XM0,XM1,8.4),plat=plat)
I.PART['oto_mina_nishi']=dict(f=nishi,size=(36,16,22),desc='内苑の南、対の石段の西。二筋に擦り減り、崩れて流れた',col=[],plat=[dict(x=(XW+XM0)/2,z=FUCHI+TR,a=0,w=(XM0-XW)/2,l=TR,y0=TOP-RI*.5,y1=TOP-RI*2.5)])
I.PART['oto_mina_gareki']=dict(f=lambda m:nishi(m,1),size=(40,16,24),desc='内苑の南、崩れた西の段から流れた割れ栗',col=[],plat=[])
I.PART['oto_mina_fuchi']=dict(f=fuchi,size=(34,2,2),desc='内苑の南の縁の敷居と、段の口の四本の柱',col=[dict(x=x,z=FUCHI-.98,w=.27,l=.27,h=TOP+1.4,b=TOP-.5) for x in(XW-.05,XM0-.10,XM1+.10,XE+.02)],plat=[])
I.PART['oto_mina_heri_w']=dict(f=lambda m:heri(m,-19.98,-1,((-14.6,-9.2),(1.6,11.4)),31),size=(42,1,30),desc='内苑の西の、落ちる縁の欠けた石',col=[],plat=[])
I.PART['oto_mina_heri_e']=dict(f=lambda m:heri(m,19.98,1,((-12.4,-8.6),(.8,9.2)),47),size=(42,1,26),desc='内苑の東の、落ちる縁の欠けた石',col=[],plat=[])
if __name__=='__main__':
    I.meta();[I.bake(n) for n in ARG or I.PART]
