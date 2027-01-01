#!/usr/bin/env python3
"""氷の絵（tex/ice_c）の色：宝石のような水色をやめ、気泡で白く濁った灰色へ。青は、暗く澄んだ深い所にだけ残す（docs/111）。凹凸の絵は触らない。
koori_e.py <project_soul の写し> → shisan/assets/tex/{,h/}ice_c.webp"""
import sys,os,numpy as np; from PIL import Image
T=os.path.abspath(sys.argv[1])+'/assets/tex/'; O=os.path.dirname(os.path.abspath(__file__))+'/../../shisan/assets/tex/'
im=Image.open(T+'ice_c.webp'); X=(np.asarray(im.convert('RGB'))/255.)**2.2; print(im.size,im.mode,'元の平均',X.mean((0,1)).round(3))
L=X@[.2126,.7152,.0722]; lo,hi=np.percentile(L,[2,98]); t=np.clip((L-lo)/(hi-lo),0,1)[:,:,None]; s=t*t*(3-2*t)
fukai=np.array([.070,.108,.126]); naka=np.array([.250,.252,.244]); kiho=np.array([.560,.550,.525])   # 深い所の青・濁り・気泡の白
Y=np.where(s<.5,fukai+(naka-fukai)*(s*2)**.8,naka+(kiho-naka)*(s*2-1)); Y=Y*.9+X*L.mean()/X.mean()*.10; print('直した平均',Y.mean((0,1)).round(3))
Z=Image.fromarray((np.clip(Y,0,1)**(1/2.2)*255).round().astype(np.uint8))
for d in('','h/'):
    z=Image.open(T+d+'ice_c.webp').size; os.makedirs(O+d,exist_ok=True); A=Z.resize(z,Image.LANCZOS); moto=os.path.getsize(T+d+'ice_c.webp')
    for Q in range(92,30,-3):   # 配る量は元を超えない
        A.save(O+d+'ice_c.webp',quality=Q,method=6)
        if os.path.getsize(O+d+'ice_c.webp')<=moto: break
    print(d,z,'質',Q,moto//1024,'→',os.path.getsize(O+d+'ice_c.webp')//1024,'KB')
