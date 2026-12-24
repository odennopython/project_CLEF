# 試験用：忘れ村 90m 四方に、段・石垣・溝・道・畑を彫る（設計ではない。描画の確かめ用）
import numpy as np,sys
from scipy.ndimage import gaussian_filter
W='/tmp/claude-0/s/678062605581/scratchpad/w2/ch'; h=np.load(W+'/build/world.npz')['h']; x0,z0=-1194.,1942.; n=184; X,Z=np.meshgrid(x0+np.arange(n)*.5,z0+np.arange(n)*.5)
gx=(X+2560)/2;gz=(Z+2560)/2;i=gx.astype(int);j=gz.astype(int);a=gx-i;b=gz-j
c=np.where(a+b<1,h[j,i]+(h[j,i+1]-h[j,i])*a+(h[j+1,i]-h[j,i])*b,h[j+1,i+1]+(h[j+1,i]-h[j+1,i+1])*(1-a)+(h[j,i+1]-h[j+1,i+1])*(1-b)); s=gaussian_filter(c,8)
rng=np.random.default_rng(3); m=np.zeros_like(c,np.uint8); w=np.zeros_like(m)
st=1.7; lv=np.floor((s+.35*np.sin(X*.13)+.3*np.sin(Z*.17+1))/st); f=((s+.35*np.sin(X*.13)+.3*np.sin(Z*.17+1))/st)-lv; H=(lv+np.clip((f-.86)/.14,0,1))*st+.12*f+gaussian_filter(rng.normal(size=c.shape),3)*.12
m[f>.84]=1; m[(f<=.84)]=6; field=(np.sin(X*.09+2)*np.sin(Z*.08)>.35)&(f<.8); m[field]=4
px=-1148+9*np.sin((Z-1942)*.07); d=np.abs(X-px); road=d<1.5; r=gaussian_filter(s,3); k=np.clip((2.6-d)/1.1,0,1); H=H*(1-k)+(r-.25)*k; m[d<2.6]=1; m[d<1.7]=np.where((Z<1990)[d<1.7],3,2); H[np.abs(d-.75)<.3]-=.05
dt=np.abs(d-2.05)<.3; H[dt]-=.28; m[dt]=5; w[dt]=190
q=(Z>1990)&(d<1.6)&(np.sin(Z*.6)>.55); H[q]-=.06; w[q]=235
np.savez(W+'/design/fine/test.npz',h=H.astype(np.float32),x0=x0,z0=z0,step=.5,m=m,w=w); print(H.min(),H.max(),np.bincount(m.ravel()))
