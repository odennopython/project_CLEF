import mini as M, numpy as np,sys
from PIL import Image
im=Image.new('RGB',(1920,1772))
for n,(v,s,y) in enumerate([(10,0,1.6),(27,1,2.2),(36,0,2.4),(47,1,2.2)]):
    k=int(np.searchsorted(M.u,M.ub+v)); p,o,t=M.Sn.surf(v,s,M.q[k,2]+y); e=np.array([M.q[k-14,0],M.q[k-14,2]+1.7,M.q[k-14,1]])
    a,_=M.shot(e,p,960,886,58); im.paste(a,(n%2*960,n//2*886))
im.save(sys.argv[1],quality=88)
