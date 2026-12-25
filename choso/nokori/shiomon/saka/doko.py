import sys,json,numpy as np,collections;sys.path.insert(0,'.')
from fine_yomi import F;from soroeru import soroeru,HITO
f=F('/home/user/project_CLEF/choso/game/assets/world/fine.bin');f.t=f.t.astype(int);O,n=soroeru(f.t,f.H,f.M);print(n)
S=json.load(open('/home/user/project_CLEF/choso/game/assets/world/index.json'))['sites'];sx=np.array([[s['x'],s['z']] for s in S]);nm={0:'無',1:'石積',2:'道',3:'石畳',4:'畑',5:'溝',6:'草',7:'岩',8:'貝',9:'灰',10:'土間',11:'砂'}
def near(x,z):
    d=np.hypot(sx[:,0]-x,sx[:,1]-z);i=d.argmin();return S[i]['id'],round(d[i])
def pairs(M):
    A=[]
    for ax in(1,2):
        s0=(slice(None),)+((slice(None,-1),slice(None,64)) if ax==1 else (slice(None,64),slice(None,-1)));s1=(slice(None),)+((slice(1,None),slice(None,64)) if ax==1 else (slice(None,64),slice(1,None)))
        h0,h1,m0,m1=f.H[s0],f.H[s1],M[s0]&63,M[s1]&63;dh=np.abs(h0-h1);q=(dh>=.9)&(m0!=m1)&(np.isin(m0,HITO)|np.isin(m1,HITO))&(m0!=11)&(m1!=11)
        for k,v,u in zip(*np.nonzero(q)):
            up=h0[k,v,u]>h1[k,v,u];a,b=(m0,m1) if up else(m1,m0);x=f.t[k][0]*32-2560+u*.5;z=f.t[k][1]*32-2560+v*.5;A.append((x,z,round(float(dh[k,v,u]),1),nm.get(int(a[k,v,u]),a[k,v,u]),nm.get(int(b[k,v,u]),b[k,v,u])))
    return A
a=pairs(f.M);b=pairs(O);c=collections.Counter;ca=c(near(p[0],p[1])[0] for p in a);cb=c(near(p[0],p[1])[0] for p in b);print(len(a),len(b));print([(k,v,cb[k]) for k,v in ca.most_common(14)])
print('残り 上→下',c((p[3],p[4]) for p in b).most_common(12));print('段差',np.percentile([p[2] for p in b],[0,25,50,75,100]))
for k,_ in ca.most_common(6):
    q=[p for p in a if near(p[0],p[1])[0]==k];# 25cm 格子で最も集まる所
    g=c((int(p[0]//12),int(p[1]//12)) for p in q);(gx,gz),n=g.most_common(1)[0];w=[p for p in q if (int(p[0]//12),int(p[1]//12))==(gx,gz)];s=next(s for s in S if s['id']==k);print(k,(s['x'],s['z']),'集まり',n,np.mean([p[:2] for p in w],0).round(1),c((p[3],p[4]) for p in w).most_common(3),'段差',np.mean([p[2] for p in w]).round(1))
d=O!=f.M;print('変わった升',int(d.sum()));cc=c()
for k,v,u in zip(*np.nonzero(d)): cc[near(f.t[k][0]*32-2560+u*.5,f.t[k][1]*32-2560+v*.5)[0]]+=1
print(cc.most_common(12))
