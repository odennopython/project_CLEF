import sys,json,zlib,re
sys.argv,av=[sys.argv[0],'x'],sys.argv[1:]
import os;sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))+'/..',os.path.dirname(os.path.abspath(__file__))+'/../togari']
import numpy as np
T='/tmp/claude-0/s/678062605581/scratchpad/tomo/T16/game';IX=json.load(open(T+'/assets/world/index.json'))
D=None
src=open(os.path.dirname(os.path.abspath(__file__))+'/hako.py').read()
sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
d=zlib.decompress(open(T+'/assets/world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t_=np.repeat(np.arange(400),np.diff(off));x=t_%20*256-2560+r['x']/65535*256;z=t_//20*256-2560+r['z']/65535*256;y=r['y']/65535*640-64
kn=IX['kinds']
for a in av:
    X,Z=map(float,a.split(','));h=np.hypot(x-X,z-Z);print('##',a)
    for i in np.argsort(h)[:9]: print('  ',kn[r[i][[n for n in r.dtype.names if n in('k','kit','m')][0]]],round(h[i],1),round(x[i],1),round(z[i],1),'y',round(y[i],1))
