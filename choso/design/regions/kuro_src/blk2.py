# 区画の下図：等高線・道・拠点・場面を1mで描く。python blk.py x0 z0 x1 z1 out.png
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
x0,z0,x1,z1=map(float,sys.argv[1:5]); K=4.4; C='/home/user/project_CLEF/choso'
d=np.load('k2.npz'); h=d['h']; ox,oz=d['o']; P=d['path']; W,HH=int((x1-x0)*K),int((z1-z0)*K)
from scipy import ndimage
X,Z=np.meshgrid(x0+(np.arange(W)+.5)/K,z0+(np.arange(HH)+.5)/K); y=ndimage.map_coordinates(h,[(Z-oz)/2,(X-ox)/2],order=1); p=ndimage.map_coordinates(P.astype(float),[(Z-oz)/2,(X-ox)/2],order=1)
gx,gz=np.gradient(y,1/K); s=np.hypot(gx,gz); L=np.clip(.62+(-gx-gz)*.35,.2,1); c=np.stack([L*(120+4*(y-10)),L*(118+2*(y-10)),L*110],-1); c=np.where(p[...,None]>.4,c*.5+np.array([210,170,90])*.5,c); c=np.where((s>1.)[...,None],c*.6+np.array([200,40,30])*.4,c); c[(np.abs(y%2-1)>1-.02*np.maximum(s,.6))]*=.6
im=Image.fromarray(np.clip(c,0,255).astype('u1')); D=ImageDraw.Draw(im); f=ImageFont.load_default()
T=lambda a,b:((a-x0)*K,(b-z0)*K)
for v in np.arange(x0,x1+1,20): D.line([T(v,z0),T(v,z1)],fill=(90,90,130)); D.text(T(v+.5,z0+.5),str(int(v)),fill=(255,255,255),font=f)
for v in np.arange(z0,z1+1,20): D.line([T(x0,v),T(x1,v)],fill=(90,90,130)); D.text(T(x0+.5,v+.5),str(int(v)),fill=(255,255,255),font=f)
R=json.load(open('ar2/design/regions/kuro.json')); KM=json.load(open(C+'/design/kit.json'))['modules']
for t in R['sites']:
    if not(x0-50<t['x']<x1+50 and z0-50<t['z']<z1+50): continue
    a,b=T(t['x'],t['z']); D.ellipse([a-t['r']*K,b-t['r']*K,a+t['r']*K,b+t['r']*K],outline=(255,255,120)); D.text((a,b),t['id'][5:],fill=(255,255,120),font=f)
    for q in t['build']:
        u,v=T(t['x']+q['x'],t['z']+q['z']); k=KM.get(q['m'],{}); r=max(1.5,max((k.get('size') or [1.6]*3)[0],(k.get('size') or [1.6]*3)[2])/2*q.get('s',1)*K*.7); D.ellipse([u-r,v-r,u+r,v+r],outline=(120,255,255) if q.get('v') else (255,255,255))
    for q in t.get('vignettes',[]): u,v=T(t['x']+q['x'],t['z']+q['z']); r=q['r']*K; D.ellipse([u-r,v-r,u+r,v+r],outline=(90,220,90)); D.text((u,v),q['id'].split('_',1)[-1],fill=(150,255,150),font=f)
    for k_,cl in(('foes',(255,60,60)),('items',(255,180,255))):
        for q in t[k_]: u,v=T(t['x']+q['x'],t['z']+q['z']); D.ellipse([u-4,v-4,u+4,v+4],fill=cl)
im.save(sys.argv[5]); print(im.size)
