# 石の画素（色の薄い物。空の青は除く）の、日向と日陰の明るさ
import sys,json,glob,base64
from PIL import Image
import numpy as np
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    m,w,h,hi,v=json.load(open(f)); M=np.frombuffer(base64.b64decode(m),np.uint8).reshape(h,w)[::-1]
    a=np.asarray(Image.open(f[:-4]+'jpg').convert('RGB').resize((w,h),Image.BILINEAR)).astype(float); L=a@[.3,.6,.1]; s=(a.max(2)-a.min(2))/np.maximum(a.max(2),1); g=(s<.16)&(L>25)
    q=lambda m:'/'.join('%3d'%t for t in np.percentile(L[m],[10,50,90])) if m.sum()>200 else '-'
    x,y=g&(M==2),g&(M==1); print(f.split('/')[-1][:-5].ljust(18),[round(t,2) for t in v],f'石 日向 {100*x.mean():2.0f}% {q(x)}  日陰 {100*y.mean():2.0f}% {q(y)}  真ん中の差 {np.median(L[x])-np.median(L[y]) if x.sum()>200 and y.sum()>200 else 0:.0f}  同じ面の光の比 {hi:.1f}  橙 {100*((a[...,0]-a[...,2]>38)&(L>40)).mean():.0f}% 石の赤-青 {np.median((a[...,0]-a[...,2])[g]):.0f}  >225 {100*(L>225).mean():.1f}% <20 {100*(L<20).mean():.1f}%')
