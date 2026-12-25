"""対の石段を、自分の描き手で見る。 python mi.py out.png '[{"eye":[x,目の高さ,z],"look":[x,y,z],"fov":75}]'（場の真ん中から）"""
import sys,os,json,subprocess;import numpy as np
H=os.path.dirname(os.path.abspath(__file__));out,v=sys.argv[1:3];sys.argv=['x'];sys.path.insert(0,H);import tochi as TC;D_=TC.tsukuru('narabi');OY=297.;OX=-446.;OZ=-1880.
src=open(H+'/../shiomon/kit/miru.py').read().replace("H0=os.path.dirname(os.path.abspath(__file__))","H0="+repr(H));open(H+'/miru_.py','w').write(src)
def jimen(cx,cz,R=30):
    x=np.arange(max(D_['X0']-OX,cx-R),min(D_['X0']-OX+(D_['nx']-1)*.5,cx+R),.5);z=np.arange(max(D_['Z0']-OZ,cz-R),min(D_['Z0']-OZ+(D_['nz']-1)*.5,cz+R),.5);X,Z=np.meshgrid(x,z);Y=TC._at(D_,D_['Q'],X+OX,Z+OZ)-OY;gz,gx=np.gradient(Y,.5);N=np.stack([-gx,np.ones_like(Y),-gz],-1);N/=np.linalg.norm(N,axis=-1)[...,None];P=np.stack([X,Y,Z],-1).reshape(-1,3);b=len(x);F=[];G=[]
    for j in range(len(z)-1):
        for i in range(b-1): p=j*b+i;(F if N.reshape(len(z),b,3)[j,i,1]>.7 else G).extend([(p,p+b,p+b+1),(p,p+b+1,p+1)])
    I=np.array(F+G,'u4').reshape(-1);np.savez(H+'/kitc/tmp_ji.npz',P=P.astype('f4'),N=np.concatenate([np.round(N.reshape(-1,3)*127),np.full((len(P),1),115)],1).astype('i1'),I=I,g=json.dumps([['snow',0,len(F)*3],['rock',len(F)*3,len(G)*3]]))
f=[]
for i,q in enumerate(json.loads(v)):
    e=q['eye'];jimen((e[0]+q['look'][0])/2,(e[2]+q['look'][2])/2,q.get('R',30));y=float(TC._at(D_,D_['Q'],e[0]+OX,e[2]+OZ))-OY+e[1];s=dict(put=[['tmp_ji',0,0,0,0]]+[[n,0,0,0,0] for n in('shimo_koori_dan',)],eye=[e[0],y,e[2]],look=q['look'],fov=q.get('fov',75));o=out.replace('.png',f'_{i}.png');subprocess.run([sys.executable,H+'/miru_.py',o,json.dumps([s])]);f.append(o)
from PIL import Image;im=[Image.open(o) for o in f];w=Image.new('RGB',(im[0].width,sum(i.height for i in im)));y=0
for i in im: w.paste(i,(0,y));y+=i.height
w.save(out)
