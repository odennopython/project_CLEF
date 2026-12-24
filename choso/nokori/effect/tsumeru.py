# 連番 raw（256²×4）→ 8×8 の絵（1024² RGBA webp：RGB=右・左・上からの光、A=濃さ）
import sys,numpy as np
from PIL import Image
raw,out,loop=sys.argv[1],sys.argv[2],int(sys.argv[3]); S=256
a=np.fromfile(raw,np.uint8); n=len(a)//(S*S*4); a=a[:n*S*S*4].reshape(n,S,S,4).astype(np.float32)/255
if loop:
    e=n-64; b=a[:64].copy()
    for i in range(e):
        w=(i+.5)/e; A0,A1=a[i,...,:1]*w,a[64+i,...,:1]*(1-w); al=A0+A1; b[i,...,1:]=(a[i,...,1:]*A0+a[64+i,...,1:]*A1)/np.maximum(al,1e-5); b[i,...,:1]=al
    a=b
a=a[:64]; al=a[...,:1]; w=np.maximum(al,1e-4)
f=lambda q:q.reshape(64,128,2,128,2,-1).mean((2,4))
A=f(al); C=f(a[...,1:]*w)/f(w)
m=(C*A).sum((1,2),keepdims=True)/np.maximum(A.sum((1,2),keepdims=True),1e-3); k=np.clip(A*60,0,1); C=C*k+m*(1-k)
# 薄い縁の色を、まわりから延ばす（縁が黒くにじまないように）
sh=np.concatenate([C,A],3).reshape(8,8,128,128,4).transpose(0,2,1,3,4).reshape(1024,1024,4)
im=Image.fromarray((np.clip(sh,0,1)*255+.5).astype(np.uint8),'RGBA'); im.save(out,quality=86,alpha_quality=88,method=6,exact=True)
import os; print(out,os.path.getsize(out)//1024,'KB',n)
