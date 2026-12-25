"""並び立つ灯の崖の部品二つ：凍った滝（崖四段を落ちる氷）と、十二の灯皿の載る石の縁。 python buhin.py → kitc/"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));K=H+'/../shiomon/kit';sys.path[:0]=[H,K];ARG=sys.argv[1:];sys.argv=['x']
import tochi as TC
import ibara as I;from ibara import *
I.PART.clear();I.HERE=H;os.makedirs(H+'/kitc',exist_ok=True);I.MAT.clear();I.MAT['v_koori']=dict(tex='ice',scale=.30,bump=.7,tint=[1.44,1.0,.93],soil=0,note='凍った滝。白く濁った氷');I.MAT['v_susu']=dict(tex='stone',scale=1.6,bump=.4,tint=[.10,.095,.09],soil=0,note='灯皿の煤');B.MATS.update(I.MAT)
HH,WW,*_=TC.tsukuru();F=np.where(WW>0,HH,TC.E0)
def g(x,z):
    u=np.clip((np.asarray(x,float)-TC.X0)/.5,0,TC.nx-1.001);v=np.clip((np.asarray(z,float)-TC.Z0)/.5,0,TC.nz-1.001);i=u.astype(int);j=v.astype(int);a=u-i;b=v-j;return F[j,i]*(1-a)*(1-b)+F[j,i+1]*a*(1-b)+F[j+1,i]*(1-a)*b+F[j+1,i+1]*a*b
if os.path.exists(H+'/kitc/meta.json'): os.remove(H+'/kitc/meta.json')
OT=(-284.,232.,-1814.6)
def taki(m):
    r=rng(77);f1=B.vn2(3,1.);f2=B.vn2(8,1.);n=lambda f,a,b:float(f(A([a]),A([b]))[0]);zz=np.arange(-4.6,4.61,.21);NS=230;X=np.linspace(-307,-262.5,900);P=[];U=[];brink=[]
    for z in zz:
        zc=OT[2]+z;xx=X+1.1*math.sin(z*.35)*0;y=np.maximum.accumulate(g(xx,np.full(len(xx),zc))[::-1])[::-1];s=np.r_[0,np.cumsum(np.hypot(np.diff(xx),np.diff(y)))];q=np.linspace(0,s[-1],NS);px=np.interp(q,s,xx);py=np.interp(q,s,y);t=np.gradient(np.c_[px,py],axis=0);t/=np.linalg.norm(t,axis=1)[:,None];st=np.clip(-t[:,1],0,1);sm=np.convolve(np.r_[[st[0]]*4,st,[st[-1]]*4],np.ones(9)/9,'valid')      # 急さ 0〜1
        row=[];ur=[];hb=.5+.5*n(f1,z*.45,1.)
        for k in range(NS):
            y_=py[k];hw=4.5*(.66+.34*n(f1,y_*.085,9.));e=min(1.3,abs(z-1.5*n(f2,y_*.05,2.))/hw);w=1-e**2.6*(.95+.6*n(f1,y_*.30,z*.5))-.55*max(0,n(f2,y_*.10+4,z*.42)-.10);col=.62*abs(math.sin(z*1.55+2.1*n(f1,z*.45,y_*.045)))**.7+.38*abs(math.sin(z*4.3+2.4*n(f2,z*.9,y_*.09)))**.5
            th=min(1,w*1.5)*(.09+sm[k]*(.18+.95*col*(.7+.5*n(f1,y_*.22,z*.6))+.20*n(f2,z*2.4,y_*.55)))+.03*n(f2,z*6,y_*3) if w>0 else -.25
            row.append((px[k]-t[k,1]*th-OT[0],y_+t[k,0]*th-OT[1],z+.05*n(f1,z*5,y_*2)));ur.append((z*.33,-q[k]*.33))
            if k>3 and sm[k]>.5>=sm[k-1] and w>.25: brink.append((px[k]-OT[0],y_-OT[1],z,w))
        P.append(row);U.append(ur)
    P=A(P);nn=np.cross(P[1,40]-P[0,40],P[0,41]-P[0,40]);grid(m,'v_koori',P,U,flip=int(nn[1]<0))
    for x,y,z,w in brink:
        if r.random()>.55: continue
        L=r.uniform(.5,3.4)*w;R=r.uniform(.04,.12);x0=x+.35+r.uniform(0,.35);m.tube([(x0+r.normal(0,.03),y+.1-L*t,z+r.normal(0,.03)) for t in(0,.3,.65,1)],[R*1.3,R,R*.65,R*.12],7,'v_koori',rough=.12,seed=int(r.integers(9999)))
    return m,dict(aod=.6,rays=16)
I.PART['shimo_akari_taki']=dict(f=taki,size=(46,64,10),desc='並び立つ灯の崖の凍った滝。崖四段を落ちて、棚ごとに薄く溜まる。足は地形が受ける',col=[],plat=[])
# 二の棚の東の縁：沖の船団へ向いた石の縁に、十二の灯皿。煤は沖の側だけ。芯の新しい皿が一つ
def fuchi(m):
    r=rng(12);n=9;L=5.6;hh=.80;x=-L/2
    for k in range(n):                     # 沖に向かって並ぶ、寸法の違う石。上は平らに揃え、下は不揃い
        w=L/n*r.uniform(.86,1.10);w=min(w,L/2-x) if k<n-1 else L/2-x
        d=.46+r.uniform(-.05,.05)
        for y0,y1 in((-.35,.40+r.uniform(-.05,.05)),(None,hh)):
            y0=yl if y0 is None else y0;yl=y1;c=A([x+w/2,(y0+y1)/2,r.uniform(-.02,.02)]);v=A([[sx*(w/2-.008),sy*(y1-y0)/2-.004*(sy>0),sz*d/2] for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)])*(1+r.normal(0,.018,(8,3)));q=np.concatenate([v*A([1,.86,1]),v*A([.93,1,.9]),v*A([.9,.9,1.03])]);m.hull(c+q,'v_cut')
        x+=w
    for i in range(12):                    # 灯皿：浅い石の椀
        x=-L/2+.26+i*(L-.52)/11+r.normal(0,.018);z=r.normal(0,.02);R=.105+r.uniform(-.008,.008);ky=hh-.004;a=np.linspace(0,2*pi,15);pr=[(.62,0),(1.,.030),(1.02,.058),(.90,.062),(.74,.030),(.30,.018),(0.,.016)];kake=i==9
        W=[[(x+math.cos(t)*R*p,ky+h*(1-.9*(kake and h>.02 and abs(t-1.2)<.7)),z+math.sin(t)*R*p) for t in a] for p,h in pr];grid(m,'v_cut' if i%3 else 'stone',W,[[(t*.12,p*.2+i*.37) for t in a] for p,h in pr],flip=0)
        s=np.linspace(-.95,.95,9)          # 煤：沖（+z）の側の縁と、その先の石だけ
        Q=[[(x+math.sin(t)*R*q*(1+.10*(j%2)*0),ky+y_,z+math.cos(t)*R*q) for j,t in enumerate(s)] for q,y_ in((.86,.0645),(1.03,.0605),(1.05,.004),(1.42+.10*(i%3),.004))];grid(m,'v_susu',Q,[[(t*.2,q) for t in s] for q in range(4)],flip=0)
        if i==4: m.tube([(x,ky+.016,z),(x+.004,ky+.058,z+.004),(x+.012,ky+.082,z+.010)],[.0065,.006,.004],6,'linen',rough=.05,seed=3);mori(m,'wax',x,ky+.012,z,.066,.020,r,n=12,k=3)      # 新しい芯と蝋
        elif i in(1,7,10): mori(m,'wax',x+r.normal(0,.01),ky+.010,z,.05,.010,r,n=9,k=2)
    for _ in range(9): R=r.uniform(.04,.10);v=r.normal(size=(9,3));m.hull(A([r.uniform(-L/2,L/2),R*.3-.02,-.34-r.uniform(0,.3)])+v/np.linalg.norm(v,axis=1)[:,None]*R*A([1.3,.6,1]),'v_cut')
    return m,dict(aod=.6,rays=40)
I.PART['shimo_akari_fuchi']=dict(f=fuchi,size=(5.7,.95,1.2),desc='沖の船団へ向いた石の縁。十二の灯皿が並び、煤は沖の側だけ。一つだけ芯が新しい',col=[dict(x=0.,z=0.,w=2.8,l=.25,h=.80,b=-.6)],plat=[])
if __name__=='__main__':
    I.meta();[I.bake(n) for n in ARG or I.PART]
