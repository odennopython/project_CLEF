"""北の山の三か所：息が続かない壁と、滑り落ちる縁に、雪の斜面と凍った滝の段を付ける。 python tochi.py   世界の座標のまま。fine/shimo_kita_*.npz"""
import sys,zlib,math,numpy as np
from scipy.ndimage import gaussian_filter
G='/home/user/project_CLEF/choso/game/assets/world/height.bin'
N=2561;b=np.frombuffer(zlib.decompress(open(G,'rb').read(),-15),np.uint8);n2=N*N;z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8);d=(z>>1)^-(z&1);HC=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
def coarse(x,z):
    u=(np.asarray(x)+2560)/2;v=(np.asarray(z)+2560)/2;i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,HC[j,i]+(HC[j,i+1]-HC[j,i])*f+(HC[j+1,i]-HC[j,i])*g,HC[j+1,i+1]+(HC[j+1,i]-HC[j+1,i+1])*(1-f)+(HC[j,i+1]-HC[j+1,i+1])*(1-g))
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));ST=.5
#  名 → [四角], 棚と坂 [ (x,z,高さ)…, 半分の幅 ]
BASHO={
 # 星見の鐘から：4m の段で西へ滑って落ちる所。雪の吹き溜まりの坂で、尾根の肩へ上がる
 'hoshimi':((-1066.,-1854.,-1036.,-1824.),[([(-1050.6,-1832.6,241.3),(-1050.0,-1835.5,242.6),(-1049.4,-1839,244.4),(-1048.8,-1842.4,245.7),(-1048.6,-1847,246.3)],2.5),([(-1053.4,-1840.5,244.2),(-1053.6,-1845,244.8),(-1053.2,-1851,245.4)],1.5)]),
 # 並び立つ灯の鐘から：16m の壁。凍った滝の段（一段 2.6m ほど）。段ごとに息を継げる
 'narabi':((-466.,-1893.,-436.,-1867.),[([(-446.3,-1884.2,299.9),(-446.0,-1880,299.7),(-446.4,-1876,300.0)],1.15),([(-448.4,-1884.6,302.5),(-448.2,-1880.6,302.3),(-448.5,-1876.6,302.6)],1.15),([(-450.5,-1884,305.2),(-450.2,-1880.2,305.0),(-450.6,-1876.2,305.3)],1.2),([(-452.6,-1884.4,307.9),(-452.3,-1880,307.6),(-452.7,-1876.4,307.9)],1.2),([(-454.7,-1884,310.5),(-454.4,-1880,310.3),(-454.8,-1876,310.6)],1.25)]),
 # 並び立つ灯の先の壁（13m）：走って来て息の少ない人が、半ばで立てる棚。道の班の測りから。東の15m の壁は、石の岩棚（mejirushi/dan.py の dan_tana）で済んだ
 'narabi3':((-526.,-1970.,-496.,-1944.),[([(-506.6,-1961.3,334.2),(-509.2,-1959.1,334.0),(-511.3,-1957,333.9),(-512.4,-1955,334.1),(-512.7,-1953,334.2)],1.15)]),
 # 風除けの塔鐘の先：18m の急な下り。雪の載った棚を三枚
 'seiza':((-1118.,-1764.,-1084.,-1734.),[([(-1098.6,-1760,262.6),(-1099.3,-1755,262.2),(-1099.7,-1750,261.9),(-1099.2,-1746,262.3)],1.45),([(-1103.2,-1760,257.6),(-1103.8,-1754.6,257.1),(-1104.6,-1750,256.8),(-1104.2,-1746.4,257.2)],1.5)])}
def tsukuru(na):
    (X0,Z0,X1,Z1),TANA=BASHO[na];xs=np.arange(X0,X1+.1,ST);zs=np.arange(Z0,Z1+.1,ST);X,Z=np.meshgrid(xs,zs);nz,nx=X.shape
    def noise(sc,seed): r=np.random.default_rng(seed).normal(size=(nz,nx));g=gaussian_filter(r,sc/ST,mode='reflect');return g/g.std()
    E0=coarse(X,Z);H=E0.copy();W=np.zeros((nz,nx));sd=sum(map(ord,na));n1=noise(1.1,sd);n2_=noise(.6,sd+1);n3=noise(3.,sd+2)
    for P,hw in TANA:
        P=np.array(P);s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))];t=np.arange(0,s[-1]+.01,.2);L=np.stack([np.interp(t,s,P[:,k]) for k in range(3)],1)
        d=np.hypot(X[...,None]-L[:,0],Z[...,None]-L[:,1]);k=d.argmin(-1);D=d.min(-1);y=L[k,2]+.10*n1+.07*n2_+.13*n3;e=np.minimum(t[k],s[-1]-t[k]);w=hw+.32*n1+.12*n2_-.5*S(2.5,0,e)
        m=(D<w)&(np.abs(E0-y)<9.5);H[m]=y[m];W[m]=1
        r=(D>=w)&(D<w+1.2)&(E0<y)&(W==0);H[r]=np.maximum(H,E0+(y-E0)*S(w+1.2,w,D)*.62)[r];W[r]=1          # 棚の先の丸み：垂直の板にしない
    return dict(X0=X0,Z0=Z0,E0=E0,H=H,W=W,nx=nx,nz=nz,Q=H*W+E0*(1-W))
def _at(d,A_,x,z):
    X0,Z0,nx,nz=d['X0'],d['Z0'],d['nx'],d['nz'];u=np.clip((np.asarray(x,float)-X0)/ST,0,nx-1.001);v=np.clip((np.asarray(z,float)-Z0)/ST,0,nz-1.001);i=u.astype(int);j=v.astype(int);f=u-i;g=v-j;return np.where(f+g<1,A_[j,i]+(A_[j,i+1]-A_[j,i])*f+(A_[j+1,i]-A_[j,i])*g,A_[j+1,i+1]+(A_[j+1,i]-A_[j+1,i+1])*(1-f)+(A_[j,i+1]-A_[j+1,i+1])*(1-g))
if __name__=='__main__':
    for na in BASHO:
        d=tsukuru(na);np.savez_compressed(f'fine/shimo_kita_{na}.npz',h=np.where(d['W']>0,d['H'],np.nan).astype('f4'),x0=d['X0'],z0=d['Z0'],step=ST,w=d['W'].astype('f4'),kind=np.zeros_like(d['W'],np.uint8),wet=np.zeros_like(d['W'],np.uint8))
        if na=='narabi3': [print(z,' '.join(f"{float(_at(d,d['Q'],x,z)):.1f}" for x in np.arange(-517,-504,.9))) for z in(-1960,-1957,-1954)]
        if na=='narabi': [print(z,' '.join(f"{float(_at(d,d['Q'],x,z)):.0f}" for x in np.arange(-460,-440,1))) for z in(-1884,-1880,-1876)]
        if na=='seiza': [print(z,' '.join(f"{float(_at(d,d['Q'],x,z)):.0f}" for x in np.arange(-1112,-1092,1))) for z in(-1756,-1750,-1746)]
        if na=='hoshimi': [print(x,' '.join(f"{float(_at(d,d['Q'],x,z)):.0f}" for z in np.arange(-1852,-1830,1))) for x in(-1054,-1052,-1050,-1048)]
