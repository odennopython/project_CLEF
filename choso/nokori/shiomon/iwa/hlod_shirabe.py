import sys,zlib,numpy as np
sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');sys.argv=['x'];import sashikae as SK,json
def rd(p):
    d=zlib.decompress(open(p,'rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));return r,t
R='/home/user/project_CLEF/choso/game/assets/world/'
ix=json.load(open(R+'index.json'));print([k for k in ix][:30])
a,ta=rd(R+'inst.bin');b,tb=rd('U15_iwa/assets/world/inst.bin');print(len(a),len(b),a.dtype)
q=json.load(open('iwa/naoshi.json'));M=ix.get('mods') or ix.get('modules') or ix.get('kinds')
c=[(np.hypot(np.hypot(e['x']-X,e['z']-Z),e['y']-Y),M[a['k'][e['i']]] if M else a['k'][e['i']],X,Z) for e in q if e['how'] not in('外','消') for i in[e['i']] for X in[ta[i]%20*256-2560+a['x'][i]/65535*256] for Z in[ta[i]//20*256-2560+a['z'][i]/65535*256] for Y in[a['y'][i]/65535*640-64]]
cl=[v for v in c if str(v[1]).startswith('cliff')];m=np.array([v[0] for v in cl]);print('cliff',len(cl),[(th,int((m>th).sum())) for th in(.5,1,2,4,8,15)]);T={(int((v[2]+2560)//256),int((v[3]+2560)//256)) for v in cl if v[0]>1};print('tiles >1m',len(T))
from collections import Counter;print(Counter(str(v[1]) for v in c).most_common(20))
