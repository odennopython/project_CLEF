import json,zlib,sys,numpy as np
G='/home/user/project_CLEF/choso/game';sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');a=sys.argv[:];sys.argv=['x'];import sashikae as SK
IX=json.load(open(G+'/assets/world/index.json'));d=zlib.decompress(open(G+'/assets/world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));x=t%20*256-2560+r['x']/65535*256+251;z=t//20*256-2560+r['z']/65535*256+635;y=r['y']/65535*640-64
x0,x1,z0,z1=map(float,a[1:5]);m=(x>x0)&(x<x1)&(z>z0)&(z<z1)
for i in sorted(np.nonzero(m)[0],key=lambda i:(z[i],x[i])): print(IX['kinds'][r['k'][i]],round(x[i],1),round(z[i],1),'y',round(y[i],2),'s',round(r['s'][i]/8192,2),'f',r['f'][i])
