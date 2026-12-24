# 画の細かさ：帯ごとの強さ（平均の明るさで割った %）。1〜2, 2〜4, 4〜8, 8〜16画素。物の大きさをそろえるため、画は 2556 幅の座標で切る
import sys,json,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
d=sys.argv[1];pl=sys.argv[2];B={k:tuple(map(int,v.split('+'))) for k,v in (a.split('=') for a in sys.argv[3].split(','))}
import glob,os
fs=sorted(glob.glob(f'{d}/{pl}_*.png'),key=os.path.getmtime)
base=None;D=json.load(open(f'{d}/{pl}_d.json'));dep=np.array(D[2]).reshape(D[1],D[0])[::-1]
for k,(x,y,w,h) in B.items():
    s=D[0]/2556;q=dep[int(y*s):int((y+h)*s),int(x*s):int((x+w)*s)];print(D[0],D[1],end=" ");print(f'■ {k} 遠さ {np.percentile(q,5):.1f}〜{np.percentile(q,95):.1f}m')
    for f in fs:
        im=Image.open(f).convert('RGB');z=im.width/2556;a=np.asarray(im.resize((2556,round(im.height/z)),Image.BICUBIC) if z!=1 else im).astype(float)/255;Y=((a**2.2)@[.3,.6,.1])[y:y+h,x:x+w];m=G(Y,30)+1e-4;Y=Y/m
        L=[Y]+[G(Y,.6*2**i) for i in range(5)];b=[100*(L[i]-L[i+1])[8:-8,8:-8].std() for i in range(5)];
        gy,gx=np.gradient(G(Y,1.));J=np.array([[(gx*gx).mean(),(gx*gy).mean()],[(gx*gy).mean(),(gy*gy).mean()]]);e=np.linalg.eigvalsh(J)
        print(f'{os.path.basename(f)[len(pl)+1:-4]:12}','帯 '+' '.join(f'{v:5.2f}' for v in b),f'筋の偏り {np.sqrt(e[1]/e[0]):.2f}')
