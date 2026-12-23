"""葦の置き場：1.75〜2.62m の高さの緩い湿地と、土手の北の風よけの垣"""
import numpy as np; from land import *
def mask(H):
    gx,gz=np.gradient(H,D); sl=np.hypot(gx,gz); reed=(H>1.75)&(H<2.62)&(sl<.5)&~((Ks>10)&(Ks<112)&(Ko>-22)&(Ko<41))&(DIKE.r>1.7); lot=np.floor((z-1062)/8.6).astype(int); cut=np.isin(lot,(1,2,5,8))&(x<-1486)&(z<1168)&(DIKE.r>16)&(x>-1535)
    wall=(C.d<-4.4)&(C.d>-7.0)&(C.s>62)&(C.s<212)&(np.abs(C.s-168)>5)&(np.abs(C.s-132)>3)&(RL.r>3.4)&(WL.r>7); return reed,cut,wall
def tufts(H):
    """12m のますごとに (原点,(x,z,y,高さ,向き)…)"""
    reed,cut,wall=mask(H); g=np.random.default_rng(3); st=2; near=np.minimum.reduce([DIKE.r,AQ.r,C.r,BDL.r]); o={}
    jj,ii=np.nonzero((reed)&(np.arange(n)[:,None]%st==0)&(np.arange(n)[None]%st==0))
    for j,i in zip(jj,ii):
        w=wall[j,i]; c=cut[j,i] and not w; e=near[j,i]; p=1. if e<7 else .62 if e<20 else .3
        if g.random()>p or (c and g.random()>.5): continue
        a,b=x[j,i]+g.uniform(-.5,.5),z[j,i]+g.uniform(-.5,.5); k=(int((a-X0)//24),int((b-Z0)//24)); o.setdefault(k,[]).append((a,b,H[j,i],(.3+.15*g.random()) if c else 2.6+.8*g.random()+(.2 if w else 0),g.uniform(0,3.14)))
    for k,v in sorted(o.items()):
        for t in range(0,len(v),420): q=v[t:t+420]; ox,oz=X0+k[0]*24+12,Z0+k[1]*24+12; yield (ox,oz),[(a-ox,b-oz,y,h,r) for a,b,y,h,r in q]
