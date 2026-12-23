"""道の幅：中心線に直角に、両側の壁（0.5m以上の立ち上がり）か縁（0.9m以上の落ち）までを測る。0.5mごと"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from land import *
def width(k):
    q=along(LANES[k],.5); W=[]
    for i in range(1,len(q)-1):
        x,z=q[i,:2]; t=q[i+1,:2]-q[i-1,:2]; t/=np.hypot(*t); g=float(at(H,x,z)); s=0
        for sg in(-1,1):
            r=np.arange(0,6.01,.05); xx=x-t[1]*r*sg; zz=z+t[0]*r*sg; h=at(HB,xx,zz); f=at(H,xx,zz); hit=np.where((h>g+.7)|(f<g-.9))[0]; s+=r[hit[0]] if len(hit) else 6
        W.append(s)
    return np.array(W)
if __name__=='__main__':
    for k in LANES:
        w=width(k); print(f'{k:<14} 最小{w.min():.1f} 中央{np.median(w):.1f} 最大{w.max():.1f}  ',' '.join(f'{v:.1f}' for v in w[:40]))
