import numpy as np,json,sys
from PIL import Image,ImageDraw
R='/home/user/project_CLEF/choso/'
h=np.load(R+'build/world.npz')['h']; print(h.shape)
np.save('h0.npy',h)
X0,X1,Z0,Z1=-900,900,-860,900
H=h[(Z0+2560)//2:(Z1+2560)//2,(X0+2560)//2:(X1+2560)//2]
gz,gx=np.gradient(H,2); s=np.hypot(gx,gz)
sh=np.clip(.62-gx*.35+gz*.25,.1,1.2)
c=np.stack([sh*190]*3,-1)
c[s>1.25]=c[s>1.25]*.4+np.array([200,50,30])*.6
m=(s>.35)&(s<=1.25); c[m]=c[m]*.6+np.array([200,170,40])*.4
c[(H<2.75)]=c[(H<2.75)]*.5+np.array([30,80,160])*.5
im=Image.fromarray(np.clip(c,0,255).astype(np.uint8)).resize((1800,1760)); d=ImageDraw.Draw(im)
for v in range(-900,901,100):
    p=v-X0;q=v-Z0
    d.line([(p,0),(p,1760)],fill=(90,90,120)); d.line([(0,q),(1800,q)],fill=(90,90,120)); d.text((p+1,1),str(v),fill=(255,255,0)); d.text((1,q+1),str(v),fill=(255,255,0))
for x in range(X0,X1,50):
    for z in range(-850,Z1,50):
        d.text((x-X0+2,z-Z0+2),'%.0f'%h[(z+2560)//2,(x+2560)//2],fill=(150,255,255))
im.save('ter.png')
