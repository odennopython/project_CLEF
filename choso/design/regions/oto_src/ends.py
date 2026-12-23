import json,math,numpy as np
from terr import *
from kit import MOD
def foot(m,s):
    if m=='sunken_hall': return 8.5,12.6
    if m in MOD and MOD[m][1]: return max(abs(c['x'])+c.get('r',c.get('w',0)) for c in MOD[m][1])*s,max(abs(c['z'])+c.get('r',c.get('l',0)) for c in MOD[m][1])*s
    return .5*s,.5*s
J=json.load(open(R+'design/regions/oto.json')); t=T(); kit=json.load(open(R+'design/kit.json'))['modules']
L={}
for p in J['paths']: q,y=t.carve(p['p'],p['w'],p['slope']); L[p['id']]=(np.array(q),p['w'])
pr=json.load(open(R+'build/roads.json'))['roads']
for k,v in pr.items():
    if not k.startswith('oto_'): L[k]=(np.array(v)[:,:2],3)
S=J['sites']; bad=0
for k,(q,w) in L.items():
    if not k.startswith('oto_'): continue
    for e in(0,-1):
        d=min([math.hypot(q[e][0]-s['x'],q[e][1]-s['z'])-s['r'] for s in S]); d2=min(np.hypot(*(o[0]-q[e]).T).min()-o[1]/2 for kk,o in L.items() if kk!=k)
        if d>0 and d2>1.5: bad+=1; print('端',k,q[e].round(),'拠点',round(d),'道',round(d2,1))
print('端の浮き',bad)
n=0; seen=set()
for s in S:
    for b in s['build']:
        m=b['m']; 
        if m in('stairs','bridge','gate','citygate','arch','archb','boardwalk','jetty','gantry','whale_rib'): continue
        k_=b.get('s',1); w,l=foot(m,k_); x,z,a=s['x']+b['x'],s['z']+b['z'],b.get('a',0)
        for kk,(q,wd) in L.items():
            if not kk.startswith('oto_'): continue
            D=q-[x,z]; lx=D[:,0]*math.cos(a)-D[:,1]*math.sin(a); lz=D[:,0]*math.sin(a)+D[:,1]*math.cos(a)
            dx=np.maximum(abs(lx)-w,0); dz=np.maximum(abs(lz)-l,0); d=np.hypot(dx,dz).min()
            if d<.35: n+=1; print('塞',s['id'],m,kk,(round(x),round(z)),round(d,2))
print('塞ぐ',n)
