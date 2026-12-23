from terr import *; import json,sys
from layout import ROOM; from extra import OUT
from scipy.ndimage import distance_transform_edt
J=json.load(open(R+'design/regions/oto.json')); t=np.load('t_final.npy'); w=np.load(R+'build/world.npz'); reg=w['reg'][W].argmax(-1); h=t[::2,::2]; reg=reg[::2,::2]; g=np.hypot(*np.gradient(h,4)); walk=(h>-1.15)&(g<1.0)&(reg==2)
print('歩ける km2',walk.sum()*16/1e6)
def D(P):
    m=np.ones(h.shape,bool)
    for x_,z_ in P:
        i,j=int(round((z_-Z0)/4)),int(round((x_-X0)/4)); m[min(max(i,0),h.shape[0]-1),min(max(j,0),h.shape[1]-1)]=0
    return distance_transform_edt(m)*4
P=[(r['x'],r['z']) for r in ROOM.values()]
DUN=eval(open('dun.txt').read()) if __import__('os').path.exists('dun.txt') else []
P+=[(o['x'],o['z']) for o in OUT]+[(a,b) for a,b in DUN]
stat=lambda d:(round(float(np.median(d[walk]))),round(float(np.percentile(d[walk],95))),round(float(d[walk].max())))
print('今',len(P),stat(D(P)))
flat=(g<.35)&walk
from scipy.ndimage import uniform_filter
fl=uniform_filter(flat.astype(float),7)
N=[]
while True:
    d=D(P); s=stat(d)
    if s[0]<=52 and s[1]<=100 and s[2]<=165 or len(N)>90: break
    sc=np.where(walk&(fl>.55),d,0); i,j=np.unravel_index(sc.argmax(),sc.shape); 
    if sc[i,j]<40: break
    q=(int(xs[::2][j]),int(zs[::2][i])); P.append(q); N.append(q)
print('足す',len(N),s); 
for q in N: i,j=(q[1]-Z0)//4,(q[0]-X0)//4; print(q,'y%.0f g%.2f'%(h[i,j],g[i,j]),end=' | ')
from PIL import Image,ImageDraw
d=D(P); c=np.stack([np.clip(d/160,0,1)*255,np.clip(1-d/160,0,1)*170,np.full(h.shape,50)],-1); c[~walk]*=.3
im=Image.fromarray(c.astype(np.uint8)).resize((1500,1425)); dr=ImageDraw.Draw(im)
for k,(a,b) in enumerate(P): u,v=(a-X0)*.75,(b-Z0)*.75; dr.ellipse([u-3,v-3,u+3,v+3],fill=(255,255,0) if (a,b) in N else (255,255,255)); 
for a,b in N: dr.text(((a-X0)*.75+4,(b-Z0)*.75-5),f'{a},{b}',fill=(255,255,255))
im.save('place.png')
from scipy.spatial import cKDTree
ii,jj=np.where(walk); XY=np.c_[xs[::2][jj],zs[::2][ii]].astype(float); fix=np.array(P[:-len(N)],float); ok=np.where(walk&(fl>.7)&(g<.3)); OK=np.c_[xs[::2][ok[1]],zs[::2][ok[0]]].astype(float); okt=cKDTree(OK)
for K in (56,60,64,68,72):
    C=np.array(N[:K],float) if len(N)>=K else None
    for it in range(60):
        A=np.vstack([fix,C]); d,k=cKDTree(A).query(XY); 
        for m in range(K):
            q=k==len(fix)+m
            if q.any():
                pts=XY[q]; dm=d[q]; far=pts[dm.argmax()]; C[m]=.85*pts.mean(0)+.15*(pts.min(0)+pts.max(0))/2
    C=OK[okt.query(C)[1]]; d=cKDTree(np.vstack([fix,C])).query(XY)[0]; print(K,np.median(d).round(),np.percentile(d,95).round(),d.max().round())
    if np.median(d)<=54 and np.percentile(d,95)<=106 and d.max()<=174: break
C=C[np.lexsort((C[:,0],np.round(C[:,1]/120)))]
for a,b in C: i,j=int((b-Z0)//4),int((a-X0)//4); print((int(a),int(b)),'%.0f'%h[i,j],end=' ')
json.dump([[int(a),int(b)] for a,b in C],open('new.json','w'))
