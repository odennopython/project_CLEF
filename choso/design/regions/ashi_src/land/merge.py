"""内（land.npz）と外（outer.npz）を一枚に → full.npz（H,kind,wet） -1760,830 から 0.5m"""
import numpy as np
from land import *
import land as LD
o=np.load('outer.npz'); q=np.load('land.npz'); H=o['H'].copy(); K=o['K'].copy(); W=o['wet'].copy(); h=q['H']; N=q['N']; H[260:861,400:1001]=h
gx,gz=np.gradient(h,D); sl=np.hypot(gx,gz); k=np.zeros(h.shape,np.uint8); w=np.full(h.shape,40.)
s,o_=Ks,Ko; inn=(K_:=LD.K).s>.5
T=np.zeros(h.shape,bool)
for t in TW: u=(x-t[1])*np.cos(t[5])+(z-t[2])*np.sin(t[5]); v=-(x-t[1])*np.sin(t[5])+(z-t[2])*np.cos(t[5]); T|=np.hypot(u/t[3],v/t[4])<1.25
k[:]=9; k[h<1.75]=7; w[h<1.75]=205; w[(h>=1.75)&(h<2.5)]=150
vil=(s>8)&(s<111)&(np.abs(o_+0)<40); k[vil&(o_>6)&(o_<20)]=2; k[vil&(o_<-3)&(o_>-18.5)]=2; k[vil&(o_>21)&(o_<36)]=8
for P0,hw in((RL,2.0),(DIKE,1.35),(WL,1.1)): k[(P0.r<hw)&(h>1.5)]=1
k[(C.r<9)&(h>1.2)&(C.s>30)]=11; k[(C2.r<9)&(h>1.2)]=11; k[(RL.r<1.9)&(h>1.5)]=1
nb=LD.nB; dk=(C.r<9)&(h>1.2)&(C.s>30); k[dk&((C.r>3.1+1.2*nb)|(nb>.55))]=9; k[dk&(C.r<1.9+.5*nb)&(C.s>58)]=1; k[(C2.r<9)&(h>1.2)&(nb<.1)]=9
fan=(np.abs(h-N)>.01)&(x<-1466)&(z>1021)&(z<1062)&(h>2.7)&(h<3.7)&(DIKE.r>5.8)&(o_>40); k[fan]=8; w[fan&(sl<.12)]=215
fld=(z>1228)&(np.abs(h-N)>.05)&(h>1.7)&(h<3.4); k[fld]=8
dry=(o_<-18.6)&(o_>-31.8)&(s>13)&(s<71)&(h>3.6)&(h<12); k[dry]=2
rk=(sl>1.05)&((h>6.5)|T|((o_<-18)&(s>8)&(s<112)))|(T&(h>9)); k[rk]=6; w[rk]=20
wall=(sl>1.0)&~rk&(inn)&(s<112)&(np.abs(o_)<9); k[wall]=5
wall=(C.d>3.4)&(C.d<5)&(C.s>112)&(h>-.6); k[wall]=5; k[(sl>.9)&fan]=5
k[(WL.r<2.)&(h>3)&(k!=1)&(sl>.8)]=6
k[(k==11)&((sl>.45)|(WL.r<9)|(h>4.3))]=9; k[(sl>.8)&(WL.r<11)&(h>3)]=6; k[WL.r<11]=np.where((k[WL.r<11]==11)|(k[WL.r<11]==1)|(k[WL.r<11]==9),np.where((WL.r[WL.r<11]<.75)&(sl[WL.r<11]<.8),1,np.where(h[WL.r<11]>3.0,6,9)),k[WL.r<11]); k[(RL.r<1.9)&(sl<.6)&(h>1.5)]=1
e=np.minimum.reduce([x-X0,X1-x,z-Z0,Z1-z])>6; a=K[260:861,400:1001]; b=W[260:861,400:1001]; K[260:861,400:1001]=np.where(e,k,a); W[260:861,400:1001]=np.where(e,w,b).astype('u1')
np.savez_compressed('full0.npz',H=H.astype('f4'),K=K,wet=W); c=np.unique(K,return_counts=True); print(dict(zip(c[0].tolist(),(c[1]*.25).astype(int).tolist())))
from scipy.ndimage import median_filter as mf; m=np.median(H)
# 100m 四方の高低差・緩さ
import itertools; r=[]
for j,i in itertools.product(range(0,H.shape[0]-200,100),range(0,H.shape[1]-200,100)): q_=H[j:j+200,i:i+200]; r.append(np.percentile(q_,98)-np.percentile(q_,2))
gx,gz=np.gradient(H,2*D/2); print('100m四方の高低差 中央 %.1f 最小 %.1f'%(np.median(r),min(r)),'5度未満 %.0f%%'%(100*(np.hypot(gx,gz)[H>1.35]<.0875).mean()))
