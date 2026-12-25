"""細かい地面と全域の地面を合わせた、足もとの高さ"""
import zlib,numpy as np
from fine_yomi import F
_=[None]
def yuka(A,X,Z):
    if _[0] is None:
        f=F(A+'world/fine.bin');b=np.frombuffer(zlib.decompress(open(A+'world/height.bin','rb').read(),-15),np.uint8);n=2561*2561;z=b[:n].astype(np.int64)|(b[n:2*n].astype(np.int64)<<8);d=(z>>1)^-(z&1);_[0]=(f,(np.cumsum(np.cumsum(d.reshape(2561,2561),0),1)&65535)*640/65535-64)
    f,HC=_[0];o=[]
    for x,z in zip(X,Z):
        a=(x+2560)/32;b=(z+2560)/32;k=f.ix.get((int(a),int(b)))
        G,u,v=(f.H[k],(a-int(a))*64,(b-int(b))*64) if k is not None else (HC,(x+2560)/2,(z+2560)/2)
        i,j=int(u),int(v);p,q=u-i,v-j;o.append(G[j,i]+(G[j,i+1]-G[j,i])*p+(G[j+1,i]-G[j,i])*q if p+q<1 else G[j+1,i+1]+(G[j+1,i]-G[j+1,i+1])*(1-p)+(G[j,i+1]-G[j+1,i+1])*(1-q))
    return o
