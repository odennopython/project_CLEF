import numpy as np, sys
from scipy.ndimage import distance_transform_edt
from lib import W, _b, LOWA
def cover(R,i,out=None):
    h=W['h'][::2,::2]; reg=_b['reg'][::2,::2].astype('f4').argmax(-1); lo=np.kron(LOWA,np.ones((2,2)))[:1281,:1281]; g=np.hypot(*np.gradient(h,4)); walk=(h>lo-.6)&(g<1.0)&(reg==i)
    m=np.ones(h.shape,bool); n=0
    for s in R.sites:
        a,b=int(round((s.z+2560)/4)),int(round((s.x+2560)/4)); m[a,b]=0; n+=reg[a,b]==i
    d=distance_transform_edt(m)*4; a=walk.sum()*16/1e6; F=sum(1 for s in R.sites for f in s.foes if not f['k'].startswith('boss'))
    print(f'歩ける{a:.2f}km2 拠点{n}={n/a:.0f}/km2 敵{F/a:.0f}/km2 中央{np.median(d[walk]):.0f} 95%{np.percentile(d[walk],95):.0f} 最大{d[walk].max():.0f}')
    q=np.where(walk,d,0); bad=[]
    for _ in range(8):
        j=np.unravel_index(q.argmax(),q.shape); bad.append((int(j[1]*4-2560),int(j[0]*4-2560),round(float(q[j])))); zz,xx=np.ogrid[:1281,:1281]; q=np.where(np.hypot(zz-j[0],xx-j[1])<30,0,q)
    print('遠い所',bad)
