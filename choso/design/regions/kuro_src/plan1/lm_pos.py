# 見えにくい三つを、同じ拠点の中（150m以内）のどこに立てれば道から多く見えるか
from landmarks import *
import math
for n,i,H in(('重ね倉','kuro_haigura',58),('息の徳利','kuro_hitomi',46),('送り坂','kuro_sendai',62)):
    s=S[i]; B=[]
    for a in range(-150,151,25):
        for b in range(-150,151,25):
            x,z=s['x']+a,s['z']+b
            if math.hypot(a,b)>150: continue
            y0=float(f([x],[z])[0]); ty=y0+H*2/3; d=np.hypot(P[:,0]-x,P[:,1]-z); t=np.linspace(.01,.985,120)[None]; y=f(P[:,:1]*(1-t)+x*t,P[:,1:]*(1-t)+z*t); ok=(y<e[:,None]*(1-t)+ty*t).all(1)&(np.degrees(np.arctan(H/3/np.maximum(d,1)))>.4); B.append((ok.mean(),x,z,y0,d[ok].max() if ok.any() else 0))
    B.sort(reverse=True); print(n,[(f'{q[0]:.0%}',round(q[1]),round(q[2]),round(q[3]),round(q[4])) for q in B[:3]])
