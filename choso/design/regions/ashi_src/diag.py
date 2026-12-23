import json,math,sys,collections,numpy as np
from scipy.spatial import cKDTree
x0,z0,x1,z1=[float(v) for v in sys.argv[1].split(',')]
D=json.load(open('ashi.json')); P=[(s['x']+b['x'],s['z']+b['z'],b['m'],b.get('v'),b.get('s',1)) for s in D['sites'] for b in s['build'] if b.get('v')]
XY=np.array([p[:2] for p in P]); T=cKDTree(XY); J=json.load(open('root/build/walk_density_box.json')); ok=[p for p in J['parts'] if p['ok']]; TO=cKDTree([(p['x'],p['z']) for p in ok])
hh=np.load('h2.npy'); H=lambda x,z: hh[int(round((z+2560)/2)),int(round((x+2560)/2))]
rd={k:v for k,v in json.load(open('root/build/roads.json'))['roads'].items() if k=='r3'}; L=[np.array(v)[:,:2] for v in rd.values()]+[np.array([(q[0],q[1]) for q in p['p']]) for p in D['paths']]
print(collections.Counter(p[2] for p in P).most_common(24))
E=[];mono=collections.Counter()
okh=[p for p in ok if p['top']>2.85]; TH=cKDTree([(p['x'],p['z']) for p in okh])
for X in L:
    c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1],10.)
    for x,z in np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])]:
        if x0<x<x1 and z0<z<z1:
            if H(x,z)>1.85 and TH.query([x,z])[0]>8: E.append((round(x),round(z),round(float(H(x,z)),1),round(float(TH.query([x,z])[0]),1)))
            q=collections.Counter(ok[i]['m'] for i in TO.query_ball_point([x,z],40))
            for m,n in q.items():
                if n>6:
                    mono[m]+=1
                    if m not in('stub','pew','torch','grave'): print('並び',m,n,round(x),round(z),sorted({min((q for q in P if q[2]==m),key=lambda q:math.hypot(q[0]-ok[i]['x'],q[1]-ok[i]['z']))[3] for i in TO.query_ball_point([x,z],40) if ok[i]['m']==m}))
print('道8m空',len(E),E); print('並び',mono)
KR=dict(reedhut=1,tent=1,house=1,roof_ruin=1)
for i,(x,z,m,v,s) in enumerate(P):
    if m in KR and x0<x<x1 and z0<z<z1:
        n=[p['m'] for p in ok if 0.05<math.hypot(p['x']-x,p['z']-z)<=4]
        if len(n)<3: print('部屋',v,m,s,round(x),round(z),n)
for p in J['parts']:
    if not p['ok']: print('落',p['m'],p['s'],p['x'],p['z'],p['y'],p['top'],round(float(H(p['x'],p['z'])),2),end=' | ')
