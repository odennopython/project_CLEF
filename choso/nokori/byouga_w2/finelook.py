import zlib,struct,numpy as np,sys
C='/home/user/project_CLEF/choso/game/assets/world/'
b=zlib.decompress(open(C+'fine.bin','rb').read(),-15); n=struct.unpack('<I',b[:4])[0]; A=65*65; o=4; xy=np.frombuffer(b,np.uint8,n*2,o).reshape(n,2); o+=n*2; lo=np.frombuffer(b,np.uint8,n*A,o).reshape(n,65,65); o+=n*A; up=np.frombuffer(b,np.uint8,n*A,o).reshape(n,65,65); o+=n*A; mo=np.frombuffer(b,np.uint8,n*A,o).reshape(n,65,65)
idx={tuple(q):i for i,q in enumerate(xy)}
def tile(i,j):
    k=idx.get((i,j)); 
    if k is None: return None,None
    z=lo[k].astype(np.int64)|up[k].astype(np.int64)<<8; d=(z>>1)^-(z&1); h=np.cumsum(np.cumsum(d,0),1)&65535; return h*640/65535-64,mo[k]
x0,x1,z0,z1=[float(v) for v in sys.argv[1:5]]
X=np.arange(x0,x1+.1,.5); Z=np.arange(z0,z1+.1,.5)
H=np.zeros((len(Z),len(X)));M=np.zeros((len(Z),len(X)),int)-1
for a,z in enumerate(Z):
    for c,x in enumerate(X):
        u=x-1150+2560; v=z+1960+2560; i,j=int(u//32),int(v//32); h,m=tile(i,j)
        if h is None: H[a,c]=np.nan; continue
        H[a,c]=h[int(round((v%32)*2)),int(round((u%32)*2))]; M[a,c]=m[int(round((v%32)*2)),int(round((u%32)*2))]&63
np.set_printoptions(linewidth=250)
print('   ',*['%5.1f'%x for x in X])
for a,z in enumerate(Z): print('%5.1f'%z,*['%5.1f'%v for v in H[a]])
for a,z in enumerate(Z): print('%5.1f'%z,*['%2d'%v for v in M[a]])
