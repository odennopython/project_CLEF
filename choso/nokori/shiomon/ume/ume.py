"""大石段の踊り場の竪穴を、石で埋める。 python ume.py → kitc/
 v_ume_oyabashira  一と二の折り返し：仕切りの壁の端の竪穴に、切石を段なりに積み直した所。原点 (-1143,39,1963)
 v_ume_fuchi       同じ踊り場の右の縁の裂け目に、くさびに詰めた大石。原点 (-1140,38,1963.5)
 v_ume_san         三の口の岩の溝に落とし込んだ大石。原点 (-1139.7,59,1946.8)"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
I.PART.clear();I.HERE=H;I.MAT.clear()
b=lambda x,z,w,l,h,b:dict(x=round(x,3),z=round(z,3),w=round(w,3),l=round(l,3),h=round(h,3),b=round(b,3))
p=lambda x,z,w,l,y0,y1:dict(x=round(x,3),z=round(z,3),a=0,w=round(w,3),l=round(l,3),y0=round(y0,3),y1=round(y1,3))
ZW=[-.92,-.36,.22,.80,1.40]                     # 段の切れ目（z、原点から）
HA=lambda z:float(np.interp(z,[-1,-.75,-.5,-.25,0,.25,.5,.75,1.,1.25,1.5],[1.2,1.1,1.0,.85,.72,.6,.43,.3,.14,.03,-.05]))       # 上りの段の続き（西）
HB=lambda z:float(np.interp(z,[-1,-.75,-.5,0,.25,.5,.75,1.,1.25,1.5],[-2.0,-1.9,-1.8,-1.5,-1.35,-1.2,-1.05,-.95,-.75,-.5]))    # 下りの段の続き（東）
def oya(m):
    r=rng(811)
    for k in range(4):
        z0,z1=ZW[k],ZW[k+1];c=(z0+z1)/2;hz=(z1-z0)/2-.008
        kiriishi(m,(-.40+r.normal(0,.01),HA(c)-.17,c),(.66,.17,hz),r,'v_cut')                                   # 上りの側の踏み石。西の段へ15cm 被せる
        x=.70;kiriishi(m,(x,HB(c)-.17,c),(.48,.17,hz),r,'v_cut' if k!=2 else 'stone')                            # 下りの側の踏み石
        y=HA(c)-.34;j=0                          # 二つの段の間の面：荒く積み直した石
        while y>HB(c)-.10:
            h=min(r.uniform(.20,.34),max(.16,y-HB(c)+.16));u=z0
            while u<z1-.04:
                e=min(z1,u+r.uniform(.24,.46));e=z1 if z1-e<.14 else e;kiriishi(m,(.10+r.normal(0,.016),y-h/2,(u+e)/2),(.16,h/2-.007,(e-u)/2-.007),r,'v_cut' if r.random()>.3 else 'rock');u=e
            y-=h;j+=1
    for s,z in((-1,ZW[0]+.02),(1,ZW[4]-.02)): pass
    m.box((-.40,-1.35,.24),(.60,1.55,1.12),'rock',ch=.03);m.box((.70,-2.75,.24),(.44,.95,1.12),'rock',ch=.03)     # 芯（見えない）
    for x,z,y,s in((-.02,1.30,HA(1.3)+.02,.13),(.30,-.55,HB(-.55)+.05,.10),(.36,.95,HB(.95)+.05,.12)): m.push(Tr(x,y,z),Ry(r.uniform(0,3)),Rx(r.normal(0,.3)));kiriishi(m,(0,0,0),(s*1.2,s*.6,s*.8),r,'rock');m.S.pop()   # 詰め石の屑
    return m,dict(aod=.45,rays=24)
def ooishi(m,c,h,r,ry,rx=0,rz=0,mat='rock'):
    """割れたままの大石：角の欠けた塊"""
    P=[]
    for _ in range(26): d=r.normal(size=3);d/=np.abs(d).max();P.append(A(h)*d*r.uniform(.86,1.0)*(1-.16*(np.sort(np.abs(d))[1]>.8)))
    m.push(Tr(*c),Ry(ry),Rx(rx),Rz(rz));m.hull(P,mat);m.S.pop()
FB=lambda z:float(np.interp(z,[-.9,-.75,-.5,-.25,0,.25,.5,.75,.9],[-.75,-.62,-.5,-.42,-.2,.05,.3,.6,.75]))
def fuchi(m):
    r=rng(823);Z=[-.92,-.40,.24,.90]
    for k in range(3):                          # 縁の踏み石
        z0,z1=Z[k],Z[k+1];c=(z0+z1)/2;kiriishi(m,(.06+r.normal(0,.02),FB(c)-.15,c),(.47,.15,(z1-z0)/2-.008),r,'v_cut' if k!=1 else 'stone')
    for x,y,z,h,q in((.04,-1.05,-.38,(.50,.52,.52),.2),(.10,-.72,.48,(.46,.60,.46),.5),(.0,-1.95,.15,(.46,.62,.66),1.1),(.05,-2.85,-.10,(.40,.55,.52),.4),(.12,-3.45,.30,(.30,.42,.36),.9)): ooishi(m,(x,y,z),h,r,q*.25,r.normal(0,.08),r.normal(0,.08))
    for x,y,z,s in((.36,-1.42,.02,.17),(.34,-1.36,.72,.14),(.30,-2.35,-.52,.16)): m.push(Tr(x,y,z),Ry(.4),Rx(.3));kiriishi(m,(0,0,0),(s*1.1,s*.8,s),r,'v_cut');m.S.pop()
    return m,dict(aod=.6,rays=24)
def san(m):
    r=rng(829)
    for x,y,z,h,q in((.02,-.62,-.62,(.72,.62,.56),.1),(-.05,-.66,.42,(.68,.64,.62),.35),(-.15,-1.75,.10,(.62,.72,.90),.2),(.0,-2.6,.62,(.55,.6,.45),.6),(.0,-1.75,.78,(.52,.52,.26),.1)): ooishi(m,(x,y,z),h,r,q,r.normal(0,.05),r.normal(0,.05))
    for x,z,s,q in((-.34,-.86,.30,.2),(.34,-.20,.27,1.2),(-.30,.08,.25,.6),(.30,.80,.30,.3),(-.26,.80,.24,2.),(.36,-.86,.24,.5),(-.02,-.42,.26,.9)): m.push(Tr(x,-.13+r.normal(0,.012),z),Ry(q));kiriishi(m,(0,0,0),(s*1.12,.13,s),r,'rock' if r.random()>.4 else 'v_cut');m.S.pop()     # 上に敷いた平たい石
    return m,dict(aod=.6,rays=24)
za,zb=-.92,1.40;zc,zh=(za+zb)/2,(zb-za)/2
DS=dict(v_ume_oyabashira=('折り返しの仕切り壁の端。竪穴を切石で段なりに積み直した',oya,[b(-.40,zc,.64,zh,-.25,-3.0),b(.70,zc,.46,zh,-2.2,-4.2)],[p(-.40,zc,.66,zh,HA(za),HA(zb)),p(.70,zc,.48,zh,HB(za),HB(zb))]),
 v_ume_fuchi=('踊り場の縁の裂け目に、くさびに詰めた大石',fuchi,[b(.06,0,.44,.9,-.80,-3.7)],[p(.06,0,.47,.92,FB(-.9),FB(.9))]),
 v_ume_san=('三の口の岩の溝に落とし込んだ大石',san,[b(0,-.03,.66,1.0,-.06,-2.9)],[p(0,-.03,.70,1.08,0,0)]))
for n,(d,f,c,q) in DS.items(): I.PART[n]=dict(f=f,size=(1,1,1),desc=d,col=c,plat=q)
OKI=dict(v_ume_oyabashira=(-1143.,39.,1963.),v_ume_fuchi=(-1140.,38.,1963.5),v_ume_san=(-1139.7,59.1,1946.8))
if __name__=='__main__': I.meta();[I.bake(n) for n in ARG0 or I.PART]
