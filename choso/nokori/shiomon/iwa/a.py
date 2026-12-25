import sys,json,zlib,numpy as np
sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
from scipy.spatial.transform import Rotation as Ro
G='/home/user/project_CLEF/choso/game/assets/';IX=json.load(open(G+'world/index.json'));K=json.load(open(G+'kit.json'));kn=[k if isinstance(k,str) else k.get('kind',k.get('name')) for k in IX['kinds']]
IWA=[k for k in kn if k.startswith(('boulder_','greyrock_','mossrock_','rock','slab_a','shorerock','coast_b','cliff_a','cliff_b','face_','slag')) and k in K]
d=zlib.decompress(open(G+'world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*640-64;s=r['s']/8192
out=[];meta=[];H={}
for k in IWA:
    e=K[k];b=open(G+e['f'],'rb').read();o=e['o'];P=np.frombuffer(b,'<f4',e['v']*3,o).reshape(-1,3).astype(float);H[k]=(P.min(0),P.max(0));idx=np.where(r['k']==kn.index(k))[0]
    if not len(idx): continue
    R=Ro.from_quat(r['q'][idx]/32767.).as_matrix()
    # 向きを付けた後の下の面：各つぶの点を 7×7 の升に分け、いちばん低い点
    for i,M in zip(idx,R):
        q=P@M.T*s[i];lo,hi=q.min(0),q.max(0);c=np.clip(((q[:,[0,2]]-lo[[0,2]])/(hi-lo)[[0,2]]*6.999).astype(int),0,6);c=c[:,0]*7+c[:,1];od=np.argsort(q[:,1]);u,f=np.unique(c[od],return_index=True);v=q[od[f]];tp=np.array([q[c==a,1].max() for a in u])
        meta.append([int(i),k,round(x[i],2),round(y[i],2),round(z[i],2),round(float(s[i]),3),len(u),round(float(hi[1]-lo[1]),2),round(float(max(hi[0]-lo[0],hi[2]-lo[2])),2),round(float(y[i]+lo[1]),2)]);out.append(np.c_[v[:,0]+x[i],v[:,1]+y[i],v[:,2]+z[i],tp+y[i]])
O=np.concatenate(out).astype('<f4');O.tofile('p.f4');json.dump(meta,open('m.json','w'));print(len(meta),len(O));from collections import Counter;print(Counter(m[1] for m in meta))
