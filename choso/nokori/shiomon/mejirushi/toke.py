"""6 溶ける迷路の塩の壁：引き潮に立つ13枚。一枚ずつ、高さ・傾き・抉れ・抜けた窓が違う。python toke.py [名…] → kitc/   原点＝壁の列の中心の地面、+x＝列の向き（長さ9m）"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from dougu import *
I.PART.clear();I.HERE=H;I.MAT.clear();T_=dict(uvtex='v_tokeshio',bump=1.1,detail='rock',detailScale=1.2,soil=.75);I.MAT.update({'v_tokeshio':dict(T_,note='溶けて流れ、また固まった塩'),'v_tokeshio_ura':dict(T_,soil=.9,tint=[.80,.75,.67],note='溶けた塩の足もと。泥と潮の跡'),'v_shio_ishi':dict(tex='stone',scale=.8,bump=.9,tint=[2.9,2.75,2.5],soil=.5,note='溶け残った塩の切り石'),'v_shio_kabe':dict(tex='salt',scale=.24,bump=.9,tint=[1.08,1.06,1.02],soil=0,note='壁と縄に噴いた塩')});B.MATS.update(I.MAT)
P0=2.4
def toi(r,k,a,b): return np.sort(r.uniform(a,b,k))
# 名: (種, 頂の線 [(x,高さ)…], 傾き, 窓 [(x,y,幅,丈)…], 癖)   癖 taore=倒れた塊、kasa=笠だけ残る
KB=dict(
 a=(1,[(-4.6,3.2),(-3.4,4.3),(-1.6,3.9),(.4,4.9),(2.2,4.2),(3.6,4.6),(4.6,3.0)],.05,[(-1.9,1.5,.42,.9)],''),
 b=(2,[(-4.6,4.4),(-3.0,5.3),(-1.4,4.6),(-.2,2.9),(1.0,3.0),(2.6,4.3),(4.6,3.7)],-.07,[],''),
 c=(3,[(-4.6,2.6),(-3.2,3.6),(-2.0,3.4),(-.9,1.2),(.6,.75),(1.9,1.5),(3.0,3.9),(4.6,3.4)],.03,[],'taore'),
 d=(4,[(-4.6,3.8),(-2.8,3.5),(-1.2,4.6),(.6,5.6),(1.8,4.9),(3.4,3.4),(4.6,3.9)],.10,[(2.6,1.35,.36,1.1),(-3.2,2.0,.26,.5)],''),
 e=(5,[(-4.6,3.5),(-3.6,3.9),(-2.2,3.1),(-.6,3.4),(1.0,4.4),(2.8,4.9),(4.6,4.1)],-.04,[(.2,1.1,.62,.8)],''),
 f=(6,[(-4.6,4.0),(-3.1,3.6),(-1.7,.8),(-.2,.55),(1.2,.7),(2.7,2.9),(4.6,4.2)],.06,[],'kasa'),
 g=(7,[(-4.6,3.1),(-3.0,4.9),(-1.9,5.4),(-.8,4.1),(.9,3.6),(2.5,4.0),(4.6,3.3)],-.11,[(1.6,1.7,.30,.9)],''),
 h=(8,[(-4.6,4.6),(-3.3,4.1),(-1.8,4.4),(.0,3.3),(1.7,3.9),(3.2,5.2),(4.6,4.5)],.02,[],''),
 i=(9,[(-4.6,2.9),(-3.4,3.3),(-2.3,4.6),(-.9,4.9),(.8,3.7),(2.0,1.1),(3.2,.9),(4.6,2.6)],.08,[],'taore'),
 j=(10,[(-4.6,3.6),(-2.9,4.0),(-1.0,3.5),(.7,4.0),(2.3,3.6),(3.5,4.1),(4.6,3.5)],-.05,[(-2.6,1.2,.5,.7),(1.9,1.6,.34,1.0)],''),
 k=(11,[(-4.6,4.2),(-3.7,5.0),(-2.4,5.5),(-1.1,4.7),(.6,4.4),(2.4,3.2),(4.6,2.9)],.12,[],''),
 l=(12,[(-4.6,3.3),(-3.2,3.0),(-1.5,3.7),(.2,5.0),(1.3,5.2),(2.9,4.4),(4.6,4.7)],-.08,[(-.6,1.4,.40,1.2)],''),
 n=(14,[(-2.3,2.6),(-1.2,3.9),(.1,4.4),(1.2,3.3),(2.3,2.4)],.06,[],''),
 o=(15,[(-2.3,4.1),(-1.0,4.6),(.3,3.4),(1.3,2.0),(2.3,1.2)],-.05,[(-.6,1.5,.30,.8)],''),
 p=(16,[(-2.3,3.4),(-1.1,3.0),(.0,3.9),(1.0,4.9),(2.3,3.6)],.09,[],''),
 m=(13,[(-4.6,3.9),(-3.0,3.4),(-1.3,3.9),(.4,3.5),(2.0,4.5),(3.3,4.8),(4.6,3.6)],.04,[(3.0,1.9,.28,.6)],''))
def kabe(m,q):
    sd,L,kat,mado,kuse=KB[q];HL=L[-1][0]+.02;SM=HL<3;r=rng(300+sd);f1=B.vn2(sd*7+1,1.);f2=B.vn2(sd*7+2,1.);N1=lambda a,b:float(f1(A([a]),A([b]))[0]);N2=lambda a,b:float(f2(A([a]),A([b]))[0]);X_=[p[0] for p in L];Y_=[p[1] for p in L];nx,ny=(46 if SM else 84),26;MEN={z:[(r.uniform(-HL,HL)*.92,r.uniform(.6,4.6),r.uniform(.25,.62),r.normal(0,.55),r.normal(0,.40)) for _ in range(5 if SM else 9)] for z in(1,-1)};PI_=[(r.uniform(-HL,HL)*.92,r.uniform(.25,.85),r.uniform(.10,.24)) for _ in range(5 if SM else 9)];yd=r.uniform(.55,1.25);ph=r.uniform(0,9)
    def top(x):                                 # 滑らかな山と、溶け落ちた細い切れ込み
        t=np.interp(x,X_,Y_);w=.5;t=(t*2+np.interp(x-w,X_,Y_)+np.interp(x+w,X_,Y_))/4;return (t+.30*N1(x*1.3,3)+.24*N2(x*2.9,5)-.55*max(0,N2(x*1.9,11)-.18)**.5*(t>2)+.16*N1(x*6.,2)+sum(p_*max(0,1-abs(x-a_)/w_) for a_,p_,w_ in PI_)*(t>1.6))*(1-.16*max(0,(abs(x)-HL+1.02))**1.5)
    yori=lambda x,y:.34*N1(x*.33,y*.25+7)+kat*y*.55+.10*math.sin(x*.9+ph)                                                 # 列の線からの曲がりと傾き
    def atsu(x,y,s):                             # 半分の厚み。足もとは広く、潮の線で抉れ、上で膨らんで、頂で薄く閉じる
        h=top(x);u=max(0,min(1,(h-y)/max(.55,h*.30)));e=max(0,min(1,(HL-abs(x))/.55));T=.40+.52*math.exp(-max(y,0)/.34)-(.20+.10*N2(x*.5,s*2))*math.exp(-((y-yd-.35*N1(x*.6,s))/.42)**2)+(.22+.16*N1(x*.7,s*5+2))*math.exp(-((y-h*.70)/(h*.20))**2)
        T+=.13*N1(x*.8+s*20,y*.55+s*3);g=abs(math.sin(x*2.1+1.9*N1(x*.5+s*9,y*.16+2)+s))**.6;T+=.46*(g-.66)*min(1,y+.3)-.20*max(0,1-abs(math.sin(x*1.13+1.4*N2(y*.22,s*6)+s*2))*5)*min(1,y)+.11*N2(x*4.2+s*7+.5*N1(y,3),y*.35)+.06*N1(x*1.5,y*2.6+s*4)                       # 縦に流れた太い溝
        for cx,cy,ct,kx,ky in MEN[s]:           # 欠けた面：角の立つ割れ口
            if math.hypot(x-cx,(y-cy)*.8)<1.15: T=min(T,max(.10,ct+kx*(x-cx)+ky*(y-cy)))
        T=max(T,.10)
        for mx,my,mw,mh in mado: d=math.hypot((x-mx)/mw,(y-my)/mh);T*=math.sqrt(max(0,min(1,(d-1)/.85)))
        return T*math.sqrt(max(0,1-(1-u)**2.2))*math.sqrt(max(0,1-(1-e)**2))
    XS=HL*np.sign(np.linspace(-1,1,nx+1))*(1-(1-np.abs(np.linspace(-1,1,nx+1)))**1.25);G={1:[],-1:[]};TT=np.zeros((nx+1,ny+1));IN=np.zeros((nx+1,ny+1))
    for s in(1,-1):
        for i,x0_ in enumerate(XS):
            h=max(.3,top(x0_));row=[]
            for j in range(ny+1):
                v=(j/ny)**1.05;y=-.35+(h+.35)*v;x=x0_
                for mx,my,mw,mh in mado:
                    d=math.hypot((x-mx)/mw,(y-my)/mh)
                    if d<1: IN[i,j]=1;k_=1/max(d,.02);x=mx+(x-mx)*k_*(1+.10*N2(x*5,y*5));y=my+(y-my)*k_*(1+.10*N1(x*5,y*5))      # 窓の中の点を縁へ寄せる
                t=atsu(x,y,s);TT[i,j]=min(TT[i,j],t) if s==-1 else t;row.append((x+.04*N2(y*2,x),y-.10*max(0,N1(x*5,y*1.2))*v,yori(x,y)+s*max(t,0)))
            G[s].append(row)
    keep=(TT[:-1,:-1]+TT[1:,:-1]+TT[1:,1:]+TT[:-1,1:]>.012)&(IN[:-1,:-1]+IN[1:,:-1]+IN[1:,1:]+IN[:-1,1:]<4)
    jd=int(ny*.17)
    for s in(1,-1):
        P=A(G[s]);n=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1));n/=np.maximum(np.linalg.norm(n,axis=-1),1e-9)[...,None]
        if (n[...,2].mean()>0)!=(s>0): n=-n;fl=1
        else: fl=0
        S=np.concatenate([np.zeros((nx+1,1)),np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=2),1)],1);U=np.dstack([np.broadcast_to((XS[:,None]+HL+.08)/P0,(nx+1,ny+1)),np.broadcast_to(3.6-S/P0,(nx+1,ny+1))])
        for mt,a,b in(('v_tokeshio_ura',0,1),('v_tokeshio',1,2)):
            F=[]
            for i in range(nx):
                ja=max(1,jd+int(round(3.2*N1(XS[i]*1.7,s*4)+2.4*N2(XS[i]*5,s))))
                for j in range(ny):
                    if not keep[i,j] or (j<ja)!=(a==0): continue
                    p,q_,r_,t=i*(ny+1)+j,(i+1)*(ny+1)+j,(i+1)*(ny+1)+j+1,i*(ny+1)+j+1;F+=[(p,r_,q_),(p,t,r_)] if fl else [(p,q_,r_),(p,r_,t)]
            F=A(F).reshape(-1,3).astype(int);u,iv=np.unique(F,return_inverse=True);raw(m,mt,P.reshape(-1,3)[u],[tuple(map(int,z)) for z in iv.reshape(-1,3)],U.reshape(-1,2)[u],n.reshape(-1,3)[u])
    # 張り出しの下と、窓の上に下がる塩のつらら。足もとは溶けて溜まった皿
    for mx,my,mw,mh in mado: [tsurara(m,(mx+u*mw*.6,my+mh*(1.04-.35*u*u),yori(mx,my)+r.normal(0,.06)),r.uniform(.2,.75)*mh,.045,r,'v_shio_kabe',5) for u in(-.8,-.3,.15,.7)]
    # 溶け残った塩の切り石：壁が積まれた物だった跡。列の中ほどに、段の揃った角だけが覗く
    for x0 in r.choice([-3.3,-2.2,-.9,.4,1.7,3.0] if not SM else [-1.1,0.,.9],3 if not SM else 1,replace=False):
        y0=r.uniform(.5,1.9);n_=int(r.integers(2,4))
        if top(x0)<2.4 or any(math.hypot(x0-a,y0-b)<1.3 for a,b,_,_ in mado): continue
        for q_ in range(n_):
            w=r.uniform(.42,.62);hh=.36;x=x0+(.25 if q_%2 else 0)+r.normal(0,.03);y=y0+q_*(hh+.02);s_=1 if sd%2 else -1;t=atsu(x,y,s_)
            for k_ in range(2 if r.random()<.6 else 1): m.push(Tr(x+k_*(w+.03),y,yori(x,y)+s_*(t-.10+r.uniform(0,.07))),Ry(r.normal(0,.05)+.0),Rz(r.normal(0,.025)));kiriishi(m,(0,0,0),(w/2,hh/2,.20),r,'v_shio_ishi');m.S.pop()
    for i in range(12): x=r.uniform(-HL,HL);s=r.choice([-1,1]);g=r.uniform(.05,.20);m.hull(A([x,g*.4,yori(x,0)+s*r.uniform(.75,1.5)])+r.normal(0,1,(9,3))*A([g,g*.7,g]),'v_shio_kabe')
    for i in range(7): x=r.uniform(-HL,HL)*.93;s=r.choice([-1,1]);mori(m,'v_shio_kabe',x,-.05,yori(x,0)+s*r.uniform(.7,1.0),r.uniform(.35,.95),r.uniform(.07,.20),r,(1.5,.8),n=15,k=4,rough=.32)
    if kuse=='taore':                            # 折れて倒れた上半分。切れ目の前に寝ている
        x0=X_[int(np.argmin(Y_))]
        for (dx,dz,l,w,hh,ry,rz) in((-.2,1.55,2.1,.62,.50,.5,.10),(1.25,1.25,.9,.5,.42,-.7,-.2),(-1.3,1.15,.55,.42,.34,1.2,.15)):
            g=[];k=9
            for a in range(k+1):
                u=a/k*2-1;R=math.sqrt(max(0,1-abs(u)**3))*(1+.16*N1(u*2+dx,1));g.append([(u*l/2+dx+x0-dx,hh*.5+math.sin(t)*hh*.62*R*(1+.10*N2(t*2,u*3)),math.cos(t)*w*R*(1+.18*abs(math.sin(t*2.5+u*2)))) for t in np.linspace(0,2*pi,13)])
            g=A(g);g[...,0]-=x0;c,sn=math.cos(ry),math.sin(ry);g=np.stack([x0+dx+g[...,0]*c+g[...,2]*sn,g[...,1]+g[...,0]*math.sin(rz),dz-g[...,0]*sn+g[...,2]*c],-1);nn=np.cross(g[1,0]-g[0,0],g[0,1]-g[0,0]);uu=np.dstack([np.broadcast_to(np.linspace(0,l/P0*1.2,k+1)[:,None],(k+1,13)),np.broadcast_to(np.linspace(0,1.,13),(k+1,13))]);uu=uu[...,::-1];mid=g[k//2];out=np.cross(g[k//2+1,0]-g[k//2,0],g[k//2,1]-g[k//2,0]);grid(m,'v_tokeshio',g,uu,flip=int(out@(mid[0]-mid[:-1].mean(0))<0))
        for i in range(16): m.rubble((x0+r.normal(0,1.2),.02,r.normal(.5,.9)),r.uniform(.06,.24),12,'v_shio_kabe',seed=i+sd)
    if kuse=='kasa':                             # 細い首の上に、笠だけが残っている
        x0=X_[int(np.argmin(Y_))]+.2;R=[(.62,-.3),(.40,.35),(.25,1.0),(.19,1.7),(.23,2.3),(.55,2.62),(1.12,2.72),(1.34,3.02),(1.18,3.42),(.70,3.78),(.10,3.92)];n=20;g=[];uu=[]
        s_=np.r_[0,np.cumsum([math.dist(R[i],R[i+1]) for i in range(len(R)-1)])]
        for (rr,y),sv in zip(R,s_): g.append([(x0+.16*math.sin(y*.9)+math.cos(t)*rr*(1+.20*N1(math.cos(t)*1.3+4,math.sin(t)*1.3+y*.2)+.08*abs(math.sin(t*4))),y+(.22*N2(math.cos(t)*1.6,math.sin(t)*1.6+3) if y>2.5 else 0),yori(x0,0)+math.sin(t)*rr*(1+.20*N1(math.cos(t)*1.3+9,math.sin(t)*1.3+y*.2))) for t in np.linspace(0,2*pi,n+1)]);g[-1][-1]=g[-1][0];uu.append([(k/n*max(1,round(rr*2*pi/P0)) if 0 else k/n*2,2.6-sv/P0) for k in range(n+1)])
        g=A(g);out=np.cross(g[4,0]-g[3,0],g[3,1]-g[3,0]);grid(m,'v_tokeshio',g,uu,flip=int(out@A([1,0,0])<0));[tsurara(m,(x0+math.cos(t)*q_,2.74,yori(x0,0)+math.sin(t)*q_),r.uniform(.25,1.1),.055,r,'v_shio_kabe',6) for t,q_ in zip(r.uniform(0,6.3,15),r.uniform(.5,1.2,15))]
    I.PART[f'shio_toke_{q}'].update(col=[dict(x=round((a+b)/2,2),z=round(float(yori((a+b)/2,1.)),2),w=round((b-a)/2,2),l=.42,h=round(float(max(.35,top((a+b)/2)-.35)),2),b=-1.) for a,b in zip(np.linspace(-HL+.1,HL-.1,6 if SM else 10)[:-1],np.linspace(-HL+.1,HL-.1,6 if SM else 10)[1:])]+([dict(x=round(x0,2),z=round(yori(x0,0),2),r=.34,h=3.6,b=-1.)] if kuse=='kasa' else []))
    return m,dict(aod=1.2,rays=22)
def hashi(m,k):
    """迷路の辻の石の角柱。積みの段が見え、頭は崩れ、足もとと片側に塩が這い上がる"""
    r=rng(340+k);y=-.4;H_=(4.9,3.7,4.3)[k];j=0;lean=(.012,-.02,.006)[k]
    while y<H_:
        hh=r.uniform(.34,.52);w=.60*(1.12 if y<.45 else 1)*(1+.0*y);n=2 if j%2 else 1
        for sx in((-1,1) if n==2 else (0,)):
            for sz in((-1,1) if n==1 else (0,)):
                if y>H_-1.3 and r.random()<(y-H_+1.3)*.62: continue
                m.push(Tr(sx*w/2+lean*y,y+hh/2,sz*w/2),Ry(r.normal(0,.02)),Rz(r.normal(0,.01)));kiriishi(m,(0,0,0),(w/2-.008 if sx else w-.0,hh/2-.010,w/2-.008 if sz else w),r,'v_cut' if r.random()>.35 else 'stone');m.S.pop()
        y+=hh;j+=1
    f=B.vn2(50+k,1.);N=lambda a,b:float(f(A([a]),A([b]))[0]);g=[];uu=[];n=26            # 塩の皮：柱の足から片側へ這い上がる
    for i in range(12):
        t=i/11;row=[];u=[]
        for q in range(n+1):
            a=(q%n)/n*2*pi;top=.7+1.9*max(0,math.cos(a-k*2.1))**1.5+.5*N(math.cos(a)*2+4,math.sin(a)*2);yy=-.35+(top+.35)*t;sq=.66/max(abs(math.cos(a)),abs(math.sin(a)));R_=sq*(1-.10*t)+(.42*math.exp(-max(0,yy)/.3)+.17*(1-t)**.6)*(1+.4*abs(math.sin(a*3.5+N(a,yy)*2)))-(.14 if i==11 else 0);row.append((math.cos(a)*R_+lean*yy,yy,math.sin(a)*R_));u.append((q/n*2,2.2-yy/2.4))
        g.append(row);uu.append(u)
    g=A(g);out=np.cross(g[4,0]-g[3,0],g[3,1]-g[3,0]);grid(m,'v_tokeshio',g,uu,flip=int(out@A([1,0,0])<0))
    for i in range(9): m.rubble((r.normal(0,1.),.03,r.normal(0,1.)),r.uniform(.07,.22),12,'stone' if i%2 else 'v_shio_ishi',seed=i+k*20)
    return m,dict(aod=1.2,rays=22)
for k in range(3): I.PART[f'shio_tsuji_{k}']=dict(f=(lambda m,k=k:hashi(m,k)),size=(1.6,5,1.6),desc='迷路の辻の石の角柱。足もとに塩が這い上がる',col=[dict(x=0,z=0,w=.66,l=.66,h=(4.5,3.2,3.8)[k],b=-1.)],plat=[])
for q in KB: I.PART[f'shio_toke_{q}']=dict(f=(lambda m,q=q:kabe(m,q)),size=(9.4,5,2),desc='溶けた塩の壁。引き潮に立ち、満ち潮で溶ける',col=[],plat=[])
if __name__=='__main__': [I.bake(n) for n in ARG0 or I.PART];I.meta()
