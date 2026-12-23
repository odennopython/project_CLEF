import json,sys,math,numpy as np; from scipy.spatial import cKDTree
B=list(map(float,sys.argv[2].split(','))); R=json.load(open(sys.argv[1])); K=json.load(open('/home/user/project_CLEF/choso/design/kit.json'))['modules']; KR=json.load(open('/home/user/project_CLEF/choso/design/kit_requests/kuro.json'))['modules']
FLAT={'boardwalk','jetty','rail','bones','campfire','branch_1','branch_2','branch_3','log_a','slab_a'}|{k for k,v in KR.items() if v['size'][1]<.4}; OPEN={'arch','archb','gate','whale_rib','gantry','sunken_hall','kai_michi','roof_ruin','bridge'}
ENV=dict(wall=(7,3),wallb=(6.9,2.4),pier=(2,2),stub=(2,2),house=(6.9,5.5),shrine=(3.2,2.2),grave=(.7,.2),tree=(1.,1.),spear=(.1,.1),axe=(.3,.1),sword=(.2,.1),anchor=(1.2,.8),rock2=(3.8,3.5))
ro=json.load(open('ar2/build/roads.json'))['roads']; W={p['id']:p['w'] for p in R['paths']}; L=[]
for s in R['sites']:
    for b in s['build']:
        if not b.get('v'): continue
        x,z=s['x']+b['x'],s['z']+b['z']; k=K.get(b['m']) or KR.get(b['m']); w,l=((k['size'][0],k['size'][2]) if k else ENV.get(b['m'],(1.5,1.5))); q=b.get('s',1); L.append((x,z,w*q/2,l*q/2,b.get('a',0),b['m'],b['v'],'y' in b))
def dist(p,q): # 点から向きのある箱まで
    dx,dz=p[0]-q[0],p[1]-q[1]; c,s=math.cos(q[4]),math.sin(q[4]); u,v=dx*c-dz*s,dx*s+dz*c; return math.hypot(max(0,abs(u)-q[2]),max(0,abs(v)-q[3]))
for r,P in ro.items():
    X=np.array(P)[:,:2]; c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1],1.); Q=np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])]; T=cKDTree(Q); hw=W.get(r,4.5)/2
    for q in L:
        if q[5] in FLAT|OPEN or q[7]: continue
        for i in T.query_ball_point(q[:2],8):
            d=dist(Q[i],q)
            if d<min(hw,1.3): print('道',r,q[6],q[5],'道の真ん中まで',round(d,2),[round(v,1) for v in q[:2]],'道',Q[i].round(1).tolist()); break
for s in R['sites']:
    if not s.get('vignettes'): continue
    for n,f in [('敵',f) for f in s['foes']]+[('物',f) for f in s['items']]+([('鐘',s['bell'])] if s.get('bell') else []):
        p=(s['x']+f['x'],s['z']+f['z'])
        for q in L:
            if q[5] in FLAT|OPEN or q[7] or q[5] in('reedhut','tent','house'): continue
            d=dist(p,q)
            if d<(.45 if n=='敵' else .05): print(n,s['id'],f.get('k') or f.get('name'),'が',q[6],q[5],'に',round(d,2))
