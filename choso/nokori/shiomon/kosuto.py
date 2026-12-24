import numpy as np,json,heapq,sys
h=np.fromfile('mi/m.h','f4').reshape(512,512).astype(float);w=np.maximum.reduce([np.fromfile(f'mi/m.w{n}','u1').reshape(512,512).astype(int) for n in range(4)])
e=np.bitwise_or.reduce([np.fromfile(f'mi/m.e{n}','u1').reshape(512,512) for n in range(4)]);p=np.fromfile('mi/m.p','u1').reshape(512,512).astype(int);J=json.load(open('mi/m.json'));K=np.zeros((512,512),bool);ii=lambda v:round((v+2555)/10)
for _,x,z,*r in J['kane']:
    for v in range(-8,9):
        for u in range(-8,9):
            if np.hypot(u,v)<8 and 0<=ii(x)+u<512 and 0<=ii(z)+v<512: K[ii(z)+v,ii(x)+u]=1
def kabe(a,c):
    u=c[1]-a[1];v=c[0]-a[0]
    if v<0 or v==0 and u<0: return kabe(c,a)
    return e[a]>>(0 if v==0 else 1 if u==0 else 2 if u>0 else 3)&1
def cost(a,c):
    d=10*np.hypot(a[0]-c[0],a[1]-c[1]);s=abs(h[c]-h[a])/d;k=1 if s<.35 else 1+(s-.35)*5 if s<.9 else 6
    if s>.8:k=6+s*8
    kb=kabe(a,c);k+=90*kb;f=w[c]/255
    if f>.1:k+=f*f*45+2
    m=min(h[a],h[c])
    if m<-1.45:k=max(k,30 if m<-1.85 else 12)
    if min(p[a],p[c])>60 and s<.7:k*=.55
    if K[a] and k<2:k*=.7
    return d*k,round(s,2),int(kb),round(f,2)
P=[(int(x),int(z)) for x,z in [q.split(',') for q in sys.argv[1].split()]];t=0
for a,b in zip(P,P[1:]):
    A=(ii(a[1]),ii(a[0]));B=(ii(b[1]),ii(b[0]));c=cost(B,A);t+=c[0];print(a,'→',b,round(c[0]),c[1:],'高',round(h[A],1),round(h[B],1),'道',p[B])
print('計',round(t))
def dij(s,t,ban=()):
    G={s:0};N={};q=[(0,s)]
    while q:
        v,i=heapq.heappop(q)
        if v>G[i]: continue
        if i==t: break
        for u in(-1,0,1):
            for o in(-1,0,1):
                j=(i[0]+u,i[1]+o)
                if (u or o) and 380<j[0]<430 and 150<j[1]<185 and j not in ban:
                    c=v+cost(i,j)[0]
                    if c<G.get(j,1e9): G[j]=c;N[j]=i;heapq.heappush(q,(c,j))
    o=[t]
    while o[-1]!=s: o.append(N[o[-1]])
    return round(G[t]),[(a*10-2555,b*10-2555) for b,a in o]
s=(ii(1515),ii(-765));t=(ii(1685),ii(-915));print(dij(s,t));print(dij(s,t,{(ii(z),ii(x)) for z in range(1535,1575,10) for x in range(-945,-855,10)}))
