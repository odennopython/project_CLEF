import sys,numpy as np; from land0 import *; from PIL import Image,ImageDraw,ImageFont
def shade(h):
    gz,gx=np.gradient(h,D); s=np.clip(.75-.5*np.tanh(gx/2)*1.6-.5*np.tanh(gz/2)*1.6,.3,1.3); col=np.zeros(h.shape+(3,)); 
    for a,b,c0,c1 in[(-9,-.55,(40,70,95),(70,110,130)),(-.55,1.2,(122,120,104),(140,136,112)),(1.2,2.75,(120,138,96),(140,152,100)),(2.75,4.6,(178,170,118),(196,182,134)),(4.6,14,(190,176,150),(212,200,180)),(14,90,(196,186,172),(246,242,236))]:
        k=(h>=a)&(h<b); t=np.clip((h-a)/(b-a),0,1)[...,None]; t=np.clip((h-max(a,-2.5))/(min(b,75)-max(a,-2.5)),0,1)[...,None]; col[k]=(np.array(c0)*(1-t)+np.array(c1)*t)[k]
    return (np.clip(col*s[...,None],0,255)).astype('u1')
if __name__=='__main__':
    h=np.load('land.npz')[sys.argv[1]]; im=Image.fromarray(shade(h)).resize((1200,1200),3); d=ImageDraw.Draw(im)
    for v in range(-1560,-1259,50): d.line([((v-X0)*4,0),((v-X0)*4,1200)],fill=(0,0,0)); d.text(((v-X0)*4+2,2),str(v),fill=(0,0,0))
    for v in range(960,1261,50): d.line([(0,(v-Z0)*4),(1200,(v-Z0)*4)],fill=(0,0,0)); d.text((2,(v-Z0)*4+2),str(v),fill=(0,0,0))
    im.save('n.png')
