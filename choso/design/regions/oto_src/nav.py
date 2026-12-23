"""1m 格子・二層（地面と床）の歩行可能グラフ。登りは傾き1.25まで、降りは自由。当たりは円柱と箱"""
import numpy as np, math
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import breadth_first_order
from kit import MOD
BX=(-760,800,-600,800); NX=BX[1]-BX[0]+1; NZ=BX[3]-BX[2]+1
def cols(p):
    s=p.get('s',1); C,S=math.cos(p['a']),math.sin(p['a'])
    for c in MOD[p['m']][1]:
        X=p['x']+(c['x']*C+c['z']*S)*s; Z=p['z']+(-c['x']*S+c['z']*C)*s
        yield X,Z,(c['r']*s,) if 'r' in c else (c['w']*s,c['l']*s),p['a'],p['Y']+c['h']*s,p['Y']+c.get('b',-3)
def plats(p):
    s=p.get('s',1); C,S=math.cos(p['a']),math.sin(p['a'])
    for c in MOD[p['m']][2]:
        yield p['x']+(c['x']*C+c['z']*S)*s,p['z']+(-c['x']*S+c['z']*C)*s,p['a']+c['a'],c['w']*s,c['l']*s,p['Y']+c['y0']*s,p['Y']+c['y1']*s
class Nav:
    def __init__(s,t,pieces,extra=(),blocks=()):
        gx,gz=np.meshgrid(np.arange(BX[0],BX[1]+1),np.arange(BX[2],BX[3]+1)); s.g=t.at(gx.ravel(),gz.ravel()).reshape(NZ,NX).astype(np.float32); s.d=np.full_like(s.g,-1e3)
        for p in pieces:
            for q in plats(p): s.ras(q)
        for q in extra: s.ras(q)
        s.bg=np.zeros(s.g.shape,bool); s.bd=np.zeros(s.g.shape,bool)
        for p in pieces:
            for X,Z,dm,a,top,bot in cols(p): s.block(X,Z,dm,a,top,bot)
        for X,Z,a,w,l,y in blocks: s.block(X,Z,(w,l),a,y+4,y-3,0.)
        gz_,gx_=np.gradient(s.g); s.steep=np.hypot(gx_,gz_)>1.32; s.dok=(s.d>-900)&(s.d>s.g-.25)
    def win(s,X,Z,r):
        i0=max(0,int(Z-r-BX[2]));i1=min(NZ,int(Z+r-BX[2])+2);j0=max(0,int(X-r-BX[0]));j1=min(NX,int(X+r-BX[0])+2); i1=max(i0,i1);j1=max(j0,j1); zz,xx=np.mgrid[i0:i1,j0:j1]; return (slice(i0,i1),slice(j0,j1)),xx+BX[0]-X,zz+BX[2]-Z
    def ras(s,q):
        X,Z,a,w,l,y0,y1=q; sl,dx,dz=s.win(X,Z,math.hypot(w,l)); c,n=math.cos(a),math.sin(a); u=dx*c-dz*n; v=dx*n+dz*c; m=(np.abs(u)<=w)&(np.abs(v)<=l+.3); y=y0+(y1-y0)*np.clip((v+l)/(2*l),0,1); s.d[sl]=np.where(m,np.maximum(s.d[sl],y),s.d[sl])
    def block(s,X,Z,dm,a,top,bot,inf=.42):
        sl,dx,dz=s.win(X,Z,math.hypot(*dm)+1)
        if len(dm)==1: m=np.hypot(dx,dz)<dm[0]+inf
        else: c,n=math.cos(a),math.sin(a); m=(np.abs(dx*c-dz*n)<dm[0]+inf)&(np.abs(dx*n+dz*c)<dm[1]+inf)
        for B,G in((s.bg,s.g),(s.bd,s.d)): B[sl]|=m&(G[sl]<top-.05)&(G[sl]+1.7>bot)
    def graph(s,water,links=()):
        """water: 水面の高さの格子。深さ1.3超は通れない"""
        N=NX*NZ; H=[s.g,s.d]; ok=[~s.bg&(water-s.g<1.3),~s.bd&s.dok&(water-s.d<1.3)]; ok[0]&=~(s.dok&(s.d>s.g+.02)&(s.d<s.g+1.65)) # 床に覆われた地面は使わない
        R=[];C=[]
        idx=np.arange(N,dtype=np.int32).reshape(NZ,NX)
        for dz,dx in((0,1),(1,0),(0,-1),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)):
            a=(slice(max(0,-dz),NZ-max(0,dz)),slice(max(0,-dx),NX-max(0,dx))); b=(slice(max(0,dz),NZ-max(0,-dz)),slice(max(0,dx),NX-max(0,-dx))); D=math.hypot(dx,dz)
            for i in(0,1):
                for j in(0,1):
                    up=H[j][b]-H[i][a]; ste=(s.steep[a] if i==0 else False)|(s.steep[b] if j==0 else False); m=~(ste&(up>.05))&ok[i][a]&ok[j][b]&(up<=1.25*D+.02)
                    if j==0: m&=~(ok[1][b]&(H[1][b]<H[i][a]+.9)) # 床があれば床に乗る
                    R.append(idx[a][m]+i*N); C.append(idx[b][m]+j*N)
        for a,b in links: R.append(np.array([a]));C.append(np.array([b]))
        R=np.concatenate(R);C=np.concatenate(C); s.ok=ok; return csr_matrix((np.ones(len(R),np.int8),(R,C)),shape=(2*N,2*N))
    def node(s,x,z,y=None):
        """近くの歩ける格子点"""
        i=int(round(z-BX[2]));j=int(round(x-BX[0])); best=None
        for r in range(0,9):
            for di in range(-r,r+1):
                for dj in range(-r,r+1):
                    if max(abs(di),abs(dj))!=r: continue
                    for L,H in((1,s.d),(0,s.g)):
                        if 0<=i+di<NZ and 0<=j+dj<NX and s.ok[L][i+di,j+dj] and (y is None or abs(H[i+di,j+dj]-y)<1.6): return L*NX*NZ+(i+di)*NX+j+dj
        return None
def reach(G,a):
    v=np.zeros(G.shape[0],bool); v[breadth_first_order(G,a,directed=True,return_predecessors=False)]=1; return v
