import zlib,gzip,numpy as np
b=open('/home/user/project_CLEF/choso/game/assets/world/height.bin','rb').read();print(b[:4])
for f in (gzip.decompress,zlib.decompress,lambda x:zlib.decompress(x,-15)):
    try:d=f(b);break
    except Exception as e:print(e)
N=2561;n=N*N;a=np.frombuffer(d[:n*2],np.uint8);z=a[:n].astype(np.int32)|a[n:2*n].astype(np.int32)<<8
v=((z>>1)^-(z&1)).reshape(N,N);H=np.cumsum(np.cumsum(v,0),1)&65535
H.astype('<u2').tofile('H.bin');h=H*(640/65535)-64;print(len(d),h.min(),h.max(),((h>-.55)&(h<2.75)).mean())
