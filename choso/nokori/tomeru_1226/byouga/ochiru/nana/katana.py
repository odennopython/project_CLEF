# 四ツ銘の刀（docs/67）：断面を反りに沿って引く。武器の形式（28B/点）
import json,numpy as np
OUT='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/w/'; PI=np.pi; nz=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=-1,keepdims=True)); hsh=lambda x:(np.sin(np.asarray(x)*127.1)*43758.5453)%1
class M:
    def __init__(s): s.L=[]; s.n=0
    def grid(s,P,U,mat,ed=0,we=30,wrap=False,flip=False):
        P=np.asarray(P,float); r,c=P.shape[:2]; a=np.arange(r*c).reshape(r,c); A=a if wrap else a[:,:-1]; Q=np.roll(a,-1,1) if wrap else a[:,1:]; q0,q1,q2,q3=A[:-1].ravel(),Q[:-1].ravel(),Q[1:].ravel(),A[1:].ravel(); I=np.concatenate([np.stack([q0,q1,q3],1),np.stack([q1,q2,q3],1)]); I=I[:,::-1] if flip else I; X=P.reshape(-1,3); s.L.append((X,np.broadcast_to(U,(r,c,2)).reshape(-1,2),np.broadcast_to(mat,(r,c)).ravel(),np.broadcast_to(ed,(r,c)).ravel(),np.broadcast_to(we,(r,c)).ravel(),I+s.n)); s.n+=len(X)
    def out(s,k):
        P,U,m,e,w,I=[np.concatenate([l[i] for l in s.L]) for i in range(6)]; fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); nn=np.zeros_like(P); [np.add.at(nn,I[:,j],fn) for j in range(3)]; nn=nz(nn); n=len(P); ao=np.ones(n); ao[(P[:,1]>.075)&(P[:,1]<.125)&(np.hypot(P[:,0],P[:,2])<.024)]=.55
        b=P.astype(np.float32).tobytes()+U.astype(np.float32).tobytes()+np.concatenate([np.round(nn*127),np.round(ao*127)[:,None]],1).astype(np.int8).tobytes()+np.stack([m,e,0*m,w],1).clip(0,255).astype(np.uint8).tobytes()+I.astype(np.uint16).tobytes(); open(OUT+k+'.bin','wb').write(b); ms=sorted({int(x)&15 for x in m}); json.dump({'v':n,'i':int(I.size),'len':round(float(P[:,1].max()),3),'lo':P.min(0).round(3).tolist(),'hi':P.max(0).round(3).tolist(),'mats':ms},open(OUT+k+'.json','w')); print(k,n,len(I),P.min(0).round(3),P.max(0).round(3))
def katana(k,L=1.06,w0=.034,w1=.023,th=.0072,sori=.15,tsuba='maru',R=.041,wrap=5,kz=2,nick=0,flame=0,tk=.29):
    m=M(); Y0=.10; n=44; t=np.linspace(0,1,n)**.92; c=lambda t:np.stack([-sori*t**1.75*L*.9+0*t,Y0+(L-Y0)*t,0*t],-1); C=c(t); T=nz(np.gradient(C,axis=0)); N=np.stack([T[:,1],-T[:,0],0*t],-1); w=w0+(w1-w0)*t; kp=np.clip((t-.945)/.055,0,1); e=w*.5-w*.98*kp**1.7+(0 if not flame else 0); mu=-w*.5+0*t; sh=mu+(e-mu)*.36; z=th*.5*(1-.35*t)*(1-kp**2.2)+.0004; ed=e.copy()
    if nick: ed-=nick*(hsh(np.arange(n))>.62)*hsh(np.arange(n)*3.1)*(t<.93)
    if flame: ed+=flame*np.sin(t*34)*(t<.9)*np.clip(t*8,0,1)
    f=lambda x,zz:C+N*x[:,None]+np.stack([0*t,0*t,zz+0*t],-1); y=C[:,1:2]*0+np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))])[:,None]
    def strip(a,b,ea,eb,mat,flip): P=np.stack([a,b],1); d=np.linalg.norm(b-a,axis=1)[:,None]; m.grid(P,np.stack([np.concatenate([0*d,d],1),np.concatenate([y,y],1)],-1),mat,np.array([[ea,eb]]),np.array([[30,60]]),flip=flip)
    for s in (1,-1): fl=s>0; strip(f(mu,0*z),f(mu+.0022,s*z*.55),255,120,48,fl); strip(f(mu+.0022,s*z*.55),f(sh,s*z),60,40,48,fl); strip(f(sh,s*z),f(sh+(ed-sh)*.55,s*z*.62),30,60,48,fl); strip(f(sh+(ed-sh)*.55,s*z*.62),f(ed,0*z),120,255,48,fl)
    a=np.arange(12)/12*2*PI; ring=lambda y,rx,rz:np.stack([np.cos(a)*rx,y+0*a,np.sin(a)*rz],-1); lathe=lambda R_,mat,we=60:m.grid(np.stack([ring(*q) for q in R_]),np.stack([np.stack([a*.02,0*a+q[0]],-1) for q in R_]),mat,0,we,wrap=True)
    lathe([(.103,w0*.56,.0062),(.112,w0*.55,.0060),(.132,w0*.53,.0048),(.133,w0*.2,.001)],2) # はばき
    # 鍔
    b=np.arange(48)/48*2*PI; r={'maru':R+0*b,'mokko':R*(1-.16*np.cos(b*2)**8+.03*np.cos(b*4)),'roku':R*.94/np.cos(((b+PI/6)%(PI/3))-PI/6),'kaku':R*.98/np.maximum(np.abs(np.cos(b)),np.abs(np.sin(b)))**.86,'nami':R*(1+.07*np.sin(b*5+1.2*np.sin(b)))}[tsuba]; G=lambda q,y:np.stack([np.cos(b)*r*q,y+0*b,np.sin(b)*r*q],-1); pr=[(.30,.0935),(.86,.0935),(.90,.0915),(1.,.0915),(1.02,.0965),(1.,.1015),(.90,.1015),(.86,.0995),(.30,.0995)]; m.grid(np.stack([G(*q) for q in pr]),np.stack([np.stack([b*R,0*b+q[0]*R],-1) for q in pr]),1 if tsuba in('mokko','nami') else 2 if tsuba=='roku' else 1,np.array([[0],[0],[120],[200],[255],[200],[120],[0],[0]]),90,wrap=True)
    # 柄：菱に巻く
    q=np.linspace(0,1,40); A,V=np.meshgrid(np.arange(16)/16*2*PI,q); d1=np.abs(np.sin(V*PI*tk/.030*1.0+A)),np.abs(np.sin(V*PI*tk/.030-A)); bump=np.maximum(d1[0]**6,d1[1]**6); rr=.0155+.0032*(1-(2*V-1)**2*-.15)*0+.0022*bump; yy=.0915-tk*V; m.grid(np.stack([np.cos(A)*rr*1.22,yy,np.sin(A)*rr*.92],-1),np.stack([A*.0155,yy],-1),np.where(bump>.18,wrap,6),30*bump,60,wrap=True)
    y1=.0915-tk; lathe([(y1+.012,.0212,.0165),(y1-.002,.0216,.0170),(y1-.014,.0195,.0152),(y1-.018,.011,.009),(y1-.0185,.001,.001)],kz); lathe([(.0925,.0215,.0170),(.083,.0212,.0168),(.082,.0195,.0150)],kz); m.out(k)
katana('noubi',L=1.08,w0=.040,w1=.031,th=.0082,sori=.13,tsuba='mokko',flame=.0016,nick=.0024,wrap=4,kz=1)
katana('taruhi',L=1.20,w0=.030,w1=.017,th=.0062,sori=.10,tsuba='roku',wrap=11,kz=2)
katana('enrai',L=1.04,w0=.034,w1=.025,th=.0074,sori=.19,tsuba='kaku',wrap=4,kz=2)
katana('hikishio',L=1.46,w0=.043,w1=.030,th=.0092,sori=.17,tsuba='nami',R=.046,wrap=5,kz=1,tk=.40,nick=.0015)
