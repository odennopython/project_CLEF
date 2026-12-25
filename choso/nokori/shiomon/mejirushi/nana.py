"""9 七隻の墓場：七隻の帆柱が内へ曲がり、頂で一つに結ばれた籠。まん中に大錨。 python nana.py [名…] → kitc/   原点＝拠点のまん中、y=0 は干潟（0.1m）"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from dougu import *
I.PART.clear();I.HERE=H;I.MAT.clear();I.MAT.update({'v_shio_kabe':dict(tex='salt',scale=.24,bump=.9,tint=[1.08,1.06,1.02],soil=0,note='壁と縄に噴いた塩')});B.MATS.update(I.MAT)
KN=A([0,33.2,3.]);FN=[(-27.,14.),(-6.,27.),(12.,27.),(26.,18.),(30.,6.5),(-30.,-4.),(-14.,-15.5)]     # 船の居る所（拠点の置き物と同じ）
RB=[.52,.44,.50,.56,.40,.46,.48]
def michi_(i):                                                                    # 帆柱の線：甲板から外へ少し開き、上で内へ曲がって結び目へ
    x,z=FN[i];o=A([x-KN[0],0,z-KN[2]]);q=np.linalg.norm(o);u=o/q;s=A([-u[2],0,u[0]]);w=(.9,-1.3,1.1,-.7,1.5,-1.2,.8)[i];e=.95+.03*i
    return bez([KN*[1,0,1]+u*q*.985+[0,.6,0],KN*[1,0,1]+u*q*1.0+s*w*.4+[0,7.5,0],KN*[1,0,1]+u*q*.93+s*w+[0,14.5,0],KN*[1,0,1]+u*q*.74*e+s*w*1.1+[0,21.8,0],KN*[1,0,1]+u*q*.44*e+s*w*.6+[0,28.2,0],KN+u*1.0+[0,-.35,0]],160)
MI=[michi_(i) for i in range(7)]
def at(i,y): P=MI[i];return A([np.interp(y,P[:,1],P[:,k]) for k in range(3)])
def tg(i,y): d=at(i,min(y+.5,32.6))-at(i,max(y-.5,.6));return d/np.linalg.norm(d)
def rr(i,y): return RB[i]*float(np.interp(y,(0,9,9.5,19.5,20,33),(1.12,1.,.80,.68,.52,.36)))
def hashira(m,L,sd):
    r=rng(sd)
    for i in L:
        # 三本継ぎ：下の柱・中の柱・先の柱。重なりは二本並べて縛る。塩で白い所、皮の残る所
        for k,(a,b,mt) in enumerate(((.6,10.6,'timber_grey'),(9.0,21.0,'bark' if i%2 else 'timber_grey'),(19.4,32.9,'timber_grey' if i%3 else 'bark'))):
            ys=np.linspace(a,b,9);o=np.cross(tg(i,(a+b)/2),[.2,.4,.9]);o/=np.linalg.norm(o);of=(0,.55,-.45)[k]*RB[i];P=[at(i,y)+o*of+r.normal(0,.035,3) for y in ys];R=[rr(i,y+(0.6 if k else 0))*(1+r.normal(0,.03)) for y in ys];m.tube(P,R,9,mt,rough=.05,seed=i*9+k)
        for y in(9.3,9.9,10.4,19.7,20.3,20.8): shime(m,at(i,y),tg(i,y),r,.055,'thatch',int(r.integers(3,6)),.12,1.7)
        for y in(3.2+.4*i%2,6.4,14.6+.5*(i%3)): shime(m,at(i,y),tg(i,y),r,.05,'iron',1,.1,1.5)
        u=at(i,2);u=A([u[0]-KN[0],0,u[2]-KN[2]]);u/=np.linalg.norm(u);s=A([-u[2],0,u[0]])
        # 折れ残った帆桁と、裂けた帆
        for y,l in(((12.8,3.4),(23.4,2.1)) if i in(0,3,5) else ((16.2,2.8),) if i in(1,4) else ()):
            c=at(i,y);d=s+A([0,r.normal(0,.13),0])+u*r.normal(0,.12);d/=np.linalg.norm(d);la,lb=l*r.uniform(.8,1.15),l*r.uniform(.45,.9);m.tube([c-d*la,c-d*la*.4+A([0,.06,0]),c+d*lb*.4,c+d*lb],[.07,.14,.15,.10],7,'timber_grey',rough=.08);maki(m,c,d,.20,6,r,.05);nuno(m,c-d*la*.92-A([0,.12,0]),c-d*la*.08-A([0,.14,0]),r.uniform(2.6,4.6),r,'linen' if i!=5 else 'burlap',9,14,.45);[tsurara(m,c-d*la*q-A([0,.12,0]),r.uniform(.3,.9),.06,r,'v_shio_kabe',5) for q in(.2,.55,.9)]
        if i in(2,5):                                                            # 見張りの籠。片方は底が抜けている
            y=17.6 if i==2 else 15.;c=at(i,y);m.lathe([],3) if 0 else None
            for a in np.linspace(0,2*pi,13)[:-1]: e=A([math.cos(a),0,math.sin(a)]);m.tube([c+e*.72+A([0,-.1,0]),c+e*.98+A([0,.55,0]),c+e*1.05+A([0,1.0,0])],[.045,.04,.035],5,'timber_grey',rough=.1)
            for h,q in((.02,.76),(.5,.97),(1.0,1.06)): m.tube([c+A([math.cos(a)*q,h,math.sin(a)*q]) for a in np.linspace(0,2*pi,17)[:-1]],.05,5,'timber',closed=True)
            [ita(m,c+A([-.7,-.04,-.6+k*.24]),c+A([.7,-.04,-.6+k*.24]),.21,r) for k in range(6) if not(i==5 and k in(2,3))]
        b=at(i,18.4)                                                             # 控えの縄梯子：船べりから柱へ
        L=[u*1.6*e_+s*w for e_,w in((1,-1.5),(1,-.5),(1,.5),(1,1.5))];T=at(i,11.);ps=[]
        for e_ in L: p0=at(i,1.2)*A([1,0,1])+A([0,1.1,0])+e_;nawa(m,p0,T,.12,.032,10,seed=i);ps.append(p0)
        for t in np.arange(.08,.80,.085):
            if r.random()<.14: continue
            q=[p+(T-p)*t for p in ps];m.tube([q[0],q[1]-A([0,.05,0]),q[2]-A([0,.05,0]),q[3]],.022,4,'thatch')
        for _ in range(9): y=r.uniform(5,31);tsurara(m,at(i,y)-A([0,rr(i,y)*.8,0]),r.uniform(.3,1.5),.08,r,'v_shio_kabe',5)
        for _ in range(3): y=r.uniform(8,30);p=at(i,y);l=r.uniform(1.5,4.);nawa(m,p,p+A([r.normal(0,.3),-l,r.normal(0,.3)]),0,.035,6);(r.random()<.6) and nuno(m,p-A([.25,.3,.0]),p+A([.25,-.34,.12]),l*.6,r,'linen',4,8,.2)
    return m,dict(aod=1.6,rays=22)
def musubi(m):
    r=rng(409);od=sorted(range(7),key=lambda i:math.atan2(FN[i][1]-KN[2],FN[i][0]-KN[0]))    # 柱から柱へ渡した綱の輪。三段、たるみも太さも違う
    for y,R,sg in((11.6,.060,1.5),(19.2,.075,1.1),(26.4,.055,.6)):
        for a,b in zip(od,od[1:]+od[:1]):
            if (y,a)==(11.6,od[6]) or (y==26.4 and a==od[2]): continue             # 二か所は切れて垂れている
            p,q=at(a,y+r.uniform(-.4,.4)),at(b,y+r.uniform(-.4,.4));nawa(m,p,q,sg*np.linalg.norm(p-q)/26,R,16,seed=a);maki(m,p,tg(a,y),rr(a,y)*1.25,3,r,.05)
            for t in r.uniform(.12,.88,int(np.linalg.norm(p-q)/5)): e=p+(q-p)*t-A([0,sg*np.linalg.norm(p-q)/26*4*t*(1-t),0]);v=(q-p)/np.linalg.norm(q-p)*.35;nuno(m,e-v,e+v*.8,r.uniform(.7,2.2),r,'linen' if r.random()<.7 else 'burlap',4,8,.18)
    for a,y in((od[6],11.6),(od[2],26.4)): p=at(a,y);nawa(m,p,p+A([.4,-6.2,.3]),-.05,.06,10);maki(m,p,tg(a,y),rr(a,y)*1.25,4,r,.05)
    # 結び目：両側から同時に引いて締めた、人より大きな塊
    for k in range(34):
        a=r.normal(size=3);a/=np.linalg.norm(a);b=np.cross(a,r.normal(size=3));b/=np.linalg.norm(b);c=np.cross(a,b);q=r.uniform(.95,1.42);h=A([1.12,.80,1.12]);m.tube([KN+(b*math.cos(t)+c*math.sin(t))*q*h+a*.18*math.sin(t*2+k) for t in np.linspace(0,2*pi,18)[:-1]],r.uniform(.10,.16),6,'thatch',closed=True,rough=.08,seed=k)
    for k in range(9): t=k*.7+r.random();d=A([math.cos(t),r.uniform(.2,1.0),math.sin(t)]);m.tube(bez([KN+d*A([1.1,.6,1.1]),KN+d*1.9+A([0,.35,0]),KN+d*2.5+A([0,.1-.4*r.random(),0]),KN+d*2.9-A([0,.9*r.random(),0])],11),[.13]*10+[.17],6,'thatch',rough=.15,seed=k)
    ita(m,KN+A([-1.5,1.12,-.3]),KN+A([1.4,1.15,-.25]),.42,r);ita(m,KN+A([-1.35,1.12,.18]),KN+A([1.5,1.13,.22]),.40,r);m.tube([KN+A([.2,.9,-.9]),KN+A([.25,3.9,-.95])],[.07,.05],6,'timber_grey');nuno(m,KN+A([.24,3.75,-.95]),KN+A([1.6,3.6,-.9]),1.9,r,'linen',8,9,.25)
    m.tube([KN+A([math.cos(a)*.0,-1.0-.42*math.cos(a),.42*math.sin(a)]) for a in np.linspace(0,2*pi,15)[:-1]],.10,6,'iron',closed=True)
    return m,dict(aod=1.6,rays=22)
# ---- 大錨。原点は吊り元（結び目の鉄の輪）
CL=5.2;SH=10.6
def ikari(m):
    r=rng(402);B.chain(m,[(0,-.42-(CL-.4)*t,0) for t in np.linspace(0,1,30)],r=.27,w=.085);y0=-CL-.35
    m.tube([(math.cos(a)*.52,y0+math.sin(a)*.52,0) for a in np.linspace(0,2*pi,19)[:-1]],.12,7,'iron',closed=True)
    m.hull(A([(x*w,y0-.35-h,z*w2) for h,w,w2 in((0,.24,.24),(SH*.5,.30,.27),(SH,.42,.36)) for x in(-1,1) for z in(-1,1)]),'iron')
    for s in(-1,1): maruta(m,(0,y0-1.15,s*.05),(0,y0-1.15+r.normal(0,.05),s*4.1),.42,.24,r,'timber_grey',8,.05,1);[shime(m,(0,y0-1.15,s*q),(0,0,1),r,.045,'iron',1,.1,.8) for q in(.8,2.0,3.3)]
    yb=y0-.35-SH
    for s in(-1,1):                                                              # 腕：下から反り上がり、先に幅の広い爪
        P=bez([(0,yb+.15,0),(s*1.9,yb+.10,0),(s*3.4,yb+1.2,0),(s*4.35,yb+3.0,0)],12);m.tube(P,np.linspace(.50,.24,12),7,'iron',rough=.05,flat=.8);p=A(P[-2]);d=A(P[-1])-A(P[-3]);d/=np.linalg.norm(d);n=A([-d[1]*s,d[0]*s,0]);n=n if n[0]*s<0 else -n;V=[p-d*1.25+z*A([0,0,1])*.10-n*.02 for z in(-1,1)]+[p-d*.25+A([0,0,z*.92])+n*.06 for z in(-1,1)]+[p+d*1.05+A([0,0,z*.06]) for z in(-1,1)];V=p+(A(V)-p)*1.3;m.hull(np.vstack([V+n*.13,V+n*.02]),'iron')
    m.hull(A([(0,yb-.55,0),(.7,yb+.25,.3),(-.7,yb+.25,.3),(.7,yb+.25,-.3),(-.7,yb+.25,-.3),(0,yb+.7,0)]),'iron')
    for i in range(40): t=r.random();s=r.choice([-1,1]);x=s*4.2*t**1.2;y=yb+.0+.35*t+2.6*t**3;tsurara(m,(x,y-.25,r.normal(0,.12)),r.uniform(.2,1.2),.075,r,'v_shio_kabe',5)
    for i in range(8): z=r.uniform(-3,3);tsurara(m,(0,y0-1.42,z),r.uniform(.2,.8),.06,r,'v_shio_kabe',5)
    for i in range(3): p=A([0,y0-2.2-i*1.9,.0]);nawa(m,p+A([.3,0,0]),p+A([.6+.2*i,-2.6,.2]),0,.035,6);nuno(m,p+A([-.38,0,.3]),p+A([.38,-.05,.32]),r.uniform(1.,2.2),r,'burlap' if i%2 else 'linen',5,9,.2)
    return m,dict(aod=1.2,rays=26)
def ikari_toku(m):
    y0=-CL-.35;yb=y0-.35-SH;m.tube([(0,-.4,0),(0,-CL,0)],.16,4,'iron');m.tube([(0,y0,0),(0,yb,0)],[.30,.42],5,'iron');m.tube([(0,y0-1.15,-4.1),(0,y0-1.15,0),(0,y0-1.15,4.1)],[.22,.38,.22],5,'timber_grey')
    for s in(-1,1): m.tube([(0,yb+.15,0),(s*1.9,yb+.1,0),(s*3.4,yb+1.2,0),(s*4.35,yb+3.0,0)],[.50,.45,.38,.14],5,'iron');m.hull(A([(s*3.2,yb+1.1,0),(s*3.8,yb+2.0,1.2),(s*3.8,yb+2.0,-1.2),(s*4.6,yb+3.7,0),(s*3.5,yb+2.2,0)]),'iron')
    return m,dict(aod=1.,rays=12)
_r=lambda v:round(float(v),3);C_=[];P_=[]
for i in range(7):
    for y in np.arange(.6,32,2.): p=at(i,y+1.);C_.append(dict(i=i,x=_r(p[0]),z=_r(p[2]),r=_r(rr(i,y+1)+.10),h=_r(y+2.),b=_r(y)))
C_.append(dict(x=_r(KN[0]),z=_r(KN[2]),r=1.35,h=_r(KN[1]+1.0),b=_r(KN[1]-1.)));P_.append(dict(x=_r(KN[0]),z=_r(KN[2]),a=0,w=1.45,l=.62,y0=_r(KN[1]+1.16),y1=_r(KN[1]+1.16)))
y0=-CL-.35;yb=y0-.35-SH
F=dict(shio_hobashira_nishi=('七隻の帆柱のうち西の四本。内へ曲がり、頂で結ばれる',lambda m:hashira(m,(0,1,5,6),401),[c for c in C_[:-1] if c['i'] in(0,1,5,6)],[]),shio_hobashira_higashi=('七隻の帆柱のうち東の三本',lambda m:hashira(m,(2,3,4),402),[c for c in C_[:-1] if c['i'] in(2,3,4)],[]),shio_hobashira_musubi=('七本の帆柱を結んだ塊と、柱を渡る綱',musubi,C_[-1:],P_),shio_ooikari=('結び目から吊った大錨。原点は吊り元',ikari,[dict(x=0,z=0,w=.42,l=.42,h=y0,b=yb),dict(x=0,z=0,w=4.2,l=.40,h=_r(yb+.6),b=_r(yb-.5))],[]),shio_ooikari_toku=('大錨（遠く）',ikari_toku,[],[]))
for n,(d,f,c,p) in F.items(): I.PART[n]=dict(f=f,size=(1,1,1),desc=d,col=[{k:v for k,v in q.items() if k!='i'} for q in c],plat=p)
if __name__=='__main__': I.meta();[I.bake(n) for n in ARG0 or I.PART]
