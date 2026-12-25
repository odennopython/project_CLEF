import sys,json,numpy as np;sys.path.insert(0,'/tmp/claude-0/s/678062605581/scratchpad/tomo/mejirushi');out=sys.argv[1];sys.argv=['x']
import miru;H='/tmp/claude-0/s/678062605581/scratchpad/tomo/ume';miru.H0=H;o=json.load(open(H+'/../mizo/ana_mae.json'));G=np.array(o['raw']);nz,nx=G.shape
P=np.array([[-1160+i*.25+1143,G[j,i]-39,1936+j*.25-1963] for j in range(nz) for i in range(nx)],'f4');gz,gx=np.gradient(G,.25);N=np.stack([-gx,np.ones_like(gx),-gz],-1);N/=np.linalg.norm(N,axis=-1)[...,None];N=np.c_[np.round(N.reshape(-1,3)*127),np.full(nz*nx,127)].astype('i1')
I=np.array([t for j in range(12,128) for i in range(36,110) for t in(j*nx+i,(j+1)*nx+i,(j+1)*nx+i+1,j*nx+i,(j+1)*nx+i+1,j*nx+i+1)],'u4');np.savez(H+'/kitc/tmp_ji.npz',P=P,N=N,I=I,g=json.dumps([['rock',0,len(I)]]))
Q=[['tmp_ji',0,0,0,0],['v_ume_oyabashira',0,0,0,0],['v_ume_fuchi',3,-1,.5,0],['v_ume_san',3.3,20.1,-16.2,0]]
V=[([1.8,1.4,2.6],[-.2,-.6,-.3]),([-.3,2.8,-3.2],[.1,-.6,1.2]),([4.5,1.,3.6],[2.6,-1.6,0]),([8,-6,3],[3,-2.5,.4]),([5.2,22.2,-13.],[3,19.9,-16.6]),([4.6,22.6,-19.6],[3.1,19.8,-16.2])]
from PIL import Image
im=[miru.scene(dict(put=Q,eye=e,look=l,fov=75)) for e,l in V];c=2;o=Image.new('RGB',(852*c,397*((len(im)+1)//c)))
for i,q in enumerate(im): o.paste(q,(852*(i%c),397*(i//c)))
o.save(out)
