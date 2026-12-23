import numpy as np,sys
from PIL import Image,ImageDraw
def draw(h,path,x0,x1,z0,z1,out,scale=1.0,sites=(),grid=200,labels=True):
    i0,i1,j0,j1=[int((v+2560)//2) for v in(z0,z1,x0,x1)]
    q=h[i0:i1+1,j0:j1+1];p=path[i0:i1+1,j0:j1+1]
    gz,gx=np.gradient(q,2);sh=np.clip(.75-gx*.6+gz*.4,.3,1.3)[...,None]
    c=np.zeros(q.shape+(3,));
    for lo,hi,col in((-99,-1.85,(.05,.12,.25)),(-1.85,1.2,(.35,.55,.6)),(1.2,1.7,(.9,.35,.3)),(1.7,2.4,(.75,.75,.45)),(2.4,6,(.7,.65,.5)),(6,12,(.6,.5,.35)),(12,20,(.5,.36,.25)),(20,999,(.9,.85,.8))): c[(q>=lo)&(q<hi)]=col
    c=c*sh;c=c*(1-.6*p[...,None])+np.array([1,.75,.2])*.6*p[...,None]
    im=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8));im=im.resize((int(im.width*scale),int(im.height*scale)),0 if scale>1 else 1);d=ImageDraw.Draw(im);f=lambda X,Z:((X-x0)/2*scale,(Z-z0)/2*scale)
    for X in range(int(np.ceil(x0/grid))*grid,int(x1),grid): a=f(X,z0);d.line([a,f(X,z1)],fill=(0,0,0),width=1);d.text((a[0]+2,1),str(X),fill=(255,255,255))
    for Z in range(int(np.ceil(z0/grid))*grid,int(z1),grid): a=f(x0,Z);d.line([a,f(x1,Z)],fill=(0,0,0),width=1);d.text((1,a[1]+1),str(Z),fill=(255,255,255))
    for s in sites:
        u,v=f(s[0],s[1]);r=max(3,s[3]/2*scale) if len(s)>3 else 4;d.ellipse([u-r,v-r,u+r,v+r],outline=(255,0,255));d.text((u+4,v-5),s[2],fill=(255,255,0))
    im.save(out);return im
if __name__=='__main__':
    z=np.load('base_world.npz');draw(z['h'],z['path'],-1500,1900,680,2100,'reg.png',1.0)
