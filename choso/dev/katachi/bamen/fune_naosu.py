#!/usr/bin/env python3
"""始まりの船：船台に据えた、造りかけの船（docs/111）。「進水を待つうちに、海の方が先に出て行った船。」
fune_naosu.py <project_soul の写し> → CHOSO_KIT/v_fune_{hada,hone,ato}.npz。詰めるのは yaku.py
 断面は元の船から測った（傾き 10.5 度を起こした値）。当たり（v_fune_hada の col・plat）は元のまま：元の当たりは x=.69 を芯に左右対称で、起こした船と合う
 向き：-z が海（船首）、+z が陸（まだ組んでいない船尾＝出口）、+x が北（板を張り終えた舷）、-x が南（肋のままの舷）"""
import sys,json; from mura_naosu import hodoku; from nuno import *; from bake_kit import Tr,Rx,Ry,Rz,Mesh
from scipy.interpolate import PchipInterpolator as PC
CX=.69; KATA=math.radians(10.5); GR=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/fune_takasa.json'))   # 地面の高さ。船の向きの座標で 1m おき（組んだ頁の W.raw から取った）
def ji(x,z):
    a,b=math.floor(x),math.floor(z); f,g=x-a,z-b; q=lambda i,j: GR[f'{max(-18,min(16,i))},{max(-60,min(20,j))}']
    return (q(a,b)*(1-f)+q(a+1,b)*f)*(1-g)+(q(a,b+1)*(1-f)+q(a+1,b+1)*f)*g
YK=A([-.05,.3,.8,1.3,2,3,4,5,6,7,8.6]); ZK=A([-14.2,-13,-12,-11,-9.7,-7.3,-5,-2.6,0,4.4,6.75,9,11.4,13.2])
HW=A([[.10,.11,.12,.13,.14,.15,.16,.16,.16,.16,.16],[.13,.20,.28,.36,.48,.62,.74,.84,.92,.98,1.05],[.15,.37,.55,.72,.98,1.22,1.42,1.56,1.66,1.74,1.82],[.17,.64,.94,1.20,1.58,1.90,2.12,2.27,2.38,2.44,2.50],[.18,.91,1.29,1.66,2.10,2.46,2.68,2.80,2.86,2.88,2.88],[.18,1.28,1.72,2.12,2.55,2.99,3.20,3.35,3.36,3.34,3.26],[.18,1.42,1.96,2.40,2.91,3.33,3.53,3.70,3.66,3.58,3.44],[.18,1.49,2.06,2.52,3.02,3.46,3.62,3.80,3.74,3.64,3.48],[.18,1.50,2.06,2.54,3.04,3.51,3.66,3.83,3.76,3.66,3.50],[.18,1.50,2.05,2.52,3.05,3.46,3.62,3.80,3.73,3.62,3.46],[.18,1.46,2.00,2.46,2.92,3.39,3.54,3.67,3.63,3.52,3.36],[.18,1.40,1.90,2.32,2.80,3.21,3.40,3.47,3.46,3.36,3.22],[.18,1.24,1.72,2.12,2.52,2.90,3.10,3.18,3.18,3.10,2.98],[.18,1.10,1.55,1.92,2.30,2.62,2.82,2.92,2.92,2.86,2.76]])
hz=PC(ZK,HW,axis=0); fune_ue=PC([-14.2,-9,-3,4,13.2],[8.5,7.75,7.25,7.1,7.35])
def dz(z,y): t=np.clip((-z-6)/8.2,0,1); return -1.9*np.clip((y-.2)/8,0,1)**1.35*t*t*(3-2*t)
class Men:
    """舷の面：z と、竜骨から舷のふちまでの割合 u で引く"""
    def __init__(s):
        s.z=np.linspace(-14.2,13.2,138); s.u=np.linspace(0,1,81); s.P=np.zeros((138,81,2))
        for i,z in enumerate(s.z):
            y=np.linspace(-.05,float(fune_ue(z)),200); w=PC(YK,hz(z))(y); L=np.r_[0,np.cumsum(np.hypot(np.diff(y),np.diff(w)))]; q=s.u*L[-1]; s.P[i]=np.stack([np.interp(q,L,w),np.interp(q,L,y)],1)
        s.nagasa=L[-1]
    def p(s,z,u,g):
        a=np.clip((z+14.2)/.2,0,136.999); b=np.clip(u*80,0,79.999); i,j=int(a),int(b); f,h=a-i,b-j; w,y=(s.P[i,j]*(1-h)+s.P[i,j+1]*h)*(1-f)+(s.P[i+1,j]*(1-h)+s.P[i+1,j+1]*h)*f; return A([CX+g*w,y,z+dz(z,y)])
    def n(s,z,u,g):
        a,b=max(-14.1,z-.15),min(13.1,z+.15); c,d=max(0,u-.012),min(1,u+.012); n=np.cross(s.p(b,u,g)-s.p(a,u,g),s.p(z,d,g)-s.p(z,c,g)); n/=np.linalg.norm(n); return n if n[0]*g>0 else -n
    def uy(s,z,y): i=int(round(np.clip((z+14.2)/.2,0,137))); return float(np.interp(y,s.P[i,:,1],s.u))
M=Men(); ROKU=np.arange(-12.6,12.9,.7)   # 肋の並び
def obi(m,g,za,zb,ua,ub,t0,t1,mat,sd=0,n=None,uv0=0):
    """舷に沿う板。ua,ub は z の関数か数。t0,t1 は面から外への距離"""
    fa=ua if callable(ua) else lambda z:ua; fb=ub if callable(ub) else lambda z:ub; n=n or max(2,int(round((zb-za)/1.4))+1); V=[]
    for z in np.linspace(za,zb,n):
        a,b=M.p(z,fa(z),g),M.p(z,fb(z),g); na,nb=M.n(z,fa(z),g),M.n(z,fb(z),g); V+=[a+na*t0,a+na*t1,b+nb*t1,b+nb*t0]
    F=[]
    for i in range(n-1):
        for j in range(4): p,q=i*4+j,i*4+(j+1)%4; F+=[(p,q,q+4),(p,q+4,p+4)]
    e=(n-1)*4; F+=[(0,2,1),(0,3,2),(e,e+1,e+2),(e,e+2,e+3)]
    if g<0: F=[f[::-1] for f in F]
    F=[f[::-1] for f in F] if not soto(V,F) else F
    m.add(V,F,mat,g=2)
def soto(V,F): V=A(V); c=V.mean(0); F=A(F); q=V[F]-c; return np.einsum('ij,ij->i',np.cross(q[:,0],q[:,1]),q[:,2]).sum()>0
def sukuu(m,L,W,D_,X,Y,mat):
    """角材を、点の列 L に沿って曲げて通す。X は幅の向き、Y は厚みの向き（列）"""
    n=len(L); V=[]
    for i in range(n): w=W[i] if np.ndim(W) else W; d=D_[i] if np.ndim(D_) else D_; V+=[L[i]-X[i]*w/2,L[i]+X[i]*w/2,L[i]+X[i]*w/2+Y[i]*d,L[i]-X[i]*w/2+Y[i]*d]
    F=[]
    for i in range(n-1):
        for j in range(4): p,q=i*4+j,i*4+(j+1)%4; F+=[(p,q,q+4),(p,q+4,p+4)]
    e=(n-1)*4; F+=[(0,2,1),(0,3,2),(e,e+1,e+2),(e,e+2,e+3)]; m.add(V,F if soto(V,F) else [f[::-1] for f in F],mat)
NS=23; US=np.linspace(.0,1,NS+1); q0=rng(77)
def itame(q): return 'greywood' if q.random()<.80 else 'timber'
def hada():
    m=Mesh('greywood'); q=rng(31); kugi=[]
    def dan(g,j,za,zb):   # 一段：肋の上で継ぐ。継ぎ目は段ごとにずらす
        R=[z for z in ROKU if za-.01<=z<=zb+.01]; i=0; s=[4,7,2,6,3][j%5]
        while i<len(R)-1:
            e=min(len(R)-1,i+s); e=len(R)-1 if len(R)-1-e<3 else e; a,b=R[i]+(.006 if i else -.08),R[e]+(-.006 if e<len(R)-1 else .08); s=7+(j*3+i)%3
            if i==0 and za<-12: a=-14.12
            mt=itame(q); o=q.uniform(0,.010); sk=.0016+q.uniform(0,.0012); obi(m,g,a,b,US[j]+sk,US[j+1]-sk,.004+o,.066+o,mt)
            for r in R[i:e+1]:
                for k_ in(.27,.73): kugi.append((g,r+(.05 if r==R[i] else -.05 if r==R[e] else 0),US[j]+(US[j+1]-US[j])*k_,.068+o))
            i=e
    for j in range(NS): dan(1,j,-12.6,[12.6,11.9,12.6,11.2][j%4] if j<12 else ROKU[np.argmin(abs(ROKU-(10.5,8.4,8.4,5.6,3.5,.7,-1.4,-4.2,-6.3,-8.4,-9.8)[j-12]))])
    # 南：下の段だけ。上は、船首から順に張りかけて、段々に止まっている
    for j in range(NS):
        zb=12.6 if j<6 else {6:7.0,7:2.8,8:-1.4,9:-4.2,10:-6.3,11:-8.4,12:-9.8}.get(j)
        if zb is not None: dan(-1,j,-12.6,ROKU[np.argmin(abs(ROKU-zb))])
    for u in(.60,.82,.985):   # 肋を揃えて留める、仮の当て木
        obi(m,-1,-13.6 if u<.9 else -13.2,12.75,u-.010,u+.010,.004,.075,'greywood')
    obi(m,1,-13.6,12.4,.655,.683,.075,.15,'greywood')
    for u in(.845,.985): obi(m,1,-13.2,12.75,u-.010,u+.010,.070 if u<.9 else .072,.14,'greywood')
    # 竜骨と船首の柱
    m.beam((CX,-.30,-13.7),(CX,-.30,12.9),.32,.50,'greywood')
    Y=np.linspace(-.5,9.2,13); L=[A([CX,y,-14.28+dz(-14.2,y)-.0]) for y in Y]; T=[A([0,0,-1.])]*13; sukuu(m,L,.30,[.46-.01*i for i in range(13)],[A([1.,0,0])]*13,T,'greywood')
    sukuu(m,[A([CX,y,-13.5+dz(-14.2,y)]) for y in Y[:9]],.26,.8,[A([1.,0,0])]*9,T[:9],'timber')
    for g,z,u,t in kugi:   # 木の釘
        if z<-13 : continue
        if (int((z+20)/.7)+int(u*90))%2: continue
        p,n=M.p(z,u,g),M.n(z,u,g); p=p+n*(t+.002); e=np.cross(n,[0,0,1.]); e/=np.linalg.norm(e); f=np.cross(e,n); r=.017; V=[p-e*r,p-f*r,p+e*r,p+f*r]; F=[(0,1,2),(0,2,3)]; F=F if np.cross(V[1]-V[0],V[2]-V[0])@n>0 else [t_[::-1] for t_ in F]; m.add(V,F,'tarwood')
    return m
JI={'一':[(0,.5,1,.52)],'二':[(.15,.75,.85,.77),(0,.2,1,.22)],'三':[(.1,.88,.9,.9),(.2,.52,.8,.54),(0,.12,1,.14)],'四':[(0,.9,0,.1),(1,.9,1,.1),(0,.9,1,.9),(0,.12,1,.12),(.35,.9,.25,.4),(.65,.9,.7,.4)],'五':[(.05,.92,.95,.92),(.45,.92,.3,.08),(.12,.52,.8,.52),(.8,.52,.75,.08),(0,.08,1,.08)],'六':[(.5,1,.52,.75),(0,.66,1,.68),(.35,.48,.08,.05),(.65,.48,.95,.05)],'七':[(0,.55,1,.68),(.45,1,.45,.12),(.45,.12,1,.14)],'八':[(.38,.85,.05,.08),(.58,.9,1,.08)],'九':[(.4,1,.05,.05),(.05,.68,.75,.70),(.75,.70,.72,.1),(.72,.1,1,.14)],'十':[(0,.55,1,.57),(.5,1,.5,0)]}
def bangou(n): return ('' if n<20 else JN[n//10])+('十' if n>=10 else '')+(JN[n%10] if n%10 else '')
JN=' 一二三四五六七八九'
def hone():
    m=Mesh('greywood'); q=rng(32); U=np.linspace(.0,1,11)
    def uchi(z,u,g): return M.p(z,u,g)-M.n(z,u,g)*.0
    for i,z in enumerate(ROKU):
        for g in(1,-1):
            mt='timber' if q.random()<.22 else 'greywood'; ue=1+(.03 if i%4==1 else 0)
            L=[M.p(z,u,g) for u in U]; Y=[-M.n(z,u,g) for u in U]; Y=[y*A([1,1,.3])/np.linalg.norm(y*A([1,1,.3])) for y in Y]; X=[A([0,0,1.])]*11
            if i%4==1: L[-1]=L[-1]+A([0,.32,0])
            sukuu(m,L,.17,[.27,.26,.25,.24,.23,.22,.21,.20,.19,.18,.17],X,Y,mt)
            if i%2==0: sukuu(m,[p+A([0,0,.155]) for p in L[2:7]],.13,[.24,.235,.225,.215,.21],X[2:7],Y[2:7],'timber' if q.random()<.4 else 'greywood')   # 継ぎの肋
        # 床の梁
        w0,w1=M.p(z,.16,-1),M.p(z,.16,1); m.beam((w0[0]+.1,.12,z+dz(z,.1)),(w1[0]-.1,.12,z+dz(z,.1)),.16,.26,'greywood') if z>-11.8 else None
    m.beam((CX,.40,-12.4),(CX,.40,12.7),.30,.30,'greywood')
    for g in(1,-1):   # 内の縦通材
        for u in(.44,.735): obi(m,g,-12.9,12.75,u-.013,u+.013,-.30,-.205,'greywood',n=20)
    yh=5.62   # 梁：三つに一つの肋へ渡す。船首の側だけ、板を敷き始めている
    for i,z in enumerate(ROKU):
        if i%3!=1 or z>9: continue
        w=float(PC(YK,hz(z))(yh))-.2; d=dz(z,yh); m.beam((CX-w,yh,z+d),(CX+w,yh,z+d),.18,.22,'timber' if i%2 else 'greywood')
        for g in(1,-1): x=CX+g*(w-.05); m.beam((x,yh-.62,z+d),(x-g*.58,yh-.12,z+d),.12,.13,'greywood')   # 梁を受ける膝
    for i in range(12):   # 敷き始めた甲板。端は一本の梁の上で揃う
        x=CX-1.86+i*.338; a=-10.9 if abs(x-CX)<1.5 else -9.7; b=ROKU[13] if i%3 else ROKU[10]
        if i in(7,8): continue   # 昇り口
        m.beam((x,yh+.145,a+dz(a,yh)*.8),(x,yh+.145,b),.315,.055,'greywood' if i%4 else 'timber')
    # 墨の番付：左右の肋の内の顔、目の高さ
    for i,z in enumerate(ROKU):
        for g in(1,-1):
            u=M.uy(z,2.95); s=.150
            for c,ch_ in enumerate(bangou(i+1)):
                uc=u+.012-c*.021; p=M.p(z,uc,g); n=-M.n(z,uc,g)*A([1,1,.3]); n/=np.linalg.norm(n); up=M.p(z,uc+.01,g)-M.p(z,uc-.01,g); up/=np.linalg.norm(up); r=np.cross(up,n); r/=np.linalg.norm(r); d=np.interp(uc,U,[.27,.26,.25,.24,.23,.22,.21,.20,.19,.18,.17])+.006
                for x0,y0,x1,y1 in JI[ch_]:
                    a,b=[p+n*d+r*(x-.5)*s+up*(y-.5)*s for x,y in((x0,y0),(x1,y1))]; t=b-a; t/=np.linalg.norm(t); w=np.cross(n,t)*.012; V=[a-w,a+w,b+w*.7,b-w*.7]; F=[(0,1,2),(0,2,3)]; F=F if np.cross(V[1]-V[0],V[2]-V[0])@n>0 else [f[::-1] for f in F]; m.add(V,F,'tarwood')
    return m
ATARI=[]
def hashira(L,r,ue=3.6):
    """柱の当たり：斜めの柱は、高さ 0.9m ごとの短い円柱に刻む。ue は足もとから上へ、体が当たりうる高さ"""
    L=[A(p,float) for p in L]; y0,y1=L[0][1],min(L[-1][1],L[0][1]+ue); Y=[p[1] for p in L]; n=max(1,int(round((y1-y0)/.9))) if np.hypot(*(L[-1]-L[0])[[0,2]])>.3 else 1
    for i in range(n): a,b=y0+(y1-y0)*i/n,y0+(y1-y0)*(i+1)/n; c=(a+b)/2; ATARI.append(k.C(float(np.interp(c,Y,[p[0] for p in L])),float(np.interp(c,Y,[p[2] for p in L])),r,b+(.05 if i<n-1 else 0),a-(.4 if i==0 else 0)))
def nawa(m,a,b,tare,r=.012,n=9,mat='burlap'):
    a,b=A(a,float),A(b,float); m.tube([a+(b-a)*t-A([0,tare*4*t*(1-t),0]) for t in np.linspace(0,1,n)],r,5,mat,cap=False)
def suna(m,x,z,y,rx,rz,h,sd,mat='sand',n=14,K=3):
    q=rng(sd); V=[(x,y+h,z)]; F=[]
    for k_ in range(1,K+1):
        t=k_/K
        for i in range(n): a=i/n*2*pi; r=t*(1+.16*math.sin(a*3+sd)+.10*math.sin(a*5+sd*2)+.05*math.sin(a*11+sd)); V.append((x+math.cos(a)*rx*r,y+h*(math.cos(t*pi)*.5+.5)-.05*(k_==K)+(q.uniform(-.02,.02)*h if k_<K else 0),z+math.sin(a)*rz*r))
    for i in range(n):
        j=(i+1)%n; F.append((0,1+j,1+i))
        for k_ in range(K-1): a,b=1+k_*n+i,1+k_*n+j; F+=[(a,b,b+n),(a,b+n,a+n)]
    m.add(V,F,mat)
def kai(m,x,y,z,r,q,mat='salt'):   # 伏せた貝
    a0=q.uniform(0,6.28); V=[(x,y+r*.55,z)]+[(x+math.cos(a0+i/7*2*pi)*r*(1.15 if i%2 else 1),y-.004,z+math.sin(a0+i/7*2*pi)*r*.8) for i in range(7)]; m.add(V,[(0,1+(i+1)%7,1+i) for i in range(7)],mat)
def dai():
    """船台：杭の上に横木を並べ、縦の木を渡す。支え木・張るのを待つ板・足場・海へ続く滑り台"""
    m=Mesh('greywood'); q=rng(33); Y0=-.16; S='sand'
    for i,z in enumerate(np.arange(-13.2,11,1.75)):   # 横木と杭
        xa=-5.5+q.uniform(-.25,.25); xb=3.9+q.uniform(-.2,.3); xb=min([x for x in np.arange(1.5,5,.25) if ji(x,z)>Y0-.2] or [xb]) if z>-3 else xb; xa=-4.4+q.uniform(-.2,.2) if z>8 else xa
        if z>9.5: continue
        m.beam((xa,Y0,z),(xb,Y0+q.uniform(-.02,.02),z+q.uniform(-.05,.05)),.30,.28,'greywood',ch=.02)
        for x in(-5.0,-3.2,-1.9,2.2,3.5):
            g=ji(x,z)
            if x<xb-.2 and g<Y0-.5: m.tube([(x,Y0-.12,z),(x+q.uniform(-.05,.05),max(g,-3.6)-.35,z)],[.125,.15],7,'greywood',cap=False)
    for x in(-5.2,-4.72,-3.62,-3.08,-2.45): m.beam((x,Y0+.18,-13.9+q.uniform(-.3,.3)),(x+q.uniform(-.03,.03),Y0+.18,9.2 if x>-4 else 8.6),.26,.075,'greywood' if x!=-3.62 else 'timber')
    m.beam((2.9,Y0+.18,-13.6),(2.9,Y0+.18,-3.4),.26,.075,'greywood')
    for z in np.arange(-12.2,10.6,1.75):   # 盤木：船底と船台の間に積んだ短い角材。楔を打つ
        for g in(-1,1):
            u=.175 if z>-10.5 else .10; p=M.p(z,u,g); y=Y0+.14; k_=0
            if p[1]-y<.15: continue
            n=max(1,int(round((p[1]-y)/.24))); h=(p[1]-y-.02)/n
            for l in range(n): m.push(Tr(p[0]+q.uniform(-.03,.03),y+h*(l+.5),z+q.uniform(-.03,.03)),Ry(q.uniform(-.05,.05))); m.box((0,0,0),((.42,h/2-.006,.12) if l%2 else (.14,h/2-.006,.36)),'greywood',ch=.012); m.S.pop()
    for i,z in enumerate((-10.5,-6.3,-2.1,2.1,6.3,9.8)):   # 支え木
        for g in(-1,1):
            u=M.uy(z,3.7 if i%2 else 4.5); p=M.p(z,u,g)+M.n(z,u,g)*.09
            if g<0: f=A([-5.15,Y0+.2,z+.25]) if z<9 else A([-3.9,ji(-3.9,z)-.1,z+.2])
            else: x=p[0]+1.25; f=A([x,ji(x,z)-.2,z+.2])
            if g>0 and z>8: continue
            m.tube([f,(f+p)/2+A([.02,.0,.02]),p],[.115,.105,.092],8,'greywood'); hashira([f,p],.13); t=M.p(z+.3,u,g)-M.p(z-.3,u,g); t/=np.linalg.norm(t); m.beam(p-t*.42-M.n(z,u,g)*.02,p+t*.42-M.n(z,u,g)*.02,.24,.07,'timber')
            if g<0 and z<9:
                m.beam(f+A([-.22,.03,-.3]),f+A([-.22,.03,.3]),.12,.16,'greywood'); suna(m,f[0]+.05,f[2],Y0+.19,.55,.75,.24,i+3,S)
                for c in range(7): kai(m,f[0]+q.normal(0,.3),Y0+.33+q.uniform(-.06,.03),f[2]+q.normal(0,.4),q.uniform(.035,.07),q)
            elif g>0:
                y=ji(f[0],f[2]); suna(m,f[0],f[2],y-.05,.5,.5,.22,i+13,S)
                for c in range(5): x_,z_=f[0]+q.normal(0,.3),f[2]+q.normal(0,.3); kai(m,x_,max(ji(x_,z_),y+.05)+.02,z_,q.uniform(.035,.065),q)
    # 張るのを待つ板：桟をかませて積んだまま、灰色になった
    for l in range(5):
        for c in range(4-(l==4)*2): m.push(Tr(-4.55+c*.36+q.uniform(-.012,.012),Y0+.36+l*.135,2.6+q.uniform(-.10,.10))); m.box((0,0,0),(.165,.033,2.5+q.uniform(-.12,.06)),'greywood',ch=.006); m.S.pop()
        if l<4:
            for z in(.7,2.6,4.5): m.beam((-4.78,Y0+.36+l*.135+.0675,z),(-3.24,Y0+.36+l*.135+.0675,z),.07,.06,'timber')
    for z in(.7,2.6,4.5): m.beam((-4.85,Y0+.265,z),(-3.18,Y0+.265,z),.13,.11,'greywood')
    # 次に張る一枚：縄で吊って、入る所の前で待っている
    zj=(3.5,8.4); u=(US[7]+US[8])/2; obi(m,-1,zj[0],zj[1],US[7]+.004,US[8]-.004,.32,.38,'greywood')
    for z in(4.55,7.35):
        t=M.p(z,1,-1)+A([-.10,.08,0]); a=M.p(z,US[8],-1)+M.n(z,US[8],-1)*.35; b=M.p(z,US[7],-1)+M.n(z,US[7],-1)*.35; o=M.n(z,u,-1); m.tube([t+A([.25,-.0,0]),t,M.p(z,.8,-1)+A([-.14,0,0]),a+o*.05,b+o*.05,b-A([0,.03,0]),b-o*.05,a-o*.05,a+A([0,.12,0])],.017,5,'burlap',cap=False)
    # 足場：船首寄りの、張りかけの段の前
    for z in(-11.2,-8.4,-5.6):
        x=-4.05 if z>-10 else -3.55; m.tube([(x,Y0+.1,z),(x+.03,6.3,z+.02)],[.07,.055],6,'greywood'); hashira([(x,Y0+.1,z),(x+.03,6.3,z+.02)],.10); w=M.p(z,M.uy(z,2.75),-1); m.beam((x-.25,2.62,z+.09),(w[0]-.08,2.62,z+.09),.09,.11,'greywood')
        for s in range(5): m.tube([(x+math.cos(a)*(.085),2.62+.02*s-.05+.02*a/6.28,z+math.sin(a)*.085+.01) for a in np.linspace(0,6.28,7)],.012,4,'burlap',cap=False)
    for c in(0,1): m.beam((-3.72+c*.33+.30,2.71,-11.7),(-3.95+c*.33,2.71,-5.1),.29,.05,'greywood' if c else 'timber')
    # 滑り台：二本の木道と枕木が、海の方へ下って、砂に消える
    zz=np.linspace(-13.4,-33,15); yy=lambda z: Y0+.10-(-13.4-z)*.030
    for g in(-1,1):
        for a,b in zip(np.arange(-13.4,-31,-4.4),np.arange(-17.8,-36,-4.4)): x=CX+g*1.25; m.beam((x+q.uniform(-.02,.02),yy(a),a-.015),(x+q.uniform(-.02,.02),yy(b),b+.015),.42,.24,'greywood',ch=.02)
    for i,z in enumerate(np.arange(-14.6,-34,-1.45)):
        m.beam((CX-2.2+q.uniform(-.15,.15),yy(z)-.23,z),(CX+2.2+q.uniform(-.15,.15),yy(z)-.23,z+q.uniform(-.05,.05)),.26,.22,'greywood')
        if i%2==0:
            for x in(CX-1.9,CX+1.9): m.tube([(x,yy(z)-.15,z),(x+q.uniform(-.06,.06),max(-3.7,ji(x,z))-.3,z)],[.11,.14],6,'greywood',cap=False)
    suna(m,CX+.2,-33.5,-1.25,6.8,8.6,1.28,41,S,44,7); suna(m,CX-3.6,-27.4,-1.0,3.4,4.0,.62,43,S,30,5); suna(m,CX+1.4,-26.2,-1.1,1.9,3.3,.66,44,S,26,5); suna(m,CX-1.4,-24.0,-1.05,1.3,2.0,.62,45,S,22,4)
    for c in range(60): a,r=q.uniform(0,6.28),abs(q.normal(0,.35)); x,z=CX+.2+math.cos(a)*r*6,-33.5+math.sin(a)*r*7.5; kai(m,x,-1.25+1.28*(math.cos(min(1,r)*pi)*.5+.5)+.01,z,q.uniform(.05,.11),q)
    # ころ：滑り台の脇に、使われないまま並ぶ
    for i in range(6): z=-14.9-i*.42; m.tube([(CX-1.0,yy(z)+.0,z),(CX+1.0,yy(z)+.0,z+q.uniform(-.03,.03))],.13,9,'timber' if i%3==0 else 'greywood')
    # 二又：船尾の柱を起こすために立てた、材を吊る二本の足。吊ったまま止まっている（下は出口なので、材は頭の上 4m より高い所）
    zf=12.0; T=A([CX,13.6,zf+.5])
    for g,x in((-1,-4.35),(1,6.0)): y=ji(x,zf-.6); m.tube([A([x,y-.4,zf-.6]),(A([x,y,zf-.6])+T)/2+A([0,.0,.06]),T+A([-g*.32,.55,-.05*g])],[.185,.165,.125],9,'greywood'); hashira([(x,y-.2,zf-.6),T],.21,5)
    for l in range(6): m.tube([T+A([math.cos(a)*.24,.06*l-.18+.05*a/6.28,math.sin(a)*.20]) for a in np.linspace(0,6.28,10)],.032,5,'burlap',cap=False)
    nawa(m,T+A([0,.1,-.1]),(CX,6.86,-12.2+4.9),.5,.024,12)   # 船の方へ引いて立てておく綱
    H=[A([CX+.02,10.9,zf+.62]),A([CX+.02,9.4,zf+.56]),A([CX+.02,7.7,zf+.66]),A([CX+.02,6.55,zf+1.02])]; sukuu(m,H,.30,[.34,.38,.44,.34],[A([1.,0,0])]*4,[A([0,0,1.])]*4,'timber')   # 吊った船尾の柱
    c=T+A([0,-.75,.1]); d=A([CX,11.25,zf+.72])
    for e in(-.10,0,.10): m.tube([c+A([e,.0,0]),d+A([e*.8,0,0])],.018,5,'burlap',cap=False)
    m.tube([T+A([0,-.1,.1]),c+A([0,.2,0])],.030,5,'burlap',cap=False); m.box(c+A([0,.08,0]),(.16,.15,.09),'timber',ch=.03); m.box(d,(.14,.13,.09),'timber',ch=.03)
    for y in(10.75,10.60): m.tube([(CX+math.cos(a)*.24,y+.03*a/6.28,zf+.80+math.sin(a)*.27) for a in np.linspace(0,6.28,9)],.028,5,'burlap',cap=False)
    a0=A([-4.35,ji(-4.35,zf-.6),zf-.6]); ko=a0+(T+A([.32,.55,.05])-a0)*((2.9-a0[1])/(14.15-a0[1])); nawa(m,c,ko+A([0,.15,.15]),.10,.022,8)
    for l in range(4): m.tube([ko+A([math.cos(a)*.215,.05*l+.05*a/6.28,math.sin(a)*.215]) for a in np.linspace(0,6.28,9)],.024,5,'burlap',cap=False)
    # 北の足場：張りかけの段の前に、二本の立木と渡り板
    for z in(-1.2,2.6,6.4):
        w=M.p(z,M.uy(z,4.9),1); x=w[0]+1.15; y=ji(x,z); m.tube([(x,y-.3,z),(x,7.9,z)],[.085,.06],7,'greywood'); hashira([(x,y-.3,z),(x,7.9,z)],.12); m.beam((w[0]+.07,4.75,z+.1),(x+.25,4.75,z+.1),.09,.12,'greywood')
        for l in range(4): m.tube([(x+math.cos(a)*.10,4.70+.022*l,z+math.sin(a)*.10+.02) for a in np.linspace(0,6.28,7)],.013,4,'burlap',cap=False)
    for c_ in(0,1): x=M.p(2.6,M.uy(2.6,4.9),1)[0]+.40+c_*.36; m.beam((x-.05,4.84,-1.9),(x-.05,4.84,7.1),.32,.05,'timber' if c_ else 'greywood')
    # 船首を止める綱：二筋の太い縄が、船首から船台の杭へ
    for g in(-1,1): x=CX+g*2.75; m.tube([(x,-3,-15.4),(x,.75,-15.4)],[.15,.13],8,'greywood'); nawa(m,(CX+g*.18,2.1,-14.65),(x,.45,-15.4),.22,.035,10); [m.tube([(x+math.cos(a)*.155,.38+.045*s+.045*a/6.28,-15.4+math.sin(a)*.155) for a in np.linspace(0,6.28,9)],.026,5,'burlap',cap=False) for s in range(4)]
    return m
def nakami():
    """中：巻き尺代わりの、結び目を打った縄。肋の型板。もとの寝床・灯り・布は、起こして据え直す"""
    m=Mesh('greywood'); q=rng(34); a,b=A([CX,6.75,-12.2]),A([CX,6.75,12.3])
    nawa(m,a,b,.22,.010,17)
    for i in range(23):
        t=(i+1)/24; p=a+(b-a)*t-A([0,.22*4*t*(1-t),0]); m.box(p,(.020,.022,.024),'burlap')
        if i%3==0: m.box(p-A([0,.14,0]),(.004,.11,.028),'linen')
    for z in(-12.2,12.3): w=float(PC(YK,hz(max(-12.6,z)))(6.8)); m.beam((CX-w,6.82,z),(CX+w,6.82,z),.12,.12,'timber')
    # 働いた跡：肋に掛けた道具、床の木屑、余った楔
    def kake(z,g,dy=0): u=M.uy(z,2.62+dy); return M.p(z,u,g)-M.n(z,u,g)*.36
    for z,g,kind in((3.5,-1,'chouna'),(4.9,1,'tsuchi'),(6.3,-1,'noko'),(7.7,1,'chouna'),(8.4,-1,'tsuchi'),(9.1,1,'kata')):
        c=kake(z,g); r=c+A([g*.26,.02,0]); m.beam(r,c+A([-g*.05,.03,0]),.035,.035,'timber')   # 掛ける栓
        if kind=='chouna': m.tube([c+A([0,.10,0]),c+A([-g*.02,-.25,.03]),c+A([-g*.01,-.62,-.02])],[.019,.017,.020],7,'timber'); m.box(c+A([0,.08,.09]),(.028,.030,.13),'iron',ch=.006); m.box(c+A([0,.035,.235]),(.055,.012,.05),'iron',rx=.5)
        if kind=='tsuchi': m.tube([c+A([0,.06,0]),c+A([0,-.42,.01])],.017,7,'timber'); m.tube([c+A([0,.04,-.13]),c+A([0,.04,.13])],.062,10,'greywood')
        if kind=='noko': m.beam(c+A([0,-.05,-.46]),c+A([0,-.05,.46]),.03,.05,'timber'); m.beam(c+A([0,-.36,-.44]),c+A([0,-.36,.44]),.004,.06,'iron'); [m.beam(c+A([0,-.40,e]),c+A([0,.06,e]),.028,.04,'timber') for e in(-.44,.44)]; m.tube([c+A([0,.04,-.44]),c+A([0,.04,.44])],.007,4,'burlap')
        if kind=='kata': L=[c+A([-g*.02,.12-.95*t,-.35+.75*t*t]) for t in np.linspace(0,1,8)]; sukuu(m,L,.09,.014,[A([0,.45,.9])]*8,[A([1.,0,0])]*8,'timber')
    for i in range(170):   # 木屑：薄く反った削り屑
        z=q.normal(6.4,2.0); x=q.uniform(-1.05,1.45); a=q.uniform(0,6.28); l=q.uniform(.03,.10); w=q.uniform(.010,.022)
        if not 2<z<10.6: continue
        d=A([math.cos(a),0,math.sin(a)]); e=A([-d[2],0,d[0]]); y=ji(x,z)+.012; h=q.uniform(.008,.035); V=[]
        for t in(-1,0,1): b=A([x,y+h*t*t,z])+d*l*t; V+=[b-e*w,b+e*w]
        F=[(0,1,3),(0,3,2),(2,3,5),(2,5,4)]; F=F if np.cross(V[1]-V[0],V[3]-V[0])[1]>0 else [f[::-1] for f in F]; m.add(V,F,'timber')
    for i in range(9): x,z=-.95+q.uniform(-.12,.2),7.3+q.uniform(-.3,.3); m.push(Tr(x,ji(x,z)+.03+.035*(i%3),z),Ry(q.uniform(0,3))); m.add([(-.03,-.025,-.13),(.03,-.025,-.13),(-.03,.025,-.13),(.03,.025,-.13),(-.03,-.025,.13),(.03,-.025,.13)],[(0,2,3),(0,3,1),(2,4,5),(2,5,3),(0,4,2),(1,3,5),(0,1,5),(0,5,4)],'timber'); m.S.pop()
    return m
def okosu(n='v_fune_ato',nokosu=lambda a,T:np.ones(len(T),bool)):
    P,N,U,I,g=hodoku(n); c,s=math.cos(KATA),math.sin(KATA); R=A([[c,-s,0],[s,c,0],[0,0,1]]); P2=P@R.T+A([CX,0,0]); N=N.astype(float); N[:,:3]=N[:,:3]@R.T; N=np.round(N).clip(-127,127).astype(np.int8); L=[];o=0
    for a,k_ in g: t=I[o:o+k_//3]; o+=k_//3; t=t[nokosu(a,P2[t])]; L+=[(a,t)] if len(t) else []
    return P2,N,U,L
def nokoru(a,T):   # 打ち上げられた印（藻・貝・泥）と、出口寄りの大きな網は外す
    return np.zeros(len(T),bool) if a in('weed','salt','peat','bark') else T.mean(1)[:,2]<-1 if a=='burlap' else np.ones(len(T),bool)
def dasu(n,m,moto=None,ang=38,aod=1.2):
    d=k.finish(m,ang=ang,aod=aod); P,N=d['P'],d['N']; U=d['U'].astype(np.int64) if 'U' in d else np.zeros((len(P),2),np.int64); G={}
    for a,s,c in json.loads(d['g']): G.setdefault(a,[]).append(d['I'][s:s+c].reshape(-1,3).astype(np.int64))
    if moto:
        P2,N2,U2,L=moto; n0=len(P); P=np.vstack([P,P2]); N=np.vstack([N,N2]); U=np.vstack([U,U2])
        for a,t in L: G.setdefault(a,[]).append(t+n0)
    I=[];gg=[];o=0
    for a in G: t=np.concatenate(G[a]).ravel(); I.append(t); gg.append([a,o,len(t)]); o+=len(t)
    np.savez(os.environ['CHOSO_KIT']+f'/{n}.npz',P=P.astype('<f4'),N=N.astype(np.int8),I=np.concatenate(I).astype('<u4'),U=U.astype('<u2'),g=json.dumps(gg)); print(n,len(P),'点',o//3,'三角',{a:c//3 for a,_,c in gg})
def tooi():
    """440m より遠くで見える、粗い船（1000 三角以下）。遠くの一塊は光を頂点の色に焼いてあるので、色もここで決める。kaku_enkei.mjs が hlod.bin へ書き足す"""
    V=[];C=[];I=[]; HI=A([.656,.375,-.656]); HI=HI/np.linalg.norm(HI); c_,s_=math.cos(1.67),math.sin(1.67); W=lambda p: A([-1165.5+p[0]*c_+p[2]*s_,p[1],2196.5-p[0]*s_+p[2]*c_])
    def men(q,ura=True):
        q=[W(p) for p in q]; n=np.cross(q[1]-q[0],q[2]-q[0]); n=n/(np.linalg.norm(n)+1e-9)
        for f in((1,-1) if ura else (1,)):
            o=len(V); l=TO/math.pi*(math.pi*A([.50,.58,.68])*(.62+.30*float(n[1])*f)+A([4.7,2.81,1.50])*max(0,float(n@HI)*f))
            for p in(q if f>0 else q[::-1]): V.append(p); C.append(l)
            for j in range(1,len(q)-1): I.extend([o,o+j,o+j+1])
    def bo(a,b,w):   # 三角の断面の棒
        a,b=A(a,float),A(b,float); d=(b-a)/np.linalg.norm(b-a); x=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]); x/=np.linalg.norm(x); y=np.cross(d,x); R=[(x*math.cos(t)+y*math.sin(t))*w for t in(0,2.094,4.189)]
        for i in range(3): e,f=R[i],R[(i+1)%3]; men([a+e,b+e,b+f,a+f],False)
    zz=[-14,-12,-9,-5.5,-2,1.5,5,8.5,12.5]; ue=[1,1,.96,.88,.80,.72,.64,.56,.50]; U4=np.linspace(0,1,5)
    for i in range(8):
        for j in range(4): men([M.p(zz[i],ue[i]*U4[j],1),M.p(zz[i+1],ue[i+1]*U4[j],1),M.p(zz[i+1],ue[i+1]*U4[j+1],1),M.p(zz[i],ue[i]*U4[j+1],1)])
        u=[.52,.50,.42,.36,.28,.26,.25,.25,.25]
        for j in range(2): men([M.p(zz[i],u[i]*j/2,-1),M.p(zz[i],u[i]*(j+1)/2,-1),M.p(zz[i+1],u[i+1]*(j+1)/2,-1),M.p(zz[i+1],u[i+1]*j/2,-1)])
        for g,L in((-1,(.60,.82,.985)),(1,(.985,))):
            for b in L: men([M.p(zz[i],b-.016,g),M.p(zz[i],b+.016,g),M.p(zz[i+1],b+.016,g),M.p(zz[i+1],b-.016,g)])
    for z in ROKU[1::2]:   # 肋は一本おきに、太さを倍に
        for g in(-1,1):
            u0=float(np.interp(z,zz,u if g<0 else ue)); 
            if u0>.95: continue
            L=np.linspace(u0,1,3 if g<0 else 2)
            for a,b in zip(L[:-1],L[1:]): men([M.p(z-.17,a,g),M.p(z-.17,b,g),M.p(z+.17,b,g),M.p(z+.17,a,g)])
    for a,b in((-.5,4),(4,9.2)): bo((CX,a,-14.4+dz(-14.2,a)),(CX,b,-14.4+dz(-14.2,b)),.30)
    for z in(-9.8,-5.6,-1.4,2.8,7): bo((CX-3.3,5.62,z),(CX+3.3,5.62,z),.14)
    T=(CX,14.1,12.5)
    for x in(-4.35,6.0): bo((x,ji(x,11.4)-.3,11.4),T,.22)
    bo((CX,6.55,12.8),(CX,11,12.6),.22); men([(CX-.03,13.6,12.4),(CX+.03,13.6,12.4),(CX+.03,6.9,-7.3),(CX-.03,6.9,-7.3)])
    for z in(-10.5,-6.3,-2.1,2.1,6.3): bo((-5.15,0,z),M.p(z,.62,-1),.12)
    men([(-5.4,-.1,-13.8),(-5.4,-.1,9),(-1.6,-.1,9),(-1.6,-.1,-13.8)]); men([(-5.4,-.1,-13.8),(-5.4,-1.2,-13.8),(-5.4,-1.2,9),(-5.4,-.1,9)])
    for x in(CX-1.25,CX+1.25): men([(x-.25,0,-13.4),(x+.25,0,-13.4),(x+.25,-.55,-31),(x-.25,-.55,-31)])
    n=len(I)//3; assert n<=1000,n; json.dump(dict(v=np.round(A(V),2).tolist(),c=np.clip(np.sqrt(np.clip(A(C),0,3)/3)*255,0,252).round().astype(int).tolist(),i=I),open(os.path.dirname(os.path.abspath(__file__))+'/fune_tooi.json','w'),separators=(',',':')); print('遠い姿',len(V),'点',n,'三角')
TO=A([.27,.25,.22])   # 遠い姿の木の色。光は bake_gi.py の太陽と空の値。近い姿の画と並べて合わせた
if __name__=='__main__':
    tooi()
    dasu('v_fune_hada',hada()); dasu('v_fune_hone',hone(),aod=1.6)
    m=dai(); m2=nakami(); 
    for v,f,i,u in zip(m2.V,m2.F,m2.I,m2.U): m.n+=0; mt=m2.mats[i[0]]; m.mats+= [] if mt in m.mats else [mt]; m.V.append(v); m.F.append(f-f.min()+m.n); m.U.append(u); m.I.append(np.full(len(f),m.mats.index(mt))); m.n+=len(v)
    dasu('v_fune_ato',m,okosu(nokosu=nokoru))
    KJ=json.load(open(os.path.abspath(sys.argv[1])+'/assets/world/index.json'))['kit']; e={**KJ['v_fune_ato'],'col':ATARI}; json.dump({'v_fune_ato':e},open(os.environ['CHOSO_KIT']+'/x.json','w'),ensure_ascii=False); print('柱の当たり',len(ATARI))
