import json,zlib,numpy as np,sys
sys.path.insert(0,'/home/user/project_CLEF/choso/tools/fill');import sashikae as SK
G='/home/user/project_CLEF/choso/game/assets/';IX=json.load(open(G+'world/index.json'));kn=IX['kinds'];KJ=json.load(open(G+'kit.json'))
d=zlib.decompress(open('/tmp/claude-0/s/678062605581/scratchpad/tomo/U15_iwa/assets/world/inst.bin','rb').read(),-15);off=np.frombuffer(d[:1604],'<u4');r=np.frombuffer(d[1604:],SK.D);t=np.repeat(np.arange(400),np.diff(off));x=t%20*256-2560+r['x']/65535*256;z=t//20*256-2560+r['z']/65535*256;y=r['y']/65535*640-64;s=r['s']/8192
def ray(cx,cz,a,nx,dmax=140):
    f=np.array([np.sin(a),np.cos(a)]);R=np.array([-f[1],f[0]]);dx=x-cx;dz=z-cz;D=dx*f[0]+dz*f[1];S=dx*R[0]+dz*R[1];rr=np.array([ (KJ.get(kn[k]) or {'r':1})['r'] for k in r['k']])*s
    q=np.flatnonzero((D>4)&(D<dmax)&(abs(S-nx*D)<rr)&(rr>.8)(rr>.8)&(y<112)&(y>70)(y<112)&(y>70)&(D<60))
    for i in q[np.argsort(D[q])][:22]: print('  ',kn[r['k'][i]],'距離',round(D[i]),'大きさ',round(rr[i],1),round(x[i],1),round(z[i],1),'y',round(y[i],1),'s',round(s[i],2))


for nx in(.06,.127,.25,.31,.03):print(nx);ray(1088.2,-1542.3,1.0,nx,160)
