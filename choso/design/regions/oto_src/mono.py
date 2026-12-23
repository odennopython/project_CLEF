import json,re,sys,numpy as np,collections
from scipy.spatial import cKDTree
from scipy import sparse
J=json.load(open('root/build/walk_density_box.json')); BX=J['box']; P=[p for p in J['parts'] if p['ok']]
ROW=re.compile(r'^(wall|citywall|ice_wall|fence|rail|barricade|pier|pew|torch|grave|column|pillar|plank|chain_post|lantern_post|stub|rope_post|post|stake|pole|boardwalk|jetty|stairs|bridge|curb|hedge|net_rack)')
by=collections.defaultdict(list)
for p in P:
    if not ROW.match(p['f']): by[p['f']].append((p['x'],p['z']))
RB=json.load(open('root/build/roads.json'))['roads']; R=[]
for q in RB.values():
    X=np.array(q,float)[:,:2]; c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))]; u=np.arange(0,c[-1]+1e-6,10.); R.append(np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])])
R=np.vstack(R); R=R[(R[:,0]>=BX[0])&(R[:,0]<=BX[2])&(R[:,1]>=BX[1])&(R[:,1]<=BX[3])]; bad=np.zeros(len(R),bool); o=[]
for f,q in by.items():
    q=np.array(q); T=cKDTree(q); pr=T.query_pairs(1.0,output_type='ndarray'); n=len(q); t=sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),(n,n)),directed=False)[1]
    c=np.array([len({t[i] for i in L}) for L in T.query_ball_point(R,40)]); bad|=c>6; o.append((int((c>6).sum()),int(c.max()),f,n))
print(len(R),bad.mean()); print(sorted(o)[::-1][:20]); print({f:len(q) for f,q in by.items()})
D=cKDTree([(p['x'],p['z']) for p in P]).query(R)[0]; print('8m空',(D>8).mean(),[tuple(map(int,r)) for r in R[D>8]])
