import json,math,numpy as np
from terr import *
J=json.load(open(R+'design/regions/oto.json'))
def hooks(q):
    d=np.diff(q,axis=0); L=np.hypot(*d.T); d=d/(L[:,None]+1e-9); n=0
    k=max(1,int(4/np.median(L)+.5)); a=q[k:-k]-q[:-2*k]; b=q[2*k:]-q[k:-k]; c=(a*b).sum(1)/(np.hypot(*a.T)*np.hypot(*b.T)+1e-9); return c.min() if len(c) else 1, c.argmin()+k if len(c) else 0
n=0
for p in J['paths']:
    q=wob(p['p']); m,i=hooks(q)
    if m<0: n+=1; print(p['id'],round(m,2),q[i].round(),'端から',round(min(np.hypot(*np.diff(q[:i+1],axis=0).T).sum(),np.hypot(*np.diff(q[i:],axis=0).T).sum())), 'p鋭さ', round(hooks(np.array(p['p']))[0],2) if len(p['p'])>4 else '')
print('折れ',n)
