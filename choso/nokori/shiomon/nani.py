import sys,json,zlib,numpy as np
sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');D=np.dtype([('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')])
T=sys.argv[1];cx,cz,R=map(float,sys.argv[2:5]);IX=json.load(open(T+'/assets/world/index.json'));d=zlib.decompress(open(T+'/assets/world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],D);t=np.repeat(np.arange(400),np.diff(off));x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*640-64
for i in np.nonzero(np.hypot(x-cx,z-cz)<R)[0]: print(IX['kinds'][r['k'][i]],round(x[i],1),round(y[i],1),round(z[i],1),'s',round(r['s'][i]/8192,2))
