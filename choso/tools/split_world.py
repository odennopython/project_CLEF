"""世界の大きな数値を、始まりの周りだけ先に読めるように分ける（split_gi.py と同じ考え）。
  lo.bin          … 世界全体を 8m の細かさ（641²）で：高さ・道・陰・影の始まり。影の幅と土の量6 は 16m（321²）。頭に [印, 始まりの x, z]
  q/<rz>_<rx>.bin … 640m 四方ずつの本物。高さと道は 2m（321²）、陰・影2・土の量6・段と溝の図2は 4m（161²）。端は隣と重なる
使い方：python3 tools/split_world.py <game> [出力の game]。元は height.bin・ground.bin・shade.bin・eco.bin・dan.bin。世界を焼いた後（eco.py と pack_dan.mjs の後）に回す"""
import sys,os,json,zlib,numpy as np
G=sys.argv[1]+'/assets/world/'; O=(sys.argv[2] if len(sys.argv)>2 else sys.argv[1])+'/assets/world/'; N=2561; M=1281
rd=lambda n: np.frombuffer(zlib.decompress(open(G+n,'rb').read(),-15),np.uint8)
def df(b): c=zlib.compressobj(9,zlib.DEFLATED,-15); return c.compress(b)+c.flush()
def unz(lo,hi): z=lo.astype(np.int32)|hi.astype(np.int32)<<8; return (z>>1)^-(z&1)
def put(f,b):
    os.makedirs(os.path.dirname(O+f) or '.',exist_ok=True); p=O+f; t=p+'.t'; open(t,'wb').write(b); os.replace(t,p); return len(b)
# 高さ（平面予測の差 → 値）
b=rd('height.bin'); H=(np.cumsum(np.cumsum(unz(b[:N*N],b[N*N:]).reshape(N,N),0),1)&65535).astype(np.uint16)
g=rd('ground.bin'); PA=g[:N*N].reshape(N,N); OC=g[N*N:N*N+M*M].reshape(M,M)
s=rd('shade.bin').reshape(4,M,M).astype(np.int32); V=(np.cumsum(s[0]|s[1]<<8,1)&65535).astype(np.int32); D=s[2]|s[3]<<8
E=rd('eco.bin').reshape(6,M,M); DF=O+'dan.bin' if os.path.exists(O+'dan.bin') else G+'dan.bin'; DA=np.frombuffer(zlib.decompress(open(DF,'rb').read(),-15),np.uint8).reshape(2,M,M)   # 段と溝の図（pack_dan.mjs）
def pl(a):   # 平面予測の差を、下位と上位に分ける。a は 0〜65535
    a=a.astype(np.int64); p=np.zeros_like(a); p[:,1:]+=a[:,:-1]; p[1:]+=a[:-1]; p[1:,1:]-=a[:-1,:-1]; d=(a-p+32768&65535)-32768; z=(d<<1^d>>63)&65535; return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
def p8(a): a=a.astype(np.int16); d=a.copy(); d[:,1:]-=a[:,:-1]; return (d&255).astype(np.uint8).tobytes()   # 横の差
def pack(h,pa,oc,v,d,e): return pl(h)+p8(pa)+p8(oc)+pl(v)+pl(d)+b''.join(p8(x) for x in e)
X=json.load(open(G+'index.json')); st=next(q for q in X['sites'] if q.get('start')); at=[st['x']+st['start']['x'],st['z']+st['start']['z']]
lo=pack(H[::4,::4],PA[::4,::4],OC[::2,::2],V[::2,::2],D[::4,::4],E[:,::4,::4]); n=put('lo.bin',df(np.array([1],'<u4').tobytes()+np.array(at,'<f4').tobytes()+lo)); q=[]
for j in range(8):
    for i in range(8):
        a=slice(j*320,j*320+321),slice(i*320,i*320+321); c=slice(j*160,j*160+161),slice(i*160,i*160+161); q.append(put(f'q/{j}_{i}.bin',df(pack(H[a],PA[a],OC[c],V[c],D[c],E[(slice(None),*c)])+DA[(slice(None),*c)].tobytes())))
Q=np.array(q); print('lo %.0fKB　区画 %d 枚 平均%.0fKB 最大%.0fKB 計%.1fMB'%(n/1e3,len(q),Q.mean()/1e3,Q.max()/1e3,Q.sum()/1e6))
if '--naka' in sys.argv:
    for n_,b_ in [('高さ8m',pl(H[::4,::4])),('道',p8(PA[::4,::4])),('陰',p8(OC[::2,::2])),('影1',pl(V[::2,::2])),('影2',pl(D[::2,::2])),*[('土%d'%i,p8(E[i,::2,::2])) for i in range(6)],*[('土16m%d'%i,p8(E[i,::4,::4])) for i in range(6)],('影1 16m',pl(V[::4,::4])),('影2 16m',pl(D[::4,::4]))]: print(n_,round(len(df(b_))/1e3),'KB')
