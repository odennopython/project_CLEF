"""区画の地形図。 view.py x0 z0 x1 z1 out.png [倍率]：高さの陰影・等高線・歩ける所・水面（引き/満ち）・道・拠点・場面"""
import numpy as np, json, sys, math
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import map_coordinates, zoom
P='/home/user/project_CLEF/choso'; x0,z0,x1,z1=map(float,sys.argv[1:5]); K=float(sys.argv[6]) if len(sys.argv)>6 else 4
Z=np.load(P+'/build/world.npz'); h=Z['h'].astype('f4'); lo,hi=Z['low'],Z['high']; F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',12); F2=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',10)
w,l=int((x1-x0)*K),int((z1-z0)*K); X,Y=np.meshgrid(np.linspace(x0,x1,w),np.linspace(z0,z1,l)); at=lambda A,o=1:map_coordinates(A,[(Y+2560)*(A.shape[0]-1)/5120,(X+2560)*(A.shape[0]-1)/5120],order=o,mode='nearest')
H=at(h); gz,gx=np.gradient(H,1/K); g=np.hypot(gx,gz); sh=np.clip(.75-gx*.4+gz*.3,.3,1.2); c=np.stack([np.full(H.shape,v) for v in(205,195,175)],-1)*sh[...,None]; c[g>.9]=c[g>.9]*.5+np.array([110,60,40])*.3
L=at(lo,0); U=at(hi,0); c[H<L-.9]=[40,70,110]; q=(H>=L-.9)&(H<U-.9); c[q]=c[q]*.72+np.array([60,110,170])*.28; ct=np.floor(H/2); e=(ct!=np.roll(ct,1,0))|(ct!=np.roll(ct,1,1)); c[e]*=.7
im=Image.fromarray(np.clip(c,0,255).astype('u1')); d=ImageDraw.Draw(im); T=lambda a,b:((a-x0)*K,(b-z0)*K)
R=json.load(open(P+'/build/roads.json'))['roads']
for k,p in R.items(): d.line([T(q[0],q[1]) for q in p],fill=(230,60,30),width=3)
for a in np.arange(math.ceil(x0/20)*20,x1,20): d.line([T(a,z0),T(a,z1)],fill=(0,0,0) if a%100==0 else (120,120,120)); d.text((T(a,z0)[0]+1,1),str(int(a)),fill=(0,0,0),font=F2)
for b in np.arange(math.ceil(z0/20)*20,z1,20): d.line([T(x0,b),T(x1,b)],fill=(0,0,0) if b%100==0 else (120,120,120)); d.text((1,T(x0,b)[1]+1),str(int(b)),fill=(0,0,0),font=F2)
for a in np.arange(math.ceil(x0/20)*20+10,x1,20):
    for b in np.arange(math.ceil(z0/20)*20+10,z1,20): v=float(map_coordinates(h,[[(b+2560)/2],[(a+2560)/2]],order=1)[0]); d.text((T(a,b)[0]-8,T(a,b)[1]-6),f'{v:.0f}',fill=(20,20,90),font=F2)
S=json.load(open(P+'/design/regions/'+(sys.argv[7] if len(sys.argv)>7 else 'sake')+'.json'))['sites']
for s in S:
    if x0-60<s['x']<x1+60 and z0-60<s['z']<z1+60:
        u,v=T(s['x'],s['z']); r=s['r']*K; d.ellipse([u-r,v-r,u+r,v+r],outline=(200,0,160),width=2); d.text((u,v),s['id'].split('_',1)[1]+' '+s['name'],fill=(150,0,110),font=F)
        for b in s['build']: a_=T(s['x']+b['x'],s['z']+b['z']); d.rectangle([a_[0]-2,a_[1]-2,a_[0]+2,a_[1]+2],fill=(0,120,0) if b.get('v') else (0,0,0))
        for q in s.get('vignettes',[]): a_=T(s['x']+q['x'],s['z']+q['z']); rr=q['r']*K; d.ellipse([a_[0]-rr,a_[1]-rr,a_[0]+rr,a_[1]+rr],outline=(0,140,0)); d.text(a_,q['id'],fill=(0,90,0),font=F2)
im.save(sys.argv[5]); print(im.size)
