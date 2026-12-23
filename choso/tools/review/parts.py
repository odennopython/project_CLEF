"""武器の部品が宙に浮いていないかを、形だけから全部調べる。  python tools/review/parts.py [--gap 0.002]
頂点を0.1mmで溶接して続きの塊に分け、塊どうしの一番近い距離（面を細かく刻んだ点で測る）が gap を超える群れを挙げる。形が交わっていれば距離は0。
弦と鎖（撓む部品）は動かして初めて位置が決まるので、別に印を付ける。"""
import json,glob,os,sys,time
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
R=os.path.abspath(os.path.dirname(__file__)+'/../..'); G=float(sys.argv[sys.argv.index('--gap')+1]) if '--gap' in sys.argv else .002
def samp(P,T,st=.002):
    a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]]; A=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2; n=np.clip((A/(st*st)).astype(int)+3,3,1500); i=np.repeat(np.arange(len(T)),n); g=np.random.default_rng(1); u=g.random((len(i),2)); f=u.sum(1)>1; u[f]=1-u[f]
    return np.concatenate([P[np.unique(T)],a[i]+(b-a)[i]*u[:,:1]+(c-a)[i]*u[:,1:]])
out=[];n=0
for f in sorted(glob.glob(R+'/game/assets/arsenal/*.json')):
    cls=os.path.basename(f)[:-5]; J=json.load(open(f)); B=open(f[:-5]+'.bin','rb').read()
    for k,e in J.items():
        n+=1; t0=time.time(); v=e['v'];P=np.frombuffer(B,'<f4',v*3,e['o']).reshape(-1,3).astype(float); am=np.frombuffer(B,'u1',v*4,e['o']+v*24).reshape(-1,4); T=np.frombuffer(B,'<u2',e['i'],e['o']+v*28).reshape(-1,3).astype(int)
        _,w=np.unique(np.round(P*1e4).astype(int),axis=0,return_inverse=True); w=w.ravel(); W=w[T]; m=w.max()+1
        E=np.concatenate([W[:,:2],W[:,1:]]); nc,lab=connected_components(coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(m,m)),directed=False); tl=lab[W[:,0]]; ids=np.unique(tl)
        if len(ids)<2: continue
        if '--v' in sys.argv: print(cls,k,'塊',len(ids),'三角',len(T),flush=True)
        S=[samp(P,T[tl==i]) for i in ids]; K=[cKDTree(s) for s in S]; bx=[(s.min(0),s.max(0)) for s in S]; par=list(range(len(ids)))
        def root(i):
            while par[i]!=i: i=par[i]
            return i
        D={}
        for i in range(len(ids)):
            for j in range(i+1,len(ids)):
                sep=np.maximum(bx[i][0]-bx[j][1],bx[j][0]-bx[i][1]).max()
                if sep>G or root(i)==root(j): continue   # 箱が離れていれば触れていない。もうつながっている組は測らない
                a,b=(i,j) if len(S[i])<len(S[j]) else (j,i); d=K[b].query(S[a])[0].min(); D[i,j]=d
                if d<=G: par[root(i)]=root(j)
        g={}
        for i in range(len(ids)): g.setdefault(root(i),[]).append(i)
        if len(g)<2: continue
        main=max(g,key=lambda r:sum(len(S[i]) for i in g[r]))
        for r,L in g.items():
            if r==main: continue
            q=np.concatenate([S[i] for i in L]); rest=np.concatenate([S[j] for j in range(len(ids)) if j not in L]); d=cKDTree(rest).query(q[::max(1,len(q)//4000)])[0].min(); fx=am[np.unique(T[np.isin(tl,ids[L])])][:,2].max()>0
            out.append((cls,k,d*1000,(q.min(0)[1],q.max(0)[1]),fx))
for c,k,d,y,fx in sorted(out,key=lambda x:(x[4],-x[2])): print(f"{c:12}{k:20} 隙間{d:6.1f}mm  y {y[0]:.2f}〜{y[1]:.2f}m{'  （撓む部品）' if fx else ''}")
bad={o[1] for o in out if not o[4]}; print(f'{n} 本のうち、宙に浮いた部品があるのは {len(bad)} 本'); sys.exit(1 if bad else 0)
