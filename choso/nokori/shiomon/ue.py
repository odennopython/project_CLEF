import sys;sys.argv=[sys.argv[0]]+sys.argv[1:];from tochi import *;from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',15);HF=H*w+E0*(1-w);np.save('hf.npy',HF)
gz,gx=np.gradient(HF,ST);nl=np.sqrt(gx*gx+gz*gz+1);sh=np.clip((gx*.5+gz*-.35*-1*-1+.62)/nl,0,1);C={0:(196,186,160),1:(214,196,150),2:(206,190,158),3:(92,130,150),4:(190,150,110),5:(150,140,128),6:(178,160,142),7:(130,110,90),8:(222,228,226),10:(188,186,180),12:(128,126,124),13:(220,205,165)}
im=np.zeros((nz,nx,3));KK=np.where(w>.05,KD,0)
for k,c in C.items(): im[KK==k]=c
im*=(.35+.95*sh)[...,None];im[HF<-.55]=(70,110,140);m=(HF>=-.55)&(HF<2.75);im[m]=im[m]*[.78,.92,1.02]
K=8;I=Image.fromarray(np.clip(im,0,255).astype('u1')).resize((nx*K//2,nz*K//2),1);D=ImageDraw.Draw(I);p=lambda x,z:((x-X0)*K,(z-Z0)*K)
for y0 in range(0,68,2):
    pass
if __name__=='__main__':
    for P in(MICHI,): q=along(P,dz=2);D.line([p(a,c) for a,c,_ in q],fill=(210,30,30),width=2)
    for x in range(-930,-780,10): D.text(p(x,Z0),str(x),font=F,fill=0);D.line([p(x,Z0),p(x,Z0+1)],fill=0)
    for z in range(1520,1704,10): D.text(p(X0,z),str(z),font=F,fill=0)
    for x in np.arange(-930,-780,8):
        for z in np.arange(1522,1702,8): v=HF[int((z-Z0)/ST),int((x-X0)/ST)];D.text(p(x,z),'%.0f'%v,font=F,fill=(40,40,90),anchor='mm')
    I.save('ue.png');print(I.size)
