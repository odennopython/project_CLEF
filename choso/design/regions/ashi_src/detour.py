import math,numpy as np,dun,lib,sim
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
lib.W['h'][:]=np.load('h1.npy')
for f in dun.ALL:
    s=f(); m=sim.Sim(s,1.0)
    for g in s.gates:
        out=[]
        for t in(0,1):
            Y,fr,wd,_=m.build(t,True); E=m.edges(Y,fr); a=np.concatenate([e[0] for e in E]); b=np.concatenate([e[1] for e in E]); N=Y.size
            def near(sg):
                x=g['x']+sg*1.8*math.sin(g['a']); z=g['z']+sg*1.8*math.cos(g['a']); d=np.hypot(m.X-x,m.Z-z)[None]+99*(~fr); return int(np.argmin(d)),float(d.min())
            (p,dp),(q,dq)=near(-1),near(1); D=dijkstra(coo_matrix((np.ones(len(a)),(a,b)),shape=(N,N)).tocsr(),indices=p); out.append(f"{'引満'[t]}{D[q]:.0f}m({dp:.1f},{dq:.1f})")
        print(s.id,g['id'][-2:],g['open'][:10],' 扉の内→外の回り道',*out)
