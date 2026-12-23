import sys,math,numpy as np,dun,lib,sim
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
lib.W['h'][:]=np.load('h1.npy')
for a in sys.argv[1:]:
    n,k=a.split(':'); s=getattr(dun,n)(); m=sim.Sim(s,1.0); g=s.gates[int(k)]; Y,fr,wd,_=m.build(0,True); E=m.edges(Y,fr); A=np.concatenate([e[0] for e in E]); B=np.concatenate([e[1] for e in E]); N=Y.size
    def near(sg):
        x=g['x']+sg*1.8*math.sin(g['a']); z=g['z']+sg*1.8*math.cos(g['a']); d=np.hypot(m.X-x,m.Z-z)[None]+99*(~fr); return int(np.argmin(d))
    p,q=near(-1),near(1); D,P=dijkstra(coo_matrix((np.ones(len(A)),(A,B)),shape=(N,N)).tocsr(),indices=p,return_predecessors=True); o=[]
    while q!=p and q>=0: l,j,i=np.unravel_index(q,Y.shape); o.append((l,int(m.X[j,i]),int(m.Z[j,i]),round(float(Y[l,j,i]),1))); q=P[q]
    print(a,*[f'{b[1]},{b[2]}:{b[3]}'+('面' if b[0] else '') for b in o[::-1]])
