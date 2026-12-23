"""刻んだ段が水面の下まで落ちた穴を埋める：元が潮の上だった所は、潮の上（高い潮＋0.45m、元がそれより低ければ元の高さ）より下げない。
python ana_ume.py <yama.npz>   （yama.py の後、aruku.py・watasu.py の前に回す）"""
import sys,os; from yama import *
from scipy.ndimage import label
f=sys.argv[1]; D=dict(np.load(f)); w=load(); a=w['h'].astype(F); h=D['h'].astype(F).copy(); hi=np.kron(w['high'],np.ones((4,4))).astype(F); hi=np.pad(hi,((0,max(0,N-hi.shape[0])),(0,max(0,N-hi.shape[1]))),'edge')[:N,:N]
def pits(h):
    b=h<hi-.2; L,n=label(b,np.ones((3,3))); sz=np.bincount(L.ravel()); keep=np.zeros(n+1,bool); keep[np.unique(L[b&(a<hi-.2)])]=1; keep[0]=1; z=~keep[L]; return z,int((~keep).sum())
z,n=pits(h); print('元は陸なのに水の溜まる離れた穴',n,'か所',z.sum()*4,'m2'); m=(a>hi)&(h<np.minimum(a,hi+.45)); g=np.where(m,np.minimum(a,hi+.45),h)
for _ in range(3): e=(maximum_filter(m,3)&~m)&(a>hi)&(g<hi+1.5); q=gaussian_filter(g,1.); g=np.where(e,np.maximum(g,np.minimum(q,a)),g)   # 埋めた縁をなじませる（元より高くはしない）
z,n=pits(g); print('後',n,'か所',z.sum()*4,'m2　持ち上げた広さ',int(((g-h)>.05).sum()*4),'m2 最大 %.1f'%(g-h).max()); D['h']=g; np.savez_compressed(f+'.t.npz',**D); os.replace(f+'.t.npz',f)
