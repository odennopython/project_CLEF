import json,numpy as np
from sim import *
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
s=Sim('k.npz'); h=s.h[::2,::2]; hf=s.h; n,m=h.shape; I=np.arange(n*m).reshape(n,m); S=json.load(open('/home/user/project_CLEF/choso/design/regions/kuro.json'))['sites']; o={}
for t,w in(('low',-.55),('high',2.75)):
    ok=h>w-1.3; a=[];b=[]
    for A,B,M in((np.s_[:,:-1],np.s_[:,1:],hf[::2,1::2][:, :m-1]),(np.s_[:-1],np.s_[1:],hf[1::2,::2][:n-1])):
        e=2*1.25+.06; g=ok[A]&ok[B]&(np.abs(M-h[A])<=e)&(np.abs(M-h[B])<=e); a.append(I[A][g]);b.append(I[B][g])
    a=np.concatenate(a);b=np.concatenate(b); l=connected_components(coo_matrix((np.ones(len(a)),(a,b)),shape=(n*m,)*2),directed=False)[1].reshape(n,m); root=l[int((330-s.oz)/4),int((1590-s.ox)/4)]; o[t]=(l==root)&ok
bad=[]
for q in S:
    j,i=int(round((q['z']-s.oz)/4)),int(round((q['x']-s.ox)/4)); k=max(2,int(min(40,max(8,q['r']*.5))/4)); r=[int(o[t][j-k:j+k+1,i-k:i+k+1].any()) for t in o]
    if not all(r): bad.append((q['id'][5:],'引き'+'×○'[r[0]],'満ち'+'×○'[r[1]],round(s.H(q['x'],q['z']),1)))
print(bad)
