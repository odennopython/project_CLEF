# 歩ける面の統計と、六角格子の候補点（なだらかな所に寄せる）
import numpy as np
from scipy.ndimage import distance_transform_edt, label
d=np.load('crop.npz'); h=d['h'];reg=d['reg'];ox,oz=d['o']
q=h[::2,::2]; r=reg[::2,::2]; g=np.hypot(*np.gradient(q,4)); W=(q>-1.15)&(g<1)&(r==3)
print(W.sum()*16e-6); l,n=label(W); s=np.bincount(l.ravel()); print(n,[(int(v*16e-6*1e6)) for v in sorted(s[1:],reverse=True)[:8]])
