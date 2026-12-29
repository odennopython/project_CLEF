#!/usr/bin/env python3
"""hosen_gaso.py の組み立てを ue.cjs で真上から写した画を読む：hosen_yomu.py <x の中心> <高さ> <画角> <画…>　画の名に k が付けば部品"""
import sys,numpy as np; from PIL import Image; from scipy import ndimage as nd
from collections import defaultdict
NA={0:'全部',1:'土台の絵（layT と道の lay）',2:'近くの細かい目',3:'遠くの大きなむら nf',4:'足もとの割れ目'}; NK={0:'全部',1:'近くの細かい目',2:'絵だけ',3:'近くの細かい目',4:'絵だけ'}
def yomu(f,cx,h,fov,kit=0):
    a=np.asarray(Image.open(f).convert('RGB'),float); H,W,_=a.shape; ppm=H/(2*h*np.tan(np.radians(fov/2))); x=(np.arange(W)-W/2)/ppm+cx; s=np.floor(x).astype(int); o=[]
    for v in np.unique(s):
        c=np.where(s==v)[0]
        if len(c)<90: continue
        c=c[14:-14]; b=a[24:-24,c]; L=nd.gaussian_filter(b[...,2],1.6); gy,gx=np.gradient(L); m=nd.minimum_filter(b.sum(2),9)>150; hp=lambda i:(lambda q:q-nd.gaussian_filter(q,40))(nd.gaussian_filter(b[...,i],1.6)); X,Z=hp(0),hp(1)
        if m.sum()<4000 or X[m].std()<.25: o.append((v%5,None,None,X[m].std() if m.any() else 0)); continue
        cr=lambda p,q:np.corrcoef(p[m],q[m])[0,1]; o.append((v%5,cr(X,gx),cr(Z,gy),X[m].std()))
    return o
if __name__=='__main__':
    cx,h,fov=map(float,sys.argv[1:4])
    for f in sys.argv[4:]:
        for k,x,z,s in yomu(f,cx,h,fov): n=(NK if '/k_' in f else NA)[k]; print(f.split('/')[-1],f'{n:<26}', '弱くて測れない' if x is None else f'横 {x:+.2f}{"○" if x<-.03 else "×" if x>.03 else "？"}　南北 {z:+.2f}{"○" if z<-.03 else "×" if z>.03 else "？"}')
