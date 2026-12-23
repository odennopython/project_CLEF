"""葦の下見：niwa.npz（刈る順で背が決まる区割り）から、規則だけで生やす。手で置いた葦は一本も無い。本番は草木の班が同じ npz から生やす。
道から近い所は一株ずつ、遠い所は束で。齢0＝株、1＝1.6m、2＝3m、3＝倒れて重なる"""
import numpy as np; from land import *
q=np.load('niwa.npz'); A=q['age']; RH=q['reed_h']/50.; RD_=q['reed_d']/255.; x0,z0=float(q['x0']),float(q['z0'])
def tufts(HG):
    g=np.random.default_rng(3); jj,ii=np.nonzero((A<4)&(RH>.1)); a0=x0+ii; b0=z0+jj; pts=[DIKE.P[:,:2],C.P[:,:2],RL.P[:,:2],R.P[:,:2],np.array([tuple(P(s,o)) for s in range(0,125,6) for o in(0,39)]),np.array([(-1597,1000),*[(-1554+0*t,1020+t*9) for t in range(5)],*[(-1562-t*8,1066+min(t,2)*5) for t in range(9)],(-1575,1100),(-1500,940),(-1450,930),(-1400,905),(-1365,915),(-1330,950)])]; dn=np.full(len(a0),1e9)
    for Q in pts:
        for p in Q[::2]: dn=np.minimum(dn,np.hypot(a0-p[0],b0-p[1]))
    ag=A[jj,ii]; pr=np.where(dn<9,1.,np.where(dn<26,.45,np.where(dn<70,.34,.24)))*RD_[jj,ii]*np.where(ag==0,.5,1); o={}
    for t in np.nonzero(g.random(len(a0))<pr)[0]:
        a,b=a0[t]+g.uniform(-.5,.5),b0[t]+g.uniform(-.5,.5); far=0 if dn[t]<9 else 1 if dn[t]<26 else 2; k=(int((a+1800)//32),int((b-800)//32)); o.setdefault(k,[]).append((a,b,HG(a,b),RH[jj[t],ii[t]]*(.82+.36*g.random()),g.uniform(0,3.14),int(ag[t]),far))
    for k,v in sorted(o.items()):
        for t in range(0,len(v),420): ox,oz=-1800+k[0]*32+16,800+k[1]*32+16; yield (ox,oz),[(a-ox,b-oz,y,h,r,c,f) for a,b,y,h,r,c,f in v[t:t+420]]
