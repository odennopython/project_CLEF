#!/usr/bin/env python3
"""接地の直し（neseru.py・yoseru.py）で道の箱へ入ってしまった岩を、直す前の置き方へ戻す。山道の決まりは design/regions/yama_src/yokeru.py。
  python tools/fill/michi.py <根> <直す前の inst.bin>      根の inst.bin を直に直す。0 個になるまで繰り返し、残れば終わりの値が 1"""
import sys,os,json,zlib; import numpy as np
from scipy.spatial.transform import Rotation as Ro
R=os.path.abspath(sys.argv[1]); sys.path[:0]=[R+'/design/regions/yama_src',R+'/tools']; import yokeru,bake_gi; bake_gi.ROOT=R; GE=bake_gi.geo(); W=R+'/game/assets/world/'; U=lambda f:zlib.decompress(open(f,'rb').read(),-15); D=np.dtype([('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')]); K=[k if isinstance(k,str) else k['kind'] for k in json.load(open(W+'index.json'))['kinds']]; N=2561
b=np.frombuffer(U(W+'height.bin'),np.uint8); n2=N*N; z_=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8); d_=(z_>>1)^-(z_&1); H=(np.cumsum(np.cumsum(d_.reshape(N,N),0),1)&65535)*640/65535-64
def raw(x,z): x=np.clip((x+2560)*.5,0,N-1.001); z=np.clip((z+2560)*.5,0,N-1.001); i=x.astype(int); j=z.astype(int); a=x-i; b=z-j; A,B,C,D_=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]; return np.where(a+b<1,A+(B-A)*a+(C-A)*b,D_+(C-D_)*(1-a)+(B-D_)*(1-b))
def yomu(f): q=U(f); off=np.frombuffer(q,'<u4',401); return np.frombuffer(q,D,int(off[-1]),1604).copy(),np.repeat(np.arange(400),np.diff(off))
def V(r,t): E=Ro.from_quat(r['q']/32767).as_euler('YXZ'); return np.stack([r['x']/65535*256+(t%20)*256-2560,r['y']/65535*640-64,r['z']/65535*256+(t//20)*256-2560,E[:,0],r['s']/8192,E[:,1],E[:,2]],1)
Yo=yokeru.Yokeru(); a,ta=yomu(sys.argv[2]); va=V(a,ta); r,t=yomu(W+'inst.bin'); left=0
for it in range(3):
    v=V(r,t); hit=[]
    for k in np.unique(r['k']):
        m=K[k]
        if yokeru.iwa(m) and m in GE: i=np.nonzero(r['k']==k)[0]; o=Yo.hit(m,v[i],GE,raw)[0]|Yo.hashi(m,v[i],GE,raw); hit+=list(i[o])
    left=len(hit); print('道の箱に入る岩',left)
    if not left: break
    for u in hit: j=np.nonzero((a['k']==r['k'][u])&(np.abs(a['s'].astype(int)-int(r['s'][u]))<2))[0]; e=np.hypot(va[j,0]-v[u,0],va[j,2]-v[u,2]); q=j[np.argmin(e)]; assert e.min()<2.7,(K[r['k'][u]],e.min()); r[u]=a[q]; t[u]=ta[q]
cx=np.clip(r['x']/65535*256//32,0,7).astype(int); cz=np.clip(r['z']/65535*256//32,0,7).astype(int); o=np.lexsort((r['k'],cz*8+cx,t)); r,t=r[o],t[o]; c=zlib.compressobj(9,zlib.DEFLATED,-15); z=c.compress(np.searchsorted(t,np.arange(401)).astype('<u4').tobytes()+r.tobytes())+c.flush(); open(W+'inst.bin.t','wb').write(z); os.replace(W+'inst.bin.t',W+'inst.bin'); sys.exit(1 if left else 0)
