import json,sys,numpy as np
from PIL import Image,ImageDraw
R='/home/user/project_CLEF/choso/'
Z=np.load(R+'build/world.npz'); print(list(Z.keys()),[Z[k].shape for k in Z.keys()][:8])
h=np.load('h2.npy'); reg=Z['reg'].argmax(-1); print(reg.shape)
x0,z0,x1,z1=[float(v) for v in sys.argv[1:5]]; S=int(sys.argv[5]) if len(sys.argv)>5 else 4
from scipy.ndimage import map_coordinates as mc
W,Hh=int((x1-x0)*S),int((z1-z0)*S); X,Y=np.meshgrid(x0+np.arange(W)/S,z0+np.arange(Hh)/S)
g=mc(h,[(Y+2560)/2,(X+2560)/2],order=1); n=reg.shape[0]; r=mc(reg.astype(float),[(Y+2560)/5120*(n-1),(X+2560)/5120*(n-1)],order=0)
gy,gx=np.gradient(g,1/S); sl=np.hypot(gx,gy)
im=np.zeros((Hh,W,3),float); 
def c(m,a): im[m]=a
c(g<-.55-.9,(30,50,90)); c((g>=-1.45)&(g<1.85),(60,100,130)); c((g>=1.85)&(g<2.75),(110,140,130)); c(g>=2.75,(150,160,110)); c(g>=5,(180,175,130)); c(g>=9,(205,195,160)); im*=(1-.6*np.clip(sl-.2,0,1.2)/1.2)[...,None]; c2=(r!=1); im[c2]=im[c2]*.6+np.array([90,20,20])*.4
I=Image.fromarray(im.astype('u1')); d=ImageDraw.Draw(I); T=lambda x,z:((x-x0)*S,(z-z0)*S)
rd=json.load(open(R+'build/roads.json'))['roads']
for k,p in rd.items(): d.line([T(q[0],q[1]) for q in p],fill=(255,220,80),width=3)
D=json.load(open('ashi.json'))
for q in D['paths']: d.line([T(a[0],a[1]) for a in q['p']],fill=(255,150,60),width=2)
for s in D['sites']:
    if x0<s['x']<x1 and z0<s['z']<z1:
        a,b=T(s['x'],s['z']); q=s['r']*S; d.ellipse([a-q,b-q,a+q,b+q],outline=(255,255,255)); d.text((a+3,b),s['id'][5:],fill=(255,255,255)); print(s['id'],s['name'],s['kind'],s['x'],s['z'],s['r'],len(s['build']),[f['k'] for f in s['foes']],[(i['kind'],i['name']) for i in s['items']])
for v in range(int(x0),int(x1)+1,20):
    if v%20==0: a=T(v,0)[0]; d.line([a,0,a,Hh],fill=(0,0,0) if v%100==0 else (90,90,90)); d.text((a+1,1),str(v),fill=(255,255,0))
for v in range(int(z0),int(z1)+1,20):
    if v%20==0: a=T(0,v)[1]; d.line([0,a,W,a],fill=(0,0,0) if v%100==0 else (90,90,90)); d.text((1,a+1),str(v),fill=(255,255,0))
I.save('blk.png')
