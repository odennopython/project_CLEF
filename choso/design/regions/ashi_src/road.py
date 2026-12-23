import json,math,sys,numpy as np
from scipy.spatial import cKDTree
import post
x0,z0,x1,z1=[float(v) for v in sys.argv[1].split(',')]
D=json.load(open('ashi.json')); prof=json.load(open('prof.json')); ws={p['id']:p['w'] for p in json.load(open('paths.json'))}; ws.update(r3=3.5,r4=4,r6=3.5); P=[];W=[]
for k,v in prof.items():
    if k not in ws: continue
    a=np.array(v)[:,:2]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))]; t=np.arange(0,d[-1],.5); P.append(np.c_[np.interp(t,d,a[:,0]),np.interp(t,d,a[:,1])]); W+=[ws[k]]*len(t)
P=np.vstack(P); T=cKDTree(P); W=np.array(W); C=[]
for s in D['sites']:
    if not(x0-30<s['x']<x1+30 and z0-30<s['z']<z1+30): continue
    for b in s['build']:
        if not b.get('v'): continue
        x,z=s['x']+b['x'],s['z']+b['z']; r=post.rad(b); d,i=T.query([x,z])
        if d<W[i]/2+r+.2: print('道に掛かる',b['v'],b['m'],round(b.get('s',1),2),round(x,1),round(z,1),'d%.1f r%.1f w%.1f'%(d,r,W[i]))
        C.append((x,z,r,b['v'],b['m'],b.get('y')))
    for k in('foes','items'):
        for f in s[k]:
            x,z=s['x']+f['x'],s['z']+f['z']
            for c in C[-len(s['build']):]:
                if c[2]>.45 and c[4] not in('root_arch','archb','tent','reedhut','house','roof_ruin','jetty','boardwalk','slab_a','bell') and math.hypot(x-c[0],z-c[1])<c[2]*.8: print('埋まる',k,s['id'],f.get('k') or f.get('name'),round(x,1),round(z,1),c[3:5])
n=0
for i in range(len(C)):
    for j in range(i):
        a,b=C[i],C[j]; d=math.hypot(a[0]-b[0],a[1]-b[1])
        if a[3]!=b[3] and d<.6*(a[2]+b[2]) : print('場面どうし重なる',a[3:5],b[3:5],'%.1f'%d); n+=1
