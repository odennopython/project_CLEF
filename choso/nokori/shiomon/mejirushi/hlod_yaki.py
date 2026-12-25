"""（目印つき）遠景の合成形を、いまの置き場所（inst.bin）から作り直す。照り返しと影は前の焼きのまま。 python hlod_yaki.py <世界の assets/world> <出す先>   本物の build には書かない"""
import sys,zlib,json,numpy as np,time
R='/home/user/project_CLEF/choso';W,O=sys.argv[1:3];NM=sys.argv[3:];sys.argv=['x'];sys.path[:0]=[R+'/tools',R+'/tools/fill'];import sashikae as SK,bake_hlod,bake_gi,os;GB='/tmp/claude-0/s/678062605581/scratchpad/tomo/GB';os.path.islink(GB+'/game') and os.unlink(GB+'/game');os.symlink(os.path.abspath(W+'/../..'),GB+'/game');bake_gi.ROOT=GB;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import okiba
YB,YR=-64.,640.;ix=json.load(open(W+'/index.json'));K=ix['kinds'];un=lambda n:zlib.decompress(open(W+'/'+n,'rb').read(),-15)
K=[k if isinstance(k,str) else k.get('m') or k.get('id') for k in K]
d=un('inst.bin');off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off))
s=np.frombuffer(un('shade.bin'),np.uint8).reshape(4,1281,1281).astype(np.int64);d0=np.cumsum(s[0]|s[1]<<8,1)&65535;E1=(d0+(s[2]|s[3]<<8)).astype(np.float32)/65535*YR+YB
h=np.load(R+'/build/world.npz')['h'].astype(np.float32);g=np.load(R+'/build/gi_last.npy').astype(np.float32);print('gi',g.shape,'影',E1.min(),E1.max(),K[:4])
x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*YR+YB;sc=r['s']/8192 if SK.__dict__.get('SS') is None else r['s']/SK.SS
from scipy.spatial.transform import Rotation as Ro
q=r['q'].astype(np.float64);q/=np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-9);e=Ro.from_quat(q).as_euler('YXZ')
I=[(K[r['k'][i]],x[i],y[i],z[i],e[i,0],sc[i],e[i,1],e[i,2],int(r['f'][i])) for i in range(len(r))]
# 仕掛けが持つ動く部品（梁・皿）は、遠景では止まった形で入れる
SI={s['id']:s for s in ix['sites']}
for nm in NM:
    O_=okiba.OKIBA[nm];s_=SI[O_['site']]
    if 'toosugi' in O_:
        for n,px,py,pz,a,rx,rz in O_['toosugi'](s_): X=s_['x']+px;Z=s_['z']+pz;I.append((n,X,py,Z,a,1.,rx,rz,0));t=np.append(t,int((Z+2560)//256)*20+int((X+2560)//256));print('止まった形',n,round(X),round(py,1),round(Z))
c=zlib.compressobj(9,zlib.DEFLATED,-15);sys.path.insert(0,os.environ.get('HLT',R+'/tools'));import hlod_kata;assert '半径4m' in open(hlod_kata.__file__).read(),'古い hlod_kata';MT_=ix['materials'] if isinstance(ix['materials'],dict) else json.load(open(R+'/design/kit.json')).get('materials',{});b=hlod_kata.run(I,t,MT_,h,E1,g,YB,YR,'/tmp/claude-0/s/678062605581/scratchpad/tomo/hl');open(O,'wb').write(c.compress(b)+c.flush());print('書いた',O,len(b))
