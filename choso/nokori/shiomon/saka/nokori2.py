import os,sys,json,numpy as np
G=sys.argv[1];H0='.';sys.argv=['x',G];sys.path.insert(0,'.');src=open('uki.py').read();exec(src[:src.index("if __name__=='__main__':")]);E=src[src.index("    bf={};MS={}"):src.index("    m=np.flatnonzero")];exec('\n'.join(l[4:] for l in E.split('\n')))
def comp(q,yaw=0,dx=0,dz=0,only=None):
    n=kn[r['k'][q]];Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);Rm=Ro.from_euler('y',yaw).as_matrix()@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix();s=r['s'][q]/8192;y1=gr(np.array([x[q]+dx]),np.array([z[q]+dz]))[0]+y[q]-gr(x[q:q+1],z[q:q+1])[0];P=Q@Rm.T*s+[x[q]+dx,y1,z[q]+dz];return P,C,k,ar

import zlib
A2='/home/user/project_CLEF/choso/game/assets/';d2=zlib.decompress(open(A2+'world/inst.bin','rb').read(),-15);o2=np.frombuffer(d2[:1604],'<u4');r2=np.frombuffer(d2[1604:],SK.D);t2=np.repeat(np.arange(400),np.diff(o2))
def moto(q):
    w=np.flatnonzero((r2['k']==r['k'][q])&(t2==t[q])&(np.abs(r2['x'].astype(int)-r['x'][q])<2)&(np.abs(r2['z'].astype(int)-r['z'][q])<2));assert len(w)==1,w;return int(w[0])
U=json.load(open('ugoki2.json'));U=dict(ugoki=[[moto(m[0])]+m[1:] for m in U['ugoki']],keshi=[moto(q) for q in U['keshi']]);json.dump(U,open('ugoki2.json','w'));print(U)
