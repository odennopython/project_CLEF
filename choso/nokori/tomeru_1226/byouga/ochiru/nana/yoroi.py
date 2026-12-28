# 防具の形（docs/67）：主人公の体の表面から、少し浮かせた板を起こす。一揃いで一つ。部位には分けない
#  形式：n点 pos f32x3, uv f32x2（u=横 m, v=段の番号+段の中）, nao i8x4, am u8x4（材,擦れ,段の下端,_）, 骨 u8x4, 重み u8x4, 索引 u16
import json,sys,numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,map_coordinates
S='/tmp/claude-0/s/678062605581/scratchpad/omoi/'; OUT=S+'nana/yo/'; PI=np.pi
J=json.load(open(S+'hm/assets/chars/player.json')); b=open(S+'hm/assets/chars/player.bin','rb').read(); N=J['verts']; q=np.frombuffer(b,np.uint16,N*4).reshape(-1,4)[:,:3]; BP=np.array(J['lo'])+q/65535*np.array(J['sz']); o=N*8+N*4; BN=np.frombuffer(b,np.int8,N*4,o).reshape(-1,4)[:,:3]/127.; o+=N*4; SI=np.frombuffer(b,np.uint8,N*4,o).reshape(-1,4); o+=N*4; SW=np.frombuffer(b,np.uint8,N*4,o).reshape(-1,4); o+=N*4; BI=np.frombuffer(b,np.uint16,J['index'],o).reshape(-1,3)
B={k:i for i,k in enumerate(J['bones'])}; JT={k:np.array(v) for k,v in J['joints'].items()}
LO=np.array([-.80,-.05,-.40]); H=.0125; NN=np.array([129,165,65])
def field():
    f=S+'nana/yo/field.npy'
    try: return np.load(f)
    except Exception: pass
    g=np.stack(np.meshgrid(*[LO[i]+np.arange(NN[i])*H for i in range(3)],indexing='ij'),-1).reshape(-1,3); d,i=cKDTree(BP).query(g,k=6,workers=4); s=0
    for k in range(6): s=s+np.sign(np.einsum('ij,ij->i',g-BP[i[:,k]],BN[i[:,k]]))/(d[:,k]+.004)
    D=(d[:,0]*np.sign(s)).reshape(NN); D=gaussian_filter(D,1.3).astype(np.float32); np.save(f,D); return D
import os; os.makedirs(OUT,exist_ok=True); FD=field(); dist=lambda p:map_coordinates(FD,((np.asarray(p)-LO)/H).T,order=1,mode='nearest')
def soto(c,d,off,rmax,r0=.02,step=.004): # 芯 c から d の向きへ、表面を抜けて off 離れた所まで
    r=np.full(len(c),r0); done=np.zeros(len(c),bool); k=0
    while not done.all() and k<140: v=dist(c+d*r[:,None]); done|=(v>off)|(r>=rmax); r=np.where(done,r,r+step); k+=1
    return np.minimum(r,rmax)
def uchi(c,d,off,rmax,r0=.05,step=.004): # 外から芯へ。いちばん外の布の上に載せる
    r=np.broadcast_to(np.asarray(rmax,float),(len(c),)).copy(); done=np.zeros(len(c),bool); k=0
    while not done.all() and k<90: v=dist(c+d*r[:,None]); done|=(v<off)|(r<=r0); r=np.where(done,r,r-step); k+=1
    return r
nz=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True))
def hsh(*a): x=np.sin(sum(np.asarray(v)*k for v,k in zip(a,(127.1,311.7,74.7,19.19))))*43758.5453; return x-np.floor(x)
def smooth(R,n=2,wrap=False): # 段ごとの半径の、細かいがたつきを均す
    for _ in range(n):
        A=np.pad(R,((1,1),(0,0)),'edge') ; A=np.concatenate([A[:,-1:],A,A[:,:1]],1) if wrap else np.pad(A,((0,0),(1,1)),'edge'); R=(A[1:-1,1:-1]*2+A[:-2,1:-1]+A[2:,1:-1]+A[1:-1,:-2]+A[1:-1,2:])/6
    return R
class Me:
    def __init__(s): s.P=[];s.U=[];s.A=[];s.W=[];s.I=[];s.n=0;s.parts={};s.ao=[]
    def add(s,P,U,am,W,I,ao=None):
        P=np.asarray(P,float).reshape(-1,3); n=len(P); s.P.append(P); s.U.append(np.asarray(U,float).reshape(-1,2)); s.A.append(np.broadcast_to(np.asarray(am,float),(n,4)).copy()); s.W.append(np.broadcast_to(W(P) if callable(W) else W,(n,21)).copy()); s.I.append(np.asarray(I).reshape(-1,3)+s.n); s.ao.append(np.ones(n) if ao is None else np.broadcast_to(ao,(n,)).copy()); s.n+=n
    def grid(s,P,U,am,W,ao=None,flip=False,wrap=False): # P [行,列,3]
        r,c=P.shape[:2]; a=np.arange(r*c).reshape(r,c); b_=np.roll(a,-1,1) if wrap else None; A=a if wrap else a[:,:-1]; Bq=b_ if wrap else a[:,1:]; q0,q1,q2,q3=A[:-1].ravel(),Bq[:-1].ravel(),Bq[1:].ravel(),A[1:].ravel(); I=np.concatenate([np.stack([q0,q3,q1],1),np.stack([q1,q3,q2],1)]); s.add(P,U,am,W,I[:,::-1] if flip else I,None if ao is None else np.broadcast_to(ao,(r,c)).ravel())
    def tube(s,L,r,mat,W,k=6,uv=1,closed=False,flat=1.,up=None): # 線に沿う管。r は数か列
        L=np.asarray(L,float); n=len(L); r=np.broadcast_to(r,(n,)); T=nz(np.gradient(L,axis=0) if not closed else np.roll(L,-1,0)-np.roll(L,1,0)); R0=np.array(up if up is not None else [0.02,.03,1.]); X=nz(np.cross(T,R0)); Y=nz(np.cross(X,T)); a=np.arange(k)/k*2*PI; P=L[:,None]+(X[:,None]*np.cos(a)[None,:,None]*flat+Y[:,None]*np.sin(a)[None,:,None])*r[:,None,None]
        ln=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]); U=np.stack([np.broadcast_to(a/(2*PI)*.03,(n,k)),np.broadcast_to(ln[:,None],(n,k))],-1); 
        if closed: P=np.concatenate([P,P[:1]]); U=np.concatenate([U,U[:1]+[0,ln[-1]+.01]])
        s.grid(P,U,[mat,90,0,0],W if callable(W) else W,wrap=True,flip=True)
    def out(s,name,parts=None):
        P=np.concatenate(s.P); I=np.concatenate(s.I); U=np.concatenate(s.U); A=np.concatenate(s.A); W=np.concatenate(s.W); ao=np.concatenate(s.ao); fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); nn=np.zeros_like(P)
        for k in range(3): np.add.at(nn,I[:,k],fn)
        nn=nz(nn); n=len(P); ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w=w/w.sum(1,keepdims=True); wb=np.round(w*255).astype(int); wb[:,0]+=255-wb.sum(1); assert n<65536
        # 体のくぼみの陰
        d=dist(P+nn*.05)/.05; ao=np.clip(ao*(.45+.55*np.clip(d*.9+.15,0,1)),0,1)
        buf=P.astype(np.float32).tobytes()+U.astype(np.float32).tobytes()+np.concatenate([np.round(nn*127),np.round(ao*127)[:,None]],1).astype(np.int8).tobytes()+np.round(A).clip(0,255).astype(np.uint8).tobytes()+ix.astype(np.uint8).tobytes()+wb.astype(np.uint8).tobytes()+I.astype(np.uint16).tobytes(); open(OUT+name+'.bin','wb').write(buf); json.dump({'v':n,'i':int(I.size),'parts':s.parts},open(OUT+name+'.json','w')); print(name,'点',n,'三角',len(I),len(buf)//1024,'KB'); return P,nn,I,A,ao
def bone(**k):
    w=np.zeros(21)
    for a,v in k.items(): w[B[a]]=v
    return w
# ---- 板：径の式から、段々の板を起こす ----
def ita(m,pos,rows,cols,mat,W,step=.007,per=2,trim=None,top=True,gap=0,thick=.010,uw=1.,wrap=False,am3=0,trimr=.0045,lift=None):
    """pos(u[0..1],v[0..1],off)->点。段ごとに、下端が外へ出て次の段へ被さる"""
    u=np.linspace(0,1,cols+(0 if wrap else 1),endpoint=not wrap)
    for r in range(rows):
        t=np.linspace(0,1,per+1); v=(r+t*(1-gap)-(0 if r==0 else .10)*(1-t))/rows; V,UU=np.meshgrid(v,u,indexing='ij'); of=step*(t[:,None]**.8); P=pos(UU,V,of); ln=np.concatenate([np.zeros((len(v),1)),np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=2),1)],1); U=np.stack([ln-ln[:,-1:]*.5,r+np.broadcast_to(t[:,None]*.98+.01,ln.shape)],-1); ao=np.clip(.45+t*1.1,0,1)[:,None] if r else np.ones((len(t),1)); wear=60+120*t[:,None]**3
        am=np.stack([np.full(ln.shape,mat),np.broadcast_to(wear,ln.shape),np.broadcast_to(t[:,None]*255,ln.shape),np.full(ln.shape,am3)],-1).reshape(-1,4); s_=m.n; m.grid(P,U,am,W,ao,wrap=wrap)
        # 下端の厚み（内へ折る）
        E0=pos(UU[-1:],V[-1:],np.array([[step]]))[0]; E1=pos(UU[-1:],V[-1:],np.array([[step-thick]]))[0]; E2=pos(UU[-1:],V[-1:]-.012,np.array([[step-thick]]))[0]; m.grid(np.stack([E0,E1,E2]),np.stack([np.stack([ln[-1],np.full(ln.shape[1],r+.99)],-1)]*3),[mat if mat!=0 else 1,150,255,am3],W,np.array([.95,.5,.25])[:,None],wrap=wrap)
    if not wrap:
        for e in (0,1): # 左右の縁の厚み
            v=np.linspace(0,1,rows*2+1); a=pos(np.full((len(v),1),e),v[:,None],np.full((len(v),1),step*.6)); c=pos(np.full((len(v),1),e),v[:,None],np.full((len(v),1),step*.6-thick)); L=np.concatenate([a,c],1); m.grid(L if e else L[:,::-1],np.stack([np.tile([0,.01],(len(v),1)),np.tile(v[:,None]*rows,(1,2))],-1),[1 if mat==0 else mat,140,200,am3],W,np.array([[.9,.5]]),flip=False)
    if trim is not None: # 覆輪：縁の細い筋
        n=max(8,cols); L=[pos(np.linspace(0,1,n)[:,None],np.ones((n,1)),np.full((n,1),step))[:,0]]
        if top: L.append(pos(np.linspace(1,0,n)[:,None],np.zeros((n,1)),np.full((n,1),.002))[:,0])
        for l in L: m.tube(l,trimr,trim,W,k=5,closed=wrap)
def dou(m,mat=0,rows=6,cols=40,off=.022,y0=.985,yt=1.45,ys=1.335,trim=2,step=.007,bulge=0.,open_=0):
    # 胴：前後の襟もとは高く、脇は低い
    def pos(U,V,of):
        a=(U-.5)*2*PI; f=np.abs(np.cos(a)); top=ys+(yt-ys)*np.clip((f-.35)/.5,0,1)**1.2-.05*np.exp(-((a/.42)**2)); y=np.minimum(yt+(y0-yt)*V,top); c=np.stack([0*y,y,-.012+0*y],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); s=y.shape; rm=.225+.03*np.abs(np.cos(a)); r=uchi(c.reshape(-1,3),d.reshape(-1,3),off,rm.reshape(-1),.05).reshape(s); r=smooth(r,3,True) if min(s)>2 else r; r=r+bulge*np.exp(-((y-1.16)/.10)**2)*np.clip(np.cos(a),0,1); return c+d*(r+of)[...,None]
    def W(P): y=P[:,1]; k=np.clip((y-1.10)/.18,0,1)[:,None]; h=np.clip((1.06-y)/.10,0,1)[:,None]*.6; return bone(chest=1)*k*(1-h)+bone(spine=1)*(1-k)*(1-h)+bone(hips=1)*h
    ita(m,pos,rows,cols,mat,W,step=step,trim=trim,wrap=True,per=max(2,int(np.ceil((yt-y0)/rows/.036)))); return pos
def obi(m,y=1.0,r=.013,mat=3,off=.026,n=30,z=0,twist=1): # 帯・縄
    a=np.arange(n)/n*2*PI; d=np.stack([np.sin(a),0*a,np.cos(a)],-1); c=np.tile([0,y,-.012],(n,1)); q=uchi(c,d,off,.28,.05); q=smooth(q[None],3,True)[0]; m.tube(c+d*q[:,None]+[0,z,0],r,mat,bone(spine=.5,hips=.5),k=7,closed=True)
def sode(m,side,mat=0,rows=5,cols=8,w=1.05,l=.23,off=.022,up=.045,flare=.035,trim=2,step=.007,lift=0): # 肩の板
    s=1 if side=='L' else -1; A=JT['arm'+side]; F=JT['fore'+side]; ax=nz(F-A); ou=nz(np.array([-ax[1]*s*s,abs(ax[0]),0])*[s,1,1]); ou=nz(np.array([s*abs(ax[1]),abs(ax[0]),0])); fw=np.array([0,0,1.])
    def pos(U,V,of):
        a=(U-.5)*2*w*s; t=-up+l*V; c=A+ax*t[...,None]; d=ou*np.cos(a)[...,None]+fw*np.sin(a)[...,None]; sh=t.shape; r=uchi(c.reshape(-1,3),d.reshape(-1,3),off,.125,.03).reshape(sh); r=smooth(r,4) if min(sh)>2 else r; r=np.maximum(r,.086)+flare*V*V+lift; return c+d*(r+of)[...,None]
    ita(m,pos,rows,cols,mat,bone(**{'arm'+side:.62,'clav'+side:.38}),step=step,trim=trim)
def kusazuri(m,plates=7,mat=0,rows=4,l=.27,y=.985,flare=.055,off=.030,trim=2,gapf=.10,cols=5,skip=(),step=.006): # 草摺
    for i in range(plates):
        if i in skip: continue
        a0=(i+.5)/plates*2*PI-PI; da=PI/plates*(1-gapf)
        def pos(U,V,of):
            a=a0+(U-.5)*2*da; yy=y-l*V*(1-.10*np.abs(np.sin(a0))); c=np.stack([0*yy,yy,-.012+0*yy],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); sh=yy.shape; c1=c.copy(); c1[...,1]=np.maximum(yy,.90); r=uchi(c1.reshape(-1,3),d.reshape(-1,3),off,.29,.05).reshape(sh); r=smooth(r,3) if min(sh)>2 else r; return c+d*(r+flare*V**1.2+of)[...,None]
        x=np.sin(a0); L=np.clip(.5+x*1.4,0,1); 
        W=lambda P,L=L:(lambda k:bone(hips=1)*(1-k)+(bone(thighL=1)*L+bone(thighR=1)*(1-L))*k)((np.clip((y-P[:,1])/l,0,1)*.62)[:,None])
        ita(m,pos,rows,cols,mat,W,step=step,trim=trim,top=False)
def tsutsu(m,a,b_,wt,t0,t1,fr,half,off,mat,rows,cols,trim,rmax,step=.004,r0=.012,flare=0.,wrap=False,wf=None): # 腕・脛の筒
    A,Bq=JT[a],JT[b_]; ax=nz(Bq-A); L=np.linalg.norm(Bq-A); fr=nz(np.array(fr)-ax*np.dot(fr,ax)); sd=np.cross(ax,fr)
    def pos(U,V,of):
        an=(U-.5)*2*half; t=(t0+(t1-t0)*V)*L; c=A+ax*t[...,None]; d=fr*np.cos(an)[...,None]+sd*np.sin(an)[...,None]; sh=t.shape; r=soto(c.reshape(-1,3),d.reshape(-1,3),off,rmax,r0,.003).reshape(sh); r=smooth(r,3,wrap) if min(sh)>2 else r; return c+d*(r+flare*(1-V)**2+of)[...,None]
    ita(m,pos,rows,cols,mat,wf or bone(**{wt:1}),step=step,trim=trim,wrap=wrap)
def kote(m,side,mat=1,rows=1,off=.010,half=2.2,trim=2): s=1 if side=='L' else -1; tsutsu(m,'fore'+side,'hand'+side,'fore'+side,.10,.92,[s*.8,.6,0],half,off,mat,rows,9,trim,.078,flare=.008)
def suneate(m,side,mat=1,rows=1,off=.012,half=1.75,trim=2,knee=1):
    tsutsu(m,'shin'+side,'foot'+side,'shin'+side,.03,.90,[0,0,1],half,off,mat,rows,9,trim,.105,flare=.010)
    if knee: # 膝の皿
        K=JT['shin'+side]; c=K+[0,.01,0]
        def pos(U,V,of): a=(U-.5)*2*.95; e=(.5-V)*2*.75; d=np.stack([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)],-1); sh=a.shape; r=soto(np.tile(c,(a.size,1)),d.reshape(-1,3),off+.008,.115,.03).reshape(sh); r=smooth(r,4) if min(sh)>2 else r; return c+d*(r+of-.02*(np.abs(U-.5)*2)**4)[...,None]
        ita(m,pos,1,7,mat,bone(**{'shin'+side:.5,'thigh'+side:.5}),step=.003,per=5,trim=trim)
HC=np.array([0,1.715,.012]); HEAD=bone(head=1)
def hachi(m,mat=1,ribs=0,off=.014,brow=.17,trim=2,peak=0.,low=.04): # 兜の鉢
    n=30; k=9; a=np.arange(n)/n*2*PI; t=np.linspace(0,1,k); A,Tq=np.meshgrid(a,t); el=PI/2-(PI/2-(low+(brow-low)*np.clip(np.cos(A),0,1)**2)*2.6)*Tq; d=np.stack([np.sin(A)*np.cos(el),np.sin(el),np.cos(A)*np.cos(el)],-1); r=soto(np.tile(HC,(A.size,1)),d.reshape(-1,3),off,.17,.05).reshape(A.shape); r=smooth(r,4,True); r[0]=r[0].mean(); r=np.maximum(r,.118); r+=ribs and .004*(np.cos(A*15)**8)*np.sin(Tq*PI)**.5; r+=peak*(1-Tq)**2.2; P=HC+d*r[...,None]; U=np.stack([A*.13,Tq*.98+.01],-1); m.grid(P,U,np.stack([np.full(A.shape,mat),60+120*Tq**4,Tq*200,np.full(A.shape,2 if ribs else 0)],-1).reshape(-1,4),HEAD,wrap=True); e=HC+d[-1]*(r[-1]-.012)[:,None]; m.grid(np.stack([P[-1],e]),np.stack([U[-1],U[-1]]),[mat,120,255,0],HEAD,np.array([[.9],[.4]]),wrap=True)
    if trim is not None: m.tube(P[-1],.005,trim,HEAD,k=5,closed=True)
    return P[-1],a
def shikoro(m,mat=0,rows=4,l=.115,fl=.085,half=2.15,cols=22,trim=2,off=.02,y0=.05,step=.006): # しころ：首の後ろの段
    def pos(U,V,of): a=PI+(U-.5)*2*half; e=0*a+.10; d=np.stack([np.sin(a),0*a,np.cos(a)],-1); c=np.stack([0*a,1.735-y0*0-l*V,.012+0*a],-1); sh=a.shape; r=soto(np.tile(HC+[0,.02,0],(a.size,1)),d.reshape(-1,3),off,.17,.05).reshape(sh); r=np.maximum(r,.125); return c+d*(r+fl*V**.9+of)[...,None]
    ita(m,pos,rows,cols,mat,lambda P:bone(head=.85,neck=.15),step=step,trim=trim)
def men(m,mat=7,off=.021,lo=1.592,hi=1.690,half=1.15,trim=None,ch=1): # 面頬
    def pos(U,V,of): a=(U-.5)*2*half; y=hi+.012*np.cos(a*1.3)+(lo-hi-.012*np.cos(a*1.3))*V; c=np.stack([0*y,y,.02+0*y],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); sh=a.shape; r=uchi(c.reshape(-1,3),d.reshape(-1,3),off,.19,.05,.002).reshape(sh); r=smooth(r,2) if min(sh)>2 else r; r=r+ch*.012*np.exp(-((a/.16)**2))*np.exp(-((V-.10)/.16)**2)+ch*.010*np.exp(-((a/.4)**2))*np.clip((V-.62)/.3,0,1); return c+d*(r+of)[...,None]
    ita(m,pos,1,16,mat,HEAD,step=.002,per=8,trim=trim,thick=.006)
def kasa(m,R=.31,h=.135,y=1.90,mat=6,tilt=.10,trim=3,cols=34): # 笠
    n=cols; t=np.linspace(0,1,8); a=np.arange(n)/n*2*PI; A,T_=np.meshgrid(a,t)
    def sh(T_,A,dn=0): r=R*T_+.002; yy=y-h*T_**.86+.012*np.sin(T_*PI)-dn+.004*np.sin(A*3+1)*T_; z=np.cos(A)*r; return np.stack([np.sin(A)*r,yy-z*tilt,z+.012],-1)
    P=sh(T_,A); U=np.stack([A*.16,T_*.32],-1); m.grid(P,U,np.stack([np.full(A.shape,mat),80+100*T_**6,T_*255,np.zeros(A.shape)],-1).reshape(-1,4),HEAD,wrap=True); m.grid(sh(T_,A,.010),U,[mat,40,0,1],HEAD,.30+.25*T_,wrap=True,flip=True); m.tube(sh(np.ones((1,n)),a[None],.005)[0],.0065,trim,HEAD,k=5,closed=True)
    for s in (-1,1): m.tube([[s*.115,1.80,.03],[s*.105,1.72,.055],[s*.070,1.635,.10],[0,1.60,.118]],.004,3,HEAD,k=5)
def maedate(m,poly,c,mat=2,th=.008,rx=-.15,sc=1.,W=None,ry=0.,am3=0): # 板の飾り。多角形（帯として：左右の縁の列）
    L,R=[np.array(x,float)*sc for x in poly]; n=len(L); f=lambda q,z:np.stack([q[:,0],q[:,1],np.full(n,z)],-1); a=np.stack([f(L,th/2),f((L+R)/2,th*1.1),f(R,th/2)],1); b2=np.stack([f(R,-th/2),f(L,-th/2)],1); Rm=np.array([[1,0,0],[0,np.cos(rx),-np.sin(rx)],[0,np.sin(rx),np.cos(rx)]]); Ry=np.array([[np.cos(ry),0,np.sin(ry)],[0,1,0],[-np.sin(ry),0,np.cos(ry)]]); G=lambda P:P@Rm.T@Ry.T+c; U=lambda P:np.stack([P[...,0],P[...,1]*0+.5],-1)
    for P in (a,b2,np.stack([a[:,2],b2[:,0]],1),np.stack([b2[:,1],a[:,0]],1)): m.grid(G(P),U(P),[mat,170,200,am3],W if W is not None else HEAD,flip=True)
def tsuno(m,side,L,r0,mat=2,W=None,k=7): s=1 if side=='L' else -1; L=np.array(L,float)*[s,1,1]; t=np.linspace(0,1,len(L)); m.tube(L,r0*(1-t)**.8+.0015,mat,W if W is not None else HEAD,k=k)
def kegawa(m,y=1.455,R=.045,mat=5,n=34,rows=7,half=PI,drop=.11): # 襟巻きの毛皮
    a=np.linspace(0,1,n,endpoint=False)*2*PI-PI; t=np.linspace(0,1,rows); T_,A=np.meshgrid(t,a,indexing='ij'); d=np.stack([np.sin(A),0*A,np.cos(A)],-1); c=np.stack([0*A,y+.065-(drop+.05*np.cos(A)**2)*T_,-.012+0*A],-1); base=.075+(.150+.075*np.abs(np.sin(A))**1.5-.075)*np.clip(T_*1.5,0,1)**.8; r=uchi(c.reshape(-1,3),d.reshape(-1,3),.006,(base+.05).reshape(-1),.04).reshape(A.shape); r=smooth(r,2,True)+R*np.sin(np.clip(T_,.02,.98)*PI)**.6+.006*(hsh(np.floor(A*9),T_*7)-.5)*np.sin(T_*PI); P=c+d*r[...,None]; P[...,1]-=.018*hsh(np.floor(A*11),3.)*T_; W=lambda P:(lambda k:bone(chest=1)*(1-k)+(bone(clavL=1)*(P[:,:1]>0)+bone(clavR=1)*(P[:,:1]<=0))*k)(np.clip((np.abs(P[:,:1])-.07)/.10,0,1)*.75); m.grid(P,np.stack([A*.17,T_*.16],-1),np.stack([np.full(A.shape,mat),90+0*A,T_*255,0*A],-1).reshape(-1,4),W,.55+.45*np.sin(T_*PI),wrap=True)
def nuno(m,side,mat=4,l=.40,w=.10,a0=0.,y=.98,off=.034,rows=6,flare=.05): # 垂れ布
    def pos(U,V,of): a=a0+(U-.5)*w/.17; yy=y-l*V; c=np.stack([0*yy,yy,-.012+0*yy],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); c1=c.copy(); c1[...,1]=np.maximum(yy,.90); sh=yy.shape; r=soto(c1.reshape(-1,3),d.reshape(-1,3),off,.22,.05).reshape(sh); return c+d*(r+flare*V+.008*np.sin(V*9+U*5)*V+of)[...,None]
    L=np.clip(.5+np.sin(a0)*1.4,0,1); W=lambda P:(lambda k:bone(hips=1)*(1-k)+(bone(thighL=1)*L+bone(thighR=1)*(1-L))*k)((np.clip((y-P[:,1])/l,0,1)*.6)[:,None]); ita(m,pos,1,6,mat,W,step=.0,per=rows,trim=None,thick=.004)
def saya(m): # 鞘（左の腰）。四人だけが使う
    s0=sum(len(i) for i in m.I); t=np.linspace(0,1,16); L=np.stack([.215+.02*t,1.03-.42*t+.06*t*t,.19-.70*t],-1); m.tube(L,.0175,9,bone(hips=1),k=8,flat=.62,up=[1,0,0]); 
    for u in (0,.12,.97): i=int(u*15); m.tube(L[i:i+2],.0205,2,bone(hips=1),k=8,flat=.66,up=[1,0,0])
    m.parts['saya']=[s0*3,(sum(len(i) for i in m.I)-s0)*3]
def hone(m,ys=(1.40,1.33,1.26,1.19,1.12),off=.020,r=.0105,mat=11,half=2.5): # 肋骨
    for i,y in enumerate(ys):
        a=np.linspace(-half,half,21); yy=y-.045*np.cos(a)*.6-.02*np.abs(a)**1.5*.3; c=np.stack([0*a,yy,-.012+0*a],-1); d=np.stack([np.sin(a),0*a,np.cos(a)],-1); q=smooth(uchi(c,d,off,.27,.05)[None],3)[0]; P=c+d*q[:,None]; h=10
        for A in (P[:h],P[h+1:][::-1]): m.tube(A,np.linspace(r*.9,r*1.5,len(A))*np.r_[.4,np.ones(len(A)-1)],mat,bone(chest=.8,spine=.2),k=6)
def kan(m,y,R,r,mat=2,W=None,n=30,z=.012,tilt=0): a=np.arange(n)/n*2*PI; m.tube(np.stack([np.sin(a)*R,y+np.cos(a)*tilt,np.cos(a)*R+z],-1),r,mat,W if W is not None else HEAD,k=8,closed=True)
exec(open(S+'nana/yoroi_sets.py').read())
