import json,math
from terr import *; from terr import _uw; from hk import hooks
from kit import MOD
J=json.load(open(R+'design/regions/oto.json'))
P=[[-476,628],[-448,676],[-408,716],[-400,722],[-376,724],[-366,738]]
for es in(3.6,2.5,1.8,1.3):
    P_=np.array(P,float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P_,axis=0).T))]; o=_uw(P_,L,11,es); q=wob(np.round(o[1],1)); print(es,round(o[0],2),hooks(q))
Q,D=unwob(P); print(wob(Q)[-12:].round(1).tolist())
l=[l for l in J['links'] if {l['a'],l['b']}=={'m3','m7'}][0]; print(l)
A=np.array(l['p'])
for s in J['sites']:
    for b in s['build']:
        x,z=s['x']+b['x'],s['z']+b['z']
        for a,c in zip(A[:-1],A[1:]):
            t=np.clip(np.dot([x-a[0],z-a[1]],c-a)/np.dot(c-a,c-a),0,1); d=np.hypot(*(a+(c-a)*t-[x,z]))
            if d<4.5: print(s['id'],b['m'],round(x,1),round(z,1),round(d,1)); break
