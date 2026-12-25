"""都の忘れ鐘の、回り石段の残り。原点は鐘の足もと（世界の y=Y0）。 python dan.py"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));K=H+'/../shiomon/kit';sys.path[:0]=[H,K];ARG=sys.argv[1:];sys.argv=['x']
import ibara as I;from ibara import *;import tochi as TC
from tochi import Y0,SEG,HB,yf,rc
I.PART.clear();I.HERE=H;I.MAT.clear();M='stone';hh=lambda x,z:float(TC.at(x,z))-Y0
if os.path.exists(H+'/kitc/meta.json'): os.remove(H+'/kitc/meta.json')
s=open(H+'/../naien/dan.py').read();exec(s[s.index('def ita('):s.index('def sode(')])      # 段の石・小石・割り方は、対の石段と同じ道具
def dan(m):
    r=rng(3107)
    for a,b_ in SEG:
        f=a
        while f<b_:
            R0=float(rc(f));df=math.degrees(.60/R0);y=float(yf(f+df/2))-Y0;t=math.radians(f+df/2);ed=min(f-a,b_-f)*math.pi/180*R0;ux,uz=math.cos(t),math.sin(t)      # ed は端までの m
            if not(ed<1.3 and r.random()<.45):
                hw=HB+.10;ka=max(0,r.normal(.10,.22))+(.7*r.random() if ed<1.6 else 0);L=2*hw-min(ka,1.3);c=R0+hw-L/2                 # 内（穴の側）の先が欠ける。壁の側は食い込む
                # 石の長手は穴の中心へ向く。踏み面の鼻は、下る側
                with m.push(Tr(ux*c,y+.015,uz*c),Ry(-t),Rx(r.normal(0,.012+(.05 if ed<1. else 0))),Rz(r.normal(0,.012+(.05 if ed<1. else 0)))):
                    with m.push(Ry(pi)): ita(m,L,.66,.30,r,[(-.10+L/2-1.1,.045,.36)],kake=.5,kado=.02,ends=(r.uniform(0,.16),0))
            f+=df
        for _ in range(int((b_-a)*.55)): q=r.uniform(a,b_);t=math.radians(q);c=float(rc(q))+HB*r.uniform(.45,.95);koishi(m,math.cos(t)*c,math.sin(t)*c,.04+.13*r.random()**2,r)
    # 抜けた所：壁に食い込んだ根の石だけが、回りながら上がる筋で残る。どこに石段が在ったかが見える
    for a,b_ in((SEG[0][1],SEG[1][0]),(SEG[1][1],SEG[2][0])):
        f=a+3
        while f<b_-1:
            df=math.degrees(.62/16.);y=float(yf(f));t=math.radians(f);ux,uz=math.cos(t),math.sin(t);rr=np.arange(9.,24.,.05);hs_=np.array([hh(ux*q,uz*q) for q in rr[::4]]);k=np.flatnonzero(hs_>=y-Y0);k=float(rr[::4][k[0]]) if len(k) else 20.
            if r.random()<.62: L=r.uniform(.30,.85);m.push(Tr(ux*(k-L*.32),y-Y0-.13,uz*(k-L*.32)),Ry(-t+r.normal(0,.05)),Rz(r.normal(0,.05)));kiriishi(m,(0,0,0),(L/2+.25,.13,.27),r,'stone');m.S.pop()
            f+=df*r.uniform(1.,1.5)
    # 底に落ちた段の石。穴の底に散り、一つは鐘の方へ転がった
    for _ in range(26):
        q=r.uniform(195,330);t=math.radians(q);c=float(rc(q))-r.uniform(2.2,5.5);x,z=math.cos(t)*c,math.sin(t)*c
        if math.hypot(x,z)<4.2 or hh(x,z)>3.5: continue
        with m.push(Tr(x,hh(x,z)+r.uniform(.02,.12),z),Ry(r.uniform(0,6.28)),Rx(r.normal(0,.22)),Rz(r.normal(0,.22))): ita(m,r.uniform(.5,1.6),.64,.28,r,[(0,.045,.36)],kake=1.1,kado=.026,ends=(r.uniform(0,.2),r.uniform(0,.2)))
    for _ in range(120): q=r.uniform(195,335);t=math.radians(q);c=float(rc(q))-r.uniform(1.8,6.);x,z=math.cos(t)*c,math.sin(t)*c;hh(x,z)<4 and math.hypot(x,z)>3.4 and koishi(m,x,z,.05+.20*r.random()**2.2,r)
    return m,dict(aod=.8,rays=26)
I.PART['sake_wasure_dan']=dict(f=dan,size=(42,26,42),desc='都の忘れ鐘の穴、回り石段の残り。中ほどの一続きが、登る途中の棚',col=[],plat=[])
if __name__=='__main__':
    I.meta();[I.bake(n) for n in ARG or I.PART]
