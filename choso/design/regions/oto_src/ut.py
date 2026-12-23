import numpy as np, sys
from terr import *
sys.stdout=open('/dev/null','w')
from hk import hooks
sys.stdout=sys.__stdout__
rng=np.random.default_rng(1); 
for L in(16,40,60,90,150,300,700):
    P=[(0,0),(L*.5,L*.12),(L,0)]; Q,D=unwob(P); q=wob(np.round(Q,1)); 
    # 理想線からのずれ
    X=np.interp(np.linspace(0,1,400),[0,.5,1],[0,L*.5,L]); Z=np.interp(np.linspace(0,1,400),[0,.5,1],[0,L*.12,0]); d=np.hypot(q[:,None,0]-X,q[:,None,1]-Z).min(1)
    print(L,len(Q),'鋭さ',round(hooks(q)[0],2),'ずれ',d.max().round(1))
