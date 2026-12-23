"""武器の造形。design/arsenal/weapons.json の shape.parts（部品の並び）から網を作り、種ごとに game/assets/arsenal/<class>.bin / .json へ詰める。
刃・柄・鍔は断面を道筋に沿って張る（稜線を鋭く保つため）。岩・珊瑚・頭骨だけ SDF から作って軽量化する。柄の握りが原点、刃は +Y、斬る側は +X。
python bake_arms.py [種の名前…] [--only id,id]"""
import sys, os, json, time, math
import numpy as np, bpy
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
OUT=os.path.join(HERE,'../game/assets/arsenal'); SRC=os.path.join(HERE,'../design/arsenal'); A=np.array; PI=np.pi
MATS=['steel','iron','brass','wood','leather','rope','bone','salt','basalt','ice','coral','cloth','gold','glass','stone','ember']
MI={k:i for i,k in enumerate(MATS)}
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)

def arc(G,ax): d=np.linalg.norm(np.diff(G,axis=ax),axis=2); m=d.mean(1-ax); return np.append(0,np.cumsum(m))
class Mesh:
    """面の束。P 位置 / N 法線 / A (材・刃らしさ・しなり・模様) / U 実寸の uv(m) / I 三角"""
    def __init__(s): s.P=[];s.N=[];s.A=[];s.U=[];s.I=[];s.n=0;s.part=None
    def begin(s): s.part=[]
    def grid(s,G,mat,edge=0.,flex=0.,wrap=False,u0=0.,pat=0,uv=None):
        """G:(n,m,3) の格子を一枚の滑らかな面として積む。軸0が長さ方向"""
        n,m,_=G.shape; i=np.arange(n*m).reshape(n,m); a,b,c,d=i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()
        T=np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)]); V=G.reshape(-1,3).astype(float); f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); ar=np.linalg.norm(f,axis=1); T=T[ar>1e-9]; f=f[ar>1e-9]
        if not len(T): return
        N=np.zeros_like(V); [np.add.at(N,T[:,k],f) for k in range(3)]
        if wrap: N=N.reshape(n,m,3); q=N[:,0]+N[:,-1]; N[:,0]=N[:,-1]=q; N=N.reshape(-1,3)
        bad=np.linalg.norm(N,axis=1)<1e-12
        if bad.any(): N[bad]=f.sum(0)
        N=nrm(N); at=np.stack([np.full(n*m,MI[mat]+16*pat,float),np.broadcast_to(edge,(n,m)).ravel()*255,np.broadcast_to(flex,(n,m)).ravel()*255,np.zeros(n*m)],1)
        if uv is None: v=arc(G,0); u=arc(G,1)+u0; uv=np.stack(np.broadcast_arrays(u[None,:],v[:,None]),-1)
        s.part.append([V,N,at,uv.reshape(-1,2).astype(float),T])
    def end(s,flip=None):
        vol=sum(np.einsum('ij,ij->i',V[T[:,0]],np.cross(V[T[:,1]],V[T[:,2]])).sum() for V,N,a,u,T in s.part)
        for V,N,a,u,T in s.part:
            if (vol<0) if flip is None else flip: N=-N; T=T[:,::-1]
            s.P.append(V);s.N.append(N);s.A.append(a);s.U.append(u);s.I.append(T+s.n);s.n+=len(V)
        s.part=None
    def _mv(s,m,d):
        o=0
        for V in s.P: k=m[o:o+len(V)]; V[k]+=d; o+=len(V)
    def done(s): return [np.concatenate(x) for x in (s.P,s.N,s.A,s.U,s.I)]

# ---------- 断面 ----------
# (x: -1..1 左右, z: 厚み, 刃らしさ, 折れ目か)。左は a、右は b で伸ばす。刃は小刃（二段目の研ぎ）まで作る
def face(k,fd=0.):
    e=[(-1,0,1,1),(-.935,.26,.75,1)]; m=[(.935,.26,.75,1),(1,0,1,1)]
    if k=='dia': return e+[(-.04,.985,0,1),(.04,.985,0,1)]+m
    if k=='hex': return e+[(-.48,1,0,1),(.48,1,0,1)]+m
    if k=='ful': w=.36; return e+[(-.52,1,0,1),(-w,1,0,1),(-w*.72,1-.62*fd,0,0),(-w*.3,1-.92*fd,0,0),(w*.3,1-.92*fd,0,0),(w*.72,1-.62*fd,0,0),(w,1,0,1),(.52,1,0,1)]+m
    if k=='wed': return [(-1,.62,.25,1),(-.9,.86,.15,1),(-.62,1,0,1),(.30,.92,0,1),(.93,.24,.75,1),(1,0,1,1)]
    if k=='rec': return [(-1,.62,.35,1),(-.92,1,.3,1),(.92,1,.3,1),(1,.62,.35,1)]
    if k=='sqr': return [(-1,0,.55,1),(-.93,.10,.4,1),(-.07,.94,.4,1),(.07,.94,.4,1),(.93,.10,.4,1),(1,0,.55,1)]
def frames(P,z=(0,0,1)):
    T=np.gradient(P,axis=0) if len(P)>2 else np.repeat((P[-1]-P[0])[None],len(P),0); T=nrm(T); Z=np.broadcast_to(A(z,float),T.shape); W=nrm(np.cross(T,Z)); return T,W,nrm(np.cross(W,T))
# gd=1 の刃は、研いだ面に模様3（砥石目）、残りの平は鍛えたままの肌にする
def sweep(M,P,a,b,t,sec,mat,z=(0,0,1),flex=0.,cap=True,K=8,fd=None,pat=0,gd=0):
    P=A(P,float); n=len(P); a,b,t=[np.broadcast_to(A(v,float),(n,)) for v in (a,b,t)]; T,W,Z=frames(P,z); M.begin(); fx=np.broadcast_to(A(flex,float),(n,))[:,None]
    if sec=='ell':
        an=np.linspace(0,2*PI,K+1); ring=P[:,None]+W[:,None]*(np.cos(an)[None,:,None]*((a+b)/2)[:,None,None]+((b-a)/2)[:,None,None])+Z[:,None]*(np.sin(an)[None,:,None]*t[:,None,None]); M.grid(ring,mat,0,fx,wrap=True,pat=pat)
    else:
        fd=np.zeros(n) if fd is None else fd; S=A([face(sec,f) for f in fd]); m=S.shape[1]; rs=[]; rough={'salt':.22,'basalt':.24,'ice':.16,'stone':.2,'coral':.18,'bone':.08}.get(mat,0) if n>8 and t.max()>.004 else 0; J=np.random.default_rng(int(P.sum()*1e4)%99991)   # 石や塩の刃は打ち欠いて作るので、面を不揃いにする
        for sg in(1,-1):
            jz=1+J.uniform(-rough,rough,(n,m)); jx=J.uniform(-rough,rough,(n,m))*.35*(np.abs(S[...,0])<.9); jx[0]=jx[-1]=0; R=np.stack([P+W*((S[:,j,0]+jx[:,j])*np.where(S[:,j,0]<0,a,b))[:,None]+Z*(sg*S[:,j,1]*jz[:,j]*t)[:,None] for j in range(m)],1); R=R if sg>0 else R[:,::-1]; q=S if sg>0 else S[:,::-1]; rs.append(R); cut=[j for j in range(m) if q[0,j,3]>0]; u0=0.; us=arc(R,1)
            for i,j in zip(cut[:-1],cut[1:]):
                xa,xb=sorted(abs(float(q[0,k_,0])) for k_ in(i,j)); g_=gd and mat in('steel','iron','brass','gold') and (sec=='dia' or (sec in('hex','ful') and xa>=.45) or (sec=='wed' and max(q[0,i,0],q[0,j,0])>.9)); M.grid(R[:,i:j+1],mat,q[:,i:j+1,2],fx,u0=us[i],pat=3 if g_ else pat)
        if S[0,0,1]>0: M.grid(np.stack([rs[1][:,-1],rs[0][:,0]],1),mat,.25,fx,pat=pat)
        if S[0,-1,1]>0: M.grid(np.stack([rs[0][:,-1],rs[1][:,0]],1),mat,.25,fx,pat=pat)
        ring=np.concatenate([rs[0],rs[1],rs[0][:,:1]],1)
    if cap:
        for k in (0,-1):
            if np.linalg.norm(ring[k]-ring[k].mean(0),axis=1).max()>9e-4: g=np.stack([np.repeat(ring[k][:-1].mean(0)[None],ring.shape[1],0),ring[k]]); M.grid(g if k==0 else g[::-1],mat,0,fx[k],pat=pat)
    M.end()
def lathe(M,prof,mat,K=14,c=(0,0,0),ax='y',crease=34,flex=0.,edge=0.,sq=1.,pat=0):
    """(半径, 軸位置) の列を回す。折れ目で面を分ける"""
    pr=A(prof,float); an=np.linspace(0,2*PI,K+1); M.begin(); cut=[0]
    for i in range(1,len(pr)-1):
        u,v=nrm(pr[i]-pr[i-1]),nrm(pr[i+1]-pr[i])
        if np.degrees(np.arccos(np.clip(u@v,-1,1)))>crease: cut.append(i)
    cut.append(len(pr)-1)
    for i,j in zip(cut[:-1],cut[1:]):
        q=pr[i:j+1]; x=q[:,0][:,None]*np.cos(an); z=q[:,0][:,None]*np.sin(an)*sq; y=np.repeat(q[:,1][:,None],K+1,1); G={'y':np.stack([x,y,z],-1),'x':np.stack([y,-x,z],-1),'z':np.stack([x,z,y],-1)}[ax]+A(c,float); rm=max(q[:,0].max(),1e-4); uv=np.stack(np.broadcast_arrays((an*rm)[None],np.append(0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1)))[:,None]),-1); M.grid(G,mat,edge,flex,wrap=True,pat=pat,uv=uv)
    M.end()
def ball(M,c,r,mat,K=12,sq=1.,**k): lathe(M,[(r*math.sin(u),-r*math.cos(u)*sq) for u in np.linspace(0,PI,8)],mat,K,c,crease=99,**k)
def tube(M,P,r,mat,K=8,**k): r=np.broadcast_to(A(r,float),(len(P),)); sweep(M,P,r,r,r,'ell',mat,K=K,**k)
def boxy(M,c,h,mat,bev=.12,ang=0,taper=(1,1),**_):
    """面取りした箱。taper は +y 側での x,z の縮み"""
    c=A(c,float); h=A(h,float); b=bev*h.min(); ca,sa=math.cos(ang),math.sin(ang)
    def X(p): p=A(p,float).copy(); k=(p[...,1]/h[1]+1)/2; p[...,0]*=1+(taper[0]-1)*k; p[...,2]*=1+(taper[1]-1)*k; return np.stack([p[...,0]*ca-p[...,1]*sa,p[...,0]*sa+p[...,1]*ca,p[...,2]],-1)+c
    M.begin()
    def quad(p,e=0.):
        g=X(A(p,float).reshape(2,2,3)); n=np.cross(g[1,0]-g[0,0],g[0,1]-g[0,0]); 
        if n@(g.mean((0,1))-c)<0: g=g[:,::-1]
        M.grid(g,mat,e)
    for ax in range(3):
        i,j=(ax+1)%3,(ax+2)%3
        for s in(-1,1):
            q=np.zeros((2,2,3)); q[...,ax]=s*h[ax]; q[0,:,i]=-(h[i]-b); q[1,:,i]=h[i]-b; q[:,0,j]=-(h[j]-b); q[:,1,j]=h[j]-b; quad(q)
        for s in(-1,1):
            for r in(-1,1):
                q=np.zeros((2,2,3)); q[0,:,ax]=-(h[ax]-b); q[1,:,ax]=h[ax]-b; q[:,0,i]=s*h[i]; q[:,0,j]=r*(h[j]-b); q[:,1,i]=s*(h[i]-b); q[:,1,j]=r*h[j]; quad(q,.5)
    for s in np.array(np.meshgrid(*[(-1,1)]*3)).T.reshape(-1,3): k=[A([s[0]*(h[0]-(0 if a==0 else b)),s[1]*(h[1]-(0 if a==1 else b)),s[2]*(h[2]-(0 if a==2 else b))]) for a in range(3)]; quad([k[0],k[1],k[2],k[2]],.6)
    M.end(flip=False)
def strap(M,y0,y1,r,mat='leather',pitch=.013,sx=1.12,sz=.86,over=.0011,K=14,round_=False,bulge=None,x0=0.):
    """本物の巻き。帯が一巻きごとに前の帯へ重なり、段ができる"""
    T=(y1-y0)/pitch; n=int(T*K)+1; th=np.linspace(0,T*2*PI,n); B=bulge or (lambda k:1.)
    ws=[(0,0),(.12,over*1.0),(.55,over*.85),(1.04,over*.35)] if not round_ else [(w,pitch*.5*math.sin(PI*w)) for w in (0,.14,.36,.64,.86,1)]
    G=[];
    for w,d in ws: y=y0+pitch*(th/(2*PI)+w-.5); y=np.clip(y,y0-.001,y1+.001); k=(y-y0)/(y1-y0); R=r*A([B(q) for q in k])+d+(0 if round_ else -.0002); G.append(np.stack([np.cos(th)*R*sx,y,np.sin(th)*R*sz],1))
    G=np.stack(G,1); G[...,0]+=x0; M.begin(); uv=np.stack(np.broadcast_arrays(A([w for w,_ in ws])[None]*pitch,(th*r)[:,None]),-1); e=.6*(np.abs(A([w for w,_ in ws])-.12)<.01) if not round_ else 0.
    M.grid(G if round_ else G[:,1:],mat,e if round_ else e[1:],uv=uv if round_ else uv[:,1:]); 
    if not round_: M.grid(G[:,:2],mat,e[:2],uv=uv[:,:2])
    pos=sum(np.einsum('ij,ij->i',N,(V-A([x0,0,0]))*A([1,0,1])).sum() for V,N,a,u,t in M.part); M.end(flip=pos<0)

# ---------- 刃の輪郭：t に対する左(背)・右(刃)の張り出し ----------
def tab(*q): q=A(q,float); return lambda t: np.interp(t,q[:,0],q[:,1])
def sm(*q):
    from scipy.interpolate import PchipInterpolator
    q=A(q,float); f=PchipInterpolator(q[:,0],q[:,1]); return lambda t: f(np.clip(t,q[0,0],q[-1,0]))
OUTL={
 'str':(sm((0,1),(.86,.86),(.94,.6),(1,0)),)*2, 'tap':(tab((0,1),(.94,.26),(1,0)),)*2, 'leaf':(sm((0,.55),(.14,.5),(.62,1.12),(.86,.72),(1,0)),)*2,
 'wasp':(sm((0,1),(.4,.55),(.74,.95),(.9,.6),(1,0)),)*2, 'fang':(sm((0,1),(.5,.62),(1,0)),)*2, 'ndl':(tab((0,1),(.97,.4),(1,0)),)*2,
 'sab':(sm((0,.5),(.8,.42),(.93,.12),(1,-.5)),sm((0,.55),(.8,.6),(.93,.6),(1,.5))), 'fal':(sm((0,.45),(.7,.42),(.86,.1),(1,-.85)),sm((0,.55),(.45,.7),(.78,1.25),(.93,1.15),(1,.85))),
 'clv':(tab((0,.5),(1,.5)),sm((0,.6),(.2,.72),(.85,1.5),(.96,1.45),(1,1.3))), 'sqr':(tab((0,.9),(1,.9)),)*2, 'oar':(sm((0,.10),(.13,.205),(.5,.22),(.64,.92),(.93,1),(1,.72)),)*2,
 'tan':(tab((0,.5),(1,.5)),tab((0,.5),(.84,.5),(1,-.5))), 'fin':(sm((0,.6),(.6,.2),(1,-1.35)),sm((0,.6),(.3,1.35),(.8,1.6),(1,1.35))), 'spd':(sm((0,.35),(.35,.3),(.42,1.),(.66,.95),(1,0)),)*2,
 'pet':(sm((0,.35),(.3,.95),(.6,1.05),(.85,.55),(1,0)),)*2, 'hal':(tab((0,1),(1,0)),tab((0,0.02),(1,0))), 'bel':(sm((0,.5),(1,.5)),sm((0,.4),(.35,1.3),(.7,1.35),(1,-.4))),
 'rib':(sm((0,.7),(.5,1),(.9,.8),(1,.1)),)*2, 'tri':(tab((0,.12),(1,1)),)*2, 'arw':(tab((0,.3),(.4,.3),(.41,1),(1,0)),)*2 }
def blade(M,out='str',L=.9,w=.055,t=.0062,c=0.,s2=0.,sec='hex',mat='steel',y=.09,x=0.,z=0.,a=0.,ya=0.,saw=0,sd=.3,dbl=0,chip=.0,fork=0.,fw=.5,slot=0.,wav=0.,wn=5,brk=0.,seed=1,n=0,hook=0.,flex0=None,fe=.62,**_):
    n=int(n or (34 if saw or wav or chip or brk else 24)); r=np.random.default_rng(int(seed)); u=np.concatenate([np.linspace(0,.8,n-6,endpoint=False),1-(np.linspace(.2**.5,0,6))**2]); fa,fb=OUTL[out]; h=w/2
    if saw: u=np.unique(np.concatenate([np.linspace(.06,.93,int(saw)*2+1),u[u<.06],u[u>.93]]))
    def line(s): 
        p=np.stack([x*0+c*L*s*s+s2*L*.16*np.sin(2*PI*s),L*s*(1-.42*c*c*s),0*s],1)
        if hook: k=np.maximum(s-.78,0)/.22; p=p+np.stack([hook*k**2,-abs(hook)*.75*k**2.2,0*s],1)
        return p
    def place(p):
        ca,sa=math.cos(math.radians(a)),math.sin(math.radians(a)); q=np.stack([p[:,0]*ca+p[:,1]*sa,-p[:,0]*sa+p[:,1]*ca,p[:,2]],1)
        if ya: cy,sy=math.cos(math.radians(ya)),math.sin(math.radians(ya)); q=np.stack([q[:,0]*cy+q[:,2]*sy,q[:,1],-q[:,0]*sy+q[:,2]*cy],1)
        return q+A([x,y,z])
    zr=(math.sin(math.radians(ya)),0,math.cos(math.radians(ya)))
    A_,B_=fa(u)*h,fb(u)*h
    if wav: k=np.sin(u*PI*2*wn)*wav*h*np.clip((1-u)*6,0,1); A_=A_-k; B_=B_+k
    if saw: k=(np.arange(len(u))%2)*(u>.06)*(u<.93); B_=B_*(1-sd*(1-k)); A_=A_*(1-sd*(1-k)) if dbl else A_
    if mat in('salt','basalt','ice','stone','coral') and L>.12: chip=max(chip,.32)
    if chip and out not in('sqr',):   # 刃こぼれ：受けた所だけに出る小さな欠け。物打ち（先から三分の一）に多い
        k=int(3+chip*22); cc=np.clip(r.beta(3.2,2.0,k),.10,.93); wd=r.uniform(.0016,.0042,k)/L; met=mat in('steel','iron','brass','gold'); dp=r.uniform(.0004,.0016,k)*(1+(t>.012)*.8) if met else r.uniform(.0010,.0034,k)*(1+(t>.012)*2.5); sd_=r.random(k)<(0 if sec in('wed','rec') else .4); u2=np.unique(np.concatenate([u]+[cc-wd,cc-wd*.15,cc+wd*.3,cc+wd])); A_,B_=np.interp(u2,u,A_),np.interp(u2,u,B_); u=u2
        for ci,w_,d_,q in zip(cc,wd,dp,sd_): z_=np.clip(1-np.abs(u-ci)/w_,0,1)*d_; A_,B_=(A_-z_,B_) if q else (A_,B_-z_)
        fl=0
    th=t*(1-.45*u)*np.clip((1-u)*14+.12,0,1)
    if brk: 
        e=1-u; k=np.clip((u-(1-.12))/.12,0,1); A_=np.where(u>.86,np.maximum(A_,h*.5)*(1-.9*k**1.5),A_); B_=np.where(u>.86,h*(1-.35*k)*fb(.85),B_); th=t*(1-.2*u)
    fl=0 if flex0 is None else np.clip((u-flex0)/(1-flex0),0,1)
    if fork:
        m=u<=fork; ui=np.unique(np.append(u[m],fork)); af,bf=np.interp(ui,u,A_),np.interp(ui,u,B_); sweep(M,place(line(ui)),af,bf,np.interp(ui,u,th),sec,mat,zr,gd=L>.10)
        for sg in(-1,1):
            v=np.linspace(0,1,11); s=fork+(1-fork)*v*(1 if sg>0 else .86+.14*fw); p=line(s); e=(af[-1] if sg<0 else bf[-1]); p[:,0]+=sg*(e*.5+fw*w*(v**1.35)*1.); hw=e*.5*(1-v**1.9)+.0004; sweep(M,place(p),hw,hw,t*(1-.8*v)+.0004,'dia',mat,zr,gd=L>.10)
        return
    if slot:
        m=(u>.08)&(u<.80); lo=u<=.085; hi=u>=.795; 
        for q in (np.unique(np.append(u[lo],[.09,0])),np.unique(np.append(u[hi],.79))): sweep(M,place(line(q)),np.interp(q,u,A_),np.interp(q,u,B_),np.interp(q,u,th),sec,mat,zr,gd=L>.10)
        q=np.linspace(.085,.795,12)
        for sg in(-1,1): e=np.interp(q,u,A_ if sg<0 else B_); wd=e*(1-slot)/2; p=line(q); p[:,0]+=sg*(e-wd); sweep(M,place(p),wd,wd,t*.8*(1-.4*q),'dia',mat,zr,cap=False,gd=L>.10)
        return
    sweep(M,place(line(u)),A_,B_,th,sec,mat,zr,gd=L>.10,flex=fl,fd=np.interp(u,[0,.02,.06,fe,fe+.07,1],[0,0,1,1,0,0]))

# ---------- 柄まわり ----------
def bead(M,y,r,mat,h=.005,sq=.77,K=14,x=0.): lathe(M,[(r*.86,-h),(r*.99,-h*.9),(r*1.05,-h*.35),(r*1.05,h*.35),(r*.99,h*.9),(r*.86,h)],mat,K,(x,y,0),sq=sq,crease=50)
def shaft(M,y0=-.35,y1=.95,r=.016,mat='wood',bend=0.,knots=0,tp=0.,K=12,jag=0,seed=2,wrap=1,hw='iron',**_):
    n=int(9+knots*6+(10 if bend or jag else 0)); s=np.linspace(0,1,n); rg=np.random.default_rng(int(seed)); kn=lambda s:(.20*np.maximum(np.cos(s*PI*2*knots),0)**8 if knots else 0*s)
    jx=np.interp(s,np.linspace(0,1,9),rg.uniform(-.5,.5,9)*jag); jz=np.interp(s,np.linspace(0,1,9),rg.uniform(-.5,.5,9)*jag); P=np.stack([bend*np.sin(PI*s)+jx,y0+(y1-y0)*s,jz],1); P[:,0]-=np.interp(0,P[:,1],P[:,0]); P[:,2]-=np.interp(0,P[:,1],P[:,2]); R=r*(1-tp*s)*(1+kn(s)); sweep(M,P,R,R,R,'ell',mat,K=int(K))
    if not wrap or jag or bend: return
    long=y1-y0>1.0; a,b=max(y0+.012,-.37 if long else -.11),min(.105,y1-.02)
    if mat in('wood','iron','bone','basalt','gold','brass','salt') and b-a>.08:
        k=r*(1.10 if not knots else 1.24); w='leather' if mat in('wood','iron','brass') else 'cloth' if mat in('bone','salt','basalt') else 'leather'; strap(M,a,b,k,w,.022 if long else .015,1.,1.,over=.0013); 
        for y in(a,b): bead(M,y,k*1.14,hw if mat!='gold' else 'gold',.005,1.)
    if y0<-.15: lathe(M,[(0,-.012),(r*.8,-.010),(r*1.12,-.002),(r*1.14,.030),(r*1.0,.034)],hw if mat not in('gold','brass') else mat,12,(0,y0,0),crease=40)
def grip(M,l=.16,r=.0150,mat='leather',top=.085,hw=None,**_):
    hw=hw or ('gold' if mat=='gold' else 'brass' if mat in('cloth','bone') else 'iron'); a,b=top-l+.009,top-.007; B=lambda k:1+.10*math.sin(PI*min(max(k,0),1))+.085*math.exp(-((k-.34)/.035)**2)+.085*math.exp(-((k-.67)/.035)**2)
    if mat in('leather','cloth'): strap(M,a,b,r,mat,.0125 if mat=='leather' else .017,bulge=B,over=.0011 if mat=='leather' else .0016)
    elif mat=='rope': strap(M,a,b,r*.92,'rope',.0072 if l<.25 else .0100,bulge=lambda k:1+.08*math.sin(PI*k),round_=True,K=12 if l<.25 else 11)
    else:
        s=np.linspace(0,1,15); R=r*(1.02+.10*np.sin(PI*s)+(0 if mat!='bone' else .07*np.sin(s*17))); sweep(M,np.stack([0*s,a+(b-a)*s,0*s],1),R*1.12,R*1.12,R*.86,'ell',mat,K=16,pat=1 if mat in('iron','gold','brass','steel') else 0)   # 金属は細線の巻き
        if mat=='wood': [lathe(M,[(0,.0135*sg+.0*sg),(.0036,.0135*sg),(.0042,.0122*sg),(.0042,.009*sg)],'brass',9,(0,a+(b-a)*q,0),ax='z') for q in(.28,.72) for sg in(-1,1)]
    for y in(a-.001,b+.001): bead(M,y,r*1.27,hw,.0048)
def quillon(M,P,h,d,mat,sec='rec'): sweep(M,P,h,h,d,sec,mat)
def ecusson(M,y,mat,w=.019,h=.0125,d=.0145,lang=0):
    boxy(M,(0,y,0),(w,h,d),mat,.28)
    if lang: [blade(M,'pet',.042,.020,.0022,mat=mat,y=y+h*.7,z=e*.0105,n=9,sec='dia') for e in(-1,1)]
def guard(M,k='bar',w=.11,mat='iron',y=.094,x=0.,**_):
    s=np.linspace(-1,1,21); o=0*s; ab=np.abs(s); C=lambda dy: np.stack([s*w,y+dy,o],1)
    if k in('bar','up','down','ess'):
        dy={'bar':-.006*ab**2,'up':.60*w*ab**2.4,'down':-.52*w*ab**2.2,'ess':.42*w*np.sign(s)*ab**2.2}[k]; q=.0088*(1-.38*ab)+.0045*np.clip((ab-.86)/.14,0,1)**1.4; quillon(M,C(dy),q,.0078*(1-.25*ab),mat); P=C(dy); ecusson(M,y,mat)
        for e in(0,-1):
            c=P[e]; d=nrm(P[e]-P[1 if e==0 else -2]); 
            if k in('bar','down'): ball(M,c+d*.006,.0112,mat,12); 
            else: g=math.degrees(math.atan2(d[0],d[1])); blade(M,'pet',.034,.021,.0068,mat=mat,x=c[0]-d[0]*.004,y=c[1]-d[1]*.004,a=g,n=9,sec='dia')
    elif k=='flat': boxy(M,(0,y,0),(w,.0062,.0205),mat,.45); [lathe(M,[(0,.0012),(.004,.0006),(.0052,0),(.0052,-.002)],mat,9,(e*w*.72,y+.0062,0)) for e in(-1,1)]; bead(M,y-.0095,.0225,mat,.0045)
    elif k=='disc':
        lathe(M,[(.010,-.0032),(w*.5,-.0034),(w*.86,-.0030),(w*.90,-.0046),(w*.985,-.0046),(w,-.0025),(w,.0025),(w*.985,.0046),(w*.90,.0046),(w*.86,.0030),(w*.5,.0034),(.010,.0032)],mat,28,(0,y,0),sq=.86); bead(M,y-.0075,.020,'brass' if mat!='brass' else 'iron',.0035); bead(M,y+.0075,.017,'brass' if mat!='brass' else 'iron',.0035)
    elif k=='cup':
        lathe(M,[(.012,.0),(w*.35,.001),(w*.72,.010),(w*.94,.028),(w*.985,.046),(w*1.02,.047),(w*1.02,.050),(w*.96,.050),(w*.91,.029),(w*.69,.013),(w*.33,.005),(.012,.004)],mat,26,(0,y-.010,0),sq=.88,crease=45); q=.0062*(1-.3*ab); quillon(M,np.stack([s*w*1.35,y-.012+o,o],1),q,q,mat); [ball(M,(e*w*1.37,y-.012,0),.009,mat,10) for e in(-1,1)]
    elif k=='cres':
        P=np.stack([np.sin(s*1.95)*w,y+.56*w-np.cos(s*1.95)*w*.56,o],1); q=.0135*(1-ab**2.2)+.0009; sweep(M,P,q,q,.0062*(1-.6*ab**2),'dia',mat); ecusson(M,y+.001,mat,.017,.012,.0125)
    elif k=='wing':
        for e in(-1,1):
            for j in range(4): blade(M,'pet',w*(1.18-.20*j),.024-.002*j,.0036,.22*e,mat=mat,y=y-.002+j*.0055,a=e*(88-17*j),n=12,sec='dia',z=(.0035 if j%2 else -.0035)*0)
        ecusson(M,y,mat)
    elif k=='ring': u=np.linspace(-PI,PI,31); tube(M,np.stack([np.cos(u)*w*.5,y+np.sin(u)*w*.5,0*u],1),.0052,mat,K=10,cap=False); quillon(M,np.stack([s*w*.95,y+o,o],1),.0068*(1-.3*ab),.0068*(1-.3*ab),mat); ecusson(M,y,mat)
    elif k=='rings':
        u=np.linspace(-PI,PI,25); quillon(M,np.stack([s*w*.34,y+o,o],1),.0066,.0066,mat); ecusson(M,y,mat)
        for e in(-1,1): tube(M,np.stack([e*w*.62+np.cos(u)*w*.30,y+np.sin(u)*w*.30,0*u],1),.0050,mat,K=10,cap=False); ball(M,(e*w*.96,y,0),.0082,mat,10)
    elif k=='knuck': quillon(M,C(o),.0072,.0085,mat); ecusson(M,y,mat); u=np.linspace(0,1,20); q=.0088*(1-.35*u); sweep(M,np.stack([w*1.0*np.sin(PI*np.minimum(u*1.04,1))**.55*1.0+.010*u,y-.190*u,0*u],1),q*.35,q*.35,q,'rec',mat)
    elif k=='shell':
        u=np.linspace(-1,1,25); v=np.linspace(0,1,9); U,V=np.meshgrid(u,v,indexing='ij'); an=U*1.45; rr=V*w*(1+.05*np.cos(U*6*PI)*V); rib=.0011*np.cos(U*12*PI)*V; G=np.stack([np.cos(an)*rr+.006,y-.012-.034*V**2+rib,np.sin(an)*rr],-1); M.begin(); M.grid(G,mat,.5*V**6); H=G.copy(); H[...,1]-=.0032; M.grid(H[::-1],mat,.5*V**6); e=np.stack([G[:,-1],H[:,-1]],1); M.grid(e[::-1],mat,.6); M.end(); 
        if M.N[-1] is not None: quillon(M,np.stack([s*w*.6,y+o,o],1),.0068*(1-.3*ab),.0068,mat); ecusson(M,y,mat)
    elif k=='claw':
        for e in(-1,1): blade(M,'sab',w*1.2,.026,.0072,.55*e,mat=mat,y=y,a=e*66,n=14,sec='dia')
        ecusson(M,y,mat)
    elif k=='rope': strap(M,y-.026,y+.010,.0225,'rope',.0088,1.0,.8,round_=True,K=14)
    elif k=='nail': tube(M,[(-w*.96,y-.007,0),(-w*.5,y-.003,0),(0,y,0),(w*.5,y+.002,0),(w,y+.004,0)],[.0016,.0045,.0062,.0066,.0068],'iron',K=8); lathe(M,[(0,.007),(.006,.0062),(.0135,.002),(.014,-.001),(.0068,-.003)],'iron',9,(w,y+.004,0),ax='x'); strap(M,y-.020,y+.009,.0195,'rope',.0075,1.0,.8,round_=True,K=12)
def peen(M,y,r=.0062,mat='steel'): boxy(M,(0,y-.0028,0),(r*1.25,.0034,r*1.05),mat,.35,taper=(1.12,1.12)); lathe(M,[(0,-.0098),(r*.55,-.0092),(r*.95,-.0072),(r*.98,-.005)],mat,10,(0,y,0),crease=70)
def pom(M,k='ball',r=.024,mat='iron',y=-.078,x=0.,**_):
    s=np.linspace(0,1,21); nk=lambda: lathe(M,[(.0125,.004),(.0145,.001),(.0135,-.004),(.0115,-.007)],mat,14,(0,y,0),sq=.86,crease=60)
    if k=='ball': nk(); q=[(0,-r*1.0)]+[(r*math.sin(u),-r*math.cos(u)) for u in np.linspace(.18,1.40,6)]+[(r*1.035,-r*.10),(r*1.035,r*.10)]+[(r*math.sin(u),-r*math.cos(u)) for u in np.linspace(1.74,2.72,5)]; lathe(M,q,mat,18,(0,y-r*.92,0),crease=30); peen(M,y-r*1.90)
    elif k=='disc':
        nk(); d=.0062; h=[(0,-d*2.05),(r*.30,-d*2.0),(r*.36,-d*1.55),(r*.64,-d*1.55),(r*.70,-d*1.9),(r*.84,-d*1.7),(r*.985,-d*.85),(r,-d*.4)]; lathe(M,h+[(a,-b) for a,b in h[::-1]],mat,26,(0,y-.006-r*.92,0),ax='z',crease=26); peen(M,y-.006-r*1.90)
    elif k=='ring': nk(); u=s*2*PI; tube(M,np.stack([np.sin(u)*r*.82,y-.005-r*.95-np.cos(u)*r*.82,0*u],1),r*.24,mat,K=10,cap=False)
    elif k=='bell': nk(); lathe(M,[(0,-.004),(r*.42,-.005),(r*.60,-.012),(r*.66,-r*.8),(r*.80,-r*1.45),(r*1.06,-r*1.86),(r*1.12,-r*1.95),(r*1.06,-r*2.0),(r*.92,-r*1.9),(r*.58,-r*1.1),(0,-r*.7)],mat,20,(0,y,0),crease=40); ball(M,(0,y-r*1.86,0),r*.30,'iron',10)
    elif k=='tail': nk(); boxy(M,(0,y-.012,0),(.0125,.008,.0088),mat,.3); [blade(M,'sab',r*2.2,r*1.0,.0062,.35*e,mat=mat,y=y-.010,a=180-e*24,n=12,sec='hex') for e in(-1,1)]
    elif k=='spk': lathe(M,[(0,-r*3.4),(r*.30,-r*1.5),(r*.52,-r*.55),(r*.88,-r*.35),(r*.88,0),(r*.6,.004)],mat,8,(0,y,0),crease=20)
    elif k=='hook': nk(); u=np.linspace(0,1,16); q=.0078*(1-u*.72); tube(M,np.stack([r*1.15*(1-np.cos(u*3.7)),y-.004-r*1.55*np.sin(u*3.7),0*u],1),q,mat,K=9)
    elif k=='nut': boxy(M,(0,y-.011,0),(r*.86,.0115,r*.72),mat,.32,taper=(.8,.8)); peen(M,y-.0225)
    elif k=='drop': nk(); lathe(M,[(0,-r*2.25),(r*.42,-r*2.0),(r*.86,-r*1.45),(r*.96,-r*1.05),(r*.80,-r*.55),(r*.48,-.006),(r*.46,0)],mat,8,(0,y,0),crease=20,sq=.8); peen(M,y-r*2.2,.0052)
    elif k=='skull': nk(); sdf(M,'skull',(0,y-.036,0),.031,420,'bone')

# ---------- 頭（斧・槌・鉤・錨…） ----------
def axe(M,r=.24,h=.22,y=.8,s=1,dn=.5,cv=.18,neck=.045,pw=2.2,mat='steel',t=.013,drop=0.,x0=.0,**_):
    """目から刃先へ広がる斧頭。胴の面と研ぎ面を分け、柄を通す目と楔まで作る"""
    u=np.append(np.linspace(0,.80,8),[.80,.86,.93,.965,.965,1]); v=np.append(-1,np.append(np.linspace(-.94,.94,11),1)); U,V=np.meshgrid(u,v,indexing='ij'); g=lambda q:np.where(q>=0,(neck/2+(q-neck/2)*U**pw),0); up=neck/2+(h*(1-dn)-neck/2)*U**pw; dw=neck/2+(h*dn-neck/2)*U**pw
    Y=np.where(V>0,V*up,V*dw); X=(r*(1-cv*np.abs(V)**2.2))*U; th=np.interp(U,[0,.35,.80,.965,1],[1,.62,.42,.13,.02]); Z=np.maximum(t*th*(1-.40*np.maximum(np.abs(V)-.94,0)/.06),.0003); G=np.stack([s*(X+x0),y+Y+drop*U*U,Z],-1); E=np.interp(U,[0,.795,.965,1],[0,0,.75,1]); M.begin()
    for sg in(1,-1):
        Q=G.copy(); Q[...,2]*=sg
        for i,j in((0,8),(8,12),(12,14)):
            for a,b in((0,2),(1,len(v)-1),(len(v)-2,len(v))): q=Q[i:j,a:b]; e=E[i:j,a:b]+(.25 if a!=1 else 0); M.grid(q if sg>0 else q[::-1],mat,np.clip(e if sg>0 else e[::-1],0,1),pat=3 if i>=8 and mat in('steel','iron','brass','gold') else 0)
    H=G.copy(); H[...,2]*=-1
    for j,fl in((0,1),(-1,0)): q=np.stack([G[:,j],H[:,j]],1); M.grid(q[::-1] if fl else q,mat,np.stack([E[:,j]]*2,1)[::-1 if fl else 1])
    M.end(); hm=mat if mat!='steel' else 'iron'; lathe(M,[(.0165,-neck*.62),(.0235,-neck*.60),(.0262,-neck*.50),(.0262,neck*.50),(.0235,neck*.60),(.0165,neck*.62)],hm,18,(0,y,0),sq=.86,crease=25)
    if s>0: boxy(M,(0,y+neck*.62+.006,0),(.010,.008,.0032),'iron',.3); [boxy(M,(0,y-neck*.6-.034,e*.0172),(.0065,.036,.0016),hm,.3) for e in(-1,1)]; [lathe(M,[(0,.0014),(.0028,.0009),(.0036,0)],'iron',8,(0,y-neck*.6-q,.0188),ax='z') for q in(.018,.052)]
def ham(M,k='cyl',l=.12,r=.05,y=.8,mat='iron',s=0,x=0.,K=18,**_):
    """s=0 で両頭、±1 で片頭"""
    a,b=(-l,l) if s==0 else (-.032,l) ; c=(x,y,0); fl=(lambda q:[(x_,s*yy) for x_,yy in q]) if s else (lambda q:q)
    soc=lambda R,h: lathe(M,[(.017,-h),(R,-h*.96),(R*1.04,-h*.7),(R*1.04,h*.7),(R,h*.96),(.012,h)],'iron' if mat in('wood','stone','salt','ice') else mat,16,(x,y,0),crease=30)
    if k=='cyl':
        lathe(M,fl([(0,a+.001),(r*.55,a),(r*.93,a+.002),(r,a+.009),(r,a+.030),(r*.93,a+.034),(r*.80,a+.052),(r*.76,(a+b)/2),(r*.80,b-.052),(r*.93,b-.034),(r,b-.030),(r,b-.009),(r*.93,b-.002),(r*.55,b),(0,b-.001)]) if l>.06 else fl([(0,a),(r*.93,a),(r,a+.004),(r,b-.004),(r*.93,b),(0,b)]),mat,int(K),c,ax='x',crease=24)
        if l>.06: soc(r*.5,r*.86)
        if mat=='wood' and l>.06: [lathe(M,[(r*.90,q-.012),(r*1.035,q-.011),(r*1.035,q+.011),(r*.90,q+.012)],'iron',int(K),c,ax='x') for q in(a+.020,b-.020)]
    elif k=='box':
        boxy(M,((a+b)/2*(s or 1)+x,y,0),((b-a)/2,r,r*.9),mat,.16)
        if l>.07: [boxy(M,(x+e*(b if s==0 else l)*.98*(1 if s==0 or e==s else .3),y,0),(.010,r*1.10,r*.99),mat if mat not in('wood','ice') else 'iron',.3) for e in((-1,1) if s==0 else (s,))]; soc(r*.42,r*1.10)
    elif k=='brl': lathe(M,fl([(0,a+.004),(r*.70,a+.004),(r*.72,a),(r*.80,a),(r*.93,a*.55),(r,(a+b)/2),(r*.93,b*.55),(r*.80,b),(r*.72,b),(r*.70,b-.004),(0,b-.004)]),mat,int(K),c,ax='x',crease=40); [lathe(M,[(r*f*.94,q-.007),(r*f*1.03,q-.006),(r*f*1.03,q+.006),(r*f*.94,q+.007)],'iron' if mat!='brass' else 'iron',int(K),c,ax='x') for q,f in((a*.86,.86),(a*.45,.97),(b*.45,.97),(b*.86,.86))]
    elif k=='bel':
        q=r/.08*(-1 if _.get('inv') else 1); lathe(M,[(0,.150*q),(r*.30,.149*q),(r*.44,.142*q),(r*.52,.128*q),(r*.56,.10*q),(r*.60,.06*q),(r*.68,.01*q),(r*.80,-.035*q),(r*1.0,-.068*q),(r*1.12,-.080*q),(r*1.13,-.088*q),(r*1.05,-.092*q),(r*.92,-.080*q),(r*.66,-.02*q),(r*.48,.06*q),(r*.40,.11*q),(0,.125*q)],mat,26,c,crease=40)
        for yy,f in((.118*q,.545),(.112*q,.55),(.022*q,.672),(.015*q,.685),(-.048*q,.895)): lathe(M,[(r*f*.98,-.0022*q),(r*f*1.035,-.001*q),(r*f*1.035,.001*q),(r*f*.98,.0022*q)],mat,26,(x,y+yy,0),crease=70)
        u=np.linspace(0,2*PI,17); tube(M,np.stack([np.sin(u)*r*.24+x,y+.158*q+np.cos(u)*r*.20,0*u],1),r*.075,mat,K=8,cap=False); lathe(M,[(0,-.108*q),(r*.20,-.100*q),(r*.26,-.082*q),(r*.18,-.062*q),(r*.06,-.04*q),(r*.05,.10*q)],'iron',12,c,crease=60)
    elif k=='cog':
        n=12; an=[];R=[]
        for i in range(n):
            for d,q in((-.42,.80),(-.26,1.),(.26,1.),(.42,.80)): an.append((i+d*.98)/n*2*PI); R.append(r*q)
        an=A(an+[an[0]+2*PI]); R=A(R+[R[0]]); X=np.cos(an); Yc=np.sin(an); f=lambda q,z:np.stack([X*q+x,Yc*q+y,0*X+z],1); M.begin(); lz=l
        for sg in(1,-1):
            for a_,b_,za,zb in((r*.12,r*.30,lz*1.25,lz*1.25),(r*.30,r*.33,lz*1.25,lz*.6),(r*.33,r*.66,lz*.6,lz*.6),(r*.66,r*.69,lz*.6,lz),(r*.69,None,lz,lz)): g=np.stack([f(a_,sg*za),f(b_ if b_ else R,sg*zb)]); M.grid(g if sg<0 else g[::-1],mat,.15)
        for i in range(len(an)-1): g=np.stack([np.stack([f(R,lz)[i],f(R,lz)[i+1]]),np.stack([f(R,-lz)[i],f(R,-lz)[i+1]])]); M.grid(g[::-1],mat,.4)
        M.end()
    elif k=='pin': lathe(M,fl([(0,a+.001),(r*.80,a),(r*.97,a+.005),(r,a+.014),(r*.86,a+.026),(r*.66,a+.055),(r*.52,0.01),(r*.60,.02),(r*.60,.03),(r*.50,.036),(r*.40,b*.62),(r*.24,b*.92),(0,b)]),mat,16,c,ax='x',crease=28)
    elif k=='egg': lathe(M,[(r*math.sin(u),-l*math.cos(u)) for u in np.linspace(0,PI,14)],mat,int(K),c,crease=99); lathe(M,[(r*.96,-.004),(r*1.035,-.0032),(r*1.035,.0032),(r*.96,.004)],mat,int(K),c)
def spikes(M,y=.8,r=.06,n=8,l=.04,mat='iron',w=.02,rows=1,**_):
    for j in range(int(rows)):
        for i in range(int(n)):
            an=(i+.5*(j%2))/n*2*PI; tl=(j-(rows-1)/2)*.62; d=A([math.cos(an)*math.cos(tl),math.sin(tl),math.sin(an)*math.cos(tl)]); q=A([0,y,0])+d*r*.86; u=A([0,.35,1.]); P=np.stack([q,q+d*(r*.14+l*.12),q+d*(r*.14+l*.14),q+d*(r*.14+l*.62),q+d*(r*.14+l)]); g=A([w*1.35,w*1.25,w*.95,w*.50,.0008])/2; sweep(M,P,g,g,g,'sqr',mat,z=(0.13,1,0.07),cap=False)
def bands(M,ys=None,y=.7,r=.02,mat='iron',h=.012,K=18,sq=1.,x=0.,**_): 
    if mat=='rope': strap(M,y-h,y+h,r*.93,'rope',.0075,1.,sq,round_=True,K=14); return
    lathe(M,[(r*.88,-h),(r*.99,-h*.98),(r*1.03,-h*.86),(r*1.03,-h*.62),(r,-h*.55),(r,h*.55),(r*1.03,h*.62),(r*1.03,h*.86),(r*.99,h*.98),(r*.88,h)],mat,int(K),(x,y,0),sq=sq,crease=25)
def chain(M,y0=.4,y1=.9,n=7,r=.017,mat='iron',x=0.,f0=None,ft=None,**_):
    s=np.linspace(0,2*PI,15); L=(y1-y0)/n; nn=int(n)
    for i in range(nn):
        yc=y0+L*(i+.5); a,b=np.sign(np.sin(s))*np.abs(np.sin(s))**.8*r*.72,np.cos(s)*(L*.5+r*.245); P=np.stack([a+x,yc+b,0*a] if i%2 else [0*a+x,yc+b,a],1); fl=np.clip((P[:,1]-y0)/max(1e-6,(ft or y1)-y0),0,1) if f0 is not None else 0
        tube(M,P,r*.25,mat,K=7,z=(0,0,1) if i%2 else (1,0,0),cap=False,flex=fl)
def hookk(M,y=.9,r=.12,th=.018,s=1,mat='iron',arc=3.4,a0=0.,barb=1,**_):
    u=np.linspace(0,1,22); an=math.radians(a0)+u*arc; P=np.stack([s*(r-r*np.cos(an)),y+r*np.sin(an),0*u],1); P=P-(P[0]-A([0,y,0])); q=th*(1-.70*u**1.5); sweep(M,P,q,q,q*.86,'rec' if th>.012 else 'ell',mat,K=10)
    if barb: 
        e=P[-1]; d=nrm(P[-1]-P[-2]); g=np.degrees(math.atan2(d[0],d[1])); 
        if th>=.018: blade(M,'spd' if barb>.85 else 'fang',th*4.6*barb,th*4.2*barb,th*.5,0,mat=mat,x=e[0]-d[0]*th*1.4,y=e[1]-d[1]*th*1.4,z=0,a=g,n=14,sec='dia')
        else: blade(M,'fang',th*3.4,th*.74,th*.27,0,mat=mat,x=e[0]-d[0]*th*.3,y=e[1]-d[1]*th*.3,a=g,n=10,sec='dia'); q0=e+d*th*1.1; blade(M,'fang',th*2.0*barb,th*.62,th*.20,0,mat=mat,x=q0[0],y=q0[1],a=g+152*s,n=8,sec='dia')
def anchorhead(M,y=1.2,r=.34,th=.032,mat='iron',fl=1.,**_):
    s=np.linspace(-1,1,31); q=th*(1-.46*np.abs(s)); P=np.stack([np.sin(s*1.45)*r,y-(r-np.cos(s*1.45)*r),0*s],1); sweep(M,P,q,q*1.05,q*.80,'rec',mat); boxy(M,(0,y-th*.15,0),(th*1.35,th*1.25,th*1.12),mat,.25,taper=(.8,.85))
    for e in(-1,1): p=P[0 if e<0 else -1]; blade(M,'pet',r*.64*fl,r*.46*fl,th*.42,0,mat=mat,x=p[0]+e*th*.35,y=p[1]+r*.17,a=180-e*30,n=14,sec='dia'); lathe(M,[(0,.005),(th*.26,.0035),(th*.34,0),(th*.34,-.004)],mat,10,(p[0]+e*th*.1,p[1]+r*.04,th*.40),ax='z')
def rings(M,y=-.2,r=.05,t=.008,mat='iron',n=1,x=0.,ax=0,**_):
    s=np.linspace(0,2*PI,29)
    for i in range(int(n)): c=x+(i-(n-1)/2)*r*.9; P=np.stack([np.sin(s)*r+c,y+np.cos(s)*r,0*s],1) if not ax else np.stack([0*s+c+np.cos(s)*r*.0+np.sin(s)*r,y+0*s,np.cos(s)*r],1); tube(M,P,t,mat,K=9,z=(0,0,1) if not ax else (0,1,0),cap=False)
def barn(M,n=10,y0=.1,y1=.5,r=.018,s=.010,seed=5,x=0.,mat='coral',fz=.35,**_):
    """富士壺：六枚の殻板と口。向きと大きさは群れごとにばらす"""
    g=np.random.default_rng(int(seed)); clus=[(g.uniform(0,2*PI),g.uniform(y0,y1)) for _ in range(max(2,int(n)//4))]
    for i in range(int(n)):
        a0,yy=clus[i%len(clus)]; a=a0+g.normal(0,.55); y=np.clip(yy+g.normal(0,s*2.2),y0,y1); q=s*g.uniform(.45,1.35); d=A([math.cos(a),0,math.sin(a)*fz]); c=A([x,y,0])+d*r; D=nrm(d/A([1,1,max(fz,.2)])+A([g.normal(0,.12),g.normal(.1,.12),0])); X=nrm(np.cross(D,[0,1,.1])); Y=np.cross(D,X); an=np.linspace(0,2*PI,19); pl=1+.10*np.cos(an*6); rows=[(1.05,-.35,1),(1.0,.02,1),(.80,.45,1),(.60,.82,1),(.50,.86,.4),(.40,.55,.2),(0.02,.42,0)]
        G=np.stack([c+D*(h*q)+(X*np.cos(an)[:,None]+Y*np.sin(an)[:,None])*(rr*q*(1+(pl-1)*k))[:,None] for rr,h,k in rows]); M.begin(); M.grid(G[:4],mat,0,wrap=True); M.grid(G[3:],mat,0,wrap=True); ot=np.einsum('ij,ij->i',M.part[0][1],M.part[0][0]-c).sum(); M.end(flip=ot<0)
def cloth(M,y=.2,l=.3,w=.05,x=.0,mat='cloth',n=2,seed=3,r=.016,**_):
    """結び目で柄に巻き付け、裂けた端を垂らす布"""
    strap(M,y-.012,y+.012,r*1.05,mat,.011,1.,1.,over=.0022,K=14); g=np.random.default_rng(int(seed)); lathe(M,[(0,-.010),(.009,-.007),(.012,0),(.009,.007),(0,.010)],mat,10,(r*1.35,y,0),crease=90)
    for i in range(int(n)):
        s=np.linspace(0,1,16); v=np.linspace(-1,1,7); S_,V_=np.meshgrid(s,v,indexing='ij'); sd=1 if i%2==0 else -1; tear=1-.10*g.random(7)*1.6-.05*np.abs(np.sin(np.arange(7)*2.1)); wd=w/2*(.28+.72*np.clip(S_*3.2,0,1)**.7); ph=g.uniform(0,6); fold=(.006+.012*S_)*np.sin(V_*4.2+ph+S_*2.0); X=r*1.3+(.012+.10*l*S_**1.4)*(1 if i%2==0 else .5)+.012*np.sin(S_*6+ph)*S_; G=np.stack([X+fold*.9,y-.004-l*(1-.16*i)*S_*tear[None],sd*.004+V_*wd+.02*S_*np.sin(S_*3+ph)],-1)
        M.begin(); M.grid(G,mat); H=G.copy(); H[...,0]-=.0012; M.grid(H[::-1],mat); M.end(flip=False); 
        if M.N[-2].mean(0)[0]<0: 
            for k in(-1,-2): M.N[k]=-M.N[k]; M.I[k]=M.I[k][:,::-1]
def studs(M,y0=.4,y1=.8,n=10,r=.05,l=.03,mat='iron',seed=4,x=0.,fz=1.,xf=None,**_):
    """表面に食い込んだ結晶・鋲。根元は埋まっている"""
    g=np.random.default_rng(int(seed)); K=5 if mat in('salt','ember','ice','basalt') else 8
    for i in range(int(n)):
        a=i*2.4+g.uniform(-.4,.4); y=y0+(y1-y0)*(i+.5)/n; d=nrm(A([math.cos(a),g.uniform(-.25,.45),math.sin(a)*fz])); q=A([x if xf is None else xf(y),y,0])+A([math.cos(a)*r*.80,0,math.sin(a)*fz*r*.80]); q1=l*g.uniform(.75,1.3); w=l*.40*g.uniform(.8,1.25); X_=nrm(np.cross(d,[.1,1,.2])); Y_=np.cross(d,X_); an=np.linspace(0,2*PI,K+1)+g.uniform(0,6); rr=1+g.uniform(-.18,.18,K+1); rr[-1]=rr[0]; M.begin(); prof=[(1,-.3),(.92,.62),(0,1)] if K==5 else [(1,-.1),(.95,.25),(.55,.42),(0,.48)]; R=np.stack([q+d*h*q1+(X_*np.cos(an)[:,None]+Y_*np.sin(an)[:,None])*(w*rr*f)[:,None] for f,h in prof])
        if K==5:
            for j in range(K): [M.grid(R[k:k+2,j:j+2],mat,.35) for k in range(len(prof)-1)]
        else: M.grid(R,mat,.3,wrap=True)
        ot=sum(np.einsum('ij,ij->i',P_[1],P_[0]-q).sum() for P_ in M.part); M.end(flip=ot<0)
def plate(M,w=.30,h=.44,y=0.,bow=.10,mat='wood',k='round',t=.014,rim='iron',seed=1,x=.03,boss=1,**_):
    """盾。+X を正面に向ける。板の継ぎ目、縁金と鋲、中央の鉄椀、裏の横木と握りと腕革まで作る"""
    small=h<.12; nv,nu=(23,17) if not small else (13,9); v=np.linspace(-1,1,nv); r=np.random.default_rng(int(seed)); J=.05*(r.random(nv)-.5)
    from scipy.interpolate import PchipInterpolator as Pc
    q=lambda a,b:(lambda v:Pc(a,b)(np.clip(v,a[0],a[-1])))
    W={'round':lambda v:np.sqrt(np.maximum(1-v*v,0)),'tower':lambda v:1-.10*np.abs(v)**8,'kite':lambda v:np.where(v>0,np.sqrt(np.maximum(1-v**3,0)),np.maximum(1+np.minimum(v,0),0)**.55),'door':lambda v:1+0*v+J,'bell':q([-1,-.94,-.62,.2,.86,1],[1.05,1.0,.86,.70,.50,.0]),'coffin':q([-1,.44,.46,1],[.60,1.,1.,.56]),'hull':q([-1,-.5,.3,1],[.35,.9,1,.62]),'turt':lambda v:np.sqrt(np.maximum(1-v*v,0))*(1+.15*np.cos(v*9)),'ray':q([-1,-.3,.1,.5,1],[.02,.16,1.1,.55,.1])}[k](v)
    U=np.linspace(-1,1,nu); V_,U_=np.meshgrid(v,U,indexing='ij'); Z=U_*W[:,None]*w; Y=y+V_*h; X=x+bow*(1-(Z/w)**2)*(1-.35*V_*V_)
    if k=='turt': X=X+.010*np.maximum(0,np.cos(U_*7.5)*np.cos(V_*7+(np.round(U_*2.4)%2)*PI))**.5*(w/.26)
    if k=='ray': X=X+.012*np.exp(-(U_*W[:,None]/.10)**2)
    G=np.stack([X,Y,Z],-1); M.begin(); H=G-A([t,0,0])
    if mat=='wood' and k in('door','kite','hull','round','tower'):   # 板を並べる。継ぎ目は一段落とす
        np_=5 if k=='door' else 6; ed=np.linspace(-1,1,np_+1)
        for i in range(np_):
            a_,b_=ed[i]*w,ed[i+1]*w; un=A([0,.03,.10,.5,.90,.97,1]); zz=a_+(b_-a_)*un; dz=A([-.0045,-.0012,0,.0008,0,-.0012,-.0045]); lim=(W*w)[:,None]; Zp=np.clip(zz[None],-lim,lim); Xp=x+bow*(1-(Zp/w)**2)*(1-.35*v[:,None]**2)+dz[None]+r.uniform(-.0015,.0015); g=np.stack([Xp,np.repeat((y+v*h)[:,None],7,1),Zp],-1); M.grid(g,mat,.15*(np.abs(un-.5)>.45)[None],u0=i*.31); M.grid((g-A([t,0,0]))[::-1],mat,0,u0=i*.31)
    else: e=.4*(np.maximum(np.abs(U_),np.abs(V_))>.97); M.grid(G,mat,e); M.grid(H[::-1],mat,e)
    for j,f in((0,1),(-1,0)): g=np.stack([G[:,j],H[:,j]],1); M.grid(g[::-1] if f else g,mat)
    for j,f in((0,0),(-1,1)): g=np.stack([G[j],H[j]],1); M.grid(g[::-1] if f else g,mat)
    M.end()
    if rim and rim!='0' and rim!=0:
        L=np.concatenate([G[:,0],G[-1,1:],G[::-1,-1][1:],G[0,::-1][1:]]); keep=np.append(True,np.linalg.norm(np.diff(L,axis=0),axis=1)>.010); L=L[keep]-A([t/2,0,0]); sweep(M,L,t*.95,t*.95,t*.62,'rec',rim,z=(1,0,0),cap=False)
        if not small and rim not in('leather','wood'):
            d=np.append(0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))); c=L.mean(0)
            for q_ in np.arange(.04,d[-1]-.02,.075): p=A([np.interp(q_,d,L[:,i]) for i in range(3)]); lathe(M,[(0,.0042),(.0030,.0036),(.0050,.0012),(.0054,-.002)],rim,8,p+A([t*.60,0,0]),ax='x',crease=70)
    if small: return
    xf=lambda yy,zz: x+bow*(1-(zz/w)**2)*(1-.35*((yy-y)/h)**2)
    if boss and k not in('ray','bell','turt'):
        R=.062 if k!='tower' else .055; q0=xf(y,0)-.003; bm='brass' if rim=='brass' else 'gold' if rim=='gold' else 'iron'; lathe(M,[(R*1.42,-.004),(R*1.42,.0035),(R*1.36,.0050),(R*1.02,.0056),(R*.97,.012),(R*.84,.030),(R*.55,.045),(R*.20,.052),(R*.13,.058),(0,.060)],bm,22,(q0,y,0),ax='x',crease=32); [lathe(M,[(0,.0045),(.004,.0036),(.0058,0)],bm,8,(q0+.0048,y+math.cos(a)*R*1.2,math.sin(a)*R*1.2),ax='x',crease=70) for a in np.linspace(0,2*PI,9)[:-1]]
    # 裏：横木・握り・腕革
    wb=lambda e: float(np.interp(e*.42,v,W))*w*.80; [boxy(M,(xf(y+e*h*.42,wb(e)*1.02)-t-.010,y+e*h*.42,0),(.008,.018,wb(e)),'wood',.25) for e in(-1,1) if k!='ray']; s=np.linspace(0,1,11); tube(M,np.stack([0*s,-.085+.170*s,0*s],1),.0150*(1+.1*np.sin(PI*s)),'leather',K=12); [tube(M,[(0,e*.082,0),(.012,e*.094,0),(xf(y,0)-t,e*.10,0)],.0075,'iron',K=8) for e in(-1,1)]
    P=np.stack([xf(y,0)-t-.055*np.sin(PI*s),y+h*.26+0*s,(s-.5)*.13],1); sweep(M,P,.020,.020,.0018,'rec','leather',z=(1,0,0))
def bow(M,L=.75,b=.18,re=.0,r=.013,mat='wood',tip='bone',w=1.,ay=0.,grip_='leather',**_):
    s=np.linspace(-1,1,25); k=np.abs(s); lx=-b*k**1.7*(1)+re*np.maximum(k-.72,0)**1.3*2.2; y=s*L*(1+ay*np.sign(s)); R=r*(1-.55*k); P=np.stack([lx+.012,y,0*s],1); sweep(M,P,R*1.0,R*1.0,R*1.35*w,'ell',mat,K=7)
    rg=r*1.10; strap(M,-.070,.070,rg,grip_,.0115,1.02,1.42*w,x0=.012); [bead(M,yy,rg*1.10,'iron' if mat not in('gold','ice') else 'brass',.0042,sq=1.40*w,x=.012) for yy in(-.071,.071)]
    for e in(0,-1): ball(M,P[e],r*.62,tip,6)
    a,c=P[0],P[-1]; q=np.linspace(0,1,9); S=a+(c-a)*q[:,None]; fl=1-np.abs(q-(0-a[1])/(c[1]-a[1]))/np.where(q<(0-a[1])/(c[1]-a[1]),(0-a[1])/(c[1]-a[1]),1-(0-a[1])/(c[1]-a[1])); tube(M,S,.0022,'rope',K=4,flex=np.clip(fl,0,1))
def xbow(M,l=.62,sp=.34,b=.12,r=.013,mat='wood',lm='iron',y=None,dbl=0,**_):
    """弩。床尾・握り・受け木・機関（弦受けの輪と長い引き金）・足掛け・弓を縛る縄まで作る。+X が上"""
    y=l-.05 if y is None else y; hm='brass' if mat in('gold','brass') else 'iron'; s=np.array([0,.03,.12,.20,.27,.33,.40,.47,.60,.80,.96,1.]); Y=-.27+(l+.27)*s; up=np.interp(s,[0,.12,.27,.40,.6,1],[.014,.018,.016,.018,.018,.018]); dn=np.interp(s,[0,.03,.12,.20,.27,.33,.47,.6,1],[.046,.052,.044,.026,.019,.021,.036,.026,.016]); hw=np.interp(s,[0,.12,.27,.40,.6,1],[.015,.018,.0145,.020,.019,.015]); P=np.stack([0*s,Y,0*s],1); sweep(M,P,dn,up,hw,'rec',mat)
    boxy(M,(-.046+.012,-.268,0),(.030,.0065,.0165),hm,.35); strap(M,-.062,.050,.0192,'leather',.0135,1.12,.80,K=14)
    for e in(-1,1): boxy(M,(-.004,.118,e*.0205),(.0135,.040,.0016),hm,.35); [lathe(M,[(0,.0022),(.0028,.0016),(.0036,0)],'brass' if hm=='iron' else 'iron',8,(-.004,.118+q,e*.0221),ax='z') for q in(-.030,.030)]
    lathe(M,[(0,-.0085),(.0125,-.0085),(.0142,-.007),(.0142,.007),(.0125,.0085),(0,.0085)],'bone',18,(.018,.118,0),ax='z'); u=np.linspace(0,1,9); sweep(M,np.stack([-.022-.020*np.sin(u*2.0)-.012*u,.100-.165*u,0*u],1),.0042,.0042,.0050,'rec',hm)
    u=np.linspace(-2.78,2.78,25); Q=np.stack([-.002+0*u,l+.034+.042*np.cos(u),.042*np.sin(u)],1); tube(M,np.concatenate([[[-.002,l-.045,-.0150]],Q,[[-.002,l-.045,.0150]]]),.0046,hm,K=9,z=(1,0,0)); boxy(M,(-.002,l-.026,0),(.021,.0055,.0190),hm,.35)
    for j in range(1+int(dbl)):
        yy=y-.115*j; q=np.linspace(-1,1,25); k=np.abs(q); xx=.012-.020*j*0; R=r*(1-.55*k**1.4); L=np.stack([xx+0*q,yy-b*k**1.8,q*sp*(1-.12*j)],1); sweep(M,L,R*.80,R*.80,R*1.05,'rec',lm,z=(1,0,0)); [strap(M,yy+e*.020-.009,yy+e*.020+.009,.0215,'rope',.0055,1.0,.98,round_=True,K=12) for e in(-1,1)]
        cs=[L[0],L[-1]]; mid=A([.026,.118 if j==0 else .118+.0,0]); [ball(M,c_,.0052,lm if lm!='ice' else 'iron',8) for c_ in cs]
        for c_ in cs: tube(M,[c_,(c_+mid)/2,mid],.0017,'rope',K=6)
        z_=.0 if not dbl else (j-.5)*.014; y1_=l+.045-.06*j; tube(M,[(.0255,.130,z_),(.0255,(y1_+.13)/2,z_),(.0255,y1_-.05,z_)],.0042,'wood',K=9); blade(M,'arw',.062,.017,.0042,mat='steel',y=y1_-.058,x=.0255,z=z_,n=12,sec='dia'); [blade(M,'fin',.055,.014,.0007,mat='bone',y=.137,x=.0255+.006*e,z=z_,a=e*2,n=9,sec='rec') for e in(-1,1)]
def sdf(M,k,c,r,tris,mat,seed=1,sq=(1,1,1)):
    from sdfkit import Grid,L as Ln,fbm,noise,ell,smin,cap
    import bpy
    q=lambda p:[p[i]/(r*sq[i]) for i in range(3)]
    if k=='rock':
        rr=np.random.default_rng(int(seed)); nn=[nrm(rr.normal(size=3)) for _ in range(14)]; dd=rr.uniform(.72,.98,14)
        def f(p): p=q(p); d=Ln(*p)-1.05; 
        def f(p):
            p=q(p); d=Ln(*p)-1.05
            for n_,o in zip(nn,dd): d=np.maximum(d,sum(p[i]*n_[i] for i in range(3))-o)
            return (d+.05*fbm([a+seed for a in p],2.4,3))*r
    elif k=='coral':
        rr=np.random.default_rng(int(seed)); tips=[(nrm(rr.normal(size=3))*rr.uniform(.6,1.),rr.uniform(.12,.22)) for _ in range(11)]
        def f(p):
            p=q(p); d=Ln(*p)-.42
            for t,w in tips: d=smin(d,cap(p,(0,0,0),tuple(t),w*1.3,w*.8),.12)
            return (d+.05*noise(p,4))*r
    elif k=='skull':
        def f(p):
            p=q(p); d=ell(p,(0,.12,-.05),(.72,.80,.88)); d=smin(d,ell(p,(0,-.52,.32),(.44,.42,.46)),.2)
            for s in(-1,1): d=np.maximum(d,-ell(p,(s*.30,-.02,.78),(.20,.18,.30)))
            d=np.maximum(d,-ell(p,(0,-.32,.86),(.10,.15,.22))); return (d+.02*noise(p,3))*r
    elif k=='drift':
        def f(p): p=q(p); return (Ln(p[0]+.25*noise([p[1]*0,p[1]*.6+seed,p[1]*0],1.),p[2])-.6-.18*noise([p[0],p[1]*.8+seed,p[2]],1.4)-.1*np.sin(6*np.arctan2(p[0],p[2])+p[1]*2)+np.maximum(np.abs(p[1])-.9,0)*2)*r*.6
    h=r/(22 if k!='rock' else 14); m=1.25; g=Grid([-m*r*sq[i] for i in range(3)],[m*r*sq[i] for i in range(3)],h); g.add(g.part('a',0,['a']),f,g.lo,-g.lo); v,F,_=g.mesh()
    me=bpy.data.meshes.new('q'); me.from_pydata(v.tolist(),[],F.tolist()); o=bpy.data.objects.new('q',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True); d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,tris/len(F)); bpy.ops.object.modifier_apply(modifier='d'); me=o.data; me.calc_loop_triangles(); V=A([p.co[:] for p in me.vertices]); T=A([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(o); 
    f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    if k=='rock': # 割れ肌は面ごとに法線を立てる
        V=V[T.ravel()]; N=np.repeat(nrm(f),3,0); T=np.arange(len(V)).reshape(-1,3)
    else: N=np.zeros_like(V); [np.add.at(N,T[:,i],f) for i in range(3)]; N=nrm(N)
    vol=np.einsum('ij,ij->i',V[T[:,0]],np.cross(V[T[:,1]],V[T[:,2]])).sum()
    if vol<0: N=-N; T=T[:,::-1]
    M.P.append(V+A(c)); M.N.append(N); M.A.append(np.tile([MI[mat]+32,0,0,0],(len(V),1)).astype(float)); M.U.append(np.zeros((len(V),2))); M.I.append(T+M.n); M.n+=len(V)
def posts(M,y0=-.03,y1=.07,x=.05,r=.0048,mat='iron',**_): [tube(M,[(0,float(q),0),(x*.5,float(q)*1.02,0),(x,float(q),0)],r,mat,K=8) for q in(y0,y1)]
def join(M,cap=.045):
    """宙に浮いた部品を無くす。続きの塊ごとに一番近い相手を測り、隙間があれば寄せて食い込ませる。離れすぎた物は設計の誤りとして知らせる"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
    g=np.random.default_rng(1); T=np.concatenate(M.I); P=np.concatenate(M.P); _,w=np.unique(np.round(P*1e4).astype(int),axis=0,return_inverse=True); w=w.ravel(); W=w[T]; E=np.concatenate([W[:,:2],W[:,1:]]); _,lab=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(w.max()+1,)*2),directed=False); vl=lab[w]; tl=lab[W[:,0]]; ids=np.unique(tl); n_=len(ids)
    if n_<2: return []
    S=[]
    for i in ids: t=T[tl==i]; a,b,c=P[t[:,0]],P[t[:,1]],P[t[:,2]]; A_=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2; n=np.clip((A_/6e-6).astype(int)+2,2,2000); k=np.repeat(np.arange(len(t)),n); u=g.random((len(k),2)); f=u.sum(1)>1; u[f]=1-u[f]; S.append(np.concatenate([P[np.unique(t)],a[k]+(b-a)[k]*u[:,:1]+(c-a)[k]*u[:,1:]]))
    D={}
    def dist(i,j):
        if (i,j) in D: return D[i,j]
        lo=np.maximum(S[i].min(0)-S[j].max(0),S[j].min(0)-S[i].max(0)).max()
        if lo>.15: r_=(9.,None)
        else:
            a,b=(i,j) if len(S[i])<len(S[j]) else (j,i); dd,ix=K[b].query(S[a]); k=int(np.argmin(dd)); r_=(float(dd[k]),(S[b][ix[k]]-S[a][k])*(1 if a==i else -1))
        D[i,j]=r_; D[j,i]=(r_[0],None if r_[1] is None else -r_[1]); return r_
    K=[cKDTree(q) for q in S]; bad=set()
    for it in range(60):
        par=list(range(n_))
        def root(i):
            while par[i]!=i: i=par[i]
            return i
        for i in range(n_):
            for j in range(i+1,n_):
                if root(i)!=root(j) and dist(i,j)[0]<=.0015: par[root(i)]=root(j)
        gr={}
        for i in range(n_): gr.setdefault(root(i),[]).append(i)
        if len(gr)<2: return []
        main=max(gr,key=lambda q:sum(len(S[i]) for i in gr[q])); C=[]
        for q,L in gr.items():
            if q==main: continue
            c=min(((*dist(i,j),j) for i in L for j in gr[main]),key=lambda z:z[0]); C.append((c[0],q,c[1]))
        d,q,vec=min(C,key=lambda z:z[0]); L=gr[q]; ext=max(np.ptp(np.concatenate([S[i] for i in L]),axis=0))
        if vec is None or d>(cap if ext>.09 else .13): return [z[0] for z in C]
        dv=vec*(1+.0016/max(d,1e-6)); M._mv(np.isin(vl,ids[L]),dv)
        for i in L: S[i]=S[i]+dv; K[i]=cKDTree(S[i])
        for a,b in list(D):
            if (a in L)!=(b in L): D.pop((a,b))
    return ['60回で終わらず']
def lump(M,k='rock',y=.8,r=.12,x=0.,z=0.,mat='stone',tris=260,seed=1,sx=1.,sy=1.,sz=1.,**_): sdf(M,k,(x,y,z),r,int(tris),mat,int(seed),(sx,sy,sz))
def whip(M,L=2.2,y=.09,x=0.,r=.011,mat='leather',tip='steel',seg=0,**_):
    s=np.linspace(0,1,30); P=np.stack([0*s+x*np.minimum(s*6,1),y+L*s,0*s],1); R=r*(1-.75*s)*(1+(.35*(np.sin(s*PI*2*seg)>0) if seg else 0)); fl=s; sweep(M,P,R,R,R,'ell',mat,K=6,flex=fl)
    if str(tip)!='0': k=len(M.A); blade(M,'fang',.09,.022,.005,mat=tip,x=x,y=y+L-.01,n=8,sec='dia'); [M.A[j].__setitem__((slice(None),2),255) for j in range(k,len(M.A))]
def vert(M,y0=.3,n=9,dy=.12,r=.03,mat='bone',fx=1,**_):
    """背骨・節の連なり"""
    for i in range(int(n)):
        y=y0+dy*i; q=r*(1-.5*i/n); k=len(M.A); lathe(M,[(0,-dy*.44),(q*.45,-dy*.43),(q*.92,-dy*.38),(q,-dy*.30),(q*.74,-dy*.08),(q*.70,dy*.08),(q*.96,dy*.28),(q*.90,dy*.36),(q*.45,dy*.42),(0,dy*.42)],mat,14,(0,y,0),crease=60,sq=.85); [blade(M,'fang',q*(2.1 if g==0 else 1.4),q*.75,q*.13,.3 if g==0 else 0,mat=mat,y=y-dy*.05,x=q*.45*(1 if g==0 else -.3),a=64 if g==0 else 0,ya=0,n=10,sec='dia') for g in(0,)]; tube(M,[(0,y+dy*.40,0),(0,y+dy*.5,0),(0,y+dy*.60,0)],q*.22,'rope',K=8)
        if fx: [M.A[j].__setitem__((slice(None),2),255*min(1,(i+.5)/n)) for j in range(k,len(M.A))]
PARTS=dict(blade=blade,shaft=shaft,grip=grip,guard=guard,pom=pom,axe=axe,ham=ham,spikes=spikes,bands=bands,chain=chain,hook=hookk,anchor=anchorhead,rings=rings,barn=barn,cloth=cloth,studs=studs,plate=plate,bow=bow,xbow=xbow,lump=lump,posts=posts,whip=whip,vert=vert)

def build(sh):
    M=Mesh(); gb=None; sh_=None; bw=None
    an_=next((q for q in sh['parts'] if q['p']=='anchor'),None); hasg=any(q['p']=='grip' for q in sh['parts']); hb=[q for q in sh['parts'] if q['p']=='blade' and hasg and .02<=q.get('y',.09)<=.08]; multi=len(hb)>1
    if len({round(q.get('z',0),3) for q in hb})>1:   # 指の前に渡す板。爪の根を差し、鋲で留める
        zm=max(abs(q.get('z',0)) for q in hb); q0=max(hb,key=lambda q:q.get('w',.03)); m_=q0.get('m','iron'); pm='gold' if m_=='gold' else 'brass' if m_ in('brass','bone','coral') else 'iron'; tm=max(q.get('t',.0062) for q in hb); yb=max(q.get('y',.05) for q in hb)
        boxy(M,(0,yb+.006,0),(max(.0105,min(.017,q0.get('w',.03)*.34)),.0105,zm+tm+.0055),pm,.24); [lathe(M,[(0,.0032),(.0026,.0026),(.0038,0)],'steel' if pm=='iron' else 'iron',8,(max(.0105,min(.017,q0.get('w',.03)*.34)),yb+.006,q.get('z',0)),ax='x',crease=70) for q in hb]
    for p in sh['parts']:
        k=len(M.A); d=dict(p); n=d.pop('p'); m=d.pop('m',None); f=d.pop('f',None)
        if m: d['mat']=m
        if n=='grip': gb=.085-d.get('l',.16)
        if n=='pom' and 'y' not in d: d['y']=(gb if gb is not None else min(q[:,1].min() for q in M.P))+.002
        if n=='shaft':
            sh_=d
            if an_: d['y1']=an_['y']-.01
            sp=[q for q in sh['parts'] if q['p']=='blade' and abs(q.get('a',0))<20 and abs(q.get('y',.9)-d['y1'])<.16 and abs(q.get('x',0))<.012]
            if sp and sp[0].get('m')!='wood': d['y1']=min(q.get('y',.9) for q in sp)+.002
        if sh_ and sh_.get('bend') and n!='shaft' and 'y' in d: f_=lambda q:sh_['bend']*math.sin(PI*(q-sh_['y0'])/(sh_['y1']-sh_['y0'])); d['x']=d.get('x',0)+f_(d['y'])-f_(0)
        if n=='blade' and sh_ and 40<abs(d.get('a',0))<140:   # 柄に対して横を向く刃は、目釘の受け金に差す
            sg=1 if d['a']>0 else -1; R=sh_.get('r',.016); hm='brass' if d.get('mat') in('gold','brass') else 'iron' if d.get('mat')!='bone' else 'bone'; q=d.get('w',.05)*.5; yc=d.get('y',.9); xc=d.get('x',0); lathe(M,[(R*.9,-q-.016),(R*1.32,-q-.013),(R*1.32,q+.013),(R*.9,q+.016)],hm,16,(xc if sh_.get('bend') else 0,yc,0),crease=30); boxy(M,(xc+sg*(R+.016),yc,0),(.022,q*.92,max(.011,d.get('t',.0062)*1.35)),hm,.25); [lathe(M,[(0,.004),(.0034,.0032),(.0048,0)],'steel',8,(xc+sg*(R+.018),yc+e*q*.45,max(.011,d.get('t',.0062)*1.35)),ax='z',crease=70) for e in(-1,1)]; d['x']=xc+sg*(R+.022)
        if n=='bow': bw=bw or d
        ang=abs(d.get('a',0)); t_=d.get('t',.0062); w_=d.get('w',.055); bm=d.get('mat','steel'); hm='gold' if bm=='gold' else 'brass' if bm in('brass','bone','coral','glass') else 'iron'
        if n=='blade' and gb is None and any(q['p']=='grip' for q in sh['parts']): pass
        if n=='blade' and hasg and ang<20 and not multi and .06<=d.get('y',.09)<=.11 and w_<.085: e0=float(np.interp(.012,np.linspace(0,1,50),OUTL[d.get('out','str')][0](np.linspace(0,1,50))+OUTL[d.get('out','str')][1](np.linspace(0,1,50))))*.25*w_+.0012; boxy(M,(d.get('x',0),.0935,d.get('z',0)),(max(e0,.009),.0125,t_*1.0+.0022),hm if bm not in('steel','iron') else 'brass',.22)
        if n=='blade' and sh_ and ang<20 and abs(d.get('y',.9)-sh_['y1'])<.16 and abs(d.get('x',0))<.012 and abs(d.get('z',0))<.012:
            R=sh_.get('r',.016)*(1-sh_.get('tp',0)); y_=d.get('y',.9)
            if bm=='wood': lathe(M,[(R*.98,-.02),(R*.96,.0),(R*.80,.05),(R*.52,.11),(R*.20,.17),(0,.19)],'wood',14,(0,sh_['y1'],0),crease=80)
            else: tz=max(t_*1.5,R*.42); lathe(M,[(R*.96,-.105),(R*1.24,-.103),(R*1.26,-.090),(R*1.14,-.084),(R*1.10,-.03),(R*.98,.004),(tz,.040),(tz*.45,.060),(0,.066)],hm if bm!='steel' else 'steel',16,(0,y_,0),crease=34); [lathe(M,[(0,.0040),(.0030,.0034),(.0044,0)],'brass' if hm=='iron' else 'iron',8,(0,y_-.062,sg*R*1.10),ax='z',crease=70) if sg>0 else lathe(M,[(0,-.0040),(.0030,-.0034),(.0044,0)],'brass' if hm=='iron' else 'iron',8,(0,y_-.062,sg*R*1.10),ax='z',crease=70) for sg in(-1,1)]
        if n=='hook' and sh_ and abs(d.get('y',.9))>.15: bands(M,y=d['y']+d.get('th',.018)*.2,r=sh_.get('r',.016)*1.10,h=d.get('th',.018)*1.5,mat='iron')
        if n=='chain' and sh_ and abs(d.get('y0',.4)-sh_['y1'])<.02: R=sh_.get('r',.016); lathe(M,[(R*.96,-.055),(R*1.18,-.053),(R*1.20,-.042),(R*1.10,-.038),(R*1.10,-.010),(R*.85,-.001),(R*.40,.003),(0,.003)],hm if sh_.get('mat') not in('gold',) else 'gold',16,(0,sh_['y1'],0),crease=34)
        if bw and n!='bow':
            lx=lambda q:.012-bw['b']*(abs(q)/bw['L'])**1.7+bw.get('re',0)*max(abs(q)/bw['L']-.72,0)**1.3*2.2
            if n=='studs': d['xf']=lx
            elif abs(d.get('y',0))>.12 and n!='blade': d['x']=lx(d['y'])
        if n=='lump' or n=='sdf': d['tris']=int(d.get('tris',240)*2.2)
        PARTS[n](M,**d)
        if f is not None:
            for j in range(k,len(M.A)): M.A[j][:,2]=np.clip((M.P[j][:,1]-f)/max(1e-6,sh.get('ft',2)-f),0,1)*255   # f より先が鎖のようにしなる
    b=join(M)
    if b: print('  離れすぎた部品',[round(q,3) for q in b],flush=True)
    return M.done()
def ao(P,N,I,h=.055,k=26):
    """くぼみ（汚れ・錆が残る所）と、角の出っ張り（手や鞘で擦れる所）を同時に測る"""
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    t=BVHTree.FromPolygons(P.tolist(),I.tolist()); r=np.random.default_rng(3); D=nrm(r.normal(size=(k,3))); o=np.ones(len(P)); w8=np.zeros(len(P)); key={}
    for i in range(len(P)):
        ck=(round(P[i,0]*4e3),round(P[i,1]*4e3),round(P[i,2]*4e3),round(N[i,0]*6),round(N[i,1]*6),round(N[i,2]*6))
        if ck in key: j=key[ck]; o[i]=o[j]; w8[i]=w8[j]; continue
        key[ck]=i; n=N[i]; q=Vector(P[i]+n*.0012); c=w=0.; q2=Vector(P[i]-n*.0010); e2=0
        for m,d in enumerate(D):
            e=d@n; e_,d_=(e,d) if e>0 else (-e,-d)
            if e_<.08: continue
            w+=e_; hit=t.ray_cast(q,Vector(d_),h)
            if hit[0] is not None: c+=e_*(1-hit[3]/h)
            if m%2: 
                hit=t.ray_cast(q2,Vector(-d_),.007)
                if hit[0] is not None: e2+=2*e_*(1-hit[3]/.007)
        o[i]=1-c/max(w,1e-6); w8[i]=e2/max(w,1e-6)
    return np.clip(o,0,1),np.clip(w8*1.5,0,1)
def pack(ws,cls,only=None):
    blob=b''; idx={}; CA=os.environ.get('CHOSO_CACHE','/tmp/choso_arms'); os.makedirs(CA,exist_ok=True); import hashlib
    src=hashlib.md5(open(os.path.abspath(__file__),'rb').read()).hexdigest()
    for w in ws:
        if only and w['id'] not in only: continue
        fn=f"{CA}/{w['id']}_{hashlib.md5((src+json.dumps(w['shape'],sort_keys=True)).encode()).hexdigest()[:12]}.npz"
        if os.path.exists(fn): z=np.load(fn); P,nao,At,U,I=[z[k] for k in 'PNAUI']
        else:
            P,N,At,U,I=build(w['shape']); occ,wear=ao(P,N,I); At[:,3]=wear*255*np.where((At[:,0]>=32)&(At[:,0]<48),.3,1)
            nao=np.concatenate([np.round(N*127),np.round(occ[:,None]*127)],1).astype(np.int8); At=np.clip(np.round(At),0,255).astype(np.uint8); key=np.concatenate([np.round(P*2e4),nao,At,np.round(U*4e3)],1); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); I=inv.ravel()[I]; I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])]; P,nao,At,U=P[first].astype('<f4'),nao[first],At[first],U[first].astype('<f4'); np.savez(fn,P=P,N=nao,A=At,U=U,I=I.astype(np.int32))
        n=len(P); assert n<65536
        b=P.tobytes()+U.tobytes()+nao.tobytes()+At.tobytes()+I.astype('<u2').tobytes(); b+=b'\0'*(-len(b)%4); r=w['shape']
        idx[w['id']]=dict(v=n,i=int(I.size),o=len(blob),len=round(float(r.get('len') or P[:,1].max()),3),lo=[round(float(x),3) for x in P.min(0)],hi=[round(float(x),3) for x in P.max(0)],mats=sorted({int(x)&15 for x in At[:,0]})); blob+=b
    open(f'{OUT}/{cls}.bin','wb').write(blob); json.dump(idx,open(f'{OUT}/{cls}.json','w'),separators=(',',':')); t=[e['i']//3 for e in idx.values()]; print(f'{cls}: {len(idx)}本 三角 {min(t)}〜{max(t)} 平均{sum(t)//len(t)} {len(blob)//1024}KB',flush=True)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); W=json.load(open(SRC+'/weapons.json'))['items']; cl=[a for a in sys.argv[1:] if a[0]!='-'] or list(dict.fromkeys(w['class'] for w in W))
    for c in cl:
        try: pack([w for w in W if w['class']==c and w.get('shape')],c)
        except Exception as e: import traceback; print(c,'失敗',e); traceback.print_exc()
