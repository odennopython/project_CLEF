import numpy as np, json, sys
from PIL import Image, ImageDraw
def shade(h,step=2):
    gz,gx=np.gradient(h,2); sh=np.clip(.75-gx*.5+gz*.35,.15,1.2); g=np.hypot(gx,gz)
    c=np.zeros(h.shape+(3,)); 
    def L(a,b,ca,cb):
        m=(h>a)&(h<=b); t=((h-a)/(b-a))[...,None]; c[m]=(np.array(ca)*(1-t)+np.array(cb)*t)[m]
    L(-99,-1.85,(.02,.05,.12),(.05,.12,.25)); L(-1.85,1.45,(.1,.35,.5),(.25,.55,.6)); L(1.45,2.4,(.55,.7,.5),(.6,.75,.45)); L(2.4,15,(.55,.5,.35),(.6,.45,.3)); L(15,40,(.6,.45,.3),(.65,.35,.25)); L(40,90,(.65,.35,.25),(.7,.55,.55)); L(90,300,(.7,.55,.55),(1,1,1))
    c*=sh[...,None]; c[(g>1.0)]*=.35
    return c
def ctr(h,c,every):
    k=np.floor(h/every); e=np.zeros(h.shape,bool); e[:,1:]|=k[:,1:]!=k[:,:-1]; e[1:]|=k[1:]!=k[:-1]; e&=h>2; c[e]*=.72
def render(x0,x1,z0,z1,scale,every=5,f='crop.npz',out='v.png',sites=None,roads=True,grid=100):
    d=np.load(f); h=d['h'];o=d['o']; s=np.s_[(z0-o[1])//2:(z1-o[1])//2+1,(x0-o[0])//2:(x1-o[0])//2+1]
    H=h[s]; c=shade(H); ctr(H,c,every); r=d['reg'][s]; c[r!=3]*=.45; p=d['path'][s][...,None]; c=c*(1-.6*p)+np.array([.95,.85,.5])*.6*p
    im=Image.fromarray((np.clip(c,0,1)*255).astype('u1')); im=im.resize((int((x1-x0)*scale),int((z1-z0)*scale)),Image.BICUBIC); D=ImageDraw.Draw(im); P=lambda x,z:((x-x0)*scale,(z-z0)*scale)
    for g in range(x0//grid*grid,x1,grid): 
        D.line([P(g,z0),P(g,z1)],fill=(255,255,255,40) if g%500==0 else (90,90,90)); D.text(P(g+4,z0+2),str(g),fill=(255,255,0))
    for g in range(z0//grid*grid,z1,grid): D.line([P(x0,g),P(x1,g)],fill=(255,255,255) if g%500==0 else (90,90,90)); D.text(P(x0+2,g+2),str(g),fill=(255,255,0))
    return im,D,P
if __name__=='__main__':
    a=[int(v) for v in sys.argv[1:5]]; im,D,P=render(*a,float(sys.argv[5]),float(sys.argv[6])); im.save(sys.argv[7])
