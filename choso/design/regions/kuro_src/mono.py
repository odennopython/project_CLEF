import json,re,sys,numpy as np,collections
from scipy.spatial import cKDTree
B=list(map(float,sys.argv[1].split(','))); fam=lambda m: re.sub(r'(@far|_ruin)$','',re.sub(r'(_?[0-9]+|_[a-d])$','',{'walla':'wall','wallb':'wall','wallc':'wall','archb':'arch'}.get(m,m)))
ROW=re.compile(r'^(wall|citywall|ice_wall|fence|rail|barricade|pier|pew|torch|grave|column|pillar|plank|chain_post|lantern_post|stub|rope_post|post|stake|pole|boardwalk|jetty|stairs|bridge|curb|hedge|net_rack)')
R=json.load(open('ar2/design/regions/kuro.json')); K=set(json.load(open('ar2/design/kit.json'))['modules'])|set(json.load(open('ar2/game/assets/env.json')))
P=[(s['x']+b['x'],s['z']+b['z'],fam(b['m']),b['v']) for s in R['sites'] for b in s['build'] if b.get('v') and b['m'] in K]
ro=json.load(open('ar2/build/roads.json'))['roads']; Q=[]
for q in ro.values():
    X=np.array(q)[:,:2]; c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1],10.); Q+=[p for p in zip(np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])) if B[0]<=p[0]<=B[2] and B[1]<=p[1]<=B[3]]
f=np.array([p[2] for p in P]); X=np.array([p[:2] for p in P]); T=cKDTree(X); C=collections.Counter(); bad=collections.defaultdict(list)
for q in Q:
    c=collections.Counter(f[T.query_ball_point(q,40)])
    for k,n in c.items():
        if n>6 and not ROW.match(k): C[k]+=1; bad[k].append((n,round(q[0]),round(q[1])))
print(len(Q),C); print({k:sorted(v)[-6:] for k,v in bad.items()}); print(collections.Counter(f[(X[:,0]>B[0])&(X[:,0]<B[2])&(X[:,1]>B[1])&(X[:,1]<B[3])]).most_common(40))
