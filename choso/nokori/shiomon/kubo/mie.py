import sys,json,os,numpy as np;H='/tmp/claude-0/s/678062605581/scratchpad/tomo/kubo';sys.path.insert(0,H+'/../mejirushi');out=sys.argv[1];sys.argv=['x'];os.makedirs(H+'/kitc',exist_ok=True)
HM=H+'/w/design/regions/shima_src';J=json.load(open(HM+'/bin/hama_kit.json'));bn=open(HM+'/bin/hama_suna.bin','rb').read();json.dump(dict(mat={**J['materials'],'suna_ji':dict(tex='blacksand',scale=.3,bump=1.,tint=[6.7,6.0,4.9])},part={}),open(H+'/kitc/meta.json','w'))
for n,e in J['kit'].items():
    o,v,i=e['o'],e['v'],e['i'];P=np.frombuffer(bn,'<f4',v*3,o).reshape(-1,3);o+=v*12;N=np.frombuffer(bn,'i1',v*4,o).reshape(-1,4);o+=v*4;U=np.frombuffer(bn,'<u2',v*2,o).reshape(-1,2);o+=v*4;I=np.frombuffer(bn,'<u2',i,o);np.savez(f'{H}/kitc/{n}.npz',P=P,N=N,U=U,I=I.astype('u4'),g=json.dumps(e['g']))
import miru;miru.H0=H;miru.MA.update(json.load(open(H+'/kitc/meta.json'))['mat'])
z=np.load(H+'/w/design/fine/shima_hama.npz');G=z['h'].astype(float);nz,nx=G.shape;x0,z0=float(z['x0'])+1147,float(z['z0'])-2165;P=np.array([[x0+i*.5,G[j,i],z0+j*.5] for j in range(nz) for i in range(nx)],'f4');gz,gx=np.gradient(G,.5);N=np.stack([-gx,np.ones_like(gx),-gz],-1);N/=np.linalg.norm(N,axis=-1)[...,None];N=np.c_[np.round(N.reshape(-1,3)*127),np.full(nz*nx,127)].astype('i1');jj=range(int((-12-z0)*2),int((34-z0)*2));ii=range(int((-16-x0)*2),int((24-x0)*2));I=np.array([t for j in jj for i in ii for t in(j*nx+i,(j+1)*nx+i,(j+1)*nx+i+1,j*nx+i,(j+1)*nx+i+1,j*nx+i+1)],'u4');np.savez(H+'/kitc/tmp_ji.npz',P=P,N=N,I=I,g=json.dumps([['suna_ji',0,len(I)]]))
PUT=json.load(open(HM+'/hama/suna.json'));K=lambda n:np.load('/home/user/project_CLEF/choso/x') 
Q=[['tmp_ji',0,0,0,0]]+[[b['m'],b['x']+1147,b['y'],b['z']-2165,0] for b in PUT]
g=lambda x,q:float(G[int(round((q-z0)*2)),int(round((x-x0)*2))])
cx,cz=2.5,9.1
def eye(x,q,h=2.3): return [x,g(x,q)+h,q]
V=[(eye(11.6,17.0),[cx,6.6,cz]),(eye(10.0,12.0),[cx,6.3,cz]),(eye(cx+6.2,cz+1.2),[cx-3,6.8,cz-1]),(eye(cx-.5,cz-5.2),[cx,6.8,cz+4]),(eye(cx,cz+5.2),[cx,7.,cz-4]),([cx+2,24,cz+15],[cx,6,cz])]
from PIL import Image
im=[miru.scene(dict(put=Q,eye=e,look=l,fov=75)) for e,l in V];c=2;o=Image.new('RGB',(852*c,397*((len(im)+1)//c)))
for i,q in enumerate(im): o.paste(q,(852*(i%c),397*(i//c)))
o.save(out)
