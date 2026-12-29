# 焼いた高さを上から見る：chikei_miru.py 出力.png　（/home/user/w/h.f32・s.f32。日の影・傾き・高さの色）
import sys, numpy as np; from PIL import Image
W,H=981,636; h=np.fromfile('/home/user/w/h.f32','f4').reshape(H,W); s=np.fromfile('/home/user/w/s.f32','f4').reshape(H,W); L=h>-9000; g=np.where(L,h,0)
gx=np.gradient(g,4,axis=1); gz=np.gradient(g,4,axis=0); n=np.stack([-gx,np.ones_like(g),-gz],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
d=np.clip(n@np.array([.656,.375,-.656]),0,1); a=np.clip((n@np.array([.3,.9,.3])),0,1); sh=np.clip((g-s+1)/3,0,1)
sl=np.hypot(gx,gz); t=np.clip(g/330,0,1)[...,None]; c=np.array([.62,.58,.44])*(1-t)+np.array([.95,.95,1.])*t; c=np.where((sl>1)[...,None],c*np.array([.8,.68,.58]),c)
o=c*(a*.45)[...,None]*np.array([.75,.9,1.25])+c*(d*sh*1.25)[...,None]*np.array([1.1,1,.8]); o[~L]=[.1,.12,.16]; Image.fromarray((np.clip(o,0,1)**.8*255).astype('u1')).resize((W*2,H*2),1).save(sys.argv[1])
E=L&(np.arange(H)[:,None]*4-2060<0); print('最大',h[L].max(),'最小',h[L].min(),'日陰の割合',round(float((sh[L]<.5).mean()),3),'急(>1)の割合',round(float((sl[L]>1).mean()),3))
