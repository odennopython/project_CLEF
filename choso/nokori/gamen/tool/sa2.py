# 白地（232,229,222）の上に墨の一枚だけを敷いた時の、字の下の差（字の影は数えない＝低めに出る）。使い方：sa2.py <RECT の記録>
import json,re,sys,numpy as np
from PIL import Image
S=np.asarray(Image.open('game/assets/ui/sumi.webp').convert('RGBA')).astype(float)
lin=lambda c:np.where(c<=.03928,c/12.92,((c+.055)/1.055)**2.4); lum=lambda a:(lin(a/255.)*[.2126,.7152,.0722]).sum(-1)
pad={'echo':(34,34,6,6,'efe8d8'),'wn':(44,44,10,12,'efe8d8'),'use':(40,34,10,12,'efe8d8'),'use2':(40,34,10,12,'efe8d8'),'tip':(84,84,16,18,'efe8d8'),'area':(110,110,14,24,'f4eedf'),'bname':(60,60,9,9,'efe8d8'),'got':(194,72,14,18,'e4dece')}
G={}
for l in open(sys.argv[1]):
    m=re.match(r'RECT (\S+) (.*)',l)
    if m:
        for n,*r in json.loads(m[2]): G.setdefault((m[1],n),[]).append(r)
for (p,n),L in G.items():
    if n=='bname' and 'boss' not in p: continue
    l,r,t,b,c=pad[n]; x0=min(q[0] for q in L)-l-(28 if n=='echo' else 0); x1=max(q[0]+q[2] for q in L)+r; y0=min(q[1] for q in L)-t; y1=max(q[1]+q[3] for q in L)+b
    a=np.asarray(Image.fromarray(S[...,3].astype('uint8')).resize((x1-x0,y1-y0),3)).astype(float)/255; im=np.array([232,229,222.])*(1-a[...,None])+np.array([8,11,13.])*a[...,None]; f=float(lum(np.array([int(c[i:i+2],16) for i in (0,2,4)],float)))
    for q in L:
        k=lum(im[int(q[1]-y0+q[3]*.2):int(q[1]-y0+q[3]*.8),q[0]-x0:q[0]-x0+q[2]]); print(p,n,'真ん中 %.1f 端 %.1f'%((f+.05)/(np.percentile(k,50)+.05),(f+.05)/(np.percentile(k,95)+.05)))
W=Image.open('ga/bg_hiru.jpg').convert('RGBA'); T=Image.fromarray(S.astype('uint8'),'RGBA')
for x,y,w,h in ((960,240,1240,285),(2090,20,420,120),(1000,560,740,150),(1000,1000,900,150)): t=T.resize((w,h)); W.paste(t,(x,y),t)
W.convert('RGB').resize((1278,589)).save('ga/_v.png')
