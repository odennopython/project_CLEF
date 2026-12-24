import numpy as np
from PIL import Image
fr=lambda x:x-np.floor(x)
def h1(x,y):
    x=fr(x*.1031);y=fr(y*.1130);d=x*(y+33.33)+y*(x+33.33);x=x+d;y=y+d;return fr((x+y)*x)
def n1(x,y):
    i,j=np.floor(x),np.floor(y);f,g=fr(x),fr(y);f=f*f*(3-2*f);g=g*g*(3-2*g)
    return (h1(i,j)*(1-f)+h1(i+1,j)*f)*(1-g)+(h1(i,j+1)*(1-f)+h1(i+1,j+1)*f)*g
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
ims=[]
for S in [.1,.37,.62,.9]:
    v,u=np.mgrid[1:-1:160j,-1:1:360j]; vR=2.2
    X=(u+.86)*vR;R=np.hypot(X,v);g=np.arctan2(v,X);s=n1(g*13+S*50,S*19+0*g)*.55+n1(g*37+S*31,3+0*g)*.45;E=1.86*vR
    a=(st(.30,.75,s)*.9+.1)*st(-s*1.25*E,-s*.10*E,-R)*st(-1.0,-.15,-abs(g))+np.exp(-R*R*34)*1.6;a*=st(-1,-.72,-abs(v))*st(-1,-.6,-u)
    k=1+(.45-1)*st(0,.7*E,R);c=np.stack([8*k,5.4*k,2.6*k],-1)*a[...,None]+np.array([.25,.18,.1]);c=c/(1+c);ims.append(np.clip(c,0,1)**(1/2.2))
Image.fromarray((np.hstack(ims)*255).astype('uint8')).save('ogi.png')
