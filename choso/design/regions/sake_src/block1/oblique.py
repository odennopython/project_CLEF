"""素の土地を斜め上から見る（物は無い）。 oblique.py 出力 向き(度) 仰角 [x0 z0 x1 z1]"""
import numpy as np, sys, math, os
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
H=os.path.dirname(os.path.abspath(__file__)); D=np.load(H+'/land.npz'); h=D['h'].astype('f8'); man=D['man']; S=.5
def render(out,az,el,box=None,W=1500,Hh=900,water=None,cen=None,span=None):
    n,m=h.shape; a=math.radians(az); e=math.radians(el); fx,fz=math.sin(a),-math.cos(a); rx,rz=math.cos(a),math.sin(a)   # az=0 で北を向いて見る
    cx,cz=cen or (-1060,-835); sp=span or 370; px=sp/W; im=np.zeros((Hh,W,3)); im[:]=[150,165,178]
    u=(np.arange(W)-W/2)*px; steps=np.arange(-280,280,.35)   # 奥から手前へ画家の順に塗る
    col0=np.array({'k':0} and [[172,160,128],[126,120,112],[108,104,100],[150,142,128],[140,120,92],[118,104,84],[96,92,84]])
    gz,gx=np.gradient(h,S); g=np.hypot(gx,gz); nx,ny,nz=-gx,np.ones_like(h),-gz; l=1/np.sqrt(nx**2+ny**2+nz**2); sun=np.array([.656,.52,-.656]); sun/=np.linalg.norm(sun); sh=np.clip((nx*sun[0]+ny*sun[1]+nz*sun[2])*l,0,1)*.85+.28; ao=np.clip(1+(h-gaussian_filter(h,9))*.05,.6,1.2)
    yb=np.full(W,Hh+5.) ; H_=[]
    zbuf=np.full((Hh,W),-1e9)
    top=np.full(W,Hh)
    for s in steps[::1]:   # 手前から奥へ：手前に隠れた所は塗らない
        X=cx+fx*s+rx*u; Z=cz+fz*s+rz*u; i=(Z+1010)/S; j=(X+1210)/S; ok=(i>=0)&(i<n-1)&(j>=0)&(j<m-1)
        if not ok.any(): continue
        y=np.where(ok,map_coordinates(h,[np.clip(i,0,n-1),np.clip(j,0,m-1)],order=1),-99); wy=np.full(W,False)
        if water is not None: wy=ok&(y<water); y=np.where(wy,water,y)
        v=Hh*.52-((y-8)*math.cos(e)+s*math.sin(e))/px
        ii,jj=np.clip(i,0,n-1).astype(int),np.clip(j,0,m-1).astype(int); c=np.where((g[ii,jj]>1.)[:,None],np.array([[134,118,98]]),np.where((h[ii,jj]<-38)[:,None],np.array([[176,166,146]]),np.where((h[ii,jj]>5)[:,None],np.array([[138,140,100]]),np.array([[152,142,120]])))).astype(float)
        M=man[ii,jj]; 
        for q in range(1,7): c[M==q]=col0[q]
        c=c*(sh*ao)[ii,jj][:,None]; c[wy]=[70,104,118]
        for k in np.where(ok&(v<top))[0]:
            a0=max(0,int(v[k])); b0=min(Hh,int(top[k])); 
            if a0<b0: im[a0:b0,k]=c[k]
            top[k]=min(top[k],v[k])
    Image.fromarray(np.clip(im,0,255).astype('u1')).save(out)
if __name__=='__main__': render(sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),water=float(sys.argv[4]) if len(sys.argv)>4 else None)
