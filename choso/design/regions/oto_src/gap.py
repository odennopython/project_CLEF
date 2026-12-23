import json,numpy as np,sys
from scipy.spatial import cKDTree
B=json.load(open('root/build/walk_density_box.json'))['box']; D=json.load(open('b.json')); EV=[]
BE={f['id'] for f in json.load(open('root/design/bestiary.json'))['foes'] if f.get('state')=='paper'}
for s in D['sites']:
    for f in s['foes']:
        if f['k'] not in BE: EV.append((s['x']+f['x'],s['z']+f['z'],f.get('tide')))
    for k in('items','mech','gates'):
        for f in s.get(k,[]): EV.append((s['x']+f['x'],s['z']+f['z'],f.get('tide')))
Q=dict(json.load(open('root/build/roads.json'))['roads']); Q.update({p['id']+'(p)':p['p'] for p in D['paths']})
for t in('low','high'):
    T=cKDTree([e[:2] for e in EV if e[2] in(None,t)])
    for k,q in Q.items():
        X=np.array(q,float)[:,:2]; c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1]+1e-6,10.); R=np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])]; run=[]
        for r in list(R)+[None]:
            if r is None or not(B[0]<=r[0]<=B[2] and B[1]<=r[1]<=B[3]) or T.query(r)[0]<12:
                if len(run)>5: print(t,k,len(run)*10,[tuple(map(int,a)) for a in run[::2]])
                run=[]
            else: run.append(r)
