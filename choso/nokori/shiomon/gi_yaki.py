"""照り返しを、変わった四角だけ焼き直す。本物の build には書かない。 python gi_yaki.py <世界の根（game・design）> <出す assets/world> x0,z0,x1,z1 [...]   前の結果は 自分の GB/build/gi_last.npy（無ければ本物から写す）"""
import sys,os,json,zlib,shutil,io,numpy as np
R='/home/user/project_CLEF/choso';T=os.path.abspath(sys.argv[1]);O=os.path.abspath(sys.argv[2]);RC=[list(map(float,a.split(','))) for a in sys.argv[3:]];sys.argv=['x'];sys.path[:0]=[R+'/tools',R+'/tools/fill'];import sashikae as SK,bake_gi
GB='/tmp/claude-0/s/678062605581/scratchpad/tomo/GB';os.makedirs(GB+'/build',exist_ok=True);assert os.path.realpath(GB+'/build')==GB+'/build'
if os.path.islink(GB+'/game'): os.unlink(GB+'/game')
os.symlink(T+'/game',GB+'/game');shutil.copy(R+'/build/gi_last.npy',GB+'/build/gi_last.npy');bake_gi.ROOT=GB
YB,YR=-64.,640.;W=T+'/game/assets/world';ix=json.load(open(W+'/index.json'));K=ix['kinds'];un=lambda n:zlib.decompress(open(W+'/'+n,'rb').read(),-15)
d=un('inst.bin');off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*YR+YB
from scipy.spatial.transform import Rotation as Ro
q=r['q'].astype(np.float64);q/=np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-9);e=Ro.from_quat(q).as_euler('YXZ');SK_=('greyrock','mossrock','branch','boulder','cliff_','face_','tree','slab_a','shorerock','salt_pillar','coral','pine','willow','mangrove','roots','log_','stump')
I=[(K[r['k'][i]],x[i],y[i],z[i],e[i,0],r['s'][i]/8192,e[i,1],e[i,2]) for i in range(len(r)) if not K[r['k'][i]].startswith(SK_) and K[r['k'][i]] not in('rock3','grave','bones')]
b=np.frombuffer(un('height.bin'),np.uint8);n2=2561*2561;zz=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8);dd=(zz>>1)^-(zz&1);h=((np.cumsum(np.cumsum(dd.reshape(2561,2561),0),1)&65535)*YR/65535+YB).astype(np.float32)
s=np.frombuffer(un('shade.bin'),np.uint8).reshape(4,1281,1281).astype(np.int64);d0=np.cumsum(s[0]|s[1]<<8,1)&65535;E1=((d0+(s[2]|s[3]<<8))/65535*YR+YB).astype(np.float32)
z_=np.load(R+'/build/world.npz');reg=z_['reg'].astype(np.float32)
for rc in RC: g=bake_gi.run(h,E1,reg,I,ix['materials'],print,rc)
p=np.load(R+'/build/gi_last.npy').astype(np.float32);print('変わった目',int((abs(g-p).max((0,3))>.02).sum()),'最大の差',round(float(abs(g-p).max()),2));G=bake_gi.pack(g);_=[(l,c) for l in(0,1,3,4) for c in range(4)]+[(l,c) for l in(2,5) for c in range(2)]
from PIL import Image;from split_gi import split;D={}
for i in range(5):
    A_=np.zeros((2592,2592),np.uint8)
    for k in range(4): l,c=_[i*4+k];A_[(k//2)*1296:(k//2+1)*1296,(k%2)*1296:(k%2+1)*1296]=np.pad(G[l,:,:,c],((0,15),(0,15)),'edge')
    b=io.BytesIO();Image.fromarray(A_).convert('RGB').save(b,'WEBP',quality=95,method=4);D[f'gi{i}.webp']=b.getvalue()
D.update(split([G[l,:,:,c] for l,c in _]));n=0
for k,v in D.items():
    f=O+'/'+k;old=open(f,'rb').read() if os.path.exists(f) else b''
    if k.startswith('gi/'):      # 四角に触れない区画は、前のままにする（配り直しを減らす）
        j,i=map(int,k[3:-5].split('_'));x0,z0=i*640-2560,j*640-2560
        if not any(x0<rc[2]+80 and x0+660>rc[0]-80 and z0<rc[3]+80 and z0+660>rc[1]-80 for rc in RC): continue
    if v!=old: os.makedirs(os.path.dirname(f),exist_ok=True);open(f+'.t','wb').write(v);os.replace(f+'.t',f);n+=1
print('書いた',n)
