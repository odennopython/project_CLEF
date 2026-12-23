"""build_world.py の carve / pad をそのまま読み込み、いまの world.npz の上に地方の道と整地を重ねる"""
import numpy as np, glob, re, json
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
ROOT='/home/user/project_CLEF/choso'
SRC=open(ROOT+'/tools/build_world.py').read()
SZ=5120;ST=2;H=2560;N=2561
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(np.float32)
z,x=np.meshgrid(np.arange(N)*ST-H,np.arange(N)*ST-H,indexing='ij');x=x.astype(np.float32);z=z.astype(np.float32)
fine=np.load(open('basefile').read())['fine']
_b=np.load('base_world.npz');h0=_b['h'];path0=_b['path'];h=h0.copy();path=path0.copy()
i=SRC.index('def spline(');j=SRC.index("for r in W['roads']:");exec(SRC[i:j])
i=SRC.index('def pad(');j=SRC.index("for p in W['pads']");exec(SRC[i:j])
def apply(reg):
    """地方 dict を重ねて (h,path,道の折れ線)"""
    global h,path
    h=h0.copy();path=path0.copy();prof={}
    for r in reg.get('paths',[]):
        p,y=carve(r['p'],r.get('w',2.2),r.get('floor',False),r.get('slope',.22));prof[r['id']]=np.c_[p,y]
    for s in reg.get('sites',[]):
        for q in s.get('ground',[]): pad(s['x']+q.get('x',0),s['z']+q.get('z',0),q.get('r',12),None if q.get('y') is None else (q['y'] if q.get('abs') else float(at(h,np.array([[s['x'],s['z']]]))[0])+q['y']),q.get('e'),q.get('rect'),q.get('a',0.))
    return h,path,prof
def raw(h,X,Z):
    """World.raw と同じ三角形補間"""
    X=(np.asarray(X,float)+H)/ST;Z=(np.asarray(Z,float)+H)/ST;i=np.clip(np.floor(X).astype(int),0,N-2);j=np.clip(np.floor(Z).astype(int),0,N-2);a=X-i;b=Z-j
    A,B,C,D=h[j,i],h[j,i+1],h[j+1,i],h[j+1,i+1]
    return np.where(a+b<1,A+(B-A)*a+(C-A)*b,D+(C-D)*(1-a)+(B-D)*(1-b))
