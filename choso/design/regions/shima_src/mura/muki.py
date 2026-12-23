import json,numpy as np
R='/home/user/project_CLEF/choso/game/assets/'; j=json.load(open(R+'kit.json')); B={}; out=[]
for nm,e in j.items():
    f=e.get('f','kit.bin')
    if f not in B: B[f]=open(R+f,'rb').read()
    b=B[f]; v=e['v']; o=e['o']; sz=20 if e.get('uv') else 16
    P=np.frombuffer(b,'<f4',v*3,o).reshape(-1,3) if sz==12 else np.frombuffer(b[o:o+v*12],'<f4').reshape(-1,3); N=np.frombuffer(b[o+v*12:o+v*16],'i1').reshape(v,4)[:,:3]/127.
    I=np.frombuffer(b[o+v*sz:o+v*sz+e['i']*2],'<u2').reshape(-1,3)
    for m,a,n in e.get('g',[[e['mat'],0,e['i']]]):
        T=I[a//3:(a+n)//3]
        if not len(T): continue
        q=P[T]; fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); ar=np.linalg.norm(fn,axis=1)/2; fn/=(2*ar[:,None]+1e-12)
        d=np.einsum('ij,ikj->ik',fn,N[T]).min(1); bad=(d<.0)&(ar>.02); out.append((ar[bad].sum(),ar.sum(),bad.sum(),nm,m))
out.sort(reverse=True); print('部品',len(j),'面の法線と90度より大きくずれた頂点を持つ面(>0.02m2)がある組',sum(o[0]>0 for o in out))
from collections import Counter
c=Counter(); t=Counter()
for a,s,n,nm,m in out: c[m]+=a; t[m]+=s
print([(m,round(a,1),round(a/t[m]*100,1)) for m,a in c.most_common(16)])
for a,s,n,nm,m in out:
    if nm.startswith('v_') and a/s>.05: print(nm,m,round(a,1),'m2',round(a/s*100),'%')
