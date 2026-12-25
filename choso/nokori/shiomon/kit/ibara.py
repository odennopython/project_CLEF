"""茨の壁の部品。bake_kit.py の道具（木組み・陰・まとめ）を借りて、自分の名の部品だけを作る。 python ibara.py [名前…] → kitc/<名>.npz"""
import os,sys,math,json,time;import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));os.environ['CHOSO_KIT']=HERE+'/kitc';ARG=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'/home/user/project_CLEF/choso/tools')
import bake_kit as B;from bake_kit import Tr,Rx,Ry,Rz,A,rng,raw,finish,pi
MAT={'v_kansui':dict(tex='ice',scale=.16,bump=.12,tint=[.085,.092,.085],soil=0,note='樋に溜まった濃い塩水'),'v_shiba':dict(uvtex='v_shiba',bump=1.1,detail='bark',detailScale=1.2,soil=.35,note='茨の束。塩の殻が付いた枝',ft=[1.5,1.32,1.1]),'v_shiba_nure':dict(uvtex='v_shiba',bump=1.25,detail='bark',detailScale=1.2,soil=.1,tint=[.70,.64,.59],note='濡れて黒い茨の束',ft=[1.5,1.32,1.1]),'v_shiba_shio':dict(uvtex='v_shiba',bump=1.0,detail='salt',detailScale=1.0,soil=.3,tint=[1.36,1.40,1.46],note='塩の殻で白く固まった古い束',ft=[1.5,1.32,1.1])}
B.MATS.update(MAT);PART={}
def D(n,size,desc,col,plat,**k):
    def w(f): PART[n]=dict(f=f,size=size,desc=desc,col=col,plat=plat,**k);return f
    return w
TOP=14.;face=lambda y:2.42-.030*np.asarray(y,float)          # 面の出（芯からの距離）。上ほど痩せる
def grid(m,mat,P,U,flip=0):
    """P[i,j] の面。表は (行の向き)×(列の向き)"""
    P=A(P,float);a,b=P.shape[:2];n=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1));n/=np.maximum(np.linalg.norm(n,axis=-1),1e-9)[...,None];n=-n if flip else n;F=[]
    for i in range(a-1):
        for j in range(b-1):
            p,q,r_,t=i*b+j,(i+1)*b+j,(i+1)*b+j+1,i*b+j+1;F+=[(p,r_,q),(p,t,r_)] if flip else [(p,q,r_),(p,r_,t)]
    raw(m,mat,P.reshape(-1,3),F,A(U,float).reshape(-1,2),n.reshape(-1,3))
def mori(m,mat,x,y,z,R,h,r,sq=(1,1),n=14,k=6,rough=.10,p=1.5):
    """なめらかな盛り（塩・灰）。縁は不揃い"""
    s=int(r.integers(99));f=B.vn2(s,1.);V=[];U=[];a=np.linspace(0,2*pi,n+1);e=1+rough*2.4*A([float(f(A([math.cos(q)*1.3+3]),A([math.sin(q)*1.3+3]))[0]) for q in a]);e[-1]=e[0];W=[]
    for i in range(k+1):
        t=i/k;W.append([(x+math.cos(q)*R*t*sq[0]*(1+(e[j]-1)*t),y+h*(1-t**p)*(1+rough*1.2*float(f(A([math.cos(q)*t*2.6+9]),A([math.sin(q)*t*2.6+9]))[0]))-.02*(t>.99),z+math.sin(q)*R*t*sq[1]*(1+(e[j]-1)*t)) for j,q in enumerate(a)])
    grid(m,mat,W,np.zeros((k+1,n+1,2)),flip=1)
def kaya(m,x0,x1,E,T,s,nc,r,th=.30,ana=(),ura=1,verge=1):
    """片流れの茅葺き。E=(z,y) 軒、T=(z,y) 棟側（z は出の大きさ）。s は前(+1)後(-1)。段ごとに、小口の厚みと乱れた縁を作る。ana=[(x,段,幅)] は葺き落ちた所"""
    E=A(E,float);T=A(T,float);L=np.hypot(*(T-E));d=(T-E)/L;nz,ny=(-d[1]*-1,-d[0]*-1) if 0 else (d[1],-d[0]);NN=A([nz,ny]);NN=NN if NN[1]>0 else -NN       # 面の外向き (z,y)
    nx=int((x1-x0)/.42)+1;X=np.linspace(x0,x1,nx+1);dl=L/nc;U0=r.uniform(1,3)
    pt=lambda x,l,h:(x,E[1]+d[1]*l+NN[1]*h,s*(E[0]+d[0]*l+NN[0]*h));nami=B.vn2(int(r.integers(99)),2.6)
    for k in range(nc):
        j_=r.normal(0,.045,nx+1)+.09*A([float(nami(A([x]),A([k*1.7]))[0]) for x in X])*2;bite=np.zeros(nx+1);lo=k*dl
        for _ in range(int(nx/9)): c=r.integers(1,nx);bite[max(0,c-1):c+2]+=r.uniform(.05,.20)
        l0=lo+j_+bite*(k>0);thk=.12+r.uniform(-.02,.03);up=.20;b0=-.20 if k==0 else 0.;hh=lambda f:th*(.62+.38*f)          # 段の先は前へ出て、奥は次の段の下へ入る
        rows=[[pt(x,l0[i]+(.10 if k==0 else .05),up+b0+.02) for i,x in enumerate(X)],[pt(x,l0[i]-.012+(.05 if k==0 else 0),up+b0*.45+thk*.45+.02) for i,x in enumerate(X)],[pt(x,l0[i]+.012+r.normal(0,.006),up+thk+.045) for i,x in enumerate(X)],[pt(x,l0[i]+dl*.48,up+thk*.72+.03+r.normal(0,.012)) for i,x in enumerate(X)],[pt(x,lo+dl*1.22,up+.012) for i,x in enumerate(X)]]
        vv=[0,.09-b0*.6,.18-b0,.18-b0+dl*.5,.18-b0+dl*1.25];uo=r.uniform(0,2.);wt=r.uniform(0,2.5);U=[[((x+uo)/1.55+U0*.2,(-v+wt)/1.55+2.6) for x in X] for v in vv]
        # 葺き落ち：その幅の区切りを抜く
        cut=[(a-w/2,a+w/2) for a,c_,w in ana if c_==k];seg=[];st=0
        for i in range(nx):
            if any(a<(X[i]+X[i+1])/2<b for a,b in cut):
                if i>st: seg.append((st,i))
                st=i+1
        seg.append((st,nx)) if st<nx else 0
        for a,b in seg:
            mat='v_kaya_shio' if r.random()<(.16+.30*(k==0)) else 'v_kaya';P=A(rows);grid(m,mat,P[:,a:b+1],A(U)[:,a:b+1],flip=s>0)
        # ほつれて垂れる茎
        for _ in range(int((x1-x0)*(3.4 if k==0 else 1.1))):
            i=r.integers(0,nx);x=r.uniform(X[i],X[i+1])
            if any(a<x<b for a,b in cut): continue
            p=A(pt(x,l0[i]+.03,(up+r.uniform(.03,thk)) if k else r.uniform(.03,up+thk*.8)));g=r.uniform(.10,.38) if k==0 else r.uniform(.06,.18);w=r.uniform(.008,.022);q=p+A([r.normal(0,.05),-g*(.9 if k==0 else .35),s*g*(.25 if k==0 else .45)]);u=r.uniform(1,3,2);n_=A([0,.4,s*.9]);raw(m,'v_kaya',[p-[w,0,0],p+[w,0,0],q],[(0,2,1) if s<0 else (0,1,2),(0,1,2) if s<0 else (0,2,1)],[(u[0],u[1]),(u[0]+w*1.3,u[1]),(u[0],u[1]+g/1.55)],A([n_,n_,n_])/1.)
    if ura:                                                             # 裏：煤けた茅。落ちた所は抜ける
        nl=nc;Pu=[];Uu=[]
        for l in range(nl+1): Pu.append([pt(x,L*l/nl+(.10 if l==0 else 0),-.02+r.normal(0,.012)) for x in X]);Uu.append([(x/1.55+3,-L*l/nl/1.55+4.4) for x in X])
        P=A(Pu);U=A(Uu)
        for l in range(nl):
            st=0
            for i in range(nx+1):
                hole=i<nx and any(c_ in(l,) and a-w/2<(X[i]+X[i+1])/2<a+w/2 for a,c_,w in ana)
                if hole or i==nx:
                    if i>st: grid(m,'v_kaya_susu',P[l:l+2,st:i+1],U[l:l+2,st:i+1],flip=s<0)
                    st=i+1
    if verge:                                                           # けらば：妻の側の、束ねた厚い縁
        for x,e in((x0,-1),(x1,1)): q=[A(pt(x+e*.02,L*t-.05,.14+.03*math.sin(t*9))) for t in np.linspace(0,1.01,7)];m.tube(q,A([.17,.19,.185,.19,.18,.185,.16]),7,'thatch',rough=.14,seed=int(x*9+99));[m.tube([q[k]+A([e*math.cos(a)*.0+math.sin(a)*.195,math.cos(a)*.195*abs(d[0]),-s*0+math.cos(a)*.0]) for a in np.linspace(0,2*pi,7)],.011,4,'thatch',cap=False) for k in(1,3,5)]
def ishi(m,p0,p1,top,w,r,name=0,capst=1,y0=-.35,ou=0.,ends=(1,1),nv=6):
    """荒石の壁。p0→p1（x,z）。左右の面はなだらかに波打ち、頂には不揃いの石。端は隅の石"""
    p0=A(p0,float);p1=A(p1,float);L=np.linalg.norm(p1-p0);d=(p1-p0)/L;n=A([-d[1],d[0]]);nu=max(2,int(L/.5));f=B.vn2(int(r.integers(99)),1.4)
    us=np.linspace(0,L,nu+1);tp=A([top(u) for u in us])
    for s in(-1,1):
        P=[];U=[]
        for j in range(nv+1):
            t=j/nv;y=y0+(tp-y0)*t;o=w/2*(1.10-.16*t)+A([.10*float(f(A([u]),A([j*.55+s*7]))[0]) for u in us])+r.normal(0,.012,nu+1);P.append([(p0[0]+d[0]*u+n[0]*s*o[i],y[i],p0[1]+d[1]*u+n[1]*s*o[i]) for i,u in enumerate(us)]);U.append([((ou+u if s>0 else 9.-ou-u)/2.1+.3+name*.37,-y[i]/2.1+2.4) for i,u in enumerate(us)])
        grid(m,'v_rubble',P,U,flip=s>0)
    if capst:
        u=.0
        while u<L-.1:
            l=min(r.uniform(.34,.78),L-u);l=L-u if L-u-l<.25 else l;y=float(np.interp(u+l/2,us,tp));q=p0+d*(u+l/2);m.box((q[0],y+.05,q[1]),(l/2-.012,r.uniform(.09,.15),w/2*r.uniform(.92,1.06)),'v_cut',ry=math.atan2(-d[1],d[0]),rx=r.normal(0,.03),rz=r.normal(0,.03),ch=.028,j=.022,seed=int(u*77+L));u+=l
    for e,pe in((0,p0),(1,p1)):                                          # 端：長手と小口を交互に
        if not ends[e]: continue
        y=y0;k=0;H_=float(tp[0 if e==0 else -1])
        while y<H_-.05:
            h=min(r.uniform(.26,.40),H_+.02-y);l=min(.24 if k%2 else .37,L*(.24 if k%2 else .36));q=pe+(d if e==0 else -d)*(l-.05);m.box((q[0],y+h/2,q[1]),(l,h/2-.007,w/2*1.10+(.03 if k%2 else 0)),'v_cut',ry=math.atan2(-d[1],d[0]),ch=.026,j=.018,seed=int(k*13+L*5+e*7));y+=h;k+=1
def shio_ne(m,x,z,R,r,h=.34):
    """柱の根もとに噴いた塩"""
    with m.push(Tr(x,0,z)): m.lathe([(R*1.55,-.03),(R*1.38,h*.22),(R*1.13,h*.62),(R*1.01,h)],8,'salt',wob=.16,seed=int(abs(x*31+z*7)))
def fuda(m,p,ry,k):
    """三本釘の小さな板。k の釘にだけ札が残る。札の色は人ごと：0 浜子＝骨の白、1 秤の女＝黒、2 釜焚き＝赤"""
    with m.push(Tr(*p),Ry(ry)):
        m.box((0,0,0),(.34,.115,.018),'timber_grey',ch=.006,j=.004,seed=int(p[0]*9));[m.tube([(x,.045,.0),(x+.004,.050,.075)],[.007,.009],5,'iron') for x in(-.22,0,.22)]
        fudaf(m,((-.22,0,.22)[k],.055,.055),k)
def fudaf(m,p,k):
    """名札ひとつ（紐つき）"""
    with m.push(Tr(*p)): m.box((0,-.14,-.003),(.052,.085,.009),('bone','timber_tar','timber_red')[k],rz=.06,ch=.004);m.tube([(0,0,0),(-.017,-.045,.001),(0,-.065,.003),(.016,-.045,.001),(.002,0,0)],.004,4,'thatch',cap=False)
def norm(v): return v/max(np.linalg.norm(v),1e-9)
def taba(m,cx,cy,w,h,s,r,mat,sag=0.):
    """柴の束ひとつ。s は表（+1）か裏（-1）。ふくらみ、下が引っ込み、端が垂れる"""
    nu,nv=(5,3) if cy<6 else (4,2);u=np.linspace(-1,1,nu+1);v=np.linspace(-1,1,nv+1);U,V=np.meshgrid(u,v);bl=r.uniform(.11,.27);tl=r.normal(0,.05);x=cx+U*w/2+r.normal(0,.075,U.shape)*(np.abs(U)>.9)+r.normal(0,.02,U.shape);y=cy+V*h/2+tl*U*w/2-sag*(1-U**2)*.0-.05*U**2*r.uniform(-.4,1.4);o=face(y)-.10+bl*(1-np.abs(V)**r.uniform(1.4,2.6))*(1-.8*np.abs(U)**2.2)*(1+.5*r.normal(0,.5,(1,U.shape[1])))+.07*V+r.normal(0,.022,U.shape);z=s*o
    P=np.stack([x,y,z],-1).reshape(-1,3);n=np.cross(np.gradient(P.reshape(nv+1,nu+1,3),axis=1),np.gradient(P.reshape(nv+1,nu+1,3),axis=0)).reshape(-1,3);n*=np.sign(n[:,2:]*s+1e-9);n/=np.linalg.norm(n,axis=1)[:,None]
    F=[];W=nu+1
    for j in range(nv):
        for i in range(nu): a=j*W+i;q=[(a,a+1,a+W+1),(a,a+W+1,a+W)];F+=q if s>0 else [t[::-1] for t in q]
    a=r.normal(0,.13);c_,s_=math.cos(a),math.sin(a);uu=U*w/2;vv=V*h/2;uv=np.stack([(uu*c_+vv*s_)*r.choice([-1,1]),-(vv*c_-uu*s_)],-1).reshape(-1,2)/1.6*r.uniform(.82,1.08)+r.uniform(1.2,6.4,2)
    raw(m,mat,P,F,uv,n)
def eda(m,p,d,L,R,r,mat,fork=1,seg=3):
    q=[p];d=norm(d)
    for k in range(seg): d=norm(d+r.normal(0,.20,3)+A([0,-.05,0]));q.append(q[-1]+d*L/seg)
    m.tube(q,np.linspace(R,R*.28,seg+1),3,mat,cap=False)
    for _ in range(fork): k=r.integers(1,seg);eda(m,q[k],norm(A(q[k+1]-q[k])/L*seg*.6+r.normal(0,.6,3)),L*r.uniform(.35,.6),R*.6,r,mat,0,2)
def men(m,s,x0,x1,ytop,r,nure,hole=None,y0=-.35):
    """一つの面に束を積む。ytop(x) は頂。nure(x,y) 0〜1 は濡れ具合。hole(x,y) が真の所は抜く"""
    y=y0;k=0
    while y<TOP+.5:
        h=r.uniform(.44,.62)*(1.12 if y>5 else 1);x=x0-r.uniform(.2,.9)
        while x<x1:
            w=r.uniform(1.15,2.0);cx=x+w/2;cy=y+h/2+r.normal(0,.035)
            lim=ytop(np.clip(cx,x0,x1))
            if cy<lim and not(hole and hole(cx,cy,w,h)):
                a,b=max(x-.10,x0-.03),min(x+w+.10,x1+.03)
                if b-a>.25: taba(m,(a+b)/2,cy,b-a,h*1.42,s,r,(lambda q:'v_shiba_nure' if q>.60 else 'v_shiba_shio' if q<.20 else 'v_shiba')(nure(cx,cy)+r.normal(0,.21)))
            x+=w
        y+=h;k+=1
def togari(m,s,x0,x1,ytop,r,near,far,hole=None):
    """面から出ている枝の先。手の届く高さに多く"""
    for lo,hi,n,f in((.05,3.6,near,1),(3.6,TOP,far,0)):
        for _ in range(n):
            x=r.uniform(x0+.05,x1-.05);y=r.uniform(lo,hi)
            if y>ytop(x)-.05 or hole and hole(x,y,.2,.2): continue
            d=A([r.normal(0,.95),r.normal(.05,.42),s*r.uniform(.35,1.)]);L=r.uniform(.18,.72)*(1 if f else 1.4);eda(m,A([x,y,s*(face(y)-.03)]),d,L,r.uniform(.0035,.0085)*(1 if f else 1.6),r,'salt' if r.random()<.09 else 'bark',int(f and r.random()<.6),3 if f else 2)
    for _ in range(int(near*.42)):                                    # 束の継ぎ目をまたいで寝ている長い枝
        x=r.uniform(x0+.1,x1-.1);y=r.uniform(.3,4.6) if r.random()<.75 else r.uniform(4.6,TOP-.6);L=r.uniform(.6,1.5);a=r.normal(0,.36)+(pi if r.random()<.5 else 0)
        if y>ytop(x)-.1 or hole and hole(x+math.cos(a)*L/2,y+math.sin(a)*L/2,L,.4): continue
        if not x0<x+math.cos(a)*L<x1: a=pi-a
        n=6;t=np.linspace(0,1,n);X=x+np.cos(a)*L*t;Y=y+np.sin(a)*L*t+.06*L*np.sin(t*pi)*r.normal(0,1);O=face(Y)+.045+.10*np.sin(t*pi*r.uniform(1,2.2)+r.uniform(0,1.5))**2+.10*t;m.tube(np.stack([X,Y,s*O],1),np.linspace(1,.35,n)*r.uniform(.006,.013),3,'bark',cap=False)
    for _ in range(int(near*.13)):                                    # 頂の縁から跳ねる枝：遠目の影のぎざぎざ
        x=r.uniform(x0,x1);y=ytop(x)
        if y<2: continue
        eda(m,A([x,y+.02,s*r.uniform(.3,1.9)]),A([r.normal(0,.7),r.uniform(.5,1.2),s*r.uniform(0,.8)]),r.uniform(.4,.95),.012,r,'bark',1,3)
def tsurara(m,x0,x1,y,z,r,n):
    """塩の氷柱"""
    for _ in range(n):
        x=r.uniform(x0,x1);L=r.uniform(.05,.26)*r.uniform(.5,1.2);R=.008+L*.075;m.tube([(x,y+.01,z),(x+r.normal(0,.004),y-L*.45,z+r.normal(0,.004)),(x+r.normal(0,.008),y-L,z)],[R*1.5,R*.75,.0015],4,'salt',cap=False)
def hone(m,xs,ys,r,shore=(),x0=-3.5,x1=3.5,ytop=None,hole=None,sides=(-1,1)):
    """木の骨：柱・横木・突っかい棒・貫の頭"""
    for s in sides:
        for x in xs:
            t=ytop(x)+.35 if ytop else TOP+.35;m.beam((x,-.5,s*(face(-.5)+.10)),(x+r.normal(0,.02),t,s*(face(t)+.10)),.27,.27,'timber_grey',ch=.022,j=.008)
            for y in ys:
                if y<t-.3: m.beam((x-.04,y-.21,s*(face(y)+.05)),(x-.04,y-.21,s*(face(y)+.46)),.13,.15,'timber_grey',ch=.012,j=.006)
        for i,y in enumerate(ys):
            if ytop and y>min(ytop(x0),ytop(x1))+.2: continue
            if hole and hole((x0+x1)/2,y,x1-x0,.2): continue
            dz=s*(face(y)+.30);sg=r.normal(0,.05);m.beam((x0-.12,y+sg*.4,dz),((x0+x1)/2+.03,y-.03+sg,dz),.13,.19,'timber_grey',ch=.016,j=.007);m.beam(((x0+x1)/2-.25,y+.005+sg,dz+s*.012),(x1+.12,y-sg*.4,dz),.125,.18,'timber_grey',ch=.016,j=.007);tsurara(m,x0+.2,x1-.2,y-.10,dz+s*.02,r,11 if y<4 else 5)
        for x in shore:
            y=5.6;zf=face(0)+3.0;m.beam((x+.02,y,s*(face(y)+.20)),(x+.10,-.35,s*zf),.22,.24,'timber_grey',ch=.02,j=.01);m.beam((x+.03,2.7,s*(face(2.7)+.2)),(x+.075,1.35,s*(face(0)+2.22)),.13,.15,'timber_grey',ch=.012,j=.006);m.box((x+.10,.06,s*zf),(.42,.13,.26),'stone',ch=.03,j=.02,seed=int(x*9+s))
def ue(m,x0,x1,r,rail=True,mast=None):
    """頂：歩ける板、真ん中の樋、枝へ落とす小さな受け口"""
    x=x0
    while x<x1-.02:
        w=min(r.uniform(.19,.29),x1-x)
        for s in(-1,1):
            if r.random()>.05: m.box((x+w/2,TOP-.035+r.normal(0,.006),s*(1.33+r.normal(0,.03))),(w/2-.008,.035,.82),'timber_grey',ch=.007,j=.004,seed=int(x*50)+s)
        x+=w
    for s in(-1,1): m.beam((x0,TOP+.24,s*.40),(x1,TOP+.24,s*.40),.05,.44,'timber_tar',ch=.008,j=.004)
    m.box(((x0+x1)/2,TOP+.06,0),((x1-x0)/2,.03,.38),'timber_tar',ch=.006);raw(m,'v_kansui',[(x0,TOP+.36,-.375),(x1,TOP+.36,-.375),(x1,TOP+.36,.375),(x0,TOP+.36,.375)],[(0,2,1),(0,3,2)],np.zeros((4,2)))
    for i in range(int((x1-x0)/.95)):
        x=x0+.45+i*.95+r.normal(0,.06);s=1 if i%2 else -1;m.beam((x,TOP+.30,s*.36),(x+r.normal(0,.03),TOP+.10,s*2.42),.11,.05,'timber_grey',ch=.008);m.tube([(x,TOP+.08,s*2.40),(x,TOP-.02,s*2.47),(x+.01,TOP-.22,s*2.48)],[.034,.022,.004],5,'salt',cap=False)
    if rail:
        for s in(-1,1):
            q=np.arange(x0+.3,x1,1.62)
            for x in q: m.tube([(x,TOP-.3,s*2.06),(x+r.normal(0,.03),TOP+1.02+r.uniform(-.05,.12),s*(2.07+r.normal(0,.03)))],[.045,.035],6,'timber_grey',rough=.08)
            if s*(-1 if x0<0 else 1): m.tube(B.rope((x0,TOP+.92,s*2.07),(x1,TOP+.92,s*2.07),.07,7),.016,5,'thatch',cap=False)
    if mast is not None:
        x=mast;m.tube([(x,TOP-1.,-1.9),(x+.05,TOP+2.4,-1.86),(x-.02,TOP+4.7,-1.75)],[.085,.07,.045],7,'timber_grey',rough=.06);m.tube([(x-.05,TOP+4.25,-1.8),(x+.06,TOP+4.05,-3.05)],[.05,.035],6,'timber_grey');m.tube(B.rope((x+.05,TOP+4.03,-3.0),(x+.05,TOP+.55,-3.0),0,3),.012,4,'thatch',cap=False)
        with m.push(Tr(x+.05,TOP+.12,-3.0)): m.lathe([(.13,0),(.17,.42)],9,'timber_tar');m.lathe([(.155,.42),(.12,.03),(0,.03)],9,'timber_tar')
def mizuuke(m,x0,x1,r,sides=(-1,1),gap=None):
    """足もとの受け樋。滴った塩水が溜まり、縁に塩が噴く"""
    for s in sides:
        for a,b in([(x0,x1)] if not gap else [(x0,gap[0]),(gap[1],x1)]):
            if b-a<.3: continue
            z0,z1=face(0)+.42,face(0)+1.22
            for z,h in((z0,.30),(z1,.34)): m.beam((a,h/2-.04,s*z),(b,h/2-.04+r.normal(0,.008),s*z),.06,h,'timber_tar',ch=.01,j=.006)
            raw(m,'v_kansui',[(a,.17,s*z0),(b,.17,s*z0),(b,.17,s*z1),(a,.17,s*z1)],[(0,2,1),(0,3,2)] if s>0 else [(0,1,2),(0,2,3)],np.zeros((4,2)))
            u=a+r.uniform(.05,.3)                                          # 縁に沿って噴いた塩。固まりはつながったり切れたり
            while u<b-.08:
                R=r.uniform(.05,.15);ln=r.uniform(1.,2.6);z=[z0,z1][int(r.random()<.62)]+r.normal(0,.02);mori(m,'salt',u,(.27 if z<(z0+z1)/2 else .29)-.02,s*z,R,R*r.uniform(.45,.85),r,(ln,.75),n=9,k=3,rough=.16,p=1.3)
                if r.random()<.45: mori(m,'salt',u+r.normal(0,.12),.165,s*(z0+(z1-z0)*r.uniform(.15,.85)),R*1.2,.03,r,(1.5,1),n=9,k=2,rough=.2)
                u+=R*ln*r.uniform(.8,1.6)+(r.uniform(.2,.9) if r.random()<.4 else 0)
def nure_f(seed):
    f=B.vn2(seed,3.);g_=B.vn2(seed+40,2.);return lambda x,y: float(np.clip(.44+2.1*float(f(np.array([x*1.5+.5*float(g_(np.array([y*.5]),np.array([x*.3]))[0])]),np.array([y*.16]))[0]),.0,1.))
def dou(m,seed,top,mast=None,crossing=0,hashigo=False):
    r=rng(seed);nu=nure_f(seed);ys=[.95,3.25,5.55,7.85,10.15,12.45]
    for s in(-1,1): men(m,s,-3.5,3.5,top,r,nu);togari(m,s,-3.5,3.5,top,r,165,70)
    hone(m,(-3.5,0.),ys,r,shore=(-3.5,))
    for s in(-1,1):
        if crossing: a,b=((-3.3,7.9),(-.2,12.3)) if s*crossing>0 else ((3.2,3.4),(.2,7.7));m.beam((a[0],a[1],s*(face(a[1])+.42)),(b[0],b[1],s*(face(b[1])+.42)),.15,.17,'timber_grey',ch=.016,j=.008)
    if hashigo:
        zf=lambda y:face(y)+.62
        for d in(-.27,.27): m.tube([(1.7+d,-.2,zf(-.2)),(1.72+d,7,zf(7)-.03),(1.70+d,14.9,zf(14.9))],[.05,.045,.038],6,'timber_grey')
        for k in range(38): y=.25+k*.375;m.tube([(1.38,y+r.normal(0,.012),zf(y)+.01),(2.04,y+r.normal(0,.012),zf(y)+.01)],.021,5,'timber_grey') if k not in(11,26) else 0
    ue(m,-3.5,3.5,r,mast=mast);mizuuke(m,-3.5,3.5,r);return m,dict(aod=.9,rays=28)
def taba_t(m,r,y):
    """崩れた段の、横を向いた面の束。今の座標で +z が外"""
    nu,nv=4,2;u=np.linspace(-1,1,nu+1);v=np.linspace(-1,1,nv+1);U,V=np.meshgrid(u,v);b=r.uniform(.12,.30);P=np.stack([U*.76+r.normal(0,.04,U.shape),y+V*.36+r.normal(0,.03,U.shape),b*(1-abs(V)**2)*(1-.6*abs(U)**3)+r.normal(0,.03,U.shape)],-1);n=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)).reshape(-1,3);n*=np.sign(n[:,2:]+1e-9);n/=np.linalg.norm(n,axis=1)[:,None];W=nu+1;F=[t for j in range(nv) for i in range(nu) for t in((j*W+i,j*W+i+1,(j+1)*W+i+1),(j*W+i,(j+1)*W+i+1,(j+1)*W+i))];raw(m,('v_shiba','v_shiba_shio','v_shiba_nure')[r.integers(3)],P.reshape(-1,3),F,np.stack([U*.42,V*.23],-1).reshape(-1,2)+r.uniform(1,6,2),n)
    for _ in range(3): eda(m,A([r.uniform(-.6,.6),y+r.uniform(-.3,.3),b*.7]),A([r.normal(0,.8),r.normal(.1,.5),1.]),r.uniform(.2,.7),r.uniform(.004,.009),r,'bark',0,2)
def futa(m,x0,x1,ytop,r,mat='v_shiba'):
    """束の山の、上の面"""
    nx,nz=int((x1-x0)/.32)+1,9;xs=np.linspace(x0,x1,nx+1);zs=np.linspace(-1,1,nz+1);P=[];U=[]
    for z in zs:
        for x in xs: y=ytop(x);P.append((x,y+.16*(1-z*z)+r.normal(0,.045)-.10*abs(z)**6,z*(face(y)+.02)));U.append((x/1.6+3,z*face(y)/1.6+3))
    W=nx+1;F=[t for j in range(nz) for i in range(nx) for t in((j*W+i,(j+1)*W+i,(j+1)*W+i+1),(j*W+i,(j+1)*W+i+1,j*W+i+1))];P=A(P);g=P.reshape(nz+1,W,3);n=np.cross(np.gradient(g,axis=0),np.gradient(g,axis=1)).reshape(-1,3);n*=np.sign(n[:,1:2]+1e-9);n/=np.linalg.norm(n,axis=1)[:,None];raw(m,mat,P,F,U,n)
def mari(m,c,h,r,mat='v_shiba',rx=0,ry=0,rz=0):
    """落ちた束ひとつ（地面の上）。両端がほつれる"""
    nu,nv=7,9;P=[];U=[];N=[]
    for i in range(nu+1):
        u=i/nu*2-1;k=(1-abs(u)**3.2)**.5*(1+r.normal(0,.05))
        for j in range(nv+1): a=j/nv*2*pi;q=k*(1+.10*math.sin(3*a+u*4)+r.normal(0,.03)*(0<j<nv));P.append((u*h[0],math.sin(a)*h[1]*q,math.cos(a)*h[2]*q));U.append((u*h[0]/1.6+3,a*h[1]/1.6+2.5));N.append((u*.5*abs(u)**2,math.sin(a)*h[2],math.cos(a)*h[1]))
    W=nv+1;F=[t for i in range(nu) for j in range(nv) for t in((i*W+j,(i+1)*W+j+1,(i+1)*W+j),(i*W+j,i*W+j+1,(i+1)*W+j+1))];P=A(P,float);t=A(P)[A(F)];o=(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])*t.mean(1)).sum(1).mean();F=F if o>0 else [q[::-1] for q in F]
    with m.push(Tr(*c),Ry(ry),Rx(rx),Rz(rz)):
        raw(m,mat,P,F,U,N)
        for e in(-1,1):
            for _ in range(4): eda(m,A([e*h[0]*.86,r.normal(0,h[1]*.4),r.normal(0,h[2]*.4)]),A([e*1.,r.normal(0,.45),r.normal(0,.45)]),r.uniform(.18,.5),r.uniform(.004,.008),r,'bark',int(r.random()<.5),2)
        for u in(-.45,.42): q=np.linspace(0,2*pi,9);m.tube([(u*h[0]+r.normal(0,.006),math.sin(a)*h[1]*1.05,math.cos(a)*h[2]*1.05) for a in q],.012,4,'thatch',cap=False)
w3=lambda f:[B.B(0,0,3.5,2.3,TOP-.26,-1),B.C(-3.4,5.4,.2,1.6),B.C(-3.4,-5.4,.2,1.6)]
@D('v_ibara_a',(7,16,11),'茨の壁・胴。帆柱のような揚げ棒',w3(0),[B.P(0,0,3.5,2.1,TOP)])
def _(m): f=B.vn2(1,2.);return dou(m,11,lambda x:TOP-.12+.10*float(f(np.array([x]),np.array([0.]))[0]),mast=1.9,crossing=1)
@D('v_ibara_b',(7,16,11),'茨の壁・胴。梯子つき。束が下がり、継ぎ足してある',w3(0),[B.P(0,0,3.5,2.1,TOP)])
def _(m): f=B.vn2(2,2.);return dou(m,23,lambda x:TOP-.20+.16*float(f(np.array([x]),np.array([3.]))[0]),hashigo=True)
@D('v_ibara_c',(7,16,11),'茨の壁・胴。筋交いが逆',w3(0),[B.P(0,0,3.5,2.1,TOP)])
def _(m): f=B.vn2(3,2.);return dou(m,37,lambda x:TOP-.10+.12*float(f(np.array([x]),np.array([5.]))[0]),crossing=-1)
@D('v_ibara_mon',(7,16,11),'茨の壁・門。口は幅4.2m・高さ5m。塩の車が通る',[B.B(s*2.8,0,.7,2.45,5.2,-1) for s in(-1,1)]+[B.B(0,0,3.5,2.3,TOP-.26,5.05)],[B.P(0,0,3.5,2.1,TOP)])
def _(m):
    r=rng(51);nu=nure_f(5);top=lambda x:TOP-.10+.05*math.sin(x*1.7)
    for s in(-1,1): men(m,s,-3.5,3.5,top,r,nu,y0=5.35);togari(m,s,-3.5,3.5,top,r,0,90,hole=lambda x,y,w,h:y<5.4)
    for s in(-1,1):      # 石の袖：段ごとに石を積む。内の角は、車の軸で丸く削れている
        y=-.5;k=0
        while y<5.2:
            h=r.uniform(.34,.52);h=min(h,5.22-y) if 5.22-y>.24 else 5.22-y;z=-2.52
            while z<2.5:
                w=r.uniform(.55,1.15);w=w if 2.52-z-w>.35 else 2.52-z;wear=.075*math.exp(-((y+h/2-.95)/.38)**2);m.box((s*(2.8+wear/2+r.normal(0,.006)),y+h/2,z+w/2),(.70-wear/2,h/2-.006,w/2-.006),'v_cut',ch=.022,j=.010,seed=int(k*31+z*10+s*5));z+=w
            y+=h;k+=1
        for z in(-2.62,2.62):   # 車除けの石
            m.hull([(s*(2.02+a*.21+r.normal(0,.015)),y_,z+b*.20*(1-y_*.35)+r.normal(0,.015)) for a in(-1,0,1) for b in(-1,0,1) for y_ in(-.4,.45,.78-.1*(a*a+b*b))],'stone')
        for z in(-2.0,-.7,.7,2.0): m.beam((s*2.24,-.4,z),(s*2.22+r.normal(0,.01),5.02,z),.22,.24,'timber_grey',ch=.02,j=.01);m.beam((s*2.24,3.9,z),(s*1.32,5.0,z),.15,.17,'timber_grey',ch=.014,j=.008)
    for z in(-2.36,-1.25,0.,1.25,2.36): m.beam((-3.62,5.20,z),(3.62,5.20+r.normal(0,.02),z),.28,.34,'timber_grey',ch=.022,j=.012)
    x=-2.15
    while x<2.15:
        w=r.uniform(.2,.3)
        if r.random()>.07: m.box((x+w/2,5.40,r.normal(0,.03)),(w/2-.008,.03,2.5),'timber_tar',ch=.007,j=.005,seed=int(x*70))
        x+=w
    for z in(-2.36,-1.25,0.,1.25,2.36): tsurara(m,-1.9,1.9,5.04,z,r,16)
    for s in(-1,1): tsurara(m,-2.,2.,5.0,s*2.5,r,20)
    hone(m,(-3.5,),[7.85,10.15,12.45],r,ytop=None)
    for s in(-1,1): m.beam((-3.6,5.66,s*(face(5.6)+.30)),(3.6,5.62,s*(face(5.6)+.30)),.16,.30,'timber_grey',ch=.02,j=.01);[m.beam((x_,5.6,s*(face(5.6)+.12)),(x_,TOP+.3,s*(face(TOP)+.10)),.24,.24,'timber_grey',ch=.02,j=.008) for x_ in(-1.75,1.75)]
    ue(m,-3.5,3.5,r);mizuuke(m,-3.5,3.5,r,gap=(-3.45,3.45));return m,dict(aod=1.1,rays=28)
@D('v_ibara_owari',(9,16,10),'茨の壁・崩れた端。+x へ低くなる。骨だけの柱、滑り落ちた束の山。上から段で下りられる',[B.B(-2.62,0,.88,2.3,13.6,-1),B.B(-.88,0,.88,2.2,10.9,-1),B.B(.88,0,.88,2.2,6.7,-1),B.B(2.62,0,.88,2.2,3.2,-1)],[B.P(-2.62,0,.88,2.0,13.9),B.P(-.88,0,.88,2.0,11.2),B.P(.88,0,.88,2.1,7.0),B.P(2.62,0,.88,2.1,3.5)])
def _(m):
    r=rng(61);nu=nure_f(6);lv=lambda x:float(np.interp(x,[-3.5,-1.86,-1.6,-.12,.12,1.62,1.88,3.3,3.6],[13.95,13.9,11.35,11.15,7.2,6.95,3.7,3.35,3.3]))
    for s in(-1,1): men(m,s,-3.5,3.5,lv,r,nu);togari(m,s,-3.5,3.5,lv,r,120,40)
    for a_,b_ in((-3.5,-1.68),(-1.8,.06),(-.08,1.82),(1.66,3.56)): c_=lv((a_+b_)/2);futa(m,a_,b_,lambda x,c_=c_,a_=a_,b_=b_:c_-.22*max(0,(x-b_+.35)/.35)**2+.05*math.sin(x*5+c_),r,('v_shiba','v_shiba_shio')[int(r.random()<.4)])
    for x0_,x1_,y0_,y1_ in((-1.70,0,11.1,13.95),(.04,0,6.9,11.25),(1.80,0,3.3,7.05),(3.50,0,-.2,3.4)):      # 段の立ち上がりの面
        for k in range(int((y1_-y0_)/.44)+1):
            for z in np.arange(-1.75,1.9,1.12)+r.normal(0,.10,4)[:len(np.arange(-1.75,1.9,1.12))]:
                with m.push(Tr(x0_-.12,0,z),Ry(pi/2)): taba_t(m,r,min(y0_+.18+k*.44,y1_-.2))
    for s in(-1,1):
        for x,t,ln in((-3.5,14.4,0),(-1.75,15.1,.06),(0.,13.2,-.10),(1.75,10.6,.22),(3.45,6.1,.5)): m.beam((x,-.5,s*(face(0)+.10)),(x+ln*(1 if s>0 else .6),t-(1.4 if s<0 and x>0 else 0),s*(face(t)+.12)),.26,.26,'timber_grey',ch=.022,j=.012)
        for y,a,b in((.95,-3.6,3.6),(3.25,-3.6,3.5),(5.55,-3.6,1.9),(7.85,-3.6,1.2),(10.15,-3.6,.1),(12.45,-3.6,-1.5)): dz=s*(face(y)+.30);d=r.uniform(.0,.35)*(b<3);m.beam((a,y,dz),(b+r.uniform(-.1,.5)*(b<3),y-d,dz+s*r.uniform(0,.1)),.13,.19,'timber_grey',ch=.016,j=.01);tsurara(m,a+.2,min(b,2.5),y-.12-d*.4,dz,r,8)
    m.beam((2.2,.12,3.7),(4.9,.30,2.3),.13,.18,'timber_grey',ch=.016,j=.01);m.beam((4.6,3.1,-1.6),(5.6,.05,-2.4),.13,.18,'timber_grey',ch=.016,j=.01)
    for _ in range(14):
        u=r.random();x=3.6+u*2.3;z=r.normal(0,1.5)*(1-.2*u);y=max(.18,.95-.55*u+r.normal(0,.18));mari(m,(x,y,z),(r.uniform(.5,.8),r.uniform(.17,.27),r.uniform(.19,.29)),r,('v_shiba','v_shiba','v_shiba_shio','v_shiba_nure')[r.integers(4)],ry=r.uniform(0,3.1),rz=r.normal(0,.3))
    ue(m,-3.5,-1.86,r,rail=False);mizuuke(m,-3.5,1.4,r);return m,dict(aod=1.0,rays=24)
def bake(n):
    t=time.time();B.bpy.ops.wm.read_factory_settings(use_empty=True);m=B.Mesh('v_shiba');m.mats=[];m.mat='timber_grey';e=PART[n]['f'](m);m,o=e if isinstance(e,tuple) else (e,{});m.mats=m.mats or ['timber_grey'];d=finish(m,**o);np.savez(f'{HERE}/kitc/{n}.npz',**d);P=d['P'];print(n,len(d['I'])//3,'三角',len(P),'点',P.min(0).round(1),P.max(0).round(1),[(g[0],g[2]//3) for g in json.loads(str(d['g']))],round(time.time()-t,1),'秒',flush=True)
def meta():
    f=HERE+'/kitc/meta.json';J=json.load(open(f)) if os.path.exists(f) else {};J['mat']={**J.get('mat',{}),**MAT};J.setdefault('part',{}).update({n:dict(size=list(p['size']),desc=p['desc'],col=p['col'],plat=p['plat']) for n,p in PART.items()});json.dump(J,open(f,'w'),ensure_ascii=False,indent=0)
if __name__=='__main__':
    os.makedirs(HERE+'/kitc',exist_ok=True)
    meta()
    for n in ARG or PART: bake(n)
