"""見回して何も無い方角を無くす。土地の使われ方の順に置く：石垣の線・並木・柵・干し架・舟・岩。
塊で置かず、段の等高線に沿う筋にする。oto.json の scatter に入れ、pack_world がそのまま置く"""
import json,math,random
import numpy as np
from terr import *; from kit import MOD
from scipy.spatial import cKDTree
import sys
OUTF=R+'design/regions/oto.json'; J=json.load(open(OUTF)); t=T(); t.h=np.load('t_final.npy')
reg=np.load(R+'build/world.npz')['reg'][W].argmax(-1); gz_,gx_=np.gradient(t.h,2); g=np.hypot(gx_,gz_); rd=random.Random(5)
pa=np.load('t_path.npy') if __import__('os').path.exists('t_path.npy') else np.zeros_like(t.h)
hh=lambda X,Z:float(t.at(X,Z)[0])
SZ={m:max(v[0])/2 for m,v in MOD.items()}; HT={m:v[0][1] for m,v in MOD.items()}
O=[]
for s in J['sites']:
    for b in s['build']: O.append((s['x']+b['x'],s['z']+b['z'],SZ[b['m']]*b.get('s',1)))
seg=[]
for p in J['paths']:
    P=np.array(p['p']); 
    for a,b in zip(P[:-1],P[1:]):
        n=max(1,int(np.hypot(*(b-a))/3)); seg+=[tuple(a+(b-a)*i/n) for i in range(n)]
for l in J['links']:
    P=np.array(l.get('p',[[1e4,1e4]]*2)); 
    for a,b in zip(P[:-1],P[1:]): n=max(1,int(np.hypot(*(b-a))/3)); seg+=[tuple(a+(b-a)*i/n) for i in range(n)]
RT=cKDTree(np.array(seg)); ST_=cKDTree(np.array([(s['x'],s['z']) for s in J['sites']])); SR=np.array([s['r'] for s in J['sites']])
I,Jx=np.mgrid[6:len(zs):15,6:len(xs):15]; I,Jx=I.ravel(),Jx.ravel(); k=(reg[I,Jx]==2)&(t.h[I,Jx]>-1)&(g[I,Jx]<1.2); PX,PZ=xs[Jx[k]].astype(float),zs[I[k]].astype(float); PY=t.h[I[k],Jx[k]]+1.6
def grass(X,Z):
    y=t.at(X,Z); e=(t.at(X+1,Z)-t.at(X-1,Z))**2+(t.at(X,Z+1)-t.at(X,Z-1))**2; return (y>4.2)&(y<240)&(np.sqrt(e)/2<.5)&(t.at(X,Z,pa)<.3)
def arcs(O):
    A=np.array(O); hit=np.zeros((len(PX),72),bool)
    for a in range(72):
        th=np.radians((a+.5)*5); n=sum(grass(PX+np.sin(th)*d,PZ+np.cos(th)*d).astype(int) for d in(4,8,14,22)); hit[:,a]|=n>=3
    tr=cKDTree(A[:,:2])
    for i in range(len(PX)):
        q=np.array(tr.query_ball_point((PX[i],PZ[i]),170)); 
        if len(q)==0: continue
        dx=A[q,0]-PX[i];dz=A[q,1]-PZ[i];d=np.maximum(np.hypot(dx,dz),.5);r=A[q,2]; k=d<=r*57; 
        az=np.degrees(np.arctan2(dx[k],dz[k])); w=np.degrees(np.arctan(r[k]/d[k])); f=d[k]; kk=np.where(k)[0]
        for a_,w_,d_,m in zip(az,w,f,kk):
            if d_>60:
                n=int(d_/6); u=np.linspace(.05,.95,n); 
                if (t.at(PX[i]+dx[m]*u,PZ[i]+dz[m]*u)>PY[i]+1.0+(hh(A[q[m],0],A[q[m],1])+A[q[m],2]*1.2-PY[i])*u).any(): continue
            lo,hi=int(math.floor((a_-w_)/5)),int(math.floor((a_+w_)/5))
            for v in range(lo,hi+1): hit[i,v%72]=True
    return hit
def gap(h):
    best=(0,0); v=np.r_[h,h]; c=0
    for i,x_ in enumerate(v):
        if x_: c=0
        else:
            c+=1
            if c>best[0]: best=(min(c,72),i-c+1)
    return best
OUT_=[]
def ok(X,Z,r,mn=-1.0):
    if not(X0+4<X<X1-4 and Z0+4<Z<Z1-4): return False
    y=hh(X,Z)
    if y<mn or t.at(X,Z,g)[0]>.8: return False
    if RT.query((X,Z))[0]<r+3.2: return False
    d,i=ST_.query((X,Z)); 
    return d>SR[i]*.75
def line(X,Z,kind,n):
    """等高線の向きへ筋を引く"""
    got=0; j=int((X-X0)//2); i=int((Z-Z0)//2); j=min(max(j,1),len(xs)-2); i=min(max(i,1),len(zs)-2); a=math.atan2(gx_[i,j],gz_[i,j])+PI_/2 if g[i,j]>.03 else rd.uniform(0,6.28); u=np.array([math.sin(a),math.cos(a)]); L=KIND[kind]
    for m in range(n):
        md,st,s0,s1,sink,face=rd.choice(L); s=rd.uniform(s0,s1); x_,z_=X+u[0]*m*st+rd.uniform(-.7,.7),Z+u[1]*m*st+rd.uniform(-.7,.7); r=SZ[md]*s
        if not ok(x_,z_,min(r,3)): continue
        OUT_.append([md,round(x_,2),round(z_,2),round((a+PI_/2 if face else rd.uniform(0,6.28))+rd.uniform(-.06,.06),3),round(s,2),round(sink*s,2),round(rd.uniform(-.05,.05),3),round(rd.uniform(-.05,.05),3)]); O.append((x_,z_,r)); got+=1
    return got
PI_=math.pi
KIND=dict(wall=[('wallb',5.6,.55,.8,1.3,1),('wallb',5.6,.5,.7,1.6,1),('rock1',4.5,.6,1.1,.4,0)],trees=[('tree',6.5,.7,1.15,.15,0)],fence=[('barricade',4.4,.8,1,.1,1),('stub',4,.4,.6,.4,0)],shore=[('boat',7,.8,1.05,.1,0),('net_rack',6,.7,.9,.1,1),('stub',4.5,.6,1,.8,0),('rock1',4,.7,1.6,.4,0)],stone=[('rock1',4.5,.7,1.7,.45,0),('rock2',6,.6,1.1,.6,0)],grave=[('grave',2.4,.9,1.4,.15,1),('cairn',3.6,.7,1.1,.1,0)],pine=[('pine_dead',7,.5,.8,.2,0)])
def zone(X,Z):
    y=hh(X,Z)
    if y<4.6: return 'shore'
    if Z<-460: return rd.choice(['stone','wall','stone','pine'])
    if y>60: return rd.choice(['wall','trees','stone','grave'])
    if X<-420: return rd.choice(['trees','fence','wall','pine'])
    if X>420: return rd.choice(['fence','stone','wall'])
    return rd.choice(['wall','fence','trees','wall'])
def main():
    H=arcs(O); G=[gap(h) for h in H]; print('始め：30度以上の空き',sum(1 for c,_ in G if c>=6),'/',len(G),'最大',max(c for c,_ in G)*5)
    for it in range(9):
        n=0
        for i in range(len(PX)):
            c,a=gap(H[i])
            if c<6: continue
            for _ in range(max(1,c//10)):
                th=math.radians((a+rd.uniform(.25,.75)*c+.5)*5); 
                for tr in range(8):
                    d=rd.uniform(9,38); X,Z=PX[i]+math.sin(th)*d,PZ[i]+math.cos(th)*d
                    if line(X,Z,zone(X,Z),rd.randint(2,4)): n+=1; break
        H=arcs(O); G=[gap(h) for h in H]; print('回',it+1,'筋',n,'残り',sum(1 for c,_ in G if c>=6),'最大',max(c for c,_ in G)*5,'置いた',len(OUT_),flush=True)
        if n==0 or not any(c>=6 for c,_ in G): break
    s=open(OUTF).read(); import re
    tx='"scatter":'+json.dumps(OUT_,ensure_ascii=False,separators=(',',':'))+',\n'
    s=re.sub(r'"scatter":\[.*?\]\],\n','',s,flags=re.S); s='{'+tx+s[1:]; json.loads(s); open(OUTF,'w').write(s); print('scatter',len(OUT_))
main()
