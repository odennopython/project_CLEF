"""焼いた細かい地面・全域の高さの、升の高さを書き替える"""
import zlib,numpy as np
from fine_yomi import F
def zz(d): d=((d+32768)&65535)-32768;return ((d<<1)^(d>>31))&65535
def enc(q):
    d=q.copy();d[...,:,1:]-=q[...,:,:-1];d[...,1:,:]-=q[...,:-1,:];d[...,1:,1:]+=q[...,:-1,:-1];return zz(d)
def pack(b): c=zlib.compressobj(9,zlib.DEFLATED,-15);return c.compress(b)+c.flush()
def kaku(A,O,up,sor=None,ishi=()):
    """A の world/ を読み、up=[(x,z,新しい高さ)] を書いて O の world/ へ。sor は種類をそろえる関数"""
    f=F(A+'world/fine.bin');q=np.round((f.H+64)/640*65535).astype(np.int64);n=0
    for x,z,y in up:
        v=int(round((y+64)/640*65535));a,b=(x+2560)*2,(z+2560)*2;assert a%1==0 and b%1==0;a,b=int(a),int(b)
        for tx in{a//64,(a-1)//64}:
            for tz in{b//64,(b-1)//64}:
                k=f.ix.get((tx,tz));i,j=a-tx*64,b-tz*64
                if k is not None and 0<=i<=64 and 0<=j<=64: q[k,j,i]=v;n+=1
    H=q/65535*640-64;M=f.M.copy();r=None
    for x,z in ishi:      # 上げた升は石積み（脇に急な面が立つので、岩のままだと縦の縞になる）
        a,b=int((x+2560)*2),int((z+2560)*2)
        for tx in{a//64,(a-1)//64}:
            for tz in{b//64,(b-1)//64}:
                k=f.ix.get((tx,tz));i,j=a-tx*64,b-tz*64
                if k is not None and 0<=i<=64 and 0<=j<=64: M[k,j,i]=M[k,j,i]&192|1
    if sor: M,r=sor(f.t.astype(int),H,M)
    P=enc(q);k=len(f.t);open(O+'world/fine.bin','wb').write(pack(np.uint32(k).tobytes()+f.t.astype(np.uint8).tobytes()+(P&255).astype(np.uint8).tobytes()+(P>>8).astype(np.uint8).tobytes()+M.astype(np.uint8).tobytes()+f.W.tobytes()))
    N=2561;b=np.frombuffer(zlib.decompress(open(A+'world/height.bin','rb').read(),-15),np.uint8);w=b[:N*N].astype(np.int64)|(b[N*N:].astype(np.int64)<<8);d=(w>>1)^-(w&1);h=np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535;assert (enc(h)==w.reshape(N,N)).all();c=0
    for x,z,y in up:
        if x%2==0 and z%2==0: h[int(z+2560)//2,int(x+2560)//2]=int(round((y+64)/640*65535));c+=1
    P=enc(h);open(O+'world/height.bin','wb').write(pack((P&255).astype(np.uint8).tobytes()+(P>>8).astype(np.uint8).tobytes()));return n,c,r
