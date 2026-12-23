"""自分の区画の地形を今の世界に重ねて下見する（1m格子）。look.py 出力 "x,z,向き,目,上下"… 。家と葦と棚道は、箱と線の高さとして仮に立てる"""
import sys,numpy as np; sys.path.insert(0,'/home/user/project_CLEF/choso/tools'); import massif; from land import *; from matplotlib_free import inside; from scipy.ndimage import zoom
def world(box=True):
    w=np.load('../hw.npy').astype(np.float32); q=np.load('land.npz')['H'].astype(float).copy()
    if box:
        for b in BL: m=inside(np.array([P(b['s'][0],b['o'][0]),P(b['s'][1],b['o'][0]),P(b['s'][1],b['o'][1]),P(b['s'][0],b['o'][1])]),x,z); o_=np.abs(Ko-sum(b['o'])/2)/((b['o'][1]-b['o'][0])/2); q=np.where(m,np.maximum(q,b['ridge']-(b['ridge']-b['eave'])*np.clip(o_,0,1)),q)
    return w,q
if __name__=='__main__':
    V=[tuple(float(v) for v in a.split(',')) for a in sys.argv[2:]]; w,q=world()
    # 1m格子で、村を中心にした 1400m 四方を作る
    cx,cz=-1410.,1110.; Hf=700; gx=np.arange(-Hf,Hf+1,1.); X,Z=np.meshgrid(cx+gx,cz+gx); g=mc(w,[(Z+2560)/2,(X+2560)/2],order=1); k=(X>=X0)&(X<=X1)&(Z>=Z0)&(Z<=Z1); g[k]=mc(q,[(Z[k]-Z0)/D,(X[k]-X0)/D],order=1)
    massif.shots(g.astype(np.float32),[(a-cx,b-cz,c,d,e) for a,b,c,d,e in V],sys.argv[1],1.,Hf)
