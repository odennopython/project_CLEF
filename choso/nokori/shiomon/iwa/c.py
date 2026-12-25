import json,numpy as np
from collections import Counter
P=np.fromfile('p.f4','<f4').reshape(-1,4).astype(float);G=np.fromfile('g.f4','<f4').astype(float);M=json.load(open('m.json'));o=0;L=[]
for m in M:
    n=m[6];p=P[o:o+n];g=G[o:o+n];o+=n;gap=p[:,1]-g;cx,cz=(p[:,0].min()+p[:,0].max())/2,(p[:,2].min()+p[:,2].max())/2
    A=np.c_[p[:,0]-cx,p[:,2]-cz,np.ones(n)];c=np.linalg.lstsq(A,g,rcond=None)[0];sl=float(np.hypot(c[0],c[1]));u=-(A[:,0]*c[0]+A[:,1]*c[1])/max(sl,1e-6);t=u>u.max()*.33
    hang=float(gap[t].min());fl=float((gap>.15).mean());bur=float((p[:,3]<g).mean())
    L.append((*m[:6],m[7],m[8],round(sl,2),round(hang,2),round(float(np.median(gap[t])),2),round(fl,2),round(bur,2)))
json.dump(L,open('l.json','w'))
col=lambda i:np.array([l[i] for l in L]);k,h,w,sl,hg,md,fl,bu=[col(i) for i in(1,6,7,8,9,10,11,12)]
gake=sl>1.;print('岩',len(L),'45度より急な所',gake.sum(),'60度より急',(sl>1.73).sum(),'全部埋まって見えない',(bu>.98).sum())
ng=(hg>np.maximum(.30,.20*h))&(bu<.9);np.save('ng.npy',ng);print('谷側の下が抜けて浮く',ng.sum(),'45度より急で',(ng&gake).sum(),'20〜45度',(ng&~gake&(sl>.36)).sum(),'平らな所',(ng&(sl<=.36)).sum())
for a,b in((0,1),(1,2.5),(2.5,6),(6,99)): q=(w>=a)&(w<b);print(f'差し渡し {a}〜{b}m',q.sum(),'浮き',(ng&q).sum(),'急な所で浮き',(ng&q&gake).sum(),'下の空き 中央',round(float(np.median(hg[ng&q])) if (ng&q).any() else 0,2),'最大',round(float(hg[ng&q].max()) if (ng&q).any() else 0,2))
print(Counter(k[ng].tolist()).most_common())
