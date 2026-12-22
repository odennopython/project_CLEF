"""地形。513x513・1m間隔。高さuint16 / 道 / 遮蔽 を1つの bin に。道筋は level.json と共有する。"""
import numpy as np, json, os
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); LV=json.load(open(HERE+'/../game/assets/level.json')); N=513
z,x=np.mgrid[-256:257,-256:257].astype(np.float32)
r=np.random.default_rng(5)
def nz(f,seed):
    q=np.random.default_rng(seed); n=int(512*f)+3; g=q.random((n,n)); from scipy.ndimage import map_coordinates
    return map_coordinates(g,[(z+256)*f+.5,(x+256)*f+.5],order=3,mode='nearest')*2-1
def fbm(f,o,s,rid=False):
    a=.5;t=0
    for i in range(o):
        v=nz(f,s+i); v=1-2*np.abs(v) if rid else v; t=t+a*v; f*=2.; a*=.5
    return t
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
wx=x+14*fbm(.018,3,1); wz=z+14*fbm(.018,3,9)
d=np.hypot(wx/92,(wz+82)/112)
hill=np.interp(d,[0,.55,.72,.80,.93,1.02,1.2],[23,22,20,13.5,10.,3.2,.6])
rough=fbm(.03,5,20,True); hill=hill+rough*3.2*S(.5,.75,d)*S(1.25,.95,d)
ch=np.abs(fbm(.012,3,40)); flat=.55+.5*fbm(.03,4,30)-2.2*S(.10,.0,ch)
h=np.where(d<1.02,np.maximum(hill,flat),flat+np.maximum(hill-.6,0))
sea=np.hypot(x/215,(z-20)/245); h=h-9*S(.78,1.05,sea)
isl=np.hypot(wx*.95,(wz-207))/26; h=np.maximum(h,6.2*S(1.25,.35,isl)+rough*1.2*S(1.3,.8,isl)-1.4*(isl>1.3)*9)
for cx,cz,R,H in LV['mounds']: q=np.hypot(wx-cx,wz-cz)/R; h=np.maximum(h,H*S(1.2,.3,q)+rough*H*.25*S(1.3,.6,q)-9*(q>1.25))
for cx,cz,R,D in LV['pools']: q=np.hypot(x-cx,z-cz)/R; h=np.minimum(h,D+(h-D)*S(.55,1.,q))
path=np.zeros_like(h)
for P in LV['paths']:
    wd=P.get('w',3.); best=np.full(h.shape,1e9); hh=np.zeros_like(h); pts=P['p']
    for a,b in zip(pts,pts[1:]):
        ax,az,ay=a; bx,bz,by=b; dx,dz=bx-ax,bz-az; t=np.clip(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1); q=np.hypot(x-ax-t*dx,z-az-t*dz); m=q<best; best=np.where(m,q,best); hh=np.where(m,ay+(by-ay)*t,hh)
    hh=gaussian_filter(hh,2.); w=S(wd*2.6,wd,best+1.2*fbm(.12,2,60)); h=h*(1-w)+(hh+.12*fbm(.2,3,70))*w; path=np.maximum(path,S(wd*1.25,wd*.35,best+1.5*fbm(.15,3,80)))
for X0,X1,Z0,Z1,H,e in LV['flats']:
    q=np.maximum(np.maximum(X0-x,x-X1),np.maximum(Z0-z,z-Z1)); w=S(e,0,q); h=h*(1-w)+H*w
h=h+.10*fbm(.25,3,90)*(1-path); h=gaussian_filter(h,.6)
occ=np.clip(1-(gaussian_filter(h,5)-h)*.16-(gaussian_filter(h,14)-h)*.06,.3,1)
u=np.round((h+12)/48*65535).clip(0,65535).astype('<u2')
open(HERE+'/../game/assets/terrain.bin','wb').write(u.tobytes()+(path*255).astype(np.uint8).tobytes()+(occ*255).astype(np.uint8).tobytes())
gy,gx=np.gradient(h); sh=np.clip(.55-gx*.5+gy*.5,0,1); im=np.stack([sh]*3,-1)*np.where((h<-.6)[...,None],[.3,.45,.8],np.where((h<2.6)[...,None],[.8,.75,.6],[.75,.85,.65])); im=im*(1-.4*path[...,None]); print(h.min(),h.max())
