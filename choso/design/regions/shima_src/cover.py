"""歩ける所の図。黄＝引き潮だけ歩ける・緑＝いつも歩ける・赤い点＝20m以内に物が無い。L座標。 python cover.py out.png [x0 x1 z0 z1]"""
import sys,json,os,numpy as np,math
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/../../..')
from scipy import ndimage; from scipy.spatial import cKDTree
from PIL import Image,ImageDraw,ImageFont
Z=np.load('build/world.npz'); H=Z['h'].astype('f4'); N=H.shape[0]; HF=2560.; ST=2*HF/(N-1); wl=[ndimage.zoom(Z[k],N/Z[k].shape[0],order=0)[:N,:N].astype('f4') for k in('low','high')]
gx,gz=[np.abs(g) for g in np.gradient(H,ST)]; F=np.hypot(gx,gz)<.9
X0,X1,Z0,Z1=[float(v) for v in sys.argv[2:6]] if len(sys.argv)>5 else (-215,215,-215,240)
R=json.load(open('design/regions/shima.json')); P=np.array([(s['x']+q['x']+1150,s['z']+q['z']-1960) for s in R['sites'] for q in s['build']]); T=cKDTree(P)
RB=[np.array(p,float)[:,:2] for p in json.load(open('build/roads.json'))['roads'].values()]
SC=float(sys.argv[6]) if len(sys.argv)>6 else 3.6; W,Q=int((X1-X0)*SC),int((Z1-Z0)*SC); pj=lambda x,z:((x-X0)*SC,(z-Z0)*SC)
U,VV=np.meshgrid(np.arange(W)/SC+X0,np.arange(Q)/SC+Z0); h=ndimage.map_coordinates(H,[(VV+1960+HF)/ST,(U-1150+HF)/ST],order=1)
im=np.full((Q,W,3),245,'u1'); K=[]; sx=np.array([(s['x'],s['z']) for s in R['sites']]); mk=[]
for t in(0,1):
    lb,k=ndimage.label(F&(H>wl[t]-.9)); nn=lambda p: np.unique(lb[tuple(np.clip(np.round((p[:,::-1]+HF)/ST).astype(int),0,N-1).T)])
    S=np.unique(np.concatenate([nn(sx)]+[nn(p) for p in RB])); ok=np.isin(lb,S[S>0]); mk.append(ndimage.map_coordinates(ok.astype('f4'),[(VV+1960+HF)/ST,(U-1150+HF)/ST],order=0)>.5)
    g=np.arange(4,N,8); I,J=np.meshgrid(g,g,indexing='ij'); q=ok[I,J]; x=J[q]*ST-HF+1150; z=I[q]*ST-HF-1960; q=np.hypot(x,z)<250; K.append((x[q],z[q]))
im[mk[0]]=(246,230,170); im[mk[1]]=(190,224,178)
for l in[-3,-1.45,-.55,1,1.85,2.75,4,6,8,10,12,15,18,21,24,28,32,36]:
    e=h>l; e=(e[1:,1:]!=e[:-1,1:])|(e[1:,1:]!=e[1:,:-1]); im[1:,1:][e]=(60,90,200) if l in(-.55,2.75) else (150,140,130)
im=Image.fromarray(im); d=ImageDraw.Draw(im); f=ImageFont.load_default(); dot=lambda x,z,r,c: d.ellipse([pj(x,z)[0]-r,pj(x,z)[1]-r,pj(x,z)[0]+r,pj(x,z)[1]+r],fill=c)
for g in range(int(X0//20*20),int(X1)+1,20): d.line([pj(g,Z0),pj(g,Z1)],fill=(205,205,205)); d.text(pj(g+.5,Z0+.5),str(g),fill=(0,0,0),font=f)
for g in range(int(Z0//20*20),int(Z1)+1,20): d.line([pj(X0,g),pj(X1,g)],fill=(205,205,205)); d.text(pj(X0+.5,g+.5),str(g),fill=(0,0,0),font=f)
for p in R['paths']: d.line([pj(a+1150,b-1960) for a,b in p['p']],fill=(200,0,200),width=2)
for x,z in P: dot(x,z,1.5,(20,40,220))
for n,(x,z) in enumerate(K):
    D=T.query(np.c_[x,z])[0]; print('引き潮' if n==0 else '満ち潮',len(x),'空',round(float((D>20).mean()),3)); [dot(a,b,2.2,(230,0,0) if n==0 else (255,120,0)) for a,b,c in zip(x,z,D) if c>20]
for l in range(0,40,4):pass
for x in range(int(X0//20*20)+10,int(X1),20):
    for z in range(int(Z0//20*20)+10,int(Z1),20): d.text(pj(x-3,z),f'{h[int((z-Z0)*SC),int((x-X0)*SC)]:.0f}',fill=(120,110,90),font=f)
for s in R['sites']:
    for w in s['vignettes']: d.text(pj(s['x']+w['x']+1150,s['z']+w['z']-1960),w['id'].split('_',1)[1],fill=(0,0,90),font=f)
im.save(sys.argv[1])
