import sys; sys.argv=['x']; exec(open('check.py').read().split('# --- 部屋×潮')[0])
from scipy.sparse.csgraph import dijkstra
n,g=KEEP['low']
def path(q,rad=16,flip=1):
    c,s_=math.cos(q['a']),math.sin(q['a']); k=np.hypot(gx-q['x'],gz-q['z']).ravel()<rad; idx=np.where(np.concatenate([k,k]))[0]; sub=g[idx][:,idx]; pm={v:i for i,v in enumerate(idx)}
    A=n.node(q['x']-s_*4,q['z']-c*4);B=n.node(q['x']+s_*4,q['z']+c*4)
    if flip<0:A,B=B,A
    d,p=dijkstra(sub,indices=pm[A],return_predecessors=True); v=pm[B]; o=[]
    if not np.isfinite(d[v]): return None
    while v>=0: i=idx[v]; L=i//(NX*NZ); j=i%(NX*NZ); H=[n.g,n.d][L]; o.append((int(j%NX+BX[0]),int(j//NX+BX[2]),round(float(H.ravel()[j]),1),'床' if L else '')); v=p[v]
    return o[::-1]
def grid(q,r=11):
    print('格子',q['id'],round(q['x'],1),round(q['z'],1),'y',round(q.get('y',q.get('y_low',0)),1),'a',round(q['a'],2))
    for z_ in range(int(q['z'])-r,int(q['z'])+r+1,1):
        print(''.join('%4s'%('##' if n.bg[z_-BX[2],x_-BX[0]] else round(float(max(n.g[z_-BX[2],x_-BX[0]],n.d[z_-BX[2],x_-BX[0]])))) for x_ in range(int(q['x'])-r,int(q['x'])+r+1)))
for k in sys.stdin.read().split():
    grid(G[k]); print([path(G[k],16,f) and path(G[k],16,f)[::2] for f in(1,-1)])

