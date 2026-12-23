import sys,numpy as np,json
from scipy.ndimage import map_coordinates as mc
from PIL import Image,ImageDraw,ImageFont
def shade(H,D,X0,Z0,k=2,water=2.75,rng=(0,45)):
    gz,gx=np.gradient(H,D); f=np.clip((-gx*.7+-gz*-.7*-1)*.5+.7,.25,1.25); f=np.clip(.72-.42*gx+.42*gz*-1,.25,1.3)
    t=np.clip((H-rng[0])/(rng[1]-rng[0]),0,1)[...,None]**.6; c=np.array([92,104,62])*(1-t)+np.array([205,198,180])*t
    c=np.where((H<water)[...,None],np.array([120,110,80]),c); c=np.where((H<1.35)[...,None],np.array([70,90,100]),c); c=np.where((H<-.55)[...,None],np.array([30,55,75]),c)
    step=np.where((H%2.<np.hypot(gx,gz)*D*.9)[...,None],.82,1.)
    im=Image.fromarray((np.clip(c*f[...,None]*step,0,255)).astype('u1')); return im.resize((H.shape[1]*k,H.shape[0]*k))
if __name__=='__main__':
    B=np.load('base2.npy'); X0,Z0,X1,Z1=-1760,800,-1240,1300; x,z=np.meshgrid(np.arange(X0,X1+.5,.5),np.arange(Z0,Z1+.5,.5)); H=mc(B,[(z+2560)/2,(x+2560)/2],order=1)
    im=shade(H,.5,X0,Z0,1); d=ImageDraw.Draw(im); F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',13)
    W=json.load(open('../w2/build/roads.json'))
    for k,v in W['roads'].items():
        p=[((q[0]-X0)*2,(q[1]-Z0)*2) for q in (v['p'] if isinstance(v,dict) else v)]; d.line(p,fill=(255,220,120),width=2)
        for q in p:
            if 0<q[0]<1040 and 0<q[1]<1000: d.text(q,k,font=F,fill=(255,255,0)); break
    for s in json.load(open('../w2/design/regions/ashi.json'))['sites']:
        a,b=(s['x']-X0)*2,(s['z']-Z0)*2
        if 0<a<1040 and 0<b<1000: d.ellipse([a-s.get('r',30)*2,b-s.get('r',30)*2,a+s.get('r',30)*2,b+s.get('r',30)*2],outline=(255,120,120)); d.text((a,b),s['id'][5:],font=F,fill=(255,255,255))
    d.rectangle([(-1560-X0)*2,(960-Z0)*2,(-1260-X0)*2,(1260-Z0)*2],outline=(0,255,255)); im.save('om.png')
    for zz in (820,850,880,900,920,940,955,980): print(zz,[round(float(H[int((zz-Z0)*2),int((xx-X0)*2)]),1) for xx in range(-1740,-1260,40)])
