"""見上げる物：天端の高さと、道・拠点からの見え方を今の大地で計算する。上から三分の一の点が、間の土地に遮られず、見かけ1.2度以上なら「見える」。"""
import json,numpy as np,glob,sys
from scipy import ndimage as nd
C=__import__('os').path.abspath(__file__).split('/design/')[0]; h=np.load(C+'/build/world.npz')['h']; f=lambda x,z:nd.map_coordinates(h,[(np.asarray(z,float)+2560)/2,(np.asarray(x,float)+2560)/2],order=1,mode='nearest')
#  名, x, z, 足もとの高さ(None=今の地面), 物の高さ
L=[('湯取りの帆（立ち岩の鋳場）',1606,894,61,39),('一番 帯の煙突（立ち岩の鋳場）',1571,858,27.6,56.4),('半鐘の大釣り台（大鋳所）',1788,92,None,92),('片羽根（鞴の谷）',1640,-470,None,74),('送り坂（鐘流しの船台）',None,'kuro_sendai',None,62),('重ね倉（灰捨て倉）',None,'kuro_haigura',None,58),('息の徳利（硝子窯）',None,'kuro_hitomi',None,46),('逆さ船（船ばらしの渠）',None,'kuro_minato',None,78),('火口の釣り竿（火口の縁）',1815,-300,None,64)]
S={s['id']:s for s in json.load(open(C+'/design/regions/kuro.json'))['sites']}; ro=json.load(open(C+'/build/roads.json'))['roads']; Z=np.load(C+'/build/world.npz')['reg'].argmax(-1)
P=[];N=[]
for k,q in ro.items():
    q=np.array(q)[:,:2]; c=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; u=np.arange(0,c[-1],20.); p=np.c_[np.interp(u,c,q[:,0]),np.interp(u,c,q[:,1])]; rg=Z[np.clip(((p[:,1]+2560)/2).astype(int),0,2560),np.clip(((p[:,0]+2560)/2).astype(int),0,2560)]; p=p[rg==3]; P.append(p); N+=[k]*len(p)
P=np.vstack(P); N=np.array(N); e=f(P[:,0],P[:,1])+1.7; seen=[]
for n,x,z,b,H in L:
    if isinstance(z,str): s=S[z]; x,z=s['x'],s['z']
    b=float(f([x],[z])[0]) if b is None else b; ty=b+H*2/3; d=np.hypot(P[:,0]-x,P[:,1]-z); t=np.linspace(.01,.985,220)[None]; y=f(P[:,:1]*(1-t)+x*t,P[:,1:]*(1-t)+z*t); ok=(y<e[:,None]*(1-t)+ty*t).all(1)&(np.degrees(np.arctan(H/3/np.maximum(d,1)))>1.2/3); seen.append(ok)
    near=sorted(((round(float(np.hypot(s['x']-x,s['z']-z))),s['name']) for s in S.values() if s['kind'] in('bell','legacy','dungeon','boss')),key=lambda v:v[0]); vs=[]
    for dd,nm in near:
        s=next(s for s in S.values() if s['name']==nm); j=int(np.hypot(P[:,0]-s['x'],P[:,1]-s['z']).argmin())
        if ok[j] and dd>120 and np.hypot(*(P[j]-(s['x'],s['z'])))<70: vs.append(f'{nm}{dd}m')
    print(f'{n}\t({x:.0f},{z:.0f}) 足もと{b:.0f}m 高さ{H}m 天端{b+H:.0f}m\t道から見える割合 {ok.mean():.0%} いちばん遠く {d[ok].max() if ok.any() else 0:.0f}m\t'+'・'.join(vs[:2]+vs[-3:]))
c=np.sum(seen,0); print('三つ以上見える道',f'{(c>=3).mean():.0%}','一つも見えない道',f'{(c==0).mean():.0%}','中央',np.median(c))
