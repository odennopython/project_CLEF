"""外の拠点を道でつなぐ：8m 格子の最短路（傾きに重み）で、いちばん近い道へ順に伸ばす"""
import numpy as np, math, heapq
from terr import *
from scarp import rdp
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
def network(t,sites,lines,keep_out,loops=22):
    G=8; h=t.h[::4,::4]; nz_,nx_=h.shape; gz,gx=np.gradient(t.h,2); sl=np.hypot(gx,gz)
    from scipy.ndimage import maximum_filter
    s4=maximum_filter(sl,5)[::4,::4]; sm=sl[::4,::4]; wet=h<2.9; I=np.arange(h.size).reshape(h.shape); R_=[];C_=[];D_=[]
    for dz,dx in((0,1),(1,0),(1,1),(1,-1)):
        a=(slice(0,nz_-dz),slice(max(0,-dx),nx_-max(0,dx))); b=(slice(dz,nz_),slice(max(0,dx),nx_-max(0,-dx))); L=G*math.hypot(dx,dz); g=np.abs(h[b]-h[a])/L; c=L*(1+(g/.16)**2*1.6+np.maximum(sm[a],sm[b])*1.5+3*(wet[a]|wet[b])+4*keep_out[a]); ok=(np.maximum(s4[a],s4[b])<1.15)&(g<.5); R_+=[I[a][ok],I[b][ok]]; C_+=[I[b][ok],I[a][ok]]; D_+=[c[ok],c[ok]]
    M=csr_matrix((np.concatenate(D_),(np.concatenate(R_),np.concatenate(C_))),shape=(h.size,)*2)
    cell=lambda x,z:(int(np.clip(round((z-Z0)/G),0,nz_-1)),int(np.clip(round((x-X0)/G),0,nx_-1)))
    src=set()
    for P in lines:
        P=np.array(P,float)
        for a,b in zip(P[:-1],P[1:]):
            m=max(1,int(np.hypot(*(b-a))/6))
            for i in range(m+1): q=a+(b-a)*i/m; src.add(I[cell(*q)])
    left={s['id']:I[cell(s['x'],s['z'])] for s in sites}; out=[]; xy=lambda i:(X0+(i%nx_)*G,Z0+(i//nx_)*G); fail=[]
    def trace(p,i):
        L=[i]
        while p[i]>=0: i=p[i]; L.append(i)
        return L
    POS={s['id']:(s['x'],s['z']) for s in sites}; deg={}
    for k,v in list(left.items()):
        if v in src: left.pop(k)
    while left:
        S_=np.array(sorted(src)); d,p,_=dijkstra(M,indices=S_,min_only=True,return_predecessors=True); k=min(left,key=lambda k:d[left[k]])
        if not np.isfinite(d[left[k]]): fail+=list(left); break
        L=trace(p,left[k]); src|=set(L); P=[xy(i) for i in L]; P[0]=POS[k]; out.append((k,P)); left.pop(k)
        for k2 in list(left):
            if left[k2] in src: left.pop(k2)
    # 輪：端で終わる拠点を、別の近い拠点へ
    ends={k for k,_ in out}; Q=[s for s in sites]; n=0; A=np.array([POS[s['id']] for s in Q]); used={frozenset((k,'')) for k in ends}
    for s in Q:
        if n>=loops: break
        i=I[cell(s['x'],s['z'])]; d,p=dijkstra(M,indices=i,return_predecessors=True,limit=900); o=sorted((d[I[cell(*POS[t_['id']])]],t_['id']) for t_ in Q if t_ is not s); 
        for dd,k in o[:3]:
            if not np.isfinite(dd): continue
            L=trace(p,I[cell(*POS[k])]); new=sum(1 for q in L if q not in src)
            if new>.65*len(L) and len(L)<40: P=[xy(q) for q in L]; P[0]=POS[k]; P[-1]=(s['x'],s['z']); out.append((s['id']+'~',P)); src|=set(L); n+=1; break
    res=[]
    for k,P in out:
        P=np.array(P,float); 
        if len(P)>3: P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
        Q=rdp(P,3.5)
        if len(Q)>=2 and np.hypot(*np.diff(Q,axis=0).T).sum()>14: res.append((k,Q))
    return res,fail
