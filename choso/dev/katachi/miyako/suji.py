#!/usr/bin/env python3
"""段の縁と裾の線を、地形の高さから引く：suji.py <書き出しの入った所>　→ suji.json {名:[[x,z]…]}（4m ごと、内が左手＝外へ下る側が右手）"""
import numpy as np, json, sys, pathlib
from skimage import measure
from scipy import ndimage as nd
D=pathlib.Path(sys.argv[1]); N=2000; O=(-1060,-940); H=np.fromfile(D/'raw.bin','<i2').reshape(N,N)/64.; h=nd.uniform_filter(H,9)
def sen(L,most=1):
    P=max(measure.find_contours(h,L),key=lambda P:np.hypot(*np.diff(P,axis=0).T).sum())[:-1,::-1]+np.array(O)
    P=nd.gaussian_filter1d(P,5,axis=0,mode='wrap'); l=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[P,P[:1]],axis=0).T))]; n=int(l[-1]/4); t=np.arange(n)/n*l[-1]; Q=np.stack([np.interp(t,l,np.r_[P[:,i],P[:1,i]]) for i in(0,1)],-1)
    a=(Q[:,0]*np.roll(Q[:,1],-1)-np.roll(Q[:,0],-1)*Q[:,1]).sum(); return Q if a>0 else Q[::-1]
if __name__=='__main__':
    R={k:sen(L) for k,L in dict(s2=57,s3=83,s4=133,s5=203,s6=250).items()}
    h=nd.uniform_filter(H,3); R.update({k:sen(L) for k,L in dict(c3=75,c4=112,c5=172,c6=238).items()})
    for k,Q in R.items():
        T=np.roll(Q,-2,0)-np.roll(Q,2,0); T/=np.hypot(*T.T)[:,None]; n=np.stack([T[:,1],-T[:,0]],-1); v=[]
        for d in range(-30,64,4): p=Q+n*d; i=np.clip(p-np.array(O),0,N-1).astype(int); q=H[i[:,1],i[:,0]]; q=q[(Q[:,1]>0)]; v.append('%d:%.0f/%.0f/%.0f'%(d,*np.percentile(q,[15,50,85])))
        print(k,len(Q),' '.join(v))
    json.dump({k:[[round(float(a),1),round(float(b),1)] for a,b in Q] for k,Q in R.items()},open(pathlib.Path(__file__).parent/'suji.json','w'),separators=(',',':'))
