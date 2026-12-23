"""仮の形（箱）：寸法どおり。図・下見・段5の箱（ゲームへ入れる）で、同じ形を使う。材は kit の名前で書く"""
import math,numpy as np,land as L
SUN=np.array([.656,.375,-.656]);SUN=SUN/np.linalg.norm(SUN)
COL=dict(stone=(.74,.70,.60),masonry=(.70,.65,.56),rock=(.72,.67,.58),timber=(.48,.38,.28),timber_grey=(.44,.40,.35),timber_tar=(.24,.19,.15),clay=(.55,.36,.26),clay_dark=(.36,.27,.23),linen=(.80,.75,.64),burlap=(.58,.49,.36),salt=(.93,.92,.89),thatch=(.50,.43,.30),slate=(.34,.34,.36),iron=(.28,.25,.23),bone=(.84,.80,.70),weed=(.25,.28,.17),shell=(.62,.60,.55),ash=(.42,.41,.40),leather=(.35,.24,.17),cloth=(.45,.18,.14),dyed=(.40,.15,.12),bronze=(.45,.38,.22))
class M:
    def __init__(s,o=(0,0,0)):s.v=[];s.m=[];s.col=[];s.plat=[];s.o=np.array(o,float)
    def t(s,a,b,c,m):s.v.append(np.r_[np.array(a,float),np.array(b,float),np.array(c,float)]);s.m.append(m)
    def q(s,a,b,c,d,m):s.t(a,b,c,m);s.t(a,c,d,m)
    def hexa(s,P,m):
        P=[np.array(p,float) for p in P];c=sum(P)/8
        for i in((0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)):
            Q=[P[k] for k in i];n=np.cross(Q[1]-Q[0],Q[2]-Q[0])
            if np.dot(n,sum(Q)/4-c)<0:Q=Q[::-1]
            s.q(*Q,m)
    def solid(s,x,z,w,d,a,y0,y1):s.col.append((x,z,w/2,d/2,a,y0,y1))
    def deck(s,x,z,w,d,a,y0,y1=None):s.plat.append((x,z,w/2,d/2,a,y0,y0 if y1 is None else y1))
    def box(s,x,y,z,w,h,d,a=0.,m='stone',top=1.,rx=0.,rz=0.,hit=0,jit=0.):
        c,n=math.cos(a),math.sin(a);P=[]
        for yy,k in((0,1),(h,top)):
            for i,(u,v) in enumerate(((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))):
                u*=k;v*=k;yj=yy;u,yj=u*math.cos(rz)-yj*math.sin(rz),u*math.sin(rz)+yj*math.cos(rz);v,yj=v*math.cos(rx)+yj*math.sin(rx),yj*math.cos(rx)-v*math.sin(rx)
                if jit:u+=jit*math.sin(i*2.7+x*3+yy);v+=jit*math.cos(i*3.9+z*3+yy)
                P.append((x+u*c+v*n,y+yj,z-u*n+v*c))
        s.hexa(P,m)
        if hit:s.solid(x,z,w*.96,d*.96,a,y-1,y+h)
    def beam(s,p,q,w,m='timber_tar',w2=None):
        p,q=np.array(p,float),np.array(q,float);d=q-p;d/=np.linalg.norm(d)+1e-9;u=np.cross(d,(0,1,0) if abs(d[1])<.95 else(1,0,0));u/=np.linalg.norm(u);v=np.cross(d,u);w2=w2 or w;s.hexa([p+(a*u+b*v)*w/2 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]+[q+(a*u+b*v)*w2/2 for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],m)
    def cyl(s,x,y0,z,r0,y1,r1,m,n=10,sx=0,sz=0,hit=0):
        A=[(x+r0*math.cos(t),y0,z+r0*math.sin(t)) for t in np.linspace(0,2*math.pi,n+1)];B=[(x+sx+r1*math.cos(t),y1,z+sz+r1*math.sin(t)) for t in np.linspace(0,2*math.pi,n+1)]
        for i in range(n):s.q(B[i],B[i+1],A[i+1],A[i],m);s.t((x+sx,y1,z+sz),B[i+1],B[i],m)
        if hit:s.solid(x,z,r0*1.8,r0*1.8,0,y0,y1)
    def fac(s,x,z,a):c,n=math.cos(a),math.sin(a);return lambda u,v,y:(x+u*c+v*n,y,z-u*n+v*c)
    def house(s,x,z,w,d,a,fl,rg,wall='masonry',roof='slate',door=1,deep=1.2,win=1,shed=0,open_=0):
        """戸口は v=-d/2 の面。壁は厚さ0.35、中は空"""
        p=s.fac(x,z,a);ev=fl+(rg-fl)*.62;T=.36;e=.4;W,D=w/2+e,d/2+e;dw=.6
        def wl(u0,u1,v0,v1,y0,y1,hit=1):
            uc,vc=(u0+u1)/2,(v0+v1)/2;q=p(uc,vc,0);s.box(q[0],y0,q[2],abs(u1-u0),y1-y0,abs(v1-v0),a,wall);hit and s.solid(q[0],q[2],abs(u1-u0),abs(v1-v0),a,y0,y1)
        y0=fl-deep;wl(-w/2,-w/2+T,-d/2,d/2,y0,ev);wl(w/2-T,w/2,-d/2,d/2,y0,ev);wl(-w/2,w/2,d/2-T,d/2,y0,ev)
        if not open_:
            if door:wl(-w/2,-dw,-d/2,-d/2+T,y0,ev);wl(dw,w/2,-d/2,-d/2+T,y0,ev);wl(-dw,dw,-d/2,-d/2+T,fl+2.1,ev,0);wl(-dw,dw,-d/2,-d/2+T,y0,fl-.02,0);q=p(0,-d/2-.02,0);s.box(q[0],fl+2.05,q[2],1.7,.22,.5,a,'timber_tar');q=p(-dw+.1,-d/2-.5,0);s.box(q[0],fl,q[2],.08,2.,1.05,a+.3,'timber')
            else:wl(-w/2,w/2,-d/2,-d/2+T,y0,ev)
            if win and w>4.5:
                for u in(-w*.33,w*.33):q=p(u,-d/2-.03,0);s.box(q[0],fl+1.2,q[2],.75,.8,.12,a,'timber_tar')
        else:
            for u in np.linspace(-w/2+.2,w/2-.2,3):q=p(u,-d/2+.2,0);s.box(q[0],y0,q[2],.26,ev-y0,.26,a,'timber_tar',hit=1)
        th=.16
        def slab(Q):N=[(x_,y+th,z_) for x_,y,z_ in Q];s.q(*N[::-1],roof);s.q(*Q,'timber_tar');[s.q(Q[k],N[k],N[(k+1)%4],Q[(k+1)%4],roof) for k in range(4)];s.q(*N,roof)
        if shed:hi,lo=(D,-D);slab([p(-W,lo,ev-.1),p(W,lo,ev-.1),p(W,hi,rg),p(-W,hi,rg)]);[ (s.t(p(u,-d/2,ev),p(u,d/2,ev),p(u,d/2,rg-.1),wall),s.t(p(u,d/2,rg-.1),p(u,d/2,ev),p(u,-d/2,ev),wall)) for u in(-w/2,w/2)];s.q(p(-w/2,d/2,ev),p(w/2,d/2,ev),p(w/2,d/2,rg-.1),p(-w/2,d/2,rg-.1),wall)
        elif w>=d:
            slab([p(-W,-D,ev-.15),p(W,-D,ev-.15),p(W,0,rg),p(-W,0,rg)]);slab([p(W,D,ev-.15),p(-W,D,ev-.15),p(-W,0,rg),p(W,0,rg)])
            for u in(-w/2,w/2):s.t(p(u,-d/2,ev),p(u,d/2,ev),p(u,0,rg),wall);s.t(p(u,d/2,ev),p(u,-d/2,ev),p(u,0,rg),wall)
        else:
            slab([p(-W,D,ev-.15),p(-W,-D,ev-.15),p(0,-D,rg),p(0,D,rg)]);slab([p(W,-D,ev-.15),p(W,D,ev-.15),p(0,D,rg),p(0,-D,rg)])
            for v in(-d/2,d/2):s.t(p(-w/2,v,ev),p(w/2,v,ev),p(0,v,rg),wall);s.t(p(w/2,v,ev),p(-w/2,v,ev),p(0,v,rg),wall)
    def out(s):
        v=np.array(s.v,'f4');a,b,c=v[:,:3],v[:,3:6],v[:,6:];n=np.cross(b-a,c-a);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;k=n@SUN;k=.40+.62*np.where(k>0,k,-k*.15);return v,(np.array([COL[m] for m in s.m])*k[:,None]).astype('f4')
# ---------------------------------------------------------------- 天水橋
AQP=np.array(L.AQ,float);AQD=np.r_[0,np.cumsum(np.hypot(*np.diff(AQP,axis=0).T))]
def aqp(s):return float(np.interp(s,AQD,AQP[:,0])),float(np.interp(s,AQD,AQP[:,1]))
def aqa(s):a,b=aqp(max(0,s-1)),aqp(min(AQD[-1],s+1));return math.atan2(-(b[1]-a[1]),b[0]-a[0])
def pier(m,g,s,kind,b,t):
    x,z=aqp(s);y=L.aqy(s);gy=g(x,z);a=aqa(s);H=y-1.3-gy
    def shaft(px,pz,b,t,H,rz=0.,parts=3,dep=1.):
        y0=gy-1.2;hh=H+1.2
        for i in range(parts):
            f0,f1=(i/parts)**.9,((i+1)/parts)**.9;w0=b+(t-b)*f0;w1=b+(t-b)*f1;m.box(px,y0+hh*f0,pz,w0,hh*(f1-f0)+.02,w0*1.12*dep,a,'stone' if i else 'masonry',top=w1/w0,jit=.05)
            if i:m.box(px,y0+hh*f0-.25,pz,w0+.45,.5,w0*1.12*dep+.45,a,'masonry')
        m.solid(px,pz,b*.95,b*1.05,a,y0,y0+hh)
    if kind=='折れ':shaft(x,z,b,b*.86,8.5,parts=2);m.box(x+.4,gy+8.,z,b*.5,2.6,b*.7,a+.3,'stone',top=.4);return
    if kind=='倒れ':
        shaft(x,z,b,b*.9,3.2,parts=1);c,n=math.cos(a+.9),math.sin(a+.9);u=4.
        for i,l in enumerate((5.2,4.4,3.6,2.8)):
            u+=l/2+.5;px,pz=x+c*u,z-n*u;m.box(px,g(px,pz)-.9-.25*i,pz,l,2.7-.2*i,2.9-.2*i,a+.9+.12*math.sin(i*4),'stone',rz=.08*math.sin(i*3+1),rx=.16*math.cos(i*2),jit=.12,hit=1);u+=l/2
        return
    if kind=='双子':
        c,n=math.cos(a),math.sin(a)
        for sg in(-1,1):shaft(x+n*sg*b*.46,z+c*sg*b*.46,b*.62,t*.62,H,dep=1.)
        for f in(.36,.68):m.box(x,gy+H*f,z,b*.5,1.,b*1.3,a,'masonry')
        m.box(x,gy+H-1.6,z,t*1.1,1.6,b*1.35,a,'stone');return
    if kind=='木':
        c,n=math.cos(a),math.sin(a);P=lambda u,v,yy:(x+u*c+v*n,yy,z-u*n+v*c);h0=gy-.6;h1=y-1.1
        for lv in range(4):
            f0,f1=lv/4,(lv+1)/4;k0,k1=1-.35*f0,1-.35*f1;ya,yb=h0+(h1-h0)*f0,h0+(h1-h0)*f1
            for u in(-1,1):
                for v in(-1,1):m.beam(P(u*b*.62*k0,v*b*.62*k0,ya),P(u*b*.62*k1,v*b*.62*k1,yb),.52 if u*v>0 else .44,'timber_tar' if (u+v+lv)%2 else 'timber')
            for u in(-1,1):m.beam(P(u*b*.62*k0,-b*.62*k0,ya),P(u*b*.62*k1,b*.62*k1,yb),.26,'timber');m.beam(P(-b*.62*k1,u*b*.62*k1,yb),P(b*.62*k1,u*b*.62*k1,yb),.34,'timber_tar')
            m.beam(P(-b*.62*k0,-b*.62*k0,ya),P(b*.62*k1,-b*.62*k1,yb),.26,'timber')
        for v in(-1,1):m.beam(P(-6.2,v*.8,h1+.2),P(6.2,v*.8,h1+.3),.55,'timber_tar')
        for u in(-1,1):m.beam(P(u*b*.42,0,h1-5),P(u*5.6,0,h1),.4,'timber')
        [m.solid(*P(u*b*.62,v*b*.62,0)[::2],.7,.7,a,gy-1,gy+9) for u in(-1,1) for v in(-1,1)];return
    shaft(x,z,b,t,H,parts=4 if H>24 else 3 if H>12 else 2)
    if kind=='継ぎ足し':m.box(x,gy+H*.55,z,b*.95,H*.16,b*1.05,a,'clay_dark');m.box(x,gy-1,z,b*1.6,4.6,b*1.5,a+.05,'rock',top=.72,jit=.3)
    if kind=='控え':
        c,n=math.cos(a),math.sin(a);sg=1
        for i in range(5):f=i/5;w=b*(1.35-.25*i);m.box(x+n*(b*.6+w/2)*sg,gy-1,z+c*(b*.6+w/2)*sg,b*.7,H*(.62-.11*i)+1,w,a,'masonry')
def aqueduct(g):
    m=M();end=AQD[-1];S0=sorted([(0,'岩',0,0),(33,'岩',0,0),*L.PIER,(155,'岩',0,0),(300,'岩',0,0),(end-1.5,'岩',0,0)])
    for s,k,b,t in S0:
        if k!='岩':pier(m,g,s,k,b,t)
    def rib(s,k):x,z=aqp(s);a=aqa(s);return np.array((x,L.aqy(s),z)),np.array((math.sin(a),0,math.cos(a)))
    good=[q for q in S0 if q[1] not in('折れ','倒れ')]
    for (s0,k0,_,t0),(s1,k1,_,t1) in zip(good,good[1:]):
        if s0<L.BREAK[0]<s1:
            for s,sg in((s0,1),(s1,-1)):          # 折れ残り：迫り出した端
                for i in range(5):
                    a_,b_=s+sg*i*.95,s+sg*(i+1)*.95;p,n=rib((a_+b_)/2,0);x,y,z=p;hh=3.6-.55*i;m.box(x,y+1.1-hh+.25*math.sin(i*3+s),z,1.0,hh,2.7-.12*i,aqa((a_+b_)/2),'stone',jit=.10)
            continue
        l=s1-s0;wood='木' in(k0,k1);N=max(4,int(l/1.5));rise=min(l*.42,6.2)
        if l<2.2 or (k0=='岩' and k1=='岩' and s0>290):continue
        pr=None
        for i in range(N+1):
            f=i/N;s=s0+l*f;p,n=rib(s,0);dy=.9 if (k0=='岩' and k1=='岩') else (.75 if wood and (abs(s-249)<6.4) else 1.1+rise*(1-math.sqrt(max(0,1-(2*f-1)**2))));A=[p+n*sg*1.3+np.array((0,1.15,0)) for sg in(-1,1)];B=[p+n*sg*1.3-np.array((0,dy,0)) for sg in(-1,1)]
            if pr:
                PA,PB=pr;mt='timber' if wood and abs((s+pv)/2-249)<6.2 else 'stone';m.hexa([PB[0],PB[1],B[1],B[0],PA[0],PA[1],A[1],A[0]],mt)
                for sg in(0,1):q0,q1=PA[sg],A[sg];off=n*(.22 if sg==0 else -.22);m.hexa([q0,q0+off,q1+off,q1]+[v+np.array((0,.5,0)) for v in(q0,q0+off,q1+off,q1)],'masonry')
            pr=(A,B);pv=s
    x,z=aqp(300);m.box(-951.5,20.,1489.5,5.6,11.2,5.6,0,'masonry',top=.9)
    return m
def tower(g):
    m=M();x,z,b,H_=L.YAG;y=g(x,z);le=(1.6,-1.1);c=lambda f,u,v:(x+u*b*(1-.68*f)+le[0]*f*f,y+H_*.86*f,z+v*b*(1-.68*f)+le[1]*f*f);Q=((-1,-1),(1,-1),(1,1),(-1,1));T=[0,.17,.34,.5,.64,.77,.89,1]
    for u,v in Q:
        q=c(0,u,v);m.solid(q[0],q[2],.9,.9,0,y-1,y+7);m.box(q[0],y-.6,q[2],1.7,1.1,1.7,.2,'masonry')
        for a,e in zip(T,T[1:]):m.beam(c(a,u,v),c(e,u,v),.62,'timber_tar')
    for i,(a,e) in enumerate(zip(T,T[1:])):
        for k in range(4):
            p,q=Q[k],Q[(k+1)%4]
            if (i,k)!=(2,1):m.beam(c(e,*p),c(e,*q),.4,'timber')
            if (i,k) not in((1,2),(4,0)):m.beam(c(a,*p),c(e,*q),.26,'timber');m.beam(c(a,*q),c(e,*p),.26,'timber_tar')
    X,Y,Z_=c(1,0,0);m.box(X,Y,Z_,6.4,.5,6.4,.05,'timber_grey');m.house(X,Z_,4.2,4.2,.05,Y+.5,Y+5.6,'timber_grey','slate',deep=0);m.beam((X,Y+4,Z_),(X,Y+H_*.14+1,Z_),.3);m.beam((X-6.5,Y+4.6,Z_),(X+6.5,Y+4.2,Z_),.35)
    for u,yy in((-6,1.6),(-3.6,3.),(3.8,.2),(6.2,2.2)):m.box(X+u,Y+yy-1.2,Z_,1.7,1.7,.25,0,'salt' if u<0 else 'timber_tar');m.beam((X+u,Y+4.4,Z_),(X+u,Y+yy,Z_),.08,'iron')
    for u,v in((-1,-1),(-1,1)):q=c(.55,u,v);m.beam(q,(x-17,g(x-17,z+v*9),z+v*9),.16,'iron')
    return m
def chimney(g):
    m=M();x,z,r,H_=L.CHIM;y=g(x,z);n=9;m.solid(x,z,3.6,3.6,0,y-1,y+12)
    for i in range(n):f,e=i/n,(i+1)/n;m.cyl(x+1.7*f*f,y+H_*f-(.8 if not i else 0),z,r*(1.25-.5*f)*(1.05 if i%2 else 1),y+H_*e,r*(1.25-.5*e),'clay' if i%3 else 'clay_dark',10,sx=1.7*(e*e-f*f))
    for t in np.linspace(0,1,6)[:-1]:
        for k in range(6):a=k*1.05+t*7;R=r*(1.25-.5*t)+.1;m.beam((x+1.7*t*t+R*math.cos(a),y+H_*t+5,z+R*math.sin(a)),(x+1.7*t*t+R*1.15*math.cos(a),y+H_*t+1.2,z+R*1.15*math.sin(a)),.5,'salt',.08)
    for K,zz in((-979.5,1467),(-979.8,1489.5)):
        P=[(K,8,zz),(-972,8.6,zz-(zz-1461)*.5),(-967.2,11,1461),(-965.6,21.4,1459.),(x,21.8,z)]
        for a,b in zip(P,P[1:]):m.beam(a,b,1.6,'clay')
        for a in P[:3]:m.beam(a,(a[0],g(a[0],a[2])-.4,a[2]),.7,'masonry')
    return m
def winch(g):
    m=M();y=L.TOP;m.beam((-954,y+6.8,1478.5),(-973.6,y+7.6,1478.5),.7,'timber_tar',.45);m.beam((-963.5,y,1476.6),(-967,y+7.2,1478.4),.4);m.beam((-963.5,y,1480.4),(-967,y+7.2,1478.6),.4);m.beam((-972.8,y+7.4,1478.5),(-972.8,13.6,1478.5),.12,'burlap');m.box(-972.8,11,1478.5,2.6,.3,2.6,0,'timber')
    for a,b in((-1.2,-1.2),(1.2,-1.2),(1.2,1.2),(-1.2,1.2)):m.beam((-972.8+a,11.2,1478.5+b),(-972.8,13.6,1478.5),.1,'burlap')
    return m
def mills(g):
    m=M()
    for i,(x,z,H_,st) in enumerate(((-700,1248,46,0),(-642,1234,52,1),(-584,1229,48,2),(-522,1216,56,1),(-462,1192,44,3))):
        y=g(x,z);m.cyl(x,y-1,z,5.2,y+9,3.4,'masonry',12,hit=1);m.cyl(x,y+9,z,.9,y+H_,.55,'timber_tar',8,sx=(st==3)*7)
        for k in range(8 if st!=3 else 3):
            a=k*math.pi/4+i;R=13.5;o=(x+(st==3)*4,z);tp,bt=y+H_-3,y+13;c,n=math.cos(a),math.sin(a);p=lambda r,yy:(o[0]+r*c,yy,o[1]+r*n)
            for yy in(tp,(tp+bt)/2,bt):m.beam(p(.4,yy),p(R,yy),.45)
            if (k*7+i*3)%8<(8,6,3,1)[st]:
                rag=(k*5+i)%3*.18;m.q(p(4,tp),p(R,tp),p(R,bt+(tp-bt)*rag),p(4,bt),'linen');m.q(p(4,bt),p(R,bt+(tp-bt)*rag),p(R,tp),p(4,tp),'burlap')
    return m
def thorn(g):
    m=M();x0,z0,x1,z1=-640,1072,-330,1112;n=26;a=math.atan2(-(z1-z0),x1-x0);l=math.hypot(x1-x0,z1-z0)/n
    for i in range(n):
        f=(i+.5)/n;x,z=x0+(x1-x0)*f,z0+(z1-z0)*f;y=g(x,z);H_=31+1.2*math.sin(i*1.7)
        if 15<=i<=16:H_=9
        elif i in(14,17):H_=22
        m.box(x,y-1,z,l*.97,H_*.93,9,a,'timber_tar',top=.86,hit=1);m.box(x,y+H_*.93-1,z,l,.5,6,a,'timber');c,s_=math.cos(a),math.sin(a)
        for sg in(-1,1):m.beam((x+sg*10*s_,y-.5,z+sg*10*c),(x+sg*3.6*s_,y+H_*.82,z+sg*3.6*c),.6,'timber')
        if i%6==2 and H_>20:m.box(x,y+H_-1,z,5,6,5,a,'timber_grey')
    return m
def scale(g):
    m=M();x,z=1000,1404;y=g(x,z);H_=70;a=.35;c,s_=math.cos(a),math.sin(a);p=lambda u,v,yy:(x+u*c+v*s_,y+yy,z-u*s_+v*c)
    for v in(-9,9):
        for u in(-17,17):m.beam(p(u,v,-1),p(0,v*.35,H_),2.6,'timber_tar',1.6)
        for f in(.3,.6):m.beam(p(-17*(1-f),v*(1-.65*f),H_*f),p(17*(1-f),v*(1-.65*f),H_*f),1.2)
    m.beam(p(-52,0,H_-13),p(52,0,H_+9),2.6,'timber_tar');q=p(0,0,0);m.cyl(q[0],y+H_-3.5,q[2],3.2,y+H_+1.5,3.2,'iron',12)
    for v in(-4,4):m.beam(p(-51,0,H_-13),p(-51,v,24),.35,'iron');m.beam(p(51,0,H_+9),p(51,v,50),.35,'iron')
    m.beam(p(-51-15,0,20),p(-51+15,0,22),7,'timber_tar',5);m.beam(p(-51,0,22),p(-49,0,44),.8);q=p(51,0,0);m.box(q[0],y+38,q[2],11,12,11,a,'salt');return m
def mountain(g):
    m=M();x,z=-180,1560;y=g(x-60,z);S_=[(58,0),(51,13),(43,26),(35,39),(27,51),(19,62),(11.5,72)];r=np.random.default_rng(3)
    for i,(b,yy) in enumerate(S_):
        hh=(S_[i+1][1] if i+1<len(S_) else 80)-yy;m.box(x-.6*i,y+yy-1,z+i*.5,2*b,hh+1,2*b,0,'salt',top=.955,hit=i==0)
        for k in range(9-i):u=-b+2*b*(k+.5)/(9-i);w=2.*b/(9-i);m.beam((x+u,y+yy+hh,z+b*.92),(x+u*1.06,y+yy-2,z+b+4+3*r.random()),w*.8,'salt',w*1.3)
    return m
def light(g):
    m=M();x,z=760,1950;y=g(x,z);P=[(0,0,11),(4,40,9),(13,74,7.4),(26,101,6.2)]
    for(a,b,r0),(c,d,r1) in zip(P,P[1:]):m.cyl(x+a,y+b-1,z,r0,y+d,r1,'masonry',12,sx=c-a)
    m.cyl(x+26,y+101,z,8.4,y+103,8.4,'timber_tar',12);m.cyl(x+26.6,y+103,z,4.6,y+111,4.2,'iron',8);m.cyl(x+27,y+111,z,5.4,y+117,.4,'slate',8);return m
def ship(g):
    m=M();x,z=-1190,1596;y=31;a=.12;n=14;R=[]
    for i in range(n+1):f=i/n*2-1;w=9.*(1-abs(f)**2.6)+.4;k=4.+4*abs(f)**3;R.append((f*42,w,y+k+3*f,y+k+10+3*f*2+3*abs(f)**2))
    for(u0,w0,k0,d0),(u1,w1,k1,d1) in zip(R,R[1:]):
        c,s_=math.cos(a),math.sin(a);p=lambda u,v,yy:(x+u*c+v*s_,yy,z-u*s_+v*c);col='timber' if not 18<u0<30 else 'timber_tar'
        for sg in(1,-1):Q=[p(u0,0,k0),p(u1,0,k1),p(u1,sg*w1,d1),p(u0,sg*w0,d0)];m.q(*Q,col);m.q(*Q[::-1],col)
        Q=[p(u0,w0,d0-.6),p(u1,w1,d1-.6),p(u1,-w1,d1-.6),p(u0,-w0,d0-.6)];m.q(*Q,'timber_grey');m.q(*Q[::-1],'timber_tar')
    m.beam((x-8,y+14,z),(x-3,y+36,z-6),1.1,'timber_tar',.6);m.beam((x-14,y+29,z-1),(x+7,y+31,z-6),.6);return m
ALL=[('天水橋',aqueduct),('潮見の大櫓',tower),('煙の背骨',chimney),('塩の竪帆',mills),('茨の壁',thorn),('船秤',scale),('溶ける白倉',mountain),('倒れ灯台',light),('崖に掛かった舟',ship)]
