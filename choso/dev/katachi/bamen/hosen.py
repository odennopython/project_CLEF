#!/usr/bin/env python3
"""質感の絵を測る（docs/81 §12）：hosen.py <assets/tex> [名…]
 緑：法線の緑の向き。凹凸の傾きは一つの高さに積み上がる（渦が 0）ので、渦が小さくなる方の符号が正しい。＋＝絵の上向き（OpenGL）、－＝絵の下向き（DirectX）。比は、間違った符号の渦÷正しい符号の渦（1 に近ければ、どちらとも言えない）
 陰：積み上げた高さと絵の明るさの相関。正なら、凹んだ所が暗い（本物らしい）。負なら、凹凸が裏返しの疑い
 くり返し：1m あたりの大きなむら。絵を 16 升に分けた明るさのばらつき（遠目で同じ斑が並んで見える元）"""
import sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
D=sys.argv[1]; K=sys.argv[2:] or sorted(f[:-7] for f in os.listdir(D) if f.endswith('_c.webp') and not f.startswith('scan_'))
def g(a,s): return nd.gaussian_filter(a,s,mode='wrap')
def yomu(k):
    c=np.asarray(Image.open(f'{D}/{k}_c.webp').convert('RGB'),float)/255; n=np.asarray(Image.open(f'{D}/{k}_n.webp').convert('RGB'),float)/255*2-1; return c,n
def hakaru(k):
    c,n=yomu(k); N=n.shape[0]; x,y=n[...,0],n[...,1]; z=np.sqrt(np.clip(1-x*x-y*y,.05,1)); p=-x/z; q=y/z   # ＋なら dh/d行 = +緑
    r=[]
    for s in(1.5,3,6):
        P,Q=g(p,s),g(q,s); d=lambda a,ax:(np.roll(a,-1,ax)-np.roll(a,1,ax))/2; a,b=d(P,0),d(Q,1); r.append(np.sqrt(((a+b)**2).mean()/((a-b)**2).mean()))
    t=float(np.exp(np.mean(np.log(r)))); s=1 if t>1 else -1
    fx=np.fft.fftfreq(N)[None,:]*2j*np.pi; fy=np.fft.fftfreq(N)[:,None]*2j*np.pi; P=np.fft.fft2(p-p.mean()); Q=np.fft.fft2(s*q-(s*q).mean()); de=(abs(fx)**2+abs(fy)**2); de[0,0]=1; h=np.real(np.fft.ifft2((np.conj(fx)*P+np.conj(fy)*Q)/de)); l=c@[.3,.55,.15]
    l=np.asarray(Image.fromarray(l.astype('f4')).resize((N,N)),float); hp=lambda a:g(a,2)-g(a,24); A,B=hp(h).ravel(),hp(l).ravel(); so=np.corrcoef(A,B)[0,1]; L=np.asarray(Image.fromarray(l.astype('f4')).resize((8,8),Image.BOX)); return dict(k=k,px=c.shape[0],midori='+' if s>0 else '-',hi=round(max(t,1/t),2),kage=round(so,2),mura=round(float(L.std()/L.mean()),3),aka=round(float(l.mean()),2),fukasa=round(float(np.hypot(p,q).mean()),2))
for k in K:
    try: r=hakaru(k); print(f"{r['k']:<22}{r['px']:>5}px 緑{r['midori']} 比{r['hi']:<6} 陰{r['kage']:<6} むら{r['mura']:<6} 明るさ{r['aka']:<5} 傾き{r['fukasa']}")
    except Exception as e: print(k,e)
