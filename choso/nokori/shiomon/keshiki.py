"""塩門の全部を、自分の描き手で見る（地面つき）。 python keshiki.py out.png '[{"eye":[x,目の高さ,z],"look":[x,y,z],"fov":75}]'"""
import sys,os,json;import numpy as np
H=os.path.dirname(os.path.abspath(__file__));out,v=sys.argv[1:3];sys.argv=['x',H+'/../T16/game'];sys.path.insert(0,H)
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): import hako as HK,tochi as TC
sys.path.insert(0,H+'/kit');sys.argv=['x','/dev/null','[]']
src=open(H+'/kit/miru.py').read();src=src[:src.index("if __name__")] if "if __name__" in src else src
HF=TC.H*TC.w+TC.E0*(1-TC.w);KN=[f[:-4] for f in os.listdir(H+'/kit/kitc') if f.endswith('.npz')]
def jimen(cx,cz,R=46):
    x=np.arange(cx-R,cx+R,.5);z=np.arange(cz-R,cz+R,.5);n=len(x);Y=np.array([[TC.at(a,b,HF) for a in x] for b in z]);gz,gx=np.gradient(Y,.5);N=np.stack([-gx,np.ones_like(Y),-gz],-1);N/=np.linalg.norm(N,axis=-1)[...,None];X,Z=np.meshgrid(x,z);P=np.stack([X,Y,Z],-1).reshape(-1,3);i=np.arange((n-1)*(n-1));a=i//(n-1)*n+i%(n-1);F=np.concatenate([np.stack([a,a+n,a+n+1],1),np.stack([a,a+n+1,a+1],1)]);st=N[...,1].reshape(-1)[F].mean(1)<.72;F=np.concatenate([F[~st],F[st]]);k=int((~st).sum())*3
    np.savez(H+'/kit/kitc/tmp_ji.npz',P=P.astype('f4'),N=np.concatenate([np.round(N.reshape(-1,3)*127),np.full((len(P),1),115)],1).astype('i1'),I=F.reshape(-1).astype('u4'),g=json.dumps([['peat',0,k],['rock',k,len(F)*3-k]]))
S=[]
for q in json.loads(v):
    e=q['eye'];jimen((e[0]+q['look'][0])/2,(e[2]+q['look'][2])/2);y=TC.at(e[0],e[2],HF)+e[1];put=[['tmp_ji',0,0,0,0]]+[[a[0],a[1],a[2],a[3],a[4]] for a in HK.A if a[0] in KN and np.hypot(a[1]-e[0],a[3]-e[2])<48];S.append(dict(put=put,eye=[e[0],y,e[2]],look=q['look'],fov=q.get('fov',75)))
import subprocess;[subprocess.run([sys.executable,H+'/kit/miru.py',out.replace('.png',f'_{i}.png'),json.dumps([s])]) for i,s in enumerate(S)]
from PIL import Image;im=[Image.open(out.replace('.png',f'_{i}.png')) for i in range(len(S))];w=Image.new('RGB',(im[0].width,sum(i.height for i in im)));y=0
for i in im: w.paste(i,(0,y));y+=i.height
w.save(out)
