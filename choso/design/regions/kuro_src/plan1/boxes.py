"""段5：鋳場の建物・煙突・帆・索道・樋・段を、単純な形で kit と同じ書式に書き出す（書き出しの型は村の班の mura/boxes.py に揃えた）。
python boxes.py <写し>   写しの kit.json・design/fine・regions/kuro.json だけを書き替える。元の choso には触らない"""
import sys,os,json,math,shutil
from land import *
class Mesh:
    def __init__(s): s.P={}; s.col=[]; s.plat=[]
    def tri(s,m,a,b,c):
        a,b,c=[np.array(q,float) for q in(a,b,c)]; n=np.cross(b-a,c-a); l=np.linalg.norm(n)
        if l>1e-9: s.P.setdefault(m,[]).append((a,b,c,n/l))
    def quad(s,m,a,b,c,d): s.tri(m,a,b,c); s.tri(m,a,c,d)
    def two(s,m,*p): (s.quad if len(p)==4 else s.tri)(m,*p); (s.quad if len(p)==4 else s.tri)(m,*p[::-1])
    def box(s,m,c,hf,a=0.,rx=0.,rz=0.,col=False):
        ca,sa=math.cos(a),math.sin(a); R=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]])@np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]); V=[np.array(c)+R@np.array([x*hf[0],y*hf[1],z*hf[2]]) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
        for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): s.quad(m,*[V[i] for i in f])
        if col: s.col.append(dict(x=round(c[0],2),z=round(c[2],2),a=round(a,3),w=round(hf[0],2),l=round(hf[2],2),h=round(c[1]+hf[1],2),b=round(c[1]-hf[1],2)))
    def beam(s,m,p,q,t,t2=None):   # 二点を結ぶ角材
        p,q=np.array(p,float),np.array(q,float); d=q-p; l=np.linalg.norm(d)
        if l<1e-6: return
        d/=l; u=np.cross(d,[0,1,0]); u=u/np.linalg.norm(u) if np.linalg.norm(u)>1e-3 else np.array([1.,0,0]); v=np.cross(u,d); t2=t if t2 is None else t2
        A=[p+u*t*i+v*t*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; B=[q+u*t2*i+v*t2*j for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
        for i in range(4): j=(i+1)%4; s.quad(m,A[i],A[j],B[j],B[i])
        s.quad(m,*A[::-1]); s.quad(m,*B)
    def cyl(s,m,c,r0,r1,y0,y1,n=10,cap=True,col=False,sx=0.,sz=0.):
        a=[2*math.pi*i/n for i in range(n)]; A=[(c[0]+math.cos(t)*r0,y0,c[1]+math.sin(t)*r0) for t in a]; B=[(c[0]+sx+math.cos(t)*r1,y1,c[1]+sz+math.sin(t)*r1) for t in a]
        for i in range(n): j=(i+1)%n; s.quad(m,A[i],B[i],B[j],A[j])
        if cap:
            for i in range(1,n-1): s.tri(m,B[0],B[i+1],B[i])
        if col: s.col.append(dict(x=round(c[0],2),z=round(c[1],2),r=round(max(r0,r1),2),h=round(y1,2),b=round(y0,2)))
    def wall(s,mt,p,q,y0,y1,t=.3,op=(),y1b=None):
        """p→q の壁。op=[(始め,終わり,下,上)] は長さ m の口。y1b は q 側の高さ"""
        p,q=np.array(p,float),np.array(q,float); L=np.hypot(*(q-p)); d=(q-p)/L; a=math.atan2(-d[1],d[0]); top=lambda v:y1+((y1b if y1b is not None else y1)-y1)*v/L; X_=sorted({0,L,*[o for q_ in op for o in q_[:2]]})
        def pc(v0,v1,b,h_):
            if v1-v0<.02 or h_-b<.02: return
            m_=p+d*(v0+v1)/2; s.box(mt,(m_[0],(b+h_)/2,m_[1]),((v1-v0)/2,(h_-b)/2,t),a,col=True)
        for v0,v1 in zip(X_,X_[1:]):
            m_=(v0+v1)/2; o=next((o for o in op if o[0]<=m_<=o[1]),None); h_=top(m_)
            if o: pc(v0,v1,y0,o[2]); pc(v0,v1,o[3],h_)
            elif y1b is None: pc(v0,v1,y0,h_)
            else:
                n=max(1,int((v1-v0)/1.2)); [pc(v0+(v1-v0)*i/n,v0+(v1-v0)*(i+1)/n,y0,top(v0+(v1-v0)*(i+.5)/n)) for i in range(n)]
    def slab(s,mt,P_,th=.18,under='timber_tar'):
        T_=[(x,y+th,z) for x,y,z in P_]; f=s.quad if len(P_)==4 else s.tri; n=np.cross(np.subtract(T_[1],T_[0]),np.subtract(T_[2],T_[0]))
        if n[1]<0: P_=P_[::-1]; T_=T_[::-1]
        f(mt,*T_); f(under,*P_[::-1]); [s.quad(mt,P_[i],P_[(i+1)%len(P_)],T_[(i+1)%len(P_)],T_[i]) for i in range(len(P_))]; [s.quad(mt,T_[i],T_[(i+1)%len(P_)],P_[(i+1)%len(P_)],P_[i]) for i in range(len(P_))]
    def pack(s,o):
        P_=[];N_=[];I=[];g=[]
        for m,T_ in s.P.items():
            a=len(I)
            for A_,B_,C_,nn in T_: k=len(P_); P_+=[A_,B_,C_]; N_+=[np.r_[nn,1.]]*3; I+=[k,k+1,k+2]
            g.append([m,a,len(I)-a])
        P_=np.array(P_,'f4'); assert len(P_)<65535,len(P_); N_=np.round(np.array(N_)*127).astype('i1'); b=P_.tobytes()+N_.tobytes()+np.array(I,'u2').tobytes(); b+=b'\\0'*((-len(b))%4); lo,hi=P_.min(0),P_.max(0); return b,dict(f='kit/kuro1.bin',mat=g[0][0],v=len(P_),i=len(I),o=o,r=round(float(np.linalg.norm(P_,axis=1).max()),2),g=g),[round(float(v),2) for v in 2*np.maximum(abs(lo),abs(hi))]
MODS={}; PUT=[]
G=lambda x,z: float(nd.map_coordinates(h,[[(z-Z0)/ST],[(x-X0)/ST]],order=1)[0])
class At:
    """世界座標のまま書ける部品。o=原点（x, y, z）"""
    def __init__(s,name,x,y,z): s.m=Mesh(); s.n=name; s.o=(x,y,z); MODS[name]=s.m; PUT.append((name,x,y,z,0.))
    def p(s,x,y,z): return (x-s.o[0],y-s.o[1],z-s.o[2])
BS,BC,TB,TG_,TT='blackstone','blackcut','timber','timber_grey','timber_tar'
mid=lambda P_: (sum(p[0] for p in P_)/len(P_),sum(p[1] for p in P_)/len(P_)); lerp=lambda a,b,t: tuple(np.array(a)+(np.array(b)-np.array(a))*t)
# ---------- 切妻の小屋：q=四隅（0-1 と 2-3 が棟に平行）
def gable(name,q,y,ht,wall=BS,roof='slate',ops=None,eave=.62,over=.7,under=1.6):
    c=mid(q); k=At(name,c[0],y,c[1]); m=k.m; L=lambda p:(p[0]-c[0],p[1]-c[1]); Q=[L(p) for p in q]; e_=ht*eave; ops=ops or {}
    for i in range(4): m.wall(wall,Q[i],Q[(i+1)%4],-under,e_,.32,ops.get(i,()))
    a,b=np.array(Q[1])-Q[0],np.array(Q[3])-Q[0]; M0,M1=(np.array(Q[0])+Q[3])/2,(np.array(Q[1])+Q[2])/2; ax=(M1-M0)/np.linalg.norm(M1-M0); s0,s1=M0-ax*over,M1+ax*over; pr=lambda v,o: v+ax*o
    for A_,B_,M_ in((Q[0],Q[3],M0),(Q[1],Q[2],M1)): m.two(wall,(A_[0],e_,A_[1]),(B_[0],e_,B_[1]),(M_[0],ht,M_[1]))
    for A_,B_ in((Q[0],Q[1]),(Q[3],Q[2])):
        A_,B_=np.array(A_),np.array(B_); oA=(A_-M0)/np.linalg.norm(A_-M0)*over; oB=(B_-M1)/np.linalg.norm(B_-M1)*over; dr=over*(ht-e_)/np.linalg.norm(A_-M0); pa,pb=pr(A_+oA,-over),pr(B_+oB,over); m.slab(roof,[(pa[0],e_-dr,pa[1]),(pb[0],e_-dr,pb[1]),(s1[0],ht,s1[1]),(s0[0],ht,s0[1])])
    return k
# ---------- 炉の大屋：崖へ寄りかかる片流れ。西に高い口が五つ、間は控え柱。屋根に屑の落とし口が三つ
q=[(1543,860),(1556,858.4),(1563,868),(1565,891),(1558,896),(1546.6,896)]; k=At('kuro1_hall',1553,17.4,878); m=k.m; L=lambda p,y=0:(p[0]-1553,y,p[1]-878); l2=lambda p:(p[0]-1553,p[1]-878)
W0,W1=(1543,860),(1546.6,896); n=36.18; ops=[(2+i*6.8,6.6+i*6.8,-.2,5.4) for i in range(5)]; m.wall(BS,l2(W0),l2(W1),-2.4,6.6,.7,ops)
for i in range(6): p=lerp(W0,W1,min(.985,(.6+i*6.8)/n)); m.box(BC,(p[0]-1553-1.0,2.0,p[1]-878),(1.0,4.4,.75),-.1,col=True); m.box(BC,(p[0]-1553-.75,6.8,p[1]-878),(.7,.8,.6),-.1)
m.wall(BS,l2((1543,860)),l2((1556,858.4)),-2.4,6.6,.6,[(4,8,-.2,4)],y1b=9.2); m.wall(BS,l2((1546.6,896)),l2((1558,896)),-2.4,6.6,.6,[(3.5,8,-.2,4.4)],y1b=9.2)
E_=[(1556,858.4),(1563,868),(1565,891),(1558,896)]
for i in range(7):   # 梁と母屋
    p=lerp(W0,W1,i/6); e_=lerp((1557,859),(1563.5,893),i/6); m.beam(TT,L(p,6.4),L(e_,9.2),.24); m.beam(TT,L(lerp(p,e_,.45),0),L(lerp(p,e_,.45),7.6),.26)
for i in range(6):
    a,b=lerp(W0,W1,i/6),lerp(W0,W1,(i+1)/6); c_,d_=lerp((1557,859),(1564.5,893),i/6),lerp((1557,859),(1564.5,893),(i+1)/6); a,b=(a[0]-1.6,a[1]),(b[0]-1.6,b[1]); s0=.62 if i in(1,3,4) else 1.
    m.slab('slate',[L(a,6.2),L(b,6.2),L(lerp(b,d_,s0),6.2+3.2*s0),L(lerp(a,c_,s0),6.2+3.2*s0)])
    if s0<1: cc=lerp(lerp(a,c_,.8),lerp(b,d_,.8),.5); [m.wall(TT,l2(lerp(a,c_,.62)),l2(lerp(b,d_,.62)),8.1,9.4,.12)]; m.beam(TT,L(lerp(a,c_,.62),8.3),L(c_,9.5),.18)
# 天窓のまわりの炉：石の輪と、吊った坩堝
m.cyl(BC,(SKY[0]-1553,SKY[1]-878),3.3,3.3,-.2,1.1,14,cap=False); m.cyl(BC,(SKY[0]-1553,SKY[1]-878),2.7,2.7,-.2,1.1,14,cap=False)
for t in range(4): a=t*math.pi/2+.4; m.beam('iron',(math.cos(a)*3+0,1,math.sin(a)*3+1),(0,6.4,1),.11)
m.cyl('iron',(0,1),.9,1.35,2.0,3.9,12)
# ---------- 坑の上屋：柱と小屋組みだけ。北の三分の一は屋根が落ちた
q=[(1525,884),(1543,882.4),(1546,914),(1527,915)]; k=At('kuro1_pithall',1535,15.4,899); m=k.m; L=lambda p,y=0:(p[0]-1535,y,p[1]-899); l2=lambda p:(p[0]-1535,p[1]-899)
for i in range(6):
    a,b=lerp(q[0],q[3],i/5),lerp(q[1],q[2],i/5); c_=lerp(a,b,.5)
    for p in(a,b): m.box(TT,(p[0]-1535,3.8,p[1]-899),(.3,4.4,.3),col=True); m.box(BC,(p[0]-1535,.2,p[1]-899),(.55,.7,.55))
    m.beam(TT,L(a,8),L(b,8),.24); m.beam(TT,L(a,8),L(c_,12.3),.2); m.beam(TT,L(b,8),L(c_,12.3),.2); m.beam(TT,L(c_,8),L(c_,12.2),.16); [m.beam(TT,L(lerp(a,b,.5+s_*.24),8.1),L(lerp(a,b,.5+s_*.24),10),.12) for s_ in(-1,1)]
    if i<5: a2,b2=lerp(q[0],q[3],(i+1)/5),lerp(q[1],q[2],(i+1)/5); m.beam(TT,L(a,8),L(a2,8),.2); m.beam(TT,L(b,8),L(b2,8),.2); m.beam(TT,L(lerp(a,b,.5),12.3),L(lerp(a2,b2,.5),12.3),.18)
    if 1<i<5 or i==1: m.slab('slate',[L(lerp(a,b,-.05),7.7),L(lerp(a2,b2,-.05),7.7),L(lerp(a2,b2,.5),12.5),L(lerp(a,b,.5),12.5)]); m.slab('slate',[L(lerp(a,b,1.05),7.7),L(lerp(a2,b2,1.05),7.7),L(lerp(a2,b2,.5),12.5),L(lerp(a,b,.5),12.5)])
for n_,(x,z,r) in PIT.items():   # 坑の縁の胸壁（腰の高さ。湯の入る東だけ開く）
    for t in range(12):
        a=t*math.pi/6+.26
        if math.cos(a)>.8: continue
        m.box(BC,(x+math.cos(a)*(r+.45)-1535,.5,z+math.sin(a)*(r+.45)-899),(.3,.6,(r+.45)*.27),-a,col=True)
for x,z in((1544,887.5),(1541,888.6)): m.box(BC,(x-1535,.35,z-899),(1.7,.35,.5),-.35)   # 湯の道
for i in range(9): p=lerp((1522.6,884),(1525,929),i/8.5); m.box(BC,(p[0]-1535,.45,p[1]-899),(.35,.6,1.5),.05,col=True)   # 西の石垣の胸壁
# ---------- 型小屋ほか
gable('kuro1_shed_w',[(1493,948),(1497.5,974),(1503,973),(1501,946.5)],16.4,6.4,ops={2:[(3,7,-.2,2.8),(11,15,-.2,2.8),(19,23,-.2,2.8)]},roof='slate')
gable('kuro1_shed_n',[(1503,952.4),(1528,950),(1527,941),(1502,943.6)],16.4,8.2,ops={0:[(2,6,-.2,3.4),(9,13,-.2,3.4),(16,20,-.2,3.4)]},roof='slate')
gable('kuro1_store',[(1521,953),(1522.6,968),(1530,967),(1530,952)],16.4,6,wall=TB,ops={0:[(5,8,-.2,2.6)]},roof='thatch')
for n_,q in(('e',[(1556,934),(1560,958),(1567,956),(1563,933)]),('w',[(1543,937),(1546,960),(1553,958),(1550,936)])):   # 乾かし窯：石の丸天井
    c=mid(q); k=At('kuro1_kiln_'+n_,c[0],16.2,c[1]); m=k.m; A0,A1=lerp(q[0],q[3],.5),lerp(q[1],q[2],.5); R_=3.5; ax=np.array(A1)-A0; ax/=np.linalg.norm(ax); nx=np.array([-ax[1],ax[0]]); F_=lambda p,t:(p[0]+nx[0]*math.cos(t)*R_-c[0],math.sin(t)*R_*1.02+.3,p[1]+nx[1]*math.cos(t)*R_-c[1])
    for t in range(9): a,b=math.pi*t/9,math.pi*(t+1)/9; m.two(BS,F_(A0,a),F_(A1,a),F_(A1,b),F_(A0,b)); m.two(BC,F_(A0,a),F_(A0,b),(A0[0]-c[0],0,A0[1]-c[1])); m.two(BC,F_(A1,a),F_(A1,b),(A1[0]-c[0],0,A1[1]-c[1]))
    for t in(.2,.5,.8): p=lerp(A0,A1,t); m.cyl('clay',(p[0]-c[0],p[1]-c[1]),.4,.34,3.5,5.,8)
    for i in range(4): p=lerp(q[0],q[1],(i+.5)/4); m.box(TT,(p[0]-c[0],1.1,p[1]-c[1]),(.5,1.1,.8),math.atan2(-ax[1],ax[0]))
    m.col.append(dict(x=0,z=0,a=round(math.atan2(ax[0],ax[1]),3),w=3.5,l=11.5,h=3.8,b=-1))
gable('kuro1_sandhut',[(1459.6,978.4),(1470.2,972.8),(1473,978),(1462.6,983.8)],22.4,4.6,wall=TG_,ops={2:[(2,8,-.2,2.6)]},roof=TG_)
gable('kuro1_finish_a',[(1501.4,872),(1500,863),(1509.6,864.6),(1511,873)],10.6,6.6,ops={0:[(3,6,-.2,3)]}); gable('kuro1_finish_b',[(1494,881),(1511.4,880),(1511,873),(1494,873.5)],10.6,5.8,ops={2:[(6,12,-.2,3)]})
k=At('kuro1_dock',1488,10.6,856.4); m=k.m; q=[(1477,858.4),(1497,848.6),(1500,854),(1480,864)]; L=lambda p,y=0:(p[0]-1488,y,p[1]-856.4)
for i in range(5):
    a,b=lerp(q[0],q[1],i/4),lerp(q[3],q[2],i/4); [m.box(TB,(p[0]-1488,2.3,p[1]-856.4),(.22,2.6,.22),col=True) for p in(a,b)]; m.beam(TB,L(a,4.8),L(b,4.8),.18); m.beam(TB,L(a,4.8),L(lerp(a,b,.5),7),.14); m.beam(TB,L(b,4.8),L(lerp(a,b,.5),7),.14)
for A_,B_ in((q[0],q[1]),(q[3],q[2])): M0,M1=lerp(q[0],q[3],.5),lerp(q[1],q[2],.5); m.slab(TG_,[L(A_,4.6),L(B_,4.6),L(M1,7.1),L(M0,7.1)])
m.beam(TT,L((1486,861),3.6),L((1494,857),3.9),.2); m.beam('iron',L((1486,861),3.6),L((1486,861),1.4),.05); m.box(TB,L((1486,861),1.2),(.9,.1,.9)); m.beam('iron',L((1494,857),3.9),L((1494,857),1.9),.05); m.box(TB,L((1494,857),1.8),(.9,.1,.9)); m.beam(TT,L((1490,859),0),L((1490,859),4.4),.26)
k=At('kuro1_ashroof',1518.6,11.2,905); m=k.m
for i in range(9): z=885+i*4.9; m.box(TT,(1514.2-1518.6+.24*(i/8)*6,1.3,z-905),(.14,1.5,.14)); m.beam(TT,(1514.2-1518.6+.24*(i/8)*6,2.7,z-905),(1521.6-1518.6+.2*(i/8)*6,3.7,z-905),.11)
for i in range(8):
    if i==5: continue
    z0_,z1_=885+i*4.9,885+(i+1)*4.9; m.slab(TG_,[(-4.8+i*.18,2.6,z0_-905),(-4.8+(i+1)*.18,2.6,z1_-905),(3+(i+1)*.15,3.75,z1_-905),(3+i*.15,3.75,z0_-905)],.1)
for n_,z in(('大坑',891),('中坑',906),('小坑',918)): m.box(BC,(1521.6-1518.6,2.75,z-905),(.6,.3,1.5)); [m.box(BC,(1521.6-1518.6,1.2,z-905+s_*1.25),(.6,1.4,.3)) for s_ in(-1,1)]
# ---------- 街道の表店：街道へ口を開く。軒の高さと庇を一軒ずつ変える
RF=['slate',TT,TG_,'slate','thatch',TT]; WL=[BS,TB,TT,BS,TB,TG_]
for i,q_ in enumerate([q for q in HOUSE if q['row']==1]):
    P_=q_['p']; w_=np.hypot(P_[1][0]-P_[0][0],P_[1][1]-P_[0][1]); k=gable(f'kuro1_shop{i+1}',P_,q_['y'],q_['h']+(.0,1.2,.4,0,.6,1.)[i],wall=WL[i],roof=RF[i],ops={0:[(w_*.12,w_*.62,.0 if i==4 else .8,2.7),(w_*.7,w_*.9,-.2,2.2)],2:[(w_*.3,w_*.45,1.2,2)]},over=.5); m=k.m; c=mid(P_); f0,f1=[(p[0]-c[0],p[1]-c[1]) for p in P_[:2]]; nrm=np.array([-.707,-.707])*(1.7,1.2,2.,.9,1.4,1.8)[i]
    m.slab((TG_,'dyed','linen',TT,'thatch','dyed')[i],[(f0[0],3.2,f0[1]),(f1[0],3.2,f1[1]),(f1[0]+nrm[0],2.5,f1[1]+nrm[1]),(f0[0]+nrm[0],2.5,f0[1]+nrm[1])],.06); [m.beam(TB,(f[0]+nrm[0]*.95,-.8,f[1]+nrm[1]*.95),(f[0]+nrm[0]*.95,2.5,f[1]+nrm[1]*.95),.07) for f in(f0,f1)]
# ---------- 宿の棚：背は岩、片流れが崖の側へ下がる。二階のある家は張り出しを持つ
W2=[TB,TB,TT,BS,TG_,BS,TB,TG_,TT,BS,TB,BS,TG_,TT]; R2_=['slate','thatch',TT,'slate',TG_,'slate','thatch',TT,'slate','slate',TG_,TT,'thatch','slate']
for i,q_ in enumerate([q for q in HOUSE if q['row']==2]):
    b0,b1,f1,f0=q_['p']; c=q_['c']; k=At(f'kuro1_home{i+1}',c[0],44.4,c[1]); m=k.m; L=lambda p,y=0:(p[0]-c[0],y,p[1]-c[1]); l2=lambda p:(p[0]-c[0],p[1]-c[1]); H_=q_['h']+1.4; F_=H_*.66; w_=np.hypot(f1[0]-f0[0],f1[1]-f0[1]); up=H_>6.6; wm,rm=W2[i],R2_[i]
    big=i==5; fo=[(w_*.55,w_*.55+1.2,-.2,2.1),(w_*.12,w_*.12+1.1,1.,2.)]+([(w_*.3,w_*.5,.3,2.4)] if big else [])
    m.wall(BS if wm!=BS else BS,l2(f0),l2(f1),-2.2,min(2.5,F_),.3,fo if not big else [(w_*.2,w_*.6,.2,2.4),(w_*.72,w_*.86,-.2,2.2)])
    if F_>2.5: m.wall(wm,l2(f0),l2(f1),2.5,F_,.24,[(w_*.2,w_*.2+.9,3.1,4.),(w_*.65,w_*.65+.9,3.1,4.)] if F_>4.3 else ())
    for a,b in((f0,b0),(f1,b1)): m.wall(wm,l2(a),l2(b),-2.2,F_,.22,y1b=H_)
    o_=np.array(f0)-b0; o_=o_/np.linalg.norm(o_)*(1.1 if i%3 else 1.6); fa,fb=np.array(f0)+o_,np.array(f1)+o_; dr=(H_-F_)*np.linalg.norm(o_)/6.2; m.slab(rm,[L(fa,F_-dr),L(fb,F_-dr),L(b1,H_),L(b0,H_)])
    if up: n_=o_/np.linalg.norm(o_)*1.5; ga,gb=np.array(f0)+n_,np.array(f1)+n_; m.slab(TB,[L(f0,2.5),L(f1,2.5),L(gb,2.5),L(ga,2.5)],.12); m.beam(TB,L(ga,3.5),L(gb,3.5),.06); [m.beam(TB,L(lerp(ga,gb,t),2.5),L(lerp(ga,gb,t),3.5),.045) for t in np.linspace(0,1,7)]; [m.beam(TT,L(lerp(f0,f1,t),.9),L(lerp(ga,gb,t),2.5),.08) for t in(.05,.95)]
    p=lerp(lerp(b0,b1,.75),lerp(f0,f1,.75),.3); m.box(BC,(p[0]-c[0],H_-.2,p[1]-c[1]),(.4 if not big else .8,1.1 if not big else 2.4,.4 if not big else .8))
# 廊下道の手すりと、切れ目を渡る橋、煙突との間の物干し綱
k=At('kuro1_gallery',1582,44.4,872); m=k.m; V_=np.arange(2,sL[-1]-1,3.); E_=[pt(v,10.3) for v in V_]
for a,b in zip(E_,E_[1:]):
    ya=min(G(*a),44.4); m.box(TT,(a[0]-1582,.35,a[1]-872),(.09,.85,.09)); m.beam(TB,(a[0]-1582,1.1,a[1]-872),(b[0]-1582,1.1,b[1]-872),.06); m.beam('thatch',(a[0]-1582,.6,a[1]-872),(b[0]-1582,.6,b[1]-872),.03)
bx=lambda x,z,hw,hl,y,a: (m.box(TB,(x-1582,y,z-872),(hw,.14,hl),a),m.plat.append(dict(x=round(x-1582,2),z=round(z-872,2),a=round(a,3),w=hw,l=hl,y0=round(y+.14,2),y1=round(y+.14,2))))
for x in(1577,1580,1583,1586): z=float(np.interp(x,[p[0] for p in CUT[::-1]],[p[1] for p in CUT[::-1]])); bx(x,z,1.52,3.2,-.12,.0)
for x in(1589,1592,1595): z=float(np.interp(x,[p[0] for p in CUT[::-1]],[p[1] for p in CUT[::-1]])); m.box(BS,(x-1582,-.3,z-872),(1.55,.35,2.8))
for v,o in((8,14),(30,15),(46,14.4),(62,14)):
    a=pt(v,6.9); b=(pt(v+2,13.5)); 
    for t in range(3): p0,p1=lerp(a,b,.18+t*.26),lerp(a,b,.18+t*.26+.2); m.two(('linen','burlap','dyed')[(t+int(v))%3],(p0[0]-1582,2.5,p0[1]-872),(p1[0]-1582,2.45,p1[1]-872),(p1[0]-1582,1.1,p1[1]-872),(p0[0]-1582,1.2,p0[1]-872))
    m.beam('thatch',(a[0]-1582,2.6,a[1]-872),(b[0]-1582,2.6,b[1]-872),.02); m.beam(TT,(b[0]-1582,-6,b[1]-872),(b[0]-1582,2.7,b[1]-872),.07)
# ---------- 煙突
x,z,y0,y1,w_,*_=CHIM[0]; k=At('kuro1_chim1',x,y0,z); m=k.m; hh_=y1-y0; T_=lambda y: (2.2-.75*y/hh_)
for i in range(12):
    a,b=hh_*i/12,hh_*(i+1)/12; tl=max(0,i-7)*.32; 
    for s_ in range(4):
        def cn(j,y,tl_): r_=T_(y); return ((-r_,r_,r_,-r_)[j%4]+tl_,y,(-r_,-r_,r_,r_)[j%4])
        m.quad(BS,cn(s_,a,max(0,i-8)*.4),cn(s_,b,max(0,i-7)*.4),cn(s_+1,b,max(0,i-7)*.4),cn(s_+1,a,max(0,i-8)*.4))
    if i>0: r_=T_(a)+.13; o=max(0,i-8)*.4; dz=0 if i<10 else -.5*(i-9); [m.box('iron',(o+u*r_,a+dz*(u>0),v*r_),(.1 if u else r_,.22,.1 if v else r_)) for u,v in((1,0),(-1,0),(0,1),(0,-1))]
r_=T_(hh_)+.25; [m.box(BC,(1.6+u*r_*.8,hh_+.1,v*r_*.8),(.5,.7,.5)) for u,v in((-1,-1),(-1,1),(1,-1))]; m.col.append(dict(x=0,z=0,a=0,w=2.2,l=2.2,h=hh_,b=-3)); m.box(BC,(0,.4,0),(3,1.6,3))
x,z,y0,y1,w_,*_=CHIM[1]; k=At('kuro1_chim2',x,y0,z); m=k.m
for i,(u,v,r_,t) in enumerate([(0,0,.75,1.),(1.25,.2,.55,.86),(.5,1.2,.6,.93),(-.8,1.05,.5,.72),(-1.3,-.1,.6,.9),(-.5,-1.2,.52,.64),(.8,-1.1,.58,.8)]):
    H_=(y1-y0)*t
    for j in range(int(H_/6)+1): a,b=j*6,min(H_,j*6+6); m.cyl('clay',(u,v),r_*(1-.12*a/48),r_*(1-.12*b/48),a-.2,b,9,cap=b>=H_-.01); m.cyl('clay_dark',(u,v),r_+.1,r_+.1,b-.35,b,9)
for y in(9,21,33): [m.box('iron',(1.75*u,y,1.75*v),(.07 if u else 1.8,.16,.07 if v else 1.8)) for u,v in((1,0),(-1,0),(0,1),(0,-1))]
m.box(BS,(0,.8,0),(2.3,1.9,2.3),.2,col=True); m.col.append(dict(x=0,z=0,r=1.7,h=44,b=0))
x,z,y0,y1,w_,*_=CHIM[2]; k=At('kuro1_chim3',x,y0,z); m=k.m
for s_ in range(10):   # 折れ口はぎざぎざ、上半分は宿の棚へ寄りかかる
    a,b=2*math.pi*s_/10,2*math.pi*(s_+1)/10; t0=(14,17,12,15,19,16,13,17,18,15)[s_]; t1=(17,12,15,19,16,13,17,18,15,14)[s_]; p=lambda t,y,r_:(math.cos(t)*r_,y,math.sin(t)*r_); m.two(BS,p(a,-2,2.1),p(a,t0,1.8),p(b,t1,1.8),p(b,-2,2.1)); m.two('clay_dark',p(a,2,1.5),p(a,t0-.3,1.3),p(b,t1-.3,1.3),p(b,2,1.5))
A_,B_=np.array([1.6,13.,.4]),np.array([9.6,27.5,-3.]); d_=(B_-A_)/np.linalg.norm(B_-A_); u_=np.cross(d_,[0,1,0]); u_/=np.linalg.norm(u_); v_=np.cross(u_,d_)
for s_ in range(10): a,b=2*math.pi*s_/10,2*math.pi*(s_+1)/10; f=lambda t,P_,r_:P_+u_*math.cos(t)*r_+v_*math.sin(t)*r_; m.two(BS,f(a,A_,1.7),f(b,A_,1.7),f(b,B_,1.35),f(a,B_,1.35))
m.col.append(dict(x=0,z=0,r=2.1,h=15,b=-2))
x,z,y0,y1,w_,*_=CHIM[3]; yb=G(x,z)-1.5; k=At('kuro1_chim4',x,yb,z); m=k.m; H_=y1-yb
for j in range(7): a,b=H_*j/7,H_*(j+1)/7; m.cyl('iron',(0,0),1.5-.1*j,1.4-.1*j,a,b,11,cap=j==6); m.cyl('iron',(0,0),1.62-.1*j,1.62-.1*j,b-.3,b,11)
for a in(.4,2.,3.6,5.2): p=(math.cos(a)*11,math.sin(a)*11); m.beam('iron',(0,H_*.72,0),(p[0],G(x+p[0],z+p[1])-yb,p[1]),.06)
k=At('kuro1_chim5',1566,27.6,900); m=k.m; Q=[(1566,27.,900),(1569,31.,902),(1574,37.,905),(1579,43.6,908),(1586.,47.5,912),(1594,54,914),(1598,60.4,912)]
for a,b in zip(Q,Q[1:]): m.beam(BS,(a[0]-1566,a[1]-27.6,a[2]-900),(b[0]-1566,b[1]-27.6,b[2]-900),1.35)
m.cyl(BS,(1598-1566,912-900),1.5,1.1,G(1598,912)-28.6,64-27.6,9); m.box(BC,(0,0,0),(1.8,2,1.8),.3,col=True)
# ---------- 湯取りの帆
x,z,y0,y1,_n=MAST; k=At('kuro1_sail',x,y0,z); m=k.m; m.cyl(TT,(0,0),.62,.24,-1.5,y1-y0,10,col=True)
for i,(y,w_) in enumerate(((7,9),(14,8),(20.5,6.8),(26.5,5.6),(32,4.4))):
    t=.35+i*.1; ux,uz=math.cos(t),math.sin(t); m.beam(TT,(-ux*w_,y+4.9,-uz*w_),(ux*w_,y+4.9,uz*w_),.13); m.beam(TT,(-ux*w_*1.05,y,-uz*w_*1.05),(ux*w_*1.05,y,uz*w_*1.05),.1); N_=6; torn=i==3
    for a in range(N_):
        for b in range(3):
            if torn and a>2 and b<2 and (a+b)%2: continue
            f=lambda s_,t_: (ux*w_*(2*s_-1)-uz*math.sin(math.pi*t_)*1.3*math.sin(math.pi*s_),y+4.9*t_,uz*w_*(2*s_-1)+ux*math.sin(math.pi*t_)*1.3*math.sin(math.pi*s_)); m.two('linen',f(a/N_,b/3),f((a+1)/N_,b/3),f((a+1)/N_,(b+1)/3),f(a/N_,(b+1)/3))
for a in(.9,2.5,4.0,5.6): p=(math.cos(a)*9,math.sin(a)*9); m.beam('thatch',(0,33,0),(p[0],G(x+p[0],z+p[1])-y0,p[1]),.05)
m.box(TB,(0,.5,0),(3.,.5,3.),.35); m.box(TT,(-3.4,.9,1),(.9,.9,.7),.3)
# ---------- 索道
x,z,y0,y1=PYL; y0=G(x,z)-.6; k=At('kuro1_pylon',x,y0,z); m=k.m; H_=y1-y0
for u,v in((-1,-1),(1,-1),(1,1),(-1,1)): m.beam(TT,(u*3.,0,v*2.4),(u*.7,H_,v*.7),.3,.2)
for i in range(5):
    a,b=i/5,(i+1)/5; f=lambda u,v,t:(u*(3-2.3*t),H_*t,v*(2.4-1.7*t))
    for (u,v),(u2,v2) in(((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))): m.beam(TB,f(u,v,a),f(u2,v2,b),.1); m.beam(TB,f(u,v,b),f(u2,v2,b),.12)
m.box(TT,(0,H_,0),(2.2,.25,1.2),-.5); [m.cyl('iron',(u*1.2,0),.5,.5,H_+.2,H_+.4,10) for u in(-1,1)]
k=At('kuro1_cable',1500,34,925); m=k.m; dr_=np.array([ROPE[2][0]-ROPE[0][0],ROPE[2][1]-ROPE[0][1]]); sd_=np.array([-dr_[1],dr_[0]])/np.hypot(*dr_)*.9
for s_ in(-1,1):
    for A_,B_,sg in((ROPE[0],(ROPE[1][0],ROPE[1][1],PYL[3]),5.),((ROPE[1][0],ROPE[1][1],PYL[3]),ROPE[2],4.2)):
        f=lambda t:(A_[0]+(B_[0]-A_[0])*t+sd_[0]*s_-1500,A_[2]+(B_[2]-A_[2])*t-4*sg*t*(1-t)-34,A_[1]+(B_[1]-A_[1])*t+sd_[1]*s_-925)
        for i in range(16): m.beam('iron',f(i/16),f((i+1)/16),.07)
        for t in((.3,.78) if s_>0 else (.52,)): p=f(t); m.beam('iron',p,(p[0],p[1]-1.7,p[2]),.04); m.box(TB,(p[0],p[1]-2.4,p[2]),(.85,.6,.6),.8); m.box('burlap',(p[0],p[1]-1.75,p[2]),(.6,.2,.45),.8)
def station(name,x,z,y,a): 
    k=At(name,x,y,z); m=k.m
    for u in(-1,1):
        for v in(-1,1): m.box(TT,(u*2.6,2.3,v*2.2),(.2,3.,.2),0,col=True)
    m.slab(TG_,[(-3.4,5.6,-3),(3.4,5.6,-3),(3.4,6.9,0),(-3.4,6.9,0)]); m.slab(TG_,[(-3.4,5.6,3),(3.4,5.6,3),(3.4,6.9,0),(-3.4,6.9,0)]); m.cyl(TB,(0,0),1.5,1.5,2.6,3.,12); m.beam(TT,(0,-.5,0),(0,5.6,0),.18); m.box(TB,(0,-.1,0),(3.2,.2,2.8))
station('kuro1_station_a',1444,998,G(1444,998),0); station('kuro1_station_b',1566.5,848,27.6,0)
# ---------- 崖の樋と水車
k=At('kuro1_trough',1550,30,888); m=k.m; Q=[(1604,892,62.4),(1597,888,60.2),(1591,884,55.),(1585,881.8,47.2),(1577.5,883.5,45.4),(1573.6,884,43.6),(1569.5,884.4,32.),(1561,882,28.4),(1541.2,883,27.),(1539.6,884,20.),(1524,886,17.6),(1521.6,892,16.6),(1513,900.8,14.),(1505,908.6,13.2),(1492,920.6,11.6)]
for a,b in zip(Q,Q[1:]):
    f=lambda p:(p[0]-1550,p[2]-30,p[1]-888); st_=abs(a[2]-b[2])>np.hypot(a[0]-b[0],a[1]-b[1])*1.1
    if st_: m.beam(TT,f(a),f(b),.34); continue
    d_=np.array([b[0]-a[0],b[1]-a[1]]); l_=np.hypot(*d_); nx=np.array([-d_[1],d_[0]])/l_*.42; pa,pb=np.array(f(a)),np.array(f(b)); o=np.array([nx[0],0,nx[1]]); m.beam(TT,pa,pb,.1); [m.beam(TT,pa+o*s_+[0,.28,0],pb+o*s_+[0,.28,0],.07,.07) for s_ in(-1,1)]; m.two('ice' if 0 else TT,pa-o,pb-o,pb+o,pa+o)
    for t in np.arange(2,l_,4.2)/l_: p=lerp(a,b,t); g_=G(p[0],p[1]); 
    for t in np.arange(1.2,l_,4.2)/l_:
        p=lerp(a,b,t); g_=G(p[0],p[1])
        if p[2]-g_>.7: [m.beam(TT,(p[0]-1550+nx[0]*s_*2.2,g_-30.3,p[1]-888+nx[1]*s_*2.2),(p[0]-1550+nx[0]*s_*.9,p[2]-30.1,p[1]-888+nx[1]*s_*.9),.12) for s_ in(-1,1)]
def wheel(name,x,z,y,r_,a):
    k=At(name,x,y,z); m=k.m; ca,sa=math.cos(a),math.sin(a); f=lambda t,q_,o:(math.cos(t)*q_*ca-o*sa,math.sin(t)*q_,math.cos(t)*q_*sa+o*ca)
    for i in range(14):
        t,t2=2*math.pi*i/14,2*math.pi*(i+1)/14
        for o in(-.55,.55): m.beam(TT,f(t,r_,o),f(t2,r_,o),.1)
        m.two(TB,f(t,r_*.84,-.55),f(t,r_*1.04,-.55),f(t,r_*1.04,.55),f(t,r_*.84,.55))
        if i%2==0: m.beam(TT,f(t,.2,0),f(t,r_,0),.08)
    m.beam('iron',f(0,0,-1.6),f(0,0,1.6),.13); [m.beam(TT,(f(0,0,o)[0]+ca*u,-r_-1.,f(0,0,o)[2]+sa*u),f(0,0,o),.16) for o in(-1.2,1.2) for u in(-1.2,1.2)]
wheel('kuro1_wheel1',1572.8,884.2,37.5,3.3,0.); wheel('kuro1_wheel2',1539.9,882.,22.6,3.,1.4); wheel('kuro1_wheel3',1509.4,904.6,12.4,1.9,.8)
# ---------- 崖の段：石段を一段ずつ。踏む面は坂として渡す
def stair(name,Q,w_,mt=BC):
    x0_,z0_,yb=Q[0]; k=At(name,x0_,yb,z0_); m=k.m
    for a,b in zip(Q,Q[1:]):
        d_=np.array([b[0]-a[0],b[1]-a[1]]); l_=np.hypot(*d_); ang=math.atan2(d_[0],d_[1]); n_=max(1,int(round(abs(b[2]-a[2])/.24)))
        for i in range(n_):
            t=(i+.5)/n_; p=lerp(a,b,t); g_=min(G(p[0],p[1]),p[2])-.3; top=a[2]+(b[2]-a[2])*(i+1)/n_ if b[2]>a[2] else a[2]+(b[2]-a[2])*i/n_; m.box(mt,(p[0]-x0_,(top+max(g_,top-1.6))/2-yb,p[1]-z0_),(w_/2,(top-max(g_,top-1.6))/2,l_/n_/2+.02),ang)
        c=lerp(a,b,.5); m.plat.append(dict(x=round(c[0]-x0_,2),z=round(c[1]-z0_,2),a=round(ang,3),w=w_/2,l=round(l_/2+.3,2),y0=round(a[2]-yb,2),y1=round(b[2]-yb,2)))
stair('kuro1_stair_pit',[(1512.6,927.6,11.2),(1527,929.6,15.4)],1.8); stair('kuro1_stair_low',[(1550.6,920,15.4),(1560.5,926.4,20.2),(1558.6,917.6,22.6),(1568.6,912.5,27.6)],1.9); stair('kuro1_stair_up',[(1576.4,908,27.6),(1590,926,37.6),(1586.4,921.4,38.2),(1587.6,914.6,44.4)],1.7)
stair('kuro1_stair_top',[(1594.6,912,44.4),(1600.6,922,52.4),(1602.6,918,53.4),(1603.6,905.6,61.)],1.5)
# ---------- 街道の橋・砂の段の山留め・砂除け垣・樋（砂の滑り）
def cross():
    D1=np.array(curve(R2,.5)); D2=np.array(curve(GU,.5)); d=np.hypot(D1[:,None,0]-D2[None,:,0],D1[:,None,1]-D2[None,:,1]); i,j=np.unravel_index(d.argmin(),d.shape); t=D1[i+4]-D1[i-4]; return D1[i],math.atan2(t[0],t[1])
bp,ba=cross(); BY=max(float(np.interp(0,[0],[bp[2]])),G(bp[0]-math.sin(ba)*6,bp[1]-math.cos(ba)*6),G(bp[0]+math.sin(ba)*6,bp[1]+math.cos(ba)*6)); k=At('kuro1_bridge',bp[0],BY,bp[1]); m=k.m
for i in range(9): z=-6+1.5*i; y=.5*(1-(abs(z)/6)**2); m.box(BC,(math.sin(ba)*z,y-.35,math.cos(ba)*z),(2.5,.36,.78),ba); [m.box(BS,(math.sin(ba)*z+math.cos(ba)*2.45*s_,y+.45,math.cos(ba)*z-math.sin(ba)*2.45*s_),(.2,.5,.74),ba,col=True) for s_ in(-1,1)]
for s_ in(-1,1): m.box(BS,(math.sin(ba)*4.2*s_,-1.6,math.cos(ba)*4.2*s_),(2.4,1.7,1.),ba)
for s_ in(-1,1): m.plat.append(dict(x=round(math.sin(ba)*3*s_,2),z=round(math.cos(ba)*3*s_,2),a=round(ba,3),w=2.3,l=3.1,y0=round(.0 if s_<0 else .5,2),y1=round(.5 if s_<0 else 0.,2)))
k=At('kuro1_shoring',1440,23,968); m=k.m; e0=np.array([1398.,962.]); nn=np.array([al[1],-al[0]])
for i,y in enumerate((30.2,26.6,23.,19.4,15.8)):
    d0=(TA-y)/.62-4.9
    for s_ in np.arange(25,62,1.15): p=e0+al*s_+nn*(d0+.25*math.sin(s_*3)); m.beam(TT if int(s_*3)%5 else TG_,(p[0]-1440,y-23.5,p[1]-968),(p[0]-1440+nn[0]*.35,y-23+3.1+.3*math.sin(s_*5.),p[1]-968+nn[1]*.35),.17)
    for q_ in(1.,2.3): a,b=e0+al*25+nn*(d0+.3),e0+al*62+nn*(d0+.3); m.beam(TT,(a[0]-1440,y-23+q_,a[1]-968),(b[0]-1440,y-23+q_,b[1]-968),.13)
k=At('kuro1_sandfence',1445,10,826); m=k.m
for q_ in(((1384,848),(1392,826),(1394,806)),((1441,858),(1437,838),(1430,816),(1424,796)),((1476,848),(1488,838),(1500,828))):
    L_=curve(q_,1.4)
    for a,b in zip(L_,L_[1:]): ya,yb_=G(*a[:2]),G(*b[:2]); m.beam(TG_,(a[0]-1445,ya-10.4,a[1]-826),(a[0]-1445+.15,ya-8.2,a[1]-826),.07); [m.beam('thatch',(a[0]-1445,ya-10+t,a[1]-826),(b[0]-1445,yb_-10+t,b[1]-826),.09) for t in(.5,1.,1.5)]
k=At('kuro1_sandchute',1487,18,966); m=k.m; Q=[(1478,970,22.6),(1484,965.6,20.4),(1494,961,17.6)]
for a,b in zip(Q,Q[1:]): f=lambda p,o=0:(p[0]-1487+.3*o,p[2]-18,p[1]-966+.8*o); m.slab(TB,[f(a,-1),f(b,-1),f(b,1),f(a,1)],.1); [m.beam(TB,tuple(np.add(f(a,s_),[0,.35,0])),tuple(np.add(f(b,s_),[0,.35,0])),.08) for s_ in(-1,1)]; [m.beam(TT,(lerp(a,b,t)[0]-1487,G(*lerp(a,b,t)[:2])-18.3,lerp(a,b,t)[1]-966),(lerp(a,b,t)[0]-1487,lerp(a,b,t)[2]-18,lerp(a,b,t)[1]-966),.14) for t in(.1,.55)]
# 篩い場の控え壁：砂の圧を受けて石垣の外へ出る
k=At('kuro1_buttress',1484,17,980); m=k.m
for a in((1482.6,966.4),(1486.4,972),(1488.2,977.6),(1485.4,982.4),(1483.6,988.6),(1478.6,992.4)): c=np.array(a)-(1472,980); c=c/np.hypot(*c); p=np.array(a)+c*.9; g_=G(p[0]+c[0]*1.2,p[1]+c[1]*1.2); m.box(BS,(p[0]-1484,(g_+21)/2-17.4,p[1]-980),(1.0,(21-g_)/2+.4,.55),math.atan2(-c[1],c[0]),col=True); m.box(BC,(p[0]+c[0]*.8-1484,(g_+18.4)/2-17.4,p[1]+c[1]*.8-980),(1.0,(18.4-g_)/2+.3,.62),math.atan2(-c[1],c[0]))
for x_,z_,r_,H_ in KILN: gy=G(x_,z_); k=At(f'kuro1_oldkiln{int(x_)}',x_,gy,z_); m=k.m; [m.box(BC,(math.cos(t)*(r_-.45),.9+.35*math.sin(t*2+x_),math.sin(t)*(r_-.45)),(.5,.95+.35*math.sin(t*2+x_),r_*.27),-t,col=True) for t in np.arange(0,6.28,.524) if math.sin(t+x_)>-.55]
if __name__=='__main__':
    W=sys.argv[1]; b=b''; J=json.load(open(W+'/game/assets/kit.json')); K=json.load(open(W+'/design/kit.json')); J={k:v for k,v in J.items() if not k.startswith('kuro1_')}; K['modules']={k:v for k,v in K['modules'].items() if not k.startswith('kuro1_')}
    for k,m in MODS.items(): d_,e,bb=m.pack(len(b)); b+=d_; J[k]=e; K['modules'][k]=dict(size=bb,origin='',material=e['mat'],tris=e['i']//3,col=m.col,plat=m.plat,built=True,file='kit/kuro1.bin',bbox=bb)
    open(W+'/game/assets/kit/kuro1.bin','wb').write(b); json.dump(J,open(W+'/game/assets/kit.json','w')); json.dump(K,open(W+'/design/kit.json','w'),ensure_ascii=False); shutil.copy(C+'/design/fine/kuro_naritachi.npz',W+'/design/fine/')
    R=json.load(open(W+'/design/regions/kuro.json')); inb=lambda x,z:1336<x<1644 and 756<z<1064; keep={'kuro_b_odori','kuro_bell_kata'}; gone=0
    for s in R['sites']:
        if s['id'] in keep: continue
        n0=len(s['build']); s['build']=[q for q in s['build'] if not inb(s['x']+q['x'],s['z']+q['z'])]; gone+=n0-len(s['build'])
        for f in('foes','items','mech','lights','gates'): s[f]=[q for q in s.get(f) or [] if not inb(s['x']+q['x'],s['z']+q['z'])]
        if inb(s['x'],s['z']): s['ground']=[]
    R['scatter']=[q for q in R['scatter'] if not inb(q[1],q[2])]; R['sites']=[s for s in R['sites'] if s['id']!='kuro_naritachi']; x,z=1490,890; y0=G(x,z)
    V=dict(id='kuro_naritachi',name='立ち岩の鋳場',kind='field',x=x,z=z,r=150,level=2,ground=[],foes=[],items=[],gates=[],lights=[],build=[dict(m=k,x=round(a-x,3),z=round(c-z,3),y=round(b_-y0,3),a=0) for k,a,b_,c,_a in PUT])
    V['lights']=[dict(x=a-x,z=c-z,y=y,c=[1,.5,.2],r=r_) for a,c,y,r_ in((1553,879,3,20),(1549,870,3,12),(1552,890,3,12),(1540,892,2,12),*[(p[0],p[1],2.,8) for p in(pt(6,8),pt(22,8),pt(38,8),pt(55,8),pt(70,8))],(1509,846,2,8),(1530,824,2,8))]
    V['life']=[dict(k='smoke',x=c[0]-x,z=c[1]-z,y=c[3]-G(c[0],c[1]),s=2.2,h=26) for c in CHIM if c[5][0]!='三']+[dict(k='steam',x=a-x,z=c-z,y=.2,s=1.2,h=6) for a,c in VENT]+[dict(k='steam',x=a-x,z=c-z,y=.2,s=1.6,h=9) for a,c in((1368,1016),(1378,994),(1383,970),(1358,1040))]
    R['sites'].append(V); json.dump(R,open(W+'/design/regions/kuro.json','w'),ensure_ascii=False); print(len(MODS),'部品',sum(len(v) for m in MODS.values() for v in m.P.values()),'三角',len(b)//1024,'KB｜外した前の置き物',gone)
