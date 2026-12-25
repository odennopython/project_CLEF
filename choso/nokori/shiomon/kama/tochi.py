"""釜底の鐘から乳母へ降りる台地の縁：二か所の 10〜12m の落ちに、岩の棚を付ける。一段が 6m より低くなる。 python tochi.py [出す npz]   世界の座標のまま"""
import sys,zlib,math,numpy as np
from scipy.ndimage import gaussian_filter
G='/home/user/project_CLEF/choso/game/assets/world/height.bin'
N=2561;b=np.frombuffer(zlib.decompress(open(G,'rb').read(),-15),np.uint8);n2=N*N;z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8);d=(z>>1)^-(z&1);HC=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
X0,Z0,X1,Z1,ST=1908.,-74.,1976.,-40.,.5;xs=np.arange(X0,X1+.1,ST);zs=np.arange(Z0,Z1+.1,ST);X,Z=np.meshgrid(xs,zs);nz,nx=X.shape
def coarse(x,z):
    u=(np.asarray(x)+2560)/2;v=(np.asarray(z)+2560)/2;i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,HC[j,i]+(HC[j,i+1]-HC[j,i])*f+(HC[j+1,i]-HC[j,i])*g,HC[j+1,i+1]+(HC[j+1,i]-HC[j+1,i+1])*(1-f)+(HC[j,i+1]-HC[j+1,i+1])*(1-g))
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(sc,seed): r=np.random.default_rng(seed).normal(size=(nz,nx));g=gaussian_filter(r,sc/ST,mode='reflect');return g/g.std()
E0=coarse(X,Z);H=E0.copy();W=np.zeros((nz,nx));KD=np.zeros((nz,nx),np.uint8);n1=noise(1.1,2);n2_=noise(.6,7);n3=noise(3.,9)
# [ (x,z,高さ)…, 半分の幅 ]   層の向きに沿って、幅も高さも場所で変わる。切る所と盛る所の両方
TANA=[([(1943.5,-62.9,263.0),(1949,-62.7,263.4),(1954,-63.4,263.8),(1958,-64.6,264.1)],1.45),
      ([(1944,-59.9,259.3),(1950,-59.5,258.9),(1955,-59.9,259.2),(1960,-60.5,259.0),(1965.5,-59.9,259.6)],1.7),
      ([(1956,-57.3,254.3),(1961,-56.6,254.0),(1967,-57.0,254.7)],1.6),
      ([(1917.2,-53.6,246.4),(1921,-52.7,246.1),(1926,-53.2,246.5)],1.55),
      ([(1917.5,-50.7,242.9),(1922,-49.9,242.5),(1926.5,-50.4,242.8)],1.4)]
for P,hw in TANA:
    P=np.array(P);s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))];t=np.arange(0,s[-1]+.01,.2);L=np.stack([np.interp(t,s,P[:,k]) for k in range(3)],1)
    d=np.hypot(X[...,None]-L[:,0],Z[...,None]-L[:,1]);k=d.argmin(-1);D=d.min(-1);y=L[k,2]+.10*n1+.07*n2_+.13*n3;e=np.minimum(t[k],s[-1]-t[k]);w=hw+.32*n1+.12*n2_-.5*S(2.5,0,e)
    m=(D<w)&(np.abs(E0-y)<9.5);H[m]=y[m];W[m]=1;KD[m]=6
    r=(D>=w)&(D<w+1.2)&(E0<y)&(W==0);H[r]=np.maximum(H,E0+(y-E0)*S(w+1.2,w,D)*.62)[r];W[r]=1;KD[r]=6          # 棚の先の丸み：垂直の板にしない
at=lambda x,z:_at(H*W+E0*(1-W),x,z)
def _at(A_,x,z):
    u=np.clip((np.asarray(x,float)-X0)/ST,0,nx-1.001);v=np.clip((np.asarray(z,float)-Z0)/ST,0,nz-1.001);i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,A_[j,i]+(A_[j,i+1]-A_[j,i])*f+(A_[j+1,i]-A_[j,i])*g,A_[j+1,i+1]+(A_[j+1,i]-A_[j+1,i+1])*(1-f)+(A_[j,i+1]-A_[j+1,i+1])*(1-g))
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else 'fine/kuro_kamazoko.npz';np.savez_compressed(out,h=np.where(W>0,H,np.nan).astype('f4'),x0=X0,z0=Z0,step=ST,w=W.astype('f4'),kind=KD,wet=np.zeros((nz,nx),'u1'));Q=H*W+E0*(1-W)
    for x in(1919,1922,1925,1946,1950,1954,1957,1960,1963): print(x,' '.join(f'{float(at(x,z)):.0f}' for z in np.arange(-68,-44,1)))
