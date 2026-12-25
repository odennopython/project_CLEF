"""naoshi.json を inst.bin へ。 python kaku.py <元のinst.bin> <出す先>"""
import sys,json,zlib,numpy as np
sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');a=sys.argv[:];sys.argv=['x'];import sashikae as SK
d=zlib.decompress(open(a[1],'rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D).copy();t=np.repeat(np.arange(400),np.diff(off)).copy();n=0
for q in json.load(open('naoshi.json')):
    if q['how']=='外': continue
    i=q['i']
    if q['how']=='消': r['s'][i]=0;continue
    tx=int(np.clip((q['x']+2560)//256,0,19));tz=int(np.clip((q['z']+2560)//256,0,19));t[i]=tz*20+tx;r['x'][i]=round((q['x']+2560-tx*256)/256*65535);r['z'][i]=round((q['z']+2560-tz*256)/256*65535);r['y'][i]=round((q['y']+64)/640*65535);r['s'][i]=round(q['s']*8192);r['q'][i]=np.round(np.array(q['q'])*32767);n+=1
import os
for q in json.loads(os.environ.get('KESU','[]')): i=int(np.argmin(np.hypot(t%20*256-2560+r['x']/65535*256-q[0],t//20*256-2560+r['z']/65535*256-q[1])));r['s'][i]=1;print('見えなくした',i)
ke=r['s']>0;r,t=r[ke],t[ke]
cx=np.clip(r['x']/65535*256//32,0,7).astype(int);cz=np.clip(r['z']/65535*256//32,0,7).astype(int);o=np.lexsort((r['k'],cz*8+cx,t));r,t=r[o],t[o];h=np.searchsorted(t,np.arange(401)).astype('<u4');c=zlib.compressobj(9,zlib.DEFLATED,-15);open(a[2],'wb').write(c.compress(h.tobytes()+r.tobytes())+c.flush());print('書いた',n)
