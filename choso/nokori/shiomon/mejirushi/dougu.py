"""目印の共通の道具：綱・巻き・継ぎ丸太・板・布・袋・棺。寸法のむらは r（乱数）から"""
import os,sys,math;H=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from bake_kit import Sc,smin,cap,ell,fbm,noise,bez
def fr(p,d,roll=0,yaw=0):
    d=A(d,float);d=d/np.linalg.norm(d);x=np.cross([0,1,0] if abs(d[1])<.97 else [0,0,1.],d);x/=np.linalg.norm(x);y=np.cross(d,x);t=np.eye(4);t[:3,0]=x;t[:3,1]=y;t[:3,2]=d;t[:3,3]=p;return t@Ry(yaw)@Rz(roll)
def nawa(m,a,b,sag,R,n=10,seed=0,mat='thatch',rough=.10,k=6):
    a=A(a,float);b=A(b,float);m.tube([a+(b-a)*t-A([0,sag*4*t*(1-t),0]) for t in np.linspace(0,1,n)],R,k,mat,rough=rough,seed=seed)
def maki(m,p,d,R,n,r,w=.05,mat='thatch'):
    """縄の巻き。n 重、一重ごとに緩みが違う。端が一本垂れる"""
    T=fr(p,d)
    for i in range(n):
        z=(i-(n-1)/2)*w*1.75+r.normal(0,w*.12);tl=r.normal(0,.05);e=R+w*.55+r.uniform(0,w*.35);m.tube([(T@A([math.cos(a)*e,math.sin(a)*e*1.0,z+math.sin(a+tl*20)*tl*R,1.]))[:3] for a in np.linspace(0,2*pi,12)[:-1]],w*r.uniform(.8,1.1),3,mat,closed=True)
    q=(T@A([R*.7*r.choice([-1,1]),-R*.72,0,1.]))[:3];l=r.uniform(.5,1.5);m.tube([q,q-A([.03,l*.5,.02]),q-A([r.normal(0,.08),l,r.normal(0,.08)])],[w*.75,w*.6,w*.9],4,mat)
def maruta(m,a,b,Ra,Rb,r,mat='bark',n=8,mage=.18,kobu=2):
    """丸太一本：真っ直ぐでない、根もとが太い、枝の跡が残る"""
    a=A(a,float);b=A(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;x=np.cross(d,[.31,.9,.2]);x/=np.linalg.norm(x);y=np.cross(d,x);k=max(5,int(L/1.6));p1,p2=r.uniform(0,6.3,2);am=mage*min(1,L/8);T=np.linspace(0,1,k+1);C=[a+d*L*t+(x*math.sin(t*4.1+p1)+y*math.sin(t*5.3+p2)-x*(math.sin(p1)*(1-t)+math.sin(4.1+p1)*t)-y*(math.sin(p2)*(1-t)+math.sin(5.3+p2)*t))*am for t in T];R=(Ra+(Rb-Ra)*T)*(1+r.normal(0,.045,k+1));m.tube(C,R,n,mat,rough=.07,seed=int(r.integers(9999)))
    for _ in range(kobu):
        t=r.uniform(.12,.9);i=int(t*k);q=A(C[i]);g=r.uniform(0,6.28);o=x*math.cos(g)+y*math.sin(g);l=R[i]*r.uniform(1.4,2.6);m.tube([q,q+o*l*.7+d*l*.2,q+o*l+d*l*.45],[R[i]*.42,R[i]*.30,R[i]*.2],5,mat,rough=.1,seed=int(t*999))
    return A(C),R
def tsugi(m,P,R,r,mat='bark',n=8,w=.055):
    """継いだ長い材：P は節の点の列、R はその太さ。継ぎ目は二本が並んで重なり、縄で巻く"""
    P=A(P,float)
    for i in range(len(P)-1):
        d=P[i+1]-P[i];L=np.linalg.norm(d);d/=L;e=min(1.5,L*.16);s=np.cross(d,[.2,.3,.93]);s/=np.linalg.norm(s);o=s*R[i]*.42*(1 if i%2 else -1);ra=R[i]*r.uniform(.96,1.12);rb=R[i+1]*r.uniform(.86,1.0);maruta(m,P[i]-d*(e if i else 0)+o,P[i+1]+d*(e if i<len(P)-2 else 0)+o,ra,rb,r,mat if r.random()>.25 else 'timber_grey',n)
        if i:
            for t in(-.75,.05,.8): shime(m,P[i]+(P[i]-P[i-1])/np.linalg.norm(P[i]-P[i-1])*e*t*.5+d*e*t*.5,d,r,w,'thatch',int(r.integers(4,8)),w*1.75,R[i]*2.6)
def ita(m,a,b,w,r,mat='timber_grey',t=.055):
    m.beam(a,b,w,t,mat,roll=r.normal(0,.03),j=.012,ch=.008)
def nuno(m,a,b,l,r,mat='linen',nu=7,nv=8,fuku=.25):
    """綱から垂れた裂けた布"""
    a=A(a,float);b=A(b,float);d=b-a;n=np.cross(d,[0,1,0]);n/=np.linalg.norm(n);p=r.uniform(0,6.3);c=r.uniform(.55,1.,nu+1);m.sheet(lambda u,v:a+d*u+A([0,-l*v*(.75+.25*math.sin(u*5+p)),0])+n*fuku*v*math.sin(u*6+p+v*2.)+n*.05*math.sin(u*19),nu,nv,mat,.012,keep=lambda u,v:v<c[int(u*nu)] and not(abs(u-.5)<.09 and v>.45))
def yama(m,x,z,y,R,h,r,to=None,mat='v_shio_kabe',n=30,k=10):
    """掃き寄せた塩の山：安息角の円錐。片側は鋤で切り取られて立ち、裾は薄く流れて不揃いに終わる。崩れた塊が転がる"""
    f=B.vn2(int(r.integers(99)),1.);N=lambda a,b:float(f(A([a]),A([b]))[0]);a0=r.uniform(0,6.3) if to is None else to;W=[];pk=(R*r.uniform(-.12,.12),R*r.uniform(-.12,.12))
    for i in range(k+1):
        t=i/k;row=[]
        for j in range(n+1):
            q=(j%n)/n*2*pi;c,s=math.cos(q),math.sin(q);e=1+.55*N(c*1.2+3,s*1.2+3)+.16*N(c*3.8+7,s*3.8)+.05*N(c*9,s*9+4);d=(1-math.cos(q-a0))/2;cut=max(0,.42-d)/.42   # cut：鋤の入った側
            rr=R*t**(1.12)*e*(1-.30*cut);H=h*(max(0,1-t)**(1.0+.55*t) if cut<.05 else (max(0,1-t)**(1.0+.55*t))*(1-cut)+cut*(1-max(0,min(1,(t-.55)/.22)))*(.92-.15*t))
            H+=h*.10*N(c*t*4+9,s*t*4+9)*(1-t)*min(1,t*4);row.append((x+pk[0]*(1-t)+c*rr,y+H-.03*(t>.99),z+pk[1]*(1-t)+s*rr))
        W.append(row)
    grid(m,mat,W,np.zeros((k+1,n+1,2)),flip=1)
    for _ in range(int(5+R*5)):                 # 転がった塊。切り口の下に多い
        q=a0+r.normal(0,.7) if r.random()<.6 else r.uniform(0,6.3);d=R*r.uniform(.72,1.25);g=r.uniform(.035,.12)*(.6+R*.4);m.hull(A([x+math.cos(q)*d,y+g*.45,z+math.sin(q)*d])+r.normal(0,1,(9,3))*A([g,g*.6,g]),mat)
def fukuro(m,p,ry,L,W,T,r,mat='burlap',rx=0,rz=0,shio=0):
    """塩袋：重みで潰れ、口を縄で括ってある。一つずつ形が違う"""
    f=B.vn2(int(r.integers(99)),1.);n=11;k=9;P=[];U=[]
    for i in range(k+1):
        t=i/k;x=(t-.5)*L;e=(0.10,.74,.93,1.,1.02,1.,.92,.70,.30,.36)[i];row=[]
        for j in range(n+1):
            a=j/n*2*pi;y=math.sin(a);z=math.cos(a);sq=(abs(y)**2.6+abs(z)**2.6)**(-1/2.6);y*=sq;z*=sq;q=1+.11*float(f(A([math.cos(a)*1.4+t*3]),A([math.sin(a)*1.4+t*2]))[0]);yy=y*T/2*e*q;yy=max(yy,-T*.40) if y<0 else yy;row.append((x,yy+T*.40,z*W/2*e*q*(1.08 if y<0 else 1)))
        row[-1]=row[0];P.append(row);U.append([(0,0)]*(n+1))
    m.push(Tr(*p),Ry(ry),Rx(rx),Rz(rz));grid(m,mat,P,U,flip=int(np.cross(A(P[4][2])-A(P[3][2]),A(P[3][3])-A(P[3][2]))[1]<0));x=L*.39;m.tube([(x,T*.40+math.sin(a)*T*.20,math.cos(a)*W*.20) for a in np.linspace(0,2*pi,7)[:-1]],.022,4,'thatch',closed=True)
    if shio: mori(m,'salt',-.1*L,T*.66,0,W*.42,T*.20,r,(1.6,.9),n=9,k=3,rough=.25)
    m.S.pop()
def hitsugi(m,p,ry,L,W,Hh,r,mat='timber_grey',rx=0,rz=0,aki=0.,naka=None,T=None,shirushi=None):
    """棺：六角に張った側板、反った蓋。aki は蓋のずれ"""
    m.push(*([T] if T is not None else [Tr(*p),Ry(ry),Rx(rx),Rz(rz)]));X=(-L/2,-L*.18,L/2);w=(W*.36,W*.5,W*.30);t=.035
    for s in(-1,1):
        for i in(0,1): a=A((X[i],Hh/2,s*w[i]));b=A((X[i+1],Hh/2,s*w[i+1]));[m.beam(a+A([0,o,0]),b+A([0,o,0]),t*2,Hh/2-.012,mat,roll=r.normal(0,.02),j=.008) for o in(-Hh/4,Hh/4)]
    for i in(0,2): m.box((X[i],Hh/2,0),(t,Hh/2,w[i]),mat,j=.006)
    m.box((0,.03,0),(L/2-.02,.03,W*.34),mat)
    if naka: naka(m)
    n=3;o=A([aki*.35,0,aki])
    for i in range(n):
        u0,u1=-1+2*i/n,-1+2*(i+1)/n;V=[(X[k]+o[0],Hh+.012+h+.02*(1-abs(u))*2+(aki>0)*.0,u*(w[k]+.03)*.985+o[2]) for k in range(3) for u in(u0+.02,u1-.02) for h in(0,.045)];m.hull(A(V)+r.normal(0,.004,(12,3)),mat)
    if shirushi:                                                                 # 蓋の十字の桟：明るい木。縁も薄い桟で縁取る
        m.beam((-L*.44+o[0],Hh+.092,o[2]),(L*.44+o[0],Hh+.092,o[2]),.105,.05,shirushi,j=.006);m.beam((-L*.20+o[0],Hh+.10,-W*.42+o[2]),(-L*.20+o[0],Hh+.10,W*.42+o[2]),.105,.05,shirushi,j=.006)
        E=[(X[k]*.985+o[0],Hh+.075,s*w[k]*.96+o[2]) for s,ks in((1,(0,1,2)),(-1,(2,1,0))) for k in ks];[m.beam(E[i],E[(i+1)%6],.06,.045,shirushi,j=.005) for i in range(6)]
    else:
        for x in(-L*.30,L*.24): m.beam((x+o[0],Hh+.085,-W*.40+o[2]),(x+o[0],Hh+.085,W*.40+o[2]),.075,.035,mat)
    m.S.pop()
def tsurara(m,p,L,R,r,mat='salt',n=6):
    p=A(p,float);m.tube([p+A([0,R*.8,0]),p-A([r.normal(0,.03)*L,L*.35,r.normal(0,.03)*L]),p-A([r.normal(0,.04)*L,L,r.normal(0,.04)*L])],[R,R*.55,.008],n,mat,rough=.16,seed=int(r.integers(9999)))
def _iwa(m,c,r,n=10,mat=None,seed=0,sq=(1,.7,1)):
    """石ころ：球に近い十八の点の包み。割れた面が三つ四つ付く"""
    g=np.random.default_rng(abs(int(seed))+int(abs(c[0]*13+c[2]*7)*10));k=np.arange(20)+.5;ph=k*2.39996;y=1-2*k/20;q=np.sqrt(1-y*y);v=np.stack([q*np.cos(ph),y,q*np.sin(ph)],1)*g.uniform(.82,1.08,(20,1))
    for _ in range(3): d=g.normal(size=3);d/=np.linalg.norm(d);t=g.uniform(.55,.78);o=v@d;v-=np.outer(np.maximum(0,o-t),d)
    m.push(Tr(*c),Ry(g.uniform(0,6.28)),Rx(g.uniform(-.3,.3)));m.hull(v*r*A(sq)*A([1.05,1,g.uniform(.8,1.)]),mat or 'stone');m.S.pop();return m
B.Mesh.rubble=_iwa

def shime(m,p,d,r,R=.07,mat='iron',n=1,w=.13,haba=1.1,mats=('bark','timber','timber_grey','timber_tar')):
    """締め輪：その場所の丸太の束の、いちばん外の線にぴったり沿わせる"""
    from scipy.spatial import ConvexHull
    p=A(p,float);T=fr(p,d);Ti=np.linalg.inv(m.S[-1]@T);Q=[]
    for V,F,Ix in zip(m.V,m.F,m.I):
        if m.mats[Ix[0]] not in {B.TIM.get(q,q) for q in mats}: continue
        q=V@Ti[:3,:3].T+Ti[:3,3];e=np.concatenate([q[F[:,[0,1]]-F.min()],q[F[:,[1,2]]-F.min()]]) if 0 else None;Q.append((q,F))
    pts=[]
    off=0
    for (q,F),V in zip(Q,[v for v,i in zip(m.V,m.I) if m.mats[i[0]] in {B.TIM.get(x,x) for x in mats}]):
        G=F-F.min() if F.max()>=len(q) else F
        for a,b in((0,1),(1,2),(2,0)):
            u,v=q[G[:,a]],q[G[:,b]];k=(u[:,2]*v[:,2]<=0)&(np.abs(u[:,2]-v[:,2])>1e-6);t=u[k,2]/(u[k,2]-v[k,2]);x=u[k]+(v[k]-u[k])*t[:,None];x=x[np.hypot(x[:,0],x[:,1])<haba];pts.append(x[:,:2])
    P=np.concatenate(pts);h=P[ConvexHull(P).vertices];c=h.mean(0);an=np.linspace(0,2*pi,(13 if n>1 else 17))[:-1];D_=np.c_[np.cos(an),np.sin(an)];rad=[]
    for e in D_:                                # 外の線までの長さ
        best=0
        for i in range(len(h)):
            a_,b_=h[i]-c,h[(i+1)%len(h)]-c;M=np.array([[e[0],a_[0]-b_[0]],[e[1],a_[1]-b_[1]]])
            if abs(np.linalg.det(M))<1e-9: continue
            t,u=np.linalg.solve(M,a_)
            if t>0 and -1e-6<=u<=1+1e-6: best=max(best,t)
        rad.append(best)
    for i in range(n): z=(i-(n-1)/2)*w+(r.normal(0,w*.10) if n>1 else 0);m.tube([(T@A([c[0]+e[0]*(q+R*.55),c[1]+e[1]*(q+R*.55),z,1.]))[:3] for e,q in zip(D_,rad)],R*(r.uniform(.85,1.1) if n>1 else 1),3 if n>1 else 5,mat,closed=True)
    if n>2: e=(T@A([c[0]+D_[9][0]*rad[9],c[1]+D_[9][1]*rad[9],0,1.]))[:3];l=r.uniform(.5,1.3);m.tube([e,e-A([.03,l*.5,.02]),e-A([r.normal(0,.08),l,r.normal(0,.08)])],[R*.8,R*.65,R*.9],4,mat)
