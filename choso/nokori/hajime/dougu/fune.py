import json,numpy as np,sys,math
R='/home/user/project_CLEF/choso/game/assets/'
K=json.load(open(R+'kit.json')); a=1.6705; ox,oz,oy=-1147-18.5,2165+31.5,15.19-15.192; c,s=math.cos(a),math.sin(a)
cam=np.array([-1174.1,3.2,2197.3])
for n in ('v_fune_ato','v_fune_hada','v_fune_hone'):
    k=K[n]; b=open(R+k['f'],'rb').read(); v,i=k['v'],k['i']; P=np.frombuffer(b,np.float32,v*3).reshape(-1,3); I=np.frombuffer(b,np.uint16,i,v*20).astype(int).reshape(-1,3)
    # 位置の同じ頂点をつなぐ
    q=np.unique(np.round(P*500).astype(int),axis=0,return_inverse=True)[1]; par=list(range(q.max()+1))
    def f(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    for t in I:
        A,B,C=(f(q[j]) for j in t); par[B]=A; par[f(C)]=A
    root=np.array([f(q[j]) for j in range(v)])
    for m,o,l in k['g']:
        T=I[o//3:(o+l)//3]; rt=root[T[:,0]]
        for r in np.unique(rt):
            vs=np.unique(T[rt==r]); L=P[vs]; lo,hi=L.min(0),L.max(0); ce=(lo+hi)/2; w=np.array([ox+ce[0]*c+ce[2]*s,oy+ce[1],oz-ce[0]*s+ce[2]*c]); sz=hi-lo; d=np.linalg.norm(w-cam)
            if d<4.5 and max(sz)>.25 or m in('iron','dyed','linen') and max(sz)>.3 and d<14: print(n,m,'三角',int((rt==r).sum()),'局所',ce.round(2),'大きさ',sz.round(2),'世界',w.round(2),'カメラから',round(float(d),1))
