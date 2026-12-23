import json,sys,math,numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage
B=list(map(float,sys.argv[1].split(','))); R=json.load(open('ar2/design/regions/kuro.json')); K=json.load(open('ar2/design/kit.json'))['modules']
P=np.array([(s['x']+b['x'],s['z']+b['z']) for s in R['sites'] for b in s['build'] if b.get('v') and (b['m'] in K or 1)]); T=cKDTree(P); E=cKDTree(np.array([(s['x']+q['x'],s['z']+q['z']) for s in R['sites'] for q in s['items']+s['mech']+([s['bell']] if s.get('bell') else [])]))
ro=json.load(open('ar2/build/roads.json'))['roads']; al=[]; d_=np.load('k2.npz'); reg=d_['reg']; h=d_['h']; ox,oz=d_['o']
rg=lambda x,z: reg[int((z-oz)/2),int((x-ox)/2)]==3
W=json.load(open('ar2/design/world.json'))
for k,q in ro.items():
    X=np.array(q)[:,:2]; c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1],10.); Q=np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])]; al.append(Q)
    m=[B[0]<=x<=B[2] and B[1]<=z<=B[3] and rg(x,z) for x,z in Q]
    if not any(m): continue
    print(k); n8=[len(T.query_ball_point(p,8)) for p in Q]; n20=[len(T.query_ball_point(p,20)) for p in Q]; e=E.query(Q)[0]
    print('  ',' '.join(f"({x:.0f},{z:.0f}){a}/{b}{'' if ee<12 else 'x'}" for (x,z),a,b,ee,mm in zip(Q,n8,n20,e,m) if mm))
RT=cKDTree(np.vstack(al)); g=np.hypot(*np.gradient(h,2)); pts=[]
for z in np.arange(B[1],B[3],8):
    for x in np.arange(B[0],B[2],8):
        i,j=int((z-oz)/2),int((x-ox)/2)
        if reg[i,j]==3 and g[i,j]<.9 and RT.query([x,z])[0]>12:
            d=T.query([x,z])[0]
            if d>19.: pts.append((x,z,d))
print('野の空き',len(pts)); 
while pts: p=max(pts,key=lambda v:v[2]); n=[q for q in pts if math.hypot(q[0]-p[0],q[1]-p[1])<24]; print(tuple(round(v) for v in p),len(n),end=' '); pts=[q for q in pts if q not in n]
