"""段の下見：地面も一緒に。 python dan_mie.py out.png"""
import sys,json,math,numpy as np;out=sys.argv[1];only=sys.argv[2:];sys.argv=['x']
import dan as D,miru
z0=np.load('kitc/dan_kane.npz')
for n,(X,Z,Y,a,k) in D.OKI.items():
    g=D.loc(n);R=14. if n!='dan_michi' else 24.;ox=-9 if n=='dan_michi' else 0;s=.5;xs=np.arange(-R+ox,R+ox+.1,s);zs=np.arange(-9,9.1,s);nx,nz=len(xs),len(zs);P=np.array([[x,g(x,z),z] for z in zs for x in xs],'f4');H=P[:,1].reshape(nz,nx);gz,gx=np.gradient(H,s);N=np.stack([-gx,np.ones_like(gx),-gz],-1);N/=np.linalg.norm(N,axis=-1)[...,None];Nq=np.concatenate([np.round(N.reshape(-1,3)*127),np.full((nx*nz,1),127)],1).astype('i1');I=np.array([t for j in range(nz-1) for i in range(nx-1) for t in(j*nx+i,(j+1)*nx+i,(j+1)*nx+i+1,j*nx+i,(j+1)*nx+i+1,j*nx+i+1)],'u4');mat='snow' if k in 'ad' else 'basalt';np.savez(f'kitc/tmp_{n}.npz',P=P,N=Nq,I=I,g=json.dumps([[mat,0,len(I)]]))
V=dict(dan_kane=[([5,.5,10],[0,-1,0]),([-1,3.5,-5],[0,-1.5,3])],dan_kuro=[([-7,-1.5,11],[-1,.3,0]),([4.5,6.5,-5.5],[-1,-1,2])],dan_michi=[([-2,3,15],[-9,5,0]),([1.5,1.6,.3],[-9,6,-.5]),([-22,14.5,5],[-9,4,0])],dan_tana=[([5,.0,9],[0,-1,0]),([-1.8,2.2,-4.0],[0,-.8,2])])
S=[dict(put=[[n,0,0,0,0],['tmp_'+n,0,0,0,0]],eye=e,look=l,fov=70) for n in V if not only or n in only for e,l in V[n]]
from PIL import Image
im=[miru.scene(s) for s in S];c=2;o=Image.new('RGB',(852*c,397*((len(im)+1)//c)))
for i,q in enumerate(im): o.paste(q,(852*(i%c),397*(i//c)))
o.save(out)
