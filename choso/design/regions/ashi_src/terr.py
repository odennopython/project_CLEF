"""build_world.py の carve と pad をそのまま借りて、葦だけの下見用の地形を作る"""
import numpy as np, json, os, sys, hashlib
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
R='/home/user/project_CLEF/choso'; SC='/tmp/claude-0/s/678062605581/scratchpad/ashi'
src=open(R+'/tools/build_world.py').read()
SZ=5120; ST=2; H=SZ//2; N=SZ//ST+1
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(np.float32)
key=[f for f in sorted(os.listdir(R+'/build')) if f.startswith('base_')]
g=np.arange(N,dtype=np.float32)*ST-H; z,x=np.meshgrid(g,g,indexing='ij')
def func(name):
    i=src.index('def '+name+'('); j=i
    lines=src[i:].split('\n'); out=[lines[0]]
    for l in lines[1:]:
        if l and not l.startswith(' '): break
        out.append(l)
    return '\n'.join(out)
G=globals(); exec(func('spline')); exec(func('at').split('\n')[0]); exec(func('carve')); exec(func('pad'))
def start():
    global h,path,fine,prof
    # 今の world.npz から始める（他の地方の道と整地が入った後の地形。葦の追加はその後に彫るので、本番と同じ順になる）
    h=np.load(SC+'/h0.npy').copy(); path=np.load(R+'/build/world.npz')['path'].copy()
    b=max((os.path.join(R,'build',k) for k in key),key=os.path.getmtime); fine=np.load(b)['fine']; prof=json.load(open(R+'/build/roads.json'))['roads']; prof={k:v for k,v in prof.items() if not k.startswith('ashi')}
def hat(X,Z): return float(at(h,np.array([[X,Z]],float))[0])
