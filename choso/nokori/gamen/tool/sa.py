# 字の下の明るさから、差（WCAG）を出す。字を消した画（-n）の、字の矩形の中の、暗い方から 50% と 95% の明るさで見る
import re,json,sys
import numpy as np
from PIL import Image
C={'echo':'#efe8d8','wn':'#efe8d8','use':'#efe8d8','use2':'#efe8d8','tip':'#efe8d8','area':'#f4eedf','bname':'#efe8d8','got':'#e4dece'}
lin=lambda c:np.where(c<=.03928,c/12.92,((c+.055)/1.055)**2.4); lum=lambda a:(lin(a/255.)*[.2126,.7152,.0722]).sum(-1)
for l in open(sys.argv[1]):
    m=re.match(r'RECT (\S+) (.*)',l)
    if not m: continue
    im=np.asarray(Image.open(f'ga/p_ato_{m[1]}.png').convert('RGB')).astype(float)
    for n,x,y,w,h in json.loads(m[2]):
        k=im[int(y*3+h*.6):int((y+h)*3-h*.6),x*3:(x+w)*3]; L=lum(k).ravel(); f=float(lum(np.array([[int(C[n][i:i+2],16) for i in (1,3,5)]]).astype(float))[0])
        print(m[1],n,'真ん中 %.1f'%((f+.05)/(np.percentile(L,50)+.05)),'端 %.1f'%((f+.05)/(np.percentile(L,95)+.05)))
