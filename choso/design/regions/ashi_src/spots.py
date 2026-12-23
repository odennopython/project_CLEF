import json,numpy as np
from PIL import Image,ImageDraw
h=np.load('h1.npy'); prof=json.load(open('prof.json')); FX={a:(x,z) for a,x,z in json.load(open('fixed.json'))}
names='koegura kaeru kanenuma kiridana dakigi yakiba moguri sagidou hakari tsunaba'.split(); T=[]
for n in names:
    x,z=FX[n]; R=66; i,j=int((z+2560)/2),int((x+2560)/2); q=h[i-33:i+34,j-33:j+34]; X=np.zeros(q.shape+(3,))
    for a,b,c in((-99,-1.85,(8,14,30)),(-1.85,-1.15,(20,40,70)),(-1.15,1.45,(40,90,120)),(1.45,2.4,(90,160,150)),(2.4,5,(90,130,60)),(5,12,(150,160,80)),(12,25,(190,160,100)),(25,99,(230,210,190))): X[(q>=a)&(q<b)]=c
    im=Image.fromarray(X.astype('u1')).resize((400,400),Image.NEAREST); d=ImageDraw.Draw(im); u=lambda a,b:((a-x+R)/(2*R)*400,(b-z+R)/(2*R)*400); out=[]
    for k,v in prof.items():
        a=np.array(v); d.line([u(p[0],p[1]) for p in a],fill=(230,60,60),width=5); m=np.hypot(a[:,0]-x,a[:,1]-z)<66
        if m.any(): out.append(k.replace('ashi_','')+':'+' '.join(f'({int(p[0]-x)},{int(p[1]-z)},{p[2]:.1f})' for p in a[m]))
    for t in range(-60,61,20): d.line([u(x+t,z-66),u(x+t,z+66)],fill=(0,0,0)); d.line([u(x-66,z+t),u(x+66,z+t)],fill=(0,0,0))
    for a,(p,r) in FX.items(): d.text(u(p,r),a,fill=(255,255,0),font_size=14)
    d.text((4,4),n,fill=(255,255,255),font_size=20); T.append(im); print(n,x,z,'\n  '+'\n  '.join(out)); print('  高さ20m格子',[[round(float(h[i+b*10,j+a*10]),1) for a in(-2,-1,0,1,2)] for b in(-2,-1,0,1,2)])
I=Image.new('RGB',(2040,816))
for k,im in enumerate(T): I.paste(im,((k%5)*408,(k//5)*408))
I.save('spots.png')
