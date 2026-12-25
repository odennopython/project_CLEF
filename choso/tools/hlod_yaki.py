"""遠景の合成形（assets/world/hlod.bin）だけを、いまの置き場所（inst.bin）から作り直す。照り返しと影は前の焼きのまま。10〜60秒。置き物を足した・動かした後に回す。
python tools/hlod_yaki.py [出す先（既定は、この本物の game/assets/world/hlod.bin）]"""
import sys,os,zlib,json,time,numpy as np
R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/..');W=R+'/game/assets/world';O=sys.argv[1] if len(sys.argv)>1 else W+'/hlod.bin';sys.argv=['x'];sys.path[:0]=[R+'/tools',R+'/tools/fill'];import sashikae as SK,bake_hlod
from scipy.spatial.transform import Rotation as Ro
YB,YR=-64.,640.;ix=json.load(open(W+'/index.json'));K=[k if isinstance(k,str) else k.get('m') or k.get('id') for k in ix['kinds']];un=lambda n:zlib.decompress(open(W+'/'+n,'rb').read(),-15)
d=un('inst.bin');off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));s=np.frombuffer(un('shade.bin'),np.uint8).reshape(4,1281,1281).astype(np.int64);d0=np.cumsum(s[0]|s[1]<<8,1)&65535;E1=(d0+(s[2]|s[3]<<8)).astype(np.float32)/65535*YR+YB
h=np.load(R+'/build/world.npz')['h'].astype(np.float32);g=np.load(R+'/build/gi_last.npy').astype(np.float32);x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*YR+YB;q=r['q'].astype(np.float64);q/=np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-9);e=Ro.from_quat(q).as_euler('YXZ')
I=[(K[r['k'][i]],x[i],y[i],z[i],e[i,0],r['s'][i]/8192,e[i,1],e[i,2],int(r['f'][i])) for i in range(len(r))];M=ix['materials'] if isinstance(ix['materials'],dict) else json.load(open(R+'/design/kit.json')).get('materials',{})
b=bake_hlod.run(I,t,M,h,E1,g,YB,YR,root=R);c=zlib.compressobj(9,zlib.DEFLATED,-15);b=c.compress(b)+c.flush();open(O+'.t','wb').write(b);os.replace(O+'.t',O);print('書いた',O,'%.2fMB'%(len(b)/1e6))
