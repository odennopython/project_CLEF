import sys; sys.path.insert(0,'/home/user/project_CLEF/choso/tools')
import numpy as np, json, fine, cliff
from PIL import Image
R='/home/user/project_CLEF/choso'; H0=2560
z=np.load(R+'/build/world.npz'); hq=z['h'].astype(np.float32); path=z['path'].astype(np.float32)
KIT=json.load(open(R+'/design/kit.json'))
CF=cliff.Cliff(R,hq,path,None,KIT)
def raw0(x,z_):
    from scipy.ndimage import map_coordinates
    return map_coordinates(hq,[(np.asarray(z_)+H0)/2,(np.asarray(x)+H0)/2],order=1,mode='nearest')
W0=CF.W.copy(); FN=fine.Fine(R,raw0,print,CF)
x0,z0,x1,z1=-1300,1750,-1030,2070; s=np.s_[(z0+H0)//2:(z1+H0)//2,(x0+H0)//2:(x1+H0)//2]
M=np.zeros(hq.shape,np.uint8)
for (tx,tz),m in zip(FN.t,FN.M): M[tz*16:tz*16+17,tx*16:tx*16+17]=m[::4,::4]
st=CF.sl[s]>1.0
im=np.zeros(st.shape+(3,),np.uint8); im[...]=60; im[st]=[150,150,150]; im[W0[s]>.5]=[255,255,255]; im[CF.auth[s]&st]=[200,120,40]; im[(M[s]==7)&st]=[40,200,60]; im[(M[s]==1)&st]=[200,40,200]; im[CF.guard[s]&st]=[220,30,30]; im[CF.W[s]>.5]=[120,180,255]
Image.fromarray(im).resize((im.shape[1]*6,im.shape[0]*6),0).save('/tmp/claude-0/s/678062605581/scratchpad/w2/t/cm.png')
