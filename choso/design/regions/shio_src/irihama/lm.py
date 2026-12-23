"""見上げる物（9つ）と区画の建物の、寸法どおりの仮の形。図と下見のためだけ。本番の部品ではない"""
import math,numpy as np,land as L
SUN=np.array([.656,.375,-.656]);SUN=SUN/np.linalg.norm(SUN)
class M:
    def __init__(s):s.v=[];s.c=[]
    def t(s,a,b,c,col):
        a,b,c=(np.array(q,float) for q in(a,b,c));n=np.cross(b-a,c-a);n/=np.linalg.norm(n)+1e-9;k=.40+.62*abs(float(n@SUN))*(1 if n@SUN>0 else .45);s.v.append(np.r_[a,b,c]);s.c.append(np.array(col)*k)
    def q(s,a,b,c,d,col):s.t(a,b,c,col);s.t(a,c,d,col)
    def hexa(s,P,col):
        for i in((0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)):s.q(*(P[k] for k in i),col)
    def box(s,x,y,z,w,h,d,a=0,col=(.6,.55,.48),top=1.):
        c,n=math.cos(a),math.sin(a);P=[]
        for yy,k in((y,1),(y+h,top)):
            for u,v in((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)):u*=k;v*=k;P.append((x+u*c+v*n,yy,z-u*n+v*c))
        s.hexa(P,col)
    def beam(s,p,q,w,col=(.33,.27,.21),w2=None):
        p,q=np.array(p,float),np.array(q,float);d=q-p;d/=np.linalg.norm(d);u=np.cross(d,(0,1,0) if abs(d[1])<.95 else(1,0,0));u/=np.linalg.norm(u);v=np.cross(d,u);w2=w2 or w;s.hexa([p+(a*u+b*v)*w/2 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]+[q+(a*u+b*v)*w2/2 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],col)
    def cyl(s,x,y0,z,r0,y1,r1,col,n=10,sx=0,sz=0):
        A=[(x+r0*math.cos(t),y0,z+r0*math.sin(t)) for t in np.linspace(0,2*math.pi,n+1)];B=[(x+sx+r1*math.cos(t),y1,z+sz+r1*math.sin(t)) for t in np.linspace(0,2*math.pi,n+1)]
        for i in range(n):s.q(B[i],B[i+1],A[i+1],A[i],col);s.t((x+sx,y1,z+sz),B[i+1],B[i],col)
    def house(s,x,z,w,d,a,fl,rg,wall=(.66,.60,.52),roof=(.36,.30,.25)):
        ev=fl+(rg-fl)*.6;s.box(x,fl-.4,z,w,ev-fl+.4,d,a,wall);c,n=math.cos(a),math.sin(a);p=lambda u,v,y:(x+u*c+v*n,y,z-u*n+v*c);e=.35;W,D=w/2+e,d/2+e
        if w>=d:s.q(p(-W,-D,ev),p(-W,0,rg),p(W,0,rg),p(W,-D,ev),roof);s.q(p(W,D,ev),p(W,0,rg),p(-W,0,rg),p(-W,D,ev),roof);s.t(p(-W,-D,ev),p(-W,D,ev),p(-W,0,rg),wall);s.t(p(W,D,ev),p(W,-D,ev),p(W,0,rg),wall)
        else:s.q(p(-W,D,ev),p(0,D,rg),p(0,-D,rg),p(-W,-D,ev),roof);s.q(p(W,-D,ev),p(0,-D,rg),p(0,D,rg),p(W,D,ev),roof);s.t(p(W,-D,ev),p(-W,-D,ev),p(0,-D,rg),wall);s.t(p(-W,D,ev),p(W,D,ev),p(0,D,rg),wall)
    def out(s):return np.array(s.v,'f4'),np.array(s.c,'f4')
WH=(.80,.76,.68);WD=(.34,.28,.22);SA=(.74,.70,.60);RU=(.42,.24,.15)
def near(RD,p):
    b=99
    for P in RD:
        for a,c in zip(P,P[1:]):t=np.clip(np.dot(np.array(p)-a,c-a)/(np.dot(c-a,c-a)+1e-9),0,1);b=min(b,float(np.hypot(*(np.array(p)-a-t*(c-a)))))
    return b
def aqueduct(g):
    m=M();P=np.array(L.AQ+[],float);D=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=int(D[-1]/11.6);pt=lambda s:(np.interp(s,D,P[:,0]),np.interp(s,D,P[:,1]));S_=np.linspace(0,D[-1],n+1);RD=[np.array(L.off(q,0)) for q in(L.R0,L.R1W,L.R1E,[p[:2] for p in L.WAYS3[3][2]],[p[:2] for p in L.WAYS3[4][2]],[p[:2] for p in L.WAYS3[7][2]])];S_=[max((s+o for o in(0,1.5,-1.5,3,-3,4.5,-4.5)),key=lambda t:min(4.6,near(RD,pt(t)))-abs(t-s)*.02) for s in S_];S_=[s for i,s in enumerate(S_) if i in(0,len(S_)-1) or s-S_[i-1]>7.5];gap=(L.WATERFALL[0],L.WATERFALL[1]);K=[]
    for i,s in enumerate(S_):
        x,z=pt(s);y=L.aqy(s);t=np.array(pt(min(s+1,D[-1])))-np.array(pt(max(s-1,0)));a=math.atan2(-t[1],t[0]);gy=g(x,z);cut=math.hypot(x-gap[0],z-gap[1])<9;K.append((x,y,z,a,cut))
        if y-gy>1.5:
            top=y-1.2 if not cut else gy+7+3*math.sin(i*5.);m.box(x,gy-1,z,2.6,top-gy+1,3.6,a,SA,top=.74)
            if not cut and y-gy>17:m.box(x,gy+(y-gy)*.45,z,2.9,.7,3.9,a,SA)
    for(x0,y0,z0,a0,c0),(x1,y1,z1,a1,c1) in zip(K,K[1:]):
        if c0 or c1:
            if c0!=c1:
                f=.33;(xa,ya,za),(xb,yb,zb)=((x1,y1,z1),(x0,y0,z0)) if c0 else ((x0,y0,z0),(x1,y1,z1));m.beam((xa,ya,za),(xa+(xb-xa)*f,ya-.3,za+(zb-za)*f),2.,SA)
            continue
        p,q=np.array((x0,y0,z0)),np.array((x1,y1,z1));t=(q-p);l=np.hypot(t[0],t[2]);nn=np.array((-t[2],0,t[0]))/l*1.35;u=t/np.linalg.norm(t)
        for sg in(1,-1):
            N=8;pr=None
            for k in range(N+1):
                f=k/N;b=p+t*f;ar=b-np.array((0,1.1+4.4*(1-math.sqrt(max(0,1-(2*f-1)**2)*.98+.02)),0));up=b+np.array((0,1.1,0))
                if pr is not None:
                    (A,B)=pr;Q=[A+nn*sg,B+nn*sg,up+nn*sg,ar+nn*sg];m.q(*(Q if sg>0 else Q[::-1]),SA)
                    if sg>0:m.q(A+nn,ar+nn,ar-nn,A-nn,(.5,.47,.40));m.q(B-nn,up-nn,up+nn,B+nn,(.55,.62,.55))
                pr=(ar,up)
    x,z=gap;m.box(x+3,g(x,z)-.5,z+4,3,2.6,5,.5,SA);m.box(x-5,g(x,z)-.5,z+1,2.6,1.8,4,1.2,SA);return m
def tower(g):
    m=M();x,z,b,H_=L.YAG;y=g(x,z);le=(1.6,-1.1);c=lambda f,u,v:(x+u*b*(1-.68*f)+le[0]*f*f,y+H_*.86*f,z+v*b*(1-.68*f)+le[1]*f*f);Q=((-1,-1),(1,-1),(1,1),(-1,1));T=[0,.17,.34,.5,.64,.77,.89,1]
    for u,v in Q:
        for a,e in zip(T,T[1:]):m.beam(c(a,u,v),c(e,u,v),.62,WD)
    for i,(a,e) in enumerate(zip(T,T[1:])):
        for k in range(4):
            p,q=Q[k],Q[(k+1)%4]
            if (i,k)!=(2,1):m.beam(c(e,*p),c(e,*q),.4,WD)
            if (i,k) not in((1,2),(4,0)):m.beam(c(a,*p),c(e,*q),.26,WD);m.beam(c(a,*q),c(e,*p),.26,WD)
    X,Y,Z_=c(1,0,0);m.box(X,Y,Z_,6.4,.5,6.4,.05,WD);m.house(X,Z_,4.2,4.2,.05,Y+.5,Y+5.6,WD,(.28,.24,.2));m.beam((X,Y+4,Z_),(X,Y+H_*.14+1,Z_),.3,WD);m.beam((X-6.5,Y+4.6,Z_),(X+6.5,Y+4.2,Z_),.35,WD)
    for u,yy in((-6,1.6),(-3.6,3.),(3.8,.2),(6.2,2.2)):m.box(X+u,Y+yy-1.2,Z_,1.7,1.7,.25,0,(.75,.70,.6) if u<0 else(.25,.2,.18));m.beam((X+u,Y+4.4,Z_),(X+u,Y+yy,Z_),.08,WD)
    return m
def chimney(g):
    m=M();x,z,r,H_=L.CHIM;y=g(x,z);n=9
    for i in range(n):f,e=i/n,(i+1)/n;m.cyl(x+1.7*f*f,y+H_*f-(.8 if not i else 0),z,r*(1.25-.5*f)*(1.05 if i%2 else 1),y+H_*e,r*(1.25-.5*e),(.44-.02*(i%3),.33,.27),10,sx=1.7*(e*e-f*f))
    for t in np.linspace(0,1,6)[:-1]:
        for k in range(6):a=k*1.05+t*7;R=r*(1.25-.5*t)+.1;m.beam((x+1.7*t*t+R*math.cos(a),y+H_*t+5,z+R*math.sin(a)),(x+1.7*t*t+R*1.15*math.cos(a),y+H_*t+1.2,z+R*1.15*math.sin(a)),.5,(.88,.86,.80),.08)
    for K,zz in((-979.5,1467),(-979.8,1489.5)):
        P=[(K,8,zz),(-972,8.6,zz-(zz-1461)*.5),(-966.5,11,1461),(-964.8,21.4,1459.4),(x,21.8,z)]
        for a,b in zip(P,P[1:]):m.beam(a,b,1.7,(.60,.41,.32))
    return m
def winch(g):
    m=M();y=L.TOP;m.beam((-954,y+6.8,1478.5),(-973.6,y+7.6,1478.5),.7,WD,.45);m.beam((-963.5,y,1476.6),(-967,y+7.2,1478.4),.4,WD);m.beam((-963.5,y,1480.4),(-967,y+7.2,1478.6),.4,WD);m.beam((-972.8,y+7.4,1478.5),(-972.8,13.6,1478.5),.12,WD);m.box(-972.8,11,1478.5,2.6,.3,2.6,0,WD)
    for a,b in((-1.2,-1.2),(1.2,-1.2),(1.2,1.2),(-1.2,1.2)):m.beam((-972.8+a,11.2,1478.5+b),(-972.8,13.6,1478.5),.1,WD)
    return m
def village(g):
    m=M()
    for q in L.H:
        if q[0]=='O1':m.box(q[1],q[6],q[2],q[3],1.4,q[4],math.radians(q[5]),(.5,.46,.4));continue
        m.house(q[1],q[2],q[3],q[4],math.radians(q[5]),q[6],q[7],(.70,.64,.55) if q[0][0] in'AKSUM' else(.48,.40,.32))
    for x,z in L.NUI:m.box(x,1.1,z,1.5,.85,3,0,(.42,.34,.27))
    for nm,P,H_ in L.FENCE:
        for a,b in zip(P,P[1:]):m.hexa([(a[0]-.2,L.LEDGE,a[1]-.2),(b[0]-.2,L.LEDGE,b[1]-.2),(b[0]+.2,L.LEDGE,b[1]+.2),(a[0]+.2,L.LEDGE,a[1]+.2)]+[(a[0]-.2,L.LEDGE+H_,a[1]-.2),(b[0]-.2,L.LEDGE+H_,b[1]-.2),(b[0]+.2,L.LEDGE+H_,b[1]+.2),(a[0]+.2,L.LEDGE+H_,a[1]+.2)],SA)
    for(x,z),w,d,a,nm in L.BRIDGE:m.box(x,1.55 if w<15 else 1.7,z,w,.2,d,a,WD)
    return m
def mills(g):
    m=M()
    for i,(x,z,H_,st) in enumerate(((-700,1248,46,0),(-642,1234,52,1),(-584,1229,48,2),(-522,1216,56,1),(-462,1192,44,3))):
        y=g(x,z);m.cyl(x,y-1,z,5.2,y+9,3.4,WH,12);m.cyl(x,y+9,z,.9,y+H_,.55,WD,8,sx=(st==3)*7)
        for k in range(8 if st!=3 else 3):
            a=k*math.pi/4+i;R=13.5;o=(x+(st==3)*4,z);tp,bt=y+H_-3,y+13;c,n=math.cos(a),math.sin(a);p=lambda r,yy:(o[0]+r*c,yy,o[1]+r*n)
            for yy in(tp,(tp+bt)/2,bt):m.beam(p(.4,yy),p(R,yy),.45,WD)
            if (k*7+i*3)%8<(8,6,3,1)[st]:
                rag=(k*5+i)%3*.18;m.q(p(4,tp),p(R,tp),p(R,bt+(tp-bt)*rag),p(4,bt),(.78,.72,.60));m.q(p(4,bt),p(R,bt+(tp-bt)*rag),p(R,tp),p(4,tp),(.66,.60,.50))
    return m
def thorn(g):
    m=M();x0,z0,x1,z1=-640,1072,-330,1112;n=26;a=math.atan2(-(z1-z0),x1-x0);l=math.hypot(x1-x0,z1-z0)/n
    for i in range(n):
        f=(i+.5)/n;x,z=x0+(x1-x0)*f,z0+(z1-z0)*f;y=g(x,z);H_=31+1.2*math.sin(i*1.7)
        if 15<=i<=16:H_=9
        elif i in(14,17):H_=22
        m.box(x,y-1,z,l*.97,H_*.93,9,a,(.27,.22,.19),top=.86);m.box(x,y+H_*.93-1,z,l,.5,6,a,WD)
        c,s_=math.cos(a),math.sin(a)
        for sg in(-1,1):m.beam((x+sg*10*s_,y-.5,z+sg*10*c),(x+sg*3.6*s_,y+H_*.82,z+sg*3.6*c),.6,WD)
        if i%6==2 and H_>20:m.box(x,y+H_-1,z,5,6,5,a,(.45,.37,.30));
    return m
def scale(g):
    m=M();x,z=1000,1404;y=g(x,z);H_=70;a=.35;c,s_=math.cos(a),math.sin(a);p=lambda u,v,yy:(x+u*c+v*s_,y+yy,z-u*s_+v*c)
    for v in(-9,9):
        for u in(-17,17):m.beam(p(u,v,-1),p(0,v*.35,H_),2.6,WD,1.6)
        for f in(.3,.6):m.beam(p(-17*(1-f),v*(1-.65*f),H_*f),p(17*(1-f),v*(1-.65*f),H_*f),1.2,WD)
    m.beam(p(-52,0,H_-13),p(52,0,H_+9),2.6,(.30,.25,.2));m.cyl(*[p(0,0,0)[0],y+H_-3.5,p(0,0,0)[2]],3.2,y+H_+1.5,3.2,RU,12)
    for v in(-4,4):m.beam(p(-51,0,H_-13),p(-51,v,24),.35,WD);m.beam(p(51,0,H_+9),p(51,v,50),.35,WD)
    m.beam(p(-51-15,0,20),p(-51+15,0,22),7,(.36,.27,.2),5);m.beam(p(-51,0,22),p(-49,0,44),.8,WD)
    m.box(*[p(51,0,0)[0],y+38,p(51,0,0)[2]],11,12,11,a,WH);return m
def mountain(g):
    m=M();x,z=-180,1560;y=g(x-60,z);S_=[(58,0),(51,13),(43,26),(35,39),(27,51),(19,62),(11.5,72)];r=np.random.default_rng(3)
    for i,(b,yy) in enumerate(S_):
        hh=(S_[i+1][1] if i+1<len(S_) else 80)-yy
        m.box(x-1.5*i*.4,y+yy-1,z+i*.5,2*b*(1-.0*i),hh+1,2*b,0,(.90,.89,.86),top=.955)
        for k in range(9-i):  # 南東の面は雨で溶けて、幕になって垂れる
            u=-b+2*b*(k+.5)/(9-i);w=2.*b/(9-i);m.beam((x+u,y+yy+hh,z+b*.92),(x+u*1.06,y+yy-2,z+b+4+3*r.random()),w*.8,(.86,.86,.84),w*1.3)
    return m
def light(g):
    m=M();x,z=760,1950;y=g(x,z);P=[(0,0,11),(4,40,9),(13,74,7.4),(26,101,6.2)]
    for(a,b,r0),(c,d,r1) in zip(P,P[1:]):m.cyl(x+a,y+b-1,z,r0,y+d,r1,(.70,.68,.62),12,sx=c-a)
    m.cyl(x+26,y+101,z,8.4,y+103,8.4,WD,12);m.cyl(x+26.6,y+103,z,4.6,y+111,4.2,(.35,.30,.26),8);m.cyl(x+27,y+111,z,5.4,y+117,.4,RU,8);return m
def ship(g):
    m=M();x,z=-1190,1596;y=31;a=.12;n=14;R=[]
    for i in range(n+1):
        f=i/n*2-1;w=9.*(1-abs(f)**2.6)+.4;k=4.+4*abs(f)**3;R.append((f*42,w,y+k+3*f,y+k+10+3*f*2+3*abs(f)**2))
    for(u0,w0,k0,d0),(u1,w1,k1,d1) in zip(R,R[1:]):
        c,s_=math.cos(a),math.sin(a);p=lambda u,v,yy:(x+u*c+v*s_,yy,z-u*s_+v*c);col=(.36,.27,.20)
        if u0>18 and u0<30:col=(.2,.16,.13)
        m.q(p(u0,0,k0),p(u1,0,k1),p(u1,w1,d1),p(u0,w0,d0),col);m.q(p(u0,-w0,d0),p(u1,-w1,d1),p(u1,0,k1),p(u0,0,k0),col);m.q(p(u0,w0,d0-.6),p(u1,w1,d1-.6),p(u1,-w1,d1-.6),p(u0,-w0,d0-.6),(.45,.38,.3))
    m.beam((x-8,y+14,z),(x-3,y+36,z-6),1.1,WD,.6);m.beam((x-14,y+29,z-1),(x+7,y+31,z-6),.6,WD);return m
# 名前, 作る関数, 中心x,z, 図の高さ
ALL=[('天水橋',aqueduct),('潮見の大櫓',tower),('煙の背骨',chimney),('塩の竪帆',mills),('茨の壁',thorn),('船秤',scale),('溶ける白倉',mountain),('倒れ灯台',light),('崖に掛かった舟',ship)]
