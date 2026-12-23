"""図6の地点を shoot.cjs の書式へ"""
import json,sys; sys.argv=['x']; import re
from route import *
s=open(HERE+'/view.py').read(); exec(s[s.index('ST_=['):s.index('def shot')]); V=[]
f=lambda x,z:float(nd.map_coordinates(h,[[(z-Z0)/ST],[(x-X0)/ST]],order=1)[0])
for i,(d,*_) in enumerate(ST_): x,z=at_(d); V.append(dict(n=f'{i+1:02d}',x=float(x),z=float(z),y=f(x,z)+1.7,a=float(yaw(d)),p=.12))
for i,e_ in enumerate(EX): V.append(dict(n='1'+'3456'[i],x=e_[1],z=e_[2],y=f(e_[1],e_[2])+1.7,a=e_[3],p=e_[5]))
for n,x,z,a,p,up in(('20',1449,960,1.9,.16,22),('21',1445,884,1.72,.3,1.7),('22',1400,820,2.35-.6,.1,1.7),('23',1700,1000,-2.3,-.1,70),('24',1582,900,-.2,.05,1.7)): V.append(dict(n=n,x=x,z=z,y=(f(x,z) if x<1655 else 30)+up,a=a,p=p))
json.dump(V,open('/tmp/claude-0/s/678062605581/scratchpad/kuro/views.json','w')); print(len(V))
