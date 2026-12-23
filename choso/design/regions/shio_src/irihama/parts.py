"""段5の箱：歩く順に。土地（land.py）の上へ、寸法どおりの形を置く。形は lm.M、小物は kit の部品名"""
import math,numpy as np,land as L,lm
from lm import M
R0=np.array(L.R0,float);RD=np.r_[0,np.cumsum(np.hypot(*np.diff(R0,axis=0).T))]
def road(s,o=0.):
    """潮道の s m 地点から、右（東）へ o m"""
    a=np.array([np.interp(s,RD,R0[:,k]) for k in(0,1)]);b=np.array([np.interp(min(s+1,RD[-1]),RD,R0[:,k]) for k in(0,1)]);a0=np.array([np.interp(max(s-1,0),RD,R0[:,k]) for k in(0,1)]);t=b-a0;t/=np.hypot(*t);n=np.array([-t[1],t[0]]);p=a+n*o;return float(p[0]),float(p[1]),math.atan2(t[0],t[1])
K=[]                                                            # kit の部品：(名, x, z, 向き, 大きさ, 沈み, rx, rz, y か None)
def k(m,x,z,a=0.,s=1.,sink=.05,rx=0.,rz=0.,y=None):K.append((m,x,z,a,s,sink,rx,rz,y))
LIGHT=[]                                                        # (x,y,z,色,半径)
WARM=[1.,.52,.2]
def wall(g,s,side,up=5.,mx=30):
    """潮道の s 地点から side（1=東 -1=西）へ、岩が up m 上がる所"""
    y=g(*road(s)[:2])
    for o in np.arange(3,mx,.25):
        x,z,a=road(s,side*o)
        if g(x,z)>y+up:return x,z,a,o
    return None
# ---------------------------------------------------------------- 潮道
def tidestone(m,g,x,z,a,H,kind,sd):
    y=g(x,z);r=np.random.default_rng(int(sd*97)+3);w=.95+.35*r.random();ln=(.05+.09*r.random())*(1 if r.random()<.5 else -1);lx=.05*r.normal()
    if kind=='折':
        m.box(x,y-1.2,z,w*1.1,H+1.2,w,a,'stone',top=.9,rz=ln,jit=.09,hit=1);l=4.6;m.box(x+1.9*math.cos(a),y-.35,z-1.9*math.sin(a),l,.9,w*.9,a+.35,'stone',rz=.10,jit=.08,hit=1);return
    if kind=='傾':ln=.17 if ln>0 else -.2
    n=max(3,int(H/1.7));px,pz,yy=x,z,y-1.4;hh=H+1.4;c,s_=math.cos(a),math.sin(a)
    for i in range(n):
        f=i/n;q=w*(1.18-.36*f)*(1+.05*r.normal());m.box(px,yy,pz,q,hh/n+.03,q*.86,a+.05*r.normal(),'stone' if i%3 else 'masonry',top=.95,rz=ln,rx=lx,jit=.04);px+=-math.sin(ln)*hh/n*c;pz-=-math.sin(ln)*hh/n*s_;yy+=hh/n*math.cos(ln)
    m.solid(x,z,w*1.1,w,a,y-1,y+H)
    # 満ち潮の線：2.75m。下は貝と藻、上は白い塩
    for yb,h_,mt,o in((y-.1,max(.2,1.7-y),'weed',.10),(1.62,.95,'shell',.13),(2.52,.26,'weed',.17),(2.80,.10,'salt',.12)):m.box(x,yb,z,w*1.12+o,h_,w*.98+o,a,mt,rz=ln*.5)
    # 刻み：人の背（1.75m）ごと、そして歴代の高潮
    for i in range(5):q=3.2+i*.42;q<y+H-.4 and m.box(x+c*0-math.sin(ln)*(q-y)*c,q,z+math.sin(ln)*(q-y)*s_,w*(1.04-.02*i),.07,w*.94,a,'timber_tar')
    if kind=='灯':
        m.box(px,yy-.02,pz,w*1.5,.22,w*1.4,a,'stone');[m.box(px+u*.42*c+v*.4*s_,yy+.2,pz-u*.42*s_+v*.4*c,.12,.8,.12,a,'stone') for u in(-1,1) for v in(-1,1)];m.box(px,yy+1.,pz,w*1.6,.34,w*1.5,a,'stone',top=.6);k('candles',px,pz,a,1.2,0,y=yy+.22);LIGHT.append((px,yy+.6,pz,WARM,13))
    else:m.box(px,yy-.02,pz,w*1.05,.3,w*.95,a+.1,'stone',top=.7,rz=ln)
    m.beam((x+c*w*.55,2.1+0*y,z-s_*w*.55),(x+c*(w*.55+.12),1.65,z-s_*(w*.55+.12)),.16,'iron')
STONES=[(2,-4.4,7.4,'柱'),(5,4.6,5.2,'傾'),(24,5.,8.8,'柱'),(31,-5.2,2.,'折'),(47,-4.4,6.6,'灯'),(58,4.8,7.6,'傾'),(71,-4.9,9.4,'柱'),(83,4.4,3.,'折'),(98,-4.6,6.2,'柱'),(108,4.7,8.2,'灯'),(127,-4.6,5.6,'傾'),(140,4.5,9.,'柱'),(146,-4.8,7.,'柱'),(196,3.9,4.6,'灯'),(236,-4.,5.8,'傾'),(272,4.1,7.2,'柱'),(300,-4.2,4.8,'折'),(318,4.4,8.4,'柱'),(330,-4.6,6.4,'灯'),(344,4.8,7.6,'傾')]
def approach(g):
    m=M()
    for i,(s,o,H,kd) in enumerate(STONES):x,z,a=road(s,o);tidestone(m,g,x,z,a,H,kd,i+.3)
    # ① 沈んだ荷車と馬の骨：近道をしようとして、道を外れた。轍が敷石から泥へ曲がって出ていく
    x,z,a=road(36,-9.5);k('cart',x,z,a+.9,1.05,.55,.12,-.38);k('bone_beast',x-2.6,z-2.4,a+.5,1.5,.18,0,.25);k('bones',x-4.6,z-3.6,a+1.3,1.1,.05);k('jar_broken',x+2.1,z+1.2,1.,1.2);k('sack_salt_torn',x+1.2,z+2.3,.4,1.2);k('rope_tangle',x-1.6,z-.4,.2,1.4)
    for i in range(7):
        f=i/6;x0,z0,a0=road(30+f*5,-2.6-f*5.6)
        for w in(-.7,.7):m.box(x0+w*math.cos(a+.8),g(x0,z0)-.04,z0-w*math.sin(a+.8),.22,.07,1.7,a+.75,'weed')
    # ② 別の渡し人の列：東の浅瀬を来て、丸い淵へ入って消える
    P=[(-851,1838.5),(-856.5,1841),(-861,1845),(-866,1848),(-870,1852.5),(-874.5,1857),(-878.5,1861)]
    for i,(x,z) in enumerate(P):
        y=g(x,z);a=math.atan2(P[min(i+1,6)][0]-P[max(i-1,0)][0],P[min(i+1,6)][1]-P[max(i-1,0)][1]);H=1.62+.12*math.sin(i*5)
        m.box(x,y-.1,z,.46,H*.86,.34,a,'burlap' if i%2 else 'timber_tar',top=.72,rx=-.16);m.box(x+.1*math.sin(a),y+H*.84,z+.1*math.cos(a),.24,.27,.25,a,'leather');q=(x-.38*math.sin(a),z-.38*math.cos(a))
        if i in(0,2,5):m.box(q[0],y+.75,q[1],.72,.86,.5,a,'timber_grey')
        elif i==3:m.box(x,y+1.42,z,2.1,.42,.62,a+1.57,'timber')
        else:m.box(q[0],y+.8,q[1],.55,.62,.45,a,'linen')
        c,s_=math.cos(a),math.sin(a);m.beam((x+c*.42+s_*.3,y-.2,z-s_*.42+c*.3),(x+c*.42+s_*.3,y+2.3,z-s_*.42+c*.3),.05,'timber')
        if i%2==0:m.box(x+c*.42+s_*.3,y+1.95,z-s_*.42+c*.3,.2,.28,.2,a,'bronze');LIGHT.append((x+c*.42+s_*.3,y+2.05,z-s_*.42+c*.3,WARM,8))
        m.solid(x,z,.6,.6,a,y,y+H)
    # ③ 落ちた石橋：道が切れた所。敷石の板が三枚、水の中に傾いている
    x,z=-908.5,1793.;s0=float(RD[np.argmin(np.hypot(R0[:,0]-x,R0[:,1]-z))])
    for sg in(-1,1):px,pz,a=road(s0+sg*5.6);m.box(px,-1.4,pz,6.4,2.05,2.2,a,'masonry',jit=.12,hit=0);m.deck(px,pz,6.4,2.2,a,.65)
    for off,o,y0,y1,w,l,r in((-3.1,.3,.58,-.12,3.,3.4,.12),(.5,-.6,-.52,-.28,2.6,3.2,-.25),(3.5,.5,-.2,.52,2.8,2.7,.05)):
        px,pz,a=road(s0+off,o);a+=r;m.box(px,(y0+y1)/2-.42,pz,w,.42,l,a,'stone',rx=-math.atan2(y1-y0,l),jit=.06);m.deck(px,pz,w,l,a,y0,y1)
    for off,o in((-1.4,2.6),(2.,-2.8),(4.6,2.9)):px,pz,a=road(s0+off,o);m.box(px,-1.5,pz,1.3,1.6,1.2,a+.6,'masonry',rz=.2,jit=.15,hit=1)
    k('weed_band',*road(s0-3,2.8)[:2],.4,1.2);k('chain_span',*road(s0+6.8,-3.2)[:2],road(s0+6.8)[2]+1.57,.9)
    # ④ 避難櫓：渡り切れなかった者が登って、次の引き潮を待った。登れる
    tw=refuge(g);m2=tw
    # ⑤ 捨てた荷：重い物から順に。最後は靴
    D=[(112,2.2,'grindstone',.4,1.15),(114.5,-2.6,'crates',.8,1.),(117,2.8,'barrels',.2,1.),(119,-2.2,'loom_warp',1.2,1.),(131,2.4,'crate_coffer',2.,1.15),(134,-2.8,'sack_stack',.3,1.),(137,2.,'jars_row',.9,1.),(143.5,-2.1,'cradle',.5,1.1),(152,2.5,'crate_open',1.7,1.),(156,-2.,'bedroll',.4,1.4),(160,1.4,'canvas_heap',2.2,1.),(166,-1.6,'bucket_over',.3,1.1),(171,1.8,'bedroll',2.5,1.3),(177,-1.2,'shoe_one',.2,1.3),(178.4,.6,'shoe_one',2.1,1.3),(183,1.2,'shoe_one',1.1,1.2),(188,-.8,'shoe_one',.5,1.2),(193,.2,'shoe_one',.1,.8)]
    for s,o,n,a,sc in D:x,z,b=road(s,o);k(n,x,z,b+a,sc,.06,.0,.08*math.sin(s))
    # 関の門柱：ここから先は、潮が来たら逃げ場が無い。鎖で道を閉じた跡
    s=164
    for sg,H in((-1,11.5),(1,8.2)):
        x,z,a=road(s,sg*5.2);y=g(x,z)
        for i in range(5):
            f=i/5
            if y+H*f>y+H:break
            m.box(x,y-1.2+(H+1.2)*f,z,2.3-.7*f,(H+1.2)/5+.03,2.1-.6*f,a+.03*i*sg,'masonry' if i%2 else 'stone',jit=.07,rz=-.02*sg)
        m.solid(x,z,2.3,2.1,a,y-1,y+H);m.box(x,1.6,z,2.45,1.05,2.25,a,'shell');m.box(x,2.62,z,2.5,.2,2.3,a,'weed')
        for i in range(9):m.box(x-sg*1.02*math.cos(a),3.1+i*.5,z+sg*1.02*math.sin(a),.12,.09,(.9 if i%3 else 1.5),a,'timber_tar')
    x,z,a=road(s,-5.2);yt=g(x,z)+11.3;m.box(x+2.*math.cos(a),yt-.2,z-2.*math.sin(a),6.2,1.1,1.5,a,'stone',jit=.06);x2,z2,_=road(s+3.5,3.);m.box(x2,g(x2,z2)-.5,z2,4.6,1.1,1.5,a+.7,'stone',rz=.16,jit=.08,hit=1)
    x,z,a=road(s,-4.);k('chain_span',x+.8,z,a,1.1,0,y=1.2);x,z,a=road(s,2.6);k('chain_post',x,z,a,.9,.4,.0,.25)
    # 谷の壁：潮の線、鉄の足がかり、息つぎの棚
    for sg in(-1,1):
        for s in np.arange(150,300,1.5):
            w=wall(g,s,sg,3.4)
            if w and w[3]<26:
                x,z,a,o=w;x,z,_=road(s,sg*(o-.35));m.box(x,2.25+.1*math.sin(s*2),z,.5,.5,1.75,a,'weed');m.box(x,1.2,z,.42,1.,1.7,a,'shell') if int(s)%2 else None
    for s,sg in((178,1),(203,-1),(228,1),(262,-1)):
        w=wall(g,s,sg,4.4)
        if not w:continue
        x,z,a,o=w
        for i in range(8):q=road(s,sg*(o-.5));m.box(q[0],.9+i*.42,q[1],.16,.06,.6,a,'iron')
        q=road(s,sg*(o-.1));m.box(q[0],4.3,q[1],1.7,.28,2.6,a,'timber_grey',rz=.03);m.beam((q[0],3.2,q[1]),(q[0]-sg*.7*math.cos(a),4.3,q[1]+sg*.7*math.sin(a)),.16,'timber_tar');k('bones',q[0],q[1],a+1.2*sg,.9,0,y=4.58);LIGHT.append((q[0]-sg*.5*math.cos(a),5.1,q[1]+sg*.5*math.sin(a),[.9,.62,.35],7)) if s in(203,) else None
        for i in range(4):k('prayer_strips',*road(s+1.6+i*1.3,sg*(o-1.3))[:2],a+1.57,.9)
    return [('潮道',m),('避難櫓',m2)]
def refuge(g):
    m=M();x,z=-929.5,1806.;y=g(x,z);a=.35;H=9.2;b=2.7;p=m.fac(x,z,a);le=.05
    for i,(u,v) in enumerate(((-b,-b),(b,-b),(b,b),(-b,b))):
        A=p(u*1.12,v*1.12,y-1.2);B=p(u*.92+le*9,v*.92,y+H+(2.9 if i in(0,1) else 1.4));m.beam(A,B,.52,'timber_tar',.4);m.solid(A[0],A[2],.6,.6,a,y-1,y+4)
        m.box(A[0],y-.8,A[2],1.2,1.,1.2,a+.3,'masonry',jit=.1)
    for lv in(2.4,5.,7.4):
        for u in(-1,1):m.beam(p(u*b,-b,y+lv),p(u*b,b,y+lv+.05),.3,'timber');m.beam(p(-b,u*b,y+lv),p(b,u*b,y+lv),.3,'timber')
    for q0,q1 in(((-b,-b,.2),(b,-b,5)),((b,b,.2),(-b,b,5)),((-b,b,2.6),(-b,-b,7.4))):m.beam(p(q0[0],q0[1],y+q0[2]),p(q1[0],q1[1],y+q1[2]),.2,'timber')
    # 階：四つの辺の外を一周して登る
    w=1.15;L_=2*b;ys=np.linspace(.0,H,5);S4=[((-b-.7,b+1.2),(-b-.7,-b-.7)),((-b-.7,-b-.7),(b+.7,-b-.7)),((b+.7,-b-.7),(b+.7,b+.7)),((b+.7,b+.7),(-b+.2,b+.7))]
    for i,(q0,q1) in enumerate(S4):
        l=math.dist(q0,q1);t=((q1[0]-q0[0])/l,(q1[1]-q0[1])/l);h0,h1=ys[i],ys[i+1];y0=y+h0;ang=a+math.atan2(t[0],t[1]);l0=.6 if i else 0;A=np.array(q0)+np.array(t)*l0;B=np.array(q1)-np.array(t)*.6;ll=math.dist(A,B);c=(A+B)/2;C=p(c[0],c[1],0);m.deck(C[0],C[2],w,ll,ang,y0,y+h1);n=max(3,int((h1-h0)/.23))
        for j in range(n):f=(j+.5)/n;e=A+(B-A)*f;E=p(e[0],e[1],0);m.box(E[0],y0+(h1-h0)*f-.06,E[2],w,.09,ll/n*1.05,ang,'timber_grey',jit=.02)
        for sd in(-1,1):o=np.array((t[1],-t[0]))*sd*w*.5;m.beam(p(A[0]+o[0],A[1]+o[1],y0-.1),p(B[0]+o[0],B[1]+o[1],y+h1-.1),.18,'timber_tar')
        E=p(q1[0],q1[1],0);m.box(E[0],y+h1-.16,E[2],1.5,.16,1.5,a,'timber');m.deck(E[0],E[2],1.6,1.6,a,y+h1);o=np.array((q1[0],q1[1]));m.beam(p(o[0]*1.12,o[1]*1.12,y+h1),p(o[0]*1.12,o[1]*1.12,y+h1+1.05),.12,'timber')
        out=np.array((-t[1],t[0]));out=out if np.dot(out,c)>0 else -out;m.beam(p(*(A+out*.55),y0+.95),p(*(B+out*.55),y+h1+.95),.07,'burlap')
    C=p(0,0,0);m.box(C[0],y+H-.2,C[2],2*b+.6,.2,2*b+.4,a,'timber_grey');m.deck(C[0],C[2],2*b+.8,2*b+.6,a,y+H)
    R=[p(-b-.5,-b-.5,y+H+3.),p(b+.7,-b-.5,y+H+2.8),p(b+.6,.3,y+H+2.2),p(-b-.4,.8,y+H+2.1)];m.hexa([*R,*[(q[0],q[1]+.14,q[2]) for q in R]],'thatch')
    for u in(-1.2,.2,1.5):m.beam(p(u,-b,y+H+2.9),p(u+.1,b,y+H+1.5),.12,'timber')
    q=p(1.4,1.2,0);k('bones',q[0],q[2],a,1.,0,y=y+H);q=p(-1.5,-1.4,0);k('bones',q[0],q[2],a+2,1.,0,y=y+H);q=p(-1.2,1.3,0);k('lantern_ground',q[0],q[2],a,1.1,0,y=y+H);LIGHT.append((q[0],y+H+.5,q[2],WARM,14));q=p(1.7,-1.7,0);k('jar_tall',q[0],q[2],a,.8,0,y=y+H)
    m.beam(p(0,-b*.9,y+H+2.7),p(0,-b*.9,y+H+1.8),.05,'burlap');q=p(0,-b*.9,0);m.cyl(q[0],y+H+1.2,q[2],.34,y+H+1.8,.16,'bronze',8);return m
# ---------------------------------------------------------------- 塩水の垂れ
def seep(g):
    m=M();r=np.random.default_rng(9)
    for x,z in L.SEEP:
        gx=(g(x+2,z)-g(x-2,z))/4;gz=(g(x,z+2)-g(x,z-2))/4;l=math.hypot(gx,gz)
        if l<.4:continue
        n=np.array((-gx/l,-gz/l));t=np.array((-n[1],n[0]))
        for j in range(int(r.integers(4,8))):
            u=(j-3)*1.15+r.normal()*.5;w=.35+.9*r.random();o=np.array((x,z))+t*u;d=np.arange(-9,10,.5);P=[(o+n*q) for q in d];y=np.array([g(*q) for q in P]);sl=-np.diff(y)/.5;st=np.nonzero(sl>1.2)[0]
            if len(st)<2:continue
            i0=st[0];i1=min(len(d)-1,st[-1]+1+int(r.integers(0,3)));w0=w
            for i in range(i0,i1):
                h=y[i]-y[i+1];ns=max(1,int(h/2.2))
                for q in range(ns):
                    f0,f1=q/ns,(q+1)/ns;A=P[i]+(P[i+1]-P[i])*f0+n*.10;B=P[i]+(P[i+1]-P[i])*f1+n*.12;ya,yb=y[i]-h*f0+.05,y[i]-h*f1+.05;w1=max(.12,w0*(.86+.24*r.random()));Q=[(A[0]-t[0]*w0/2,ya,A[1]-t[1]*w0/2),(A[0]+t[0]*w0/2,ya,A[1]+t[1]*w0/2),(B[0]+t[0]*w1/2,yb,B[1]+t[1]*w1/2),(B[0]-t[0]*w1/2,yb,B[1]-t[1]*w1/2)];N=np.cross(np.array(Q[1])-Q[0],np.array(Q[2])-Q[0]);Q=Q if N[0]*n[0]+N[2]*n[1]>0 else Q[::-1];m.q(*Q,'salt');w0=w1
    return m
# ---------------------------------------------------------------- 街道・村・釜場・塩浜
def fences(g):
    m=M()
    for nm,P,H_ in L.FENCE+L.KERB:
        P=np.array(P);D=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];step=1.25 if nm!='肩石' else 2.1
        for i,s in enumerate(np.arange(step/2,D[-1],step)):
            x,z=np.interp(s,D,P[:,0]),np.interp(s,D,P[:,1]);x1,z1=np.interp(s+.3,D,P[:,0]),np.interp(s+.3,D,P[:,1]);a=math.atan2(-(z1-z),x1-x)
            if nm=='肩石':
                if (i*7)%11 in(3,8):continue
                m.box(x,g(x,z)-.4,z,.62,H_+.4+.25*math.sin(i*2.1),.5,a,'stone',rz=.10*math.sin(i*3.3),jit=.06,hit=1)
            else:m.box(x,L.LEDGE-.3,z,step+.04,H_+.3+.12*math.sin(i*2.7),.42,a,'masonry',jit=.03,hit=1);m.box(x,L.LEDGE+H_+.12*math.sin(i*2.7),z,step+.1,.14,.6,a,'stone')
    return m
def r1p(s,o):
    P=np.array(L.R1E,float);D=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];a=np.array([np.interp(s,D,P[:,q]) for q in(0,1)]);b=np.array([np.interp(s+1,D,P[:,q]) for q in(0,1)]);t=b-a;t/=np.hypot(*t);n=np.array([-t[1],t[0]]);p=a+n*o;return float(p[0]),float(p[1]),math.atan2(-t[1],t[0])
def rack(m,g,x,z,a,l,H,st):
    """塩を漉す棚：枝の束を段に積み、上から塩水を伝わせる。茨の壁の、小さな元の形"""
    y=g(x,z);p=m.fac(x,z,a);n=max(2,int(l/2.2))
    for i in range(n+1):
        u=-l/2+l*i/n
        for v in(-1,1):m.beam(p(u,v*1.05,y-.8),p(u,v*.35,y+H),.2,'timber_tar');
        m.solid(*p(u,0,0)[::2],.4,1.8,a,y-1,y+H);m.beam(p(u,-.75,y+H*.45),p(u,.75,y+H*.45),.14,'timber')
    for lv in range(4):
        f=(lv+.3)/4;w=1.7-1.1*f
        for i in range(n):
            if (i*5+lv*3+st)%7<st:continue
            u=-l/2+l*(i+.5)/n;q=p(u,0,0);m.box(q[0],y+H*f+.25,q[2],l/n*.94,H*.19,w,a+.03*math.sin(i+lv),'timber_tar' if lv else 'salt',jit=.10,rz=.03*math.sin(i*3+lv))
    m.beam(p(-l/2-.5,0,y+H+.1),p(l/2+.5,0,y+H+.02),.26,'timber');q=p(0,0,0);m.box(q[0],y-.1,q[2],l,.35,2.2,a,'salt',jit=.1)
def kaido(g):
    m=M()
    for i,(x,z) in enumerate(L.REST):
        a=-.12+.1*i;y=5.15;m.box(x,y-.12,z,6.6,.22,1.35,0,'stone',hit=0)
        for u in(-2.9,-.9,1.2,3.):m.box(x+u,y-1.1,z+.62,.34,1.,.3,0,'masonry')
        for u in(-2,.4,2.3):
            if (i+int(u))%3:m.box(x+u,y+.1,z-.05,.82,.66,.6,.2*u,'burlap',jit=.08);m.box(x+u,y+.72,z-.05,.62,.42,.5,.1,'burlap',jit=.08)
        m.beam((x+3.6,y-1,z+.5),(x+3.3,y+1.9,z-.1),.07,'timber')
    for s,o,l,H,st in((24,11.4,9.,4.6,1),(43,17.6,7.,4.,3),(66,11.6,11.,5.4,2),(76,5.6,4.5,3.4,4)):x,z,a=r1p(s,o);rack(m,g,x,z,a,l,H,st)
    for s,o,n,sc in((20,6.6,'salt_cones',1.),(33,12.,'salt_rakes',1.),(37,6.2,'pan_gate',1.1),(50,6.4,'salt_cones',1.15),(55,12.2,'stakes_row',1.1),(58,17.,'pan_dike',1.),(71,17.5,'basket_shell',1.2),(30,17.6,'stakes_row',1.),(47,-2.9,'cart',1.),(68,-2.6,'handcart_tipped',1.),(29,3.4,'sack_salt_torn',1.1),(61,3.2,'sack_stack',1.)):x,z,a=r1p(s,o);k(n,x,z,a+.3*math.sin(s),sc)
    for i in range(9):x,z,a=r1p(18+i*7.7,3.0);m.box(x,g(x,z)-.3,z,.5,1.05+.3*math.sin(i*2),.42,a,'stone',rz=.12*math.sin(i*4),jit=.05,hit=1)
    return m
def village(g):
    m=M();WM=dict(A='masonry',K='masonry',S='stone',U='timber_grey',F='timber_grey',W='timber_grey',T='timber_grey',M='masonry',B='stone',G='timber_grey',Q='timber_grey');RF=dict(A1='slate',A2='thatch',A3='slate',A4='thatch',A5='thatch',A6='slate',A7='timber_grey',A8='thatch',K1='slate',K2='timber_tar',S1='slate',U1='thatch',F1='timber_grey',W1='timber_grey',T1='timber_tar',B1='slate',G1='timber_grey',Q1='timber_tar')
    for q in L.H:
        nm,x,z,w,d,a,fl,rg,_=q;a=math.radians(a)
        if nm=='O1':
            p=m.fac(x,z,a)
            for u,v,ww,dd,h in((-w/2,0,.6,d,1.9),(w/2,0,.6,d,.9),(0,d/2,w,.6,1.4)):c=p(u,v,0);m.box(c[0],fl-.8,c[2],ww,h+.8,dd,a,'masonry',jit=.12,hit=1)
            continue
        if nm=='M1':continue
        m.house(x,z,w,d,a,fl,rg,WM[nm[0]],RF[nm],open_=nm in('F1','T1','K2'),shed=nm in('A7','Q1','F1'),deep=1.4)
        p=m.fac(x,z,a)
        if nm=='A3':c=p(0,-d/2-.35,0);m.box(c[0],fl+2.7,c[2],w*.9,1.9,.75,a,'timber');m.box(c[0],fl+3.2,c[2],1.2,.9,.84,a,'timber_tar');LIGHT.append((c[0],fl+3.6,c[2]+.4,WARM,10))
        if nm in('A2','A5','A6','A8'):c=p(-.95,-d/2-.35,0);LIGHT.append((c[0],fl+1.9,c[2],WARM,9));m.box(c[0],fl+1.6,c[2],.2,.3,.2,a,'bronze')
        if nm=='K1':
            c=p(0,-d/2-.8,0);LIGHT.append((c[0],fl+1.2,c[2],[1,.42,.12],22));m.box(x,fl,z,3.4,1.1,8.,a+1.57,'clay');m.solid(x,z,3.4,8,a+1.57,fl,fl+1.1)
        if nm=='B1':m.box(x,rg-2.9,z,2.6,.3,2.6,a,'timber');m.cyl(x,rg-4.6,z,.95,rg-3.,.45,'bronze',12)
        if nm=='S1':
            for v in(-1,1):c=p(0,v*(d/2+.9),0);m.box(c[0],fl-.5,c[2],3.4,.46,1.8,a,'stone');m.deck(c[0],c[2],3.4,1.8,a,fl-.04)
    # 巻き上げ機、薪、切り株
    for i,(x,z,l) in enumerate(((-956,1457.5,5),(-946,1455.6,4),(-953.5,1455.,6))):[m.beam((x-l/2,g(x,z)+.25+j*.42,z+(j%2)*.2),(x+l/2,g(x,z)+.27+j*.42,z+(j%2)*.2),.42,'timber') for j in range(3+i%2)]
    for x,z in((-939,1452),(-934,1459),(-928,1456),(-941,1445),(-931,1447),(-922,1444),(-914,1443)):k('stump_a' if int(x)%2 else 'stump_b',x,z,x,.8,.15)
    # 小路の物：洗濯の綱、樽、桶の輪
    for a_,b_ in((2,3),(5,6)):
        A,B=L.H[a_],L.H[b_];p0=(A[1],15.0,A[2]+3.4);p1=(B[1],14.8,B[2]+3.2);m.beam(p0,p1,.04,'burlap')
    k('barrels',-934.8,1511.,.3,1.);k('bucket_over',-946,1506.6,.2,1.1);k('hearth_pot',-925.4,1512.1,.1,1.1);k('creels',-908,1512.4,.5,1.);k('jars_row',-919.2,1512.4,.1,1.)
    return m
def hama(g):
    m=M()
    for i,(x,z) in enumerate(L.NUI):m.box(x,.8,z,1.5,1.2,3,0,'timber_grey',jit=.03,hit=1);m.box(x,1.95,z,1.2,.12,2.7,0,'salt');m.box(x+1.3*(1 if i%2 else -1),.9,z+.4,1.0,.9,1.2,.2,'clay_dark',hit=1)
    for (x,z),w,d,a,nm in L.BRIDGE:
        y=1.62 if w<15 else 1.95;L_=max(w,d);al=w>d
        for j in range(int(L_/.42)):u=-L_/2+.21+j*.42;m.box(x+(u if al else 0),y-.12,z+(0 if al else u),.4 if al else w,.12,d if al else .4,.02*math.sin(j*5),'timber_grey')
        for v in(-1,1):m.beam((x-(L_/2 if al else 0)+(0 if al else v*w*.38),y-.25,z-(0 if al else L_/2)+(v*d*.38 if al else 0)),(x+(L_/2 if al else 0)+(0 if al else v*w*.38),y-.25,z+(0 if al else L_/2)+(v*d*.38 if al else 0)),.24,'timber_tar')
        m.deck(x,z,w,d,0,y);
        if nm=='潮橋':
            for u in(-6,-2,2,6):
                for v in(-1,1):m.beam((x+u,-1.6,z+v*1.2),(x+u*.98,y+.9,z+v*1.15),.22,'timber_tar')
            for v in(-1,1):m.beam((x-7,y+.85,z+v*1.15),(x+7,y+.85,z+v*1.15),.07,'burlap')
    # 藁塚：沼井の底に敷く藁。畦の端ごとに一つ。風で東へ傾く
    for i,(x,z) in enumerate(((-1111.2,1459.5),(-1091.4,1455.5),(-1071.6,1453.6),(-1052.6,1455.6),(-1111.2,1521),(-1091.4,1519),(-1071.8,1521.4),(-1052.3,1525.6),(-1031.5,1497),(-1030.6,1520),(-1044,1470.5),(-1046.5,1461.5))):
        H_=2.5+.7*math.sin(i*2.3);y=g(x,z);m.cyl(x,y-.2,z,1.05,y+H_*.62,1.3,'thatch',9,hit=1);m.cyl(x,y+H_*.62,z,1.42,y+H_,.12,'thatch',9,sx=.3);m.beam((x,y,z),(x+.35,y+H_+.6,z),.09,'timber')
    for i in range(1,9):
        n,x,z0,z1,w,a=L.F[i]
        if n!=L.SUNK:zz=z0+4+5*(i%4);[m.box(x+(j-1)*2.1,1.1,zz,1.7,.42+.1*(j%2),1.,.1*j,'burlap',top=.3,jit=.12) for j in range(3)]
    for x,z in((-1125,1489),(-1105.5,1489.6),(-1085.6,1488.8),(-1066,1490.4),(-1046,1489.8)):k('pan_gate',x,z,0,1.1,.1)
    for x,z,a in((-1100,1470,.4),(-1082,1512,2.),(-1061,1508,1.2)):k('salt_rakes',x,z,a,1.)
    # 樋：石の門と、上げ下げする板
    for x,z,a,w,H_ in((-1000.6,1554.8,L.math.radians(-42),4.2,4.4),(-1036.,1591,L.math.radians(-36),2.2,3.2)):
        c,s_=math.cos(a),math.sin(a)
        for v in(-1,1):m.box(x+c*v*(w/2+.4),-1.6,z-s_*v*(w/2+.4),.9,H_+3.4,1.6,a,'masonry',jit=.05,hit=1)
        m.box(x,3.3,z,w+1.6,.5,1.4,a,'stone');m.deck(x,z,w+1.6,1.4,a,4.2);m.box(x+s_*.9,.2,z+c*.9,w,2.6,.22,a,'timber_tar')
    # 荷揚げ場
    for u,v in((-3.2,7.6),(3.2,7.6),(3.3,2.),(3.3,-3)):x=-1009+u*math.cos(.768)+v*math.sin(.768);z=1585-u*math.sin(.768)+v*math.cos(.768);m.beam((x,-1.5,z),(x,4.6,z),.42,'timber_tar');m.solid(x,z,.5,.5,0,2,4.6)
    k('capstan',-1005.6,1586.8,.7,1.);k('sack_stack',-1009,1583.6,.6,1.1);k('boat_half',-989.5,1569.5,1.2,1.2,.2);k('net_rack',-985.6,1577.5,.4,1.)
    return m
def camp(g):
    """南へ下りる櫓・墓・石切り場"""
    m=M()
    for i in range(8):z=1567.4+i*2.2;x=-1075.6+.3*math.sin(i*2);m.box(x,g(x,z)-.3,z,.24,1.1+.35*math.sin(i*3+1),.72,.1*math.sin(i*5),'stone',rz=.10*math.sin(i*4),hit=1)
    for x,z,a in((-1030,1622,.3),(-1026,1628,1.),(-1039,1632,.6),(-1022,1619,.2)):m.box(x,g(x,z)-.1,z,2.2,1.1,1.3,a,'stone',jit=.03,hit=1)
    y=g(-1034,1627);[m.beam((-1034+u,y-.5,1627+v),(-1033.4,y+7.5,1627.3),.28,'timber_tar') for u,v in((-2.4,-1.6),(2.4,-1.6),(0,2.6))];m.beam((-1033.4,y+7.3,1627.3),(-1033.4,y+2.2,1627.3),.08,'burlap');m.box(-1033.4,y+1.2,1627.3,1.7,1.,1.1,.4,'stone')
    return m
def all_parts(g):
    K.clear();LIGHT.clear();return approach(g)+[('塩の垂れ',seep(g)),('塀',fences(g)),('街道',kaido(g)),('村',village(g)),('塩浜の物',hama(g)),('石切り場と墓',camp(g)),('巻き上げ機',lm.winch(g))]
