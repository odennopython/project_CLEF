import land as L, math, numpy as np
A={k:v for k,v in {**L.STAIR,**L.WAYS,'街道':L.R6,'斜路':L.CART,'揚げ坂':L.SL}.items()}; A['洞']=L.CAVE; A.update({'五つ折れ':L.RIMR,'割れ目':L.CLEFT,'見下ろし台':L.LOOK,'都への道':L.RIME,**L.LED,**L.SCAF})
def pts(P): 
    o=[]
    for a,b in zip(P,P[1:]): n=max(1,int(math.hypot(b[0]-a[0],b[1]-a[1]))); o+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
    return np.array(o)
Q={k:pts([p[:2] for p in v]) for k,v in A.items()}; Y={k:L.HT(q[:,0],q[:,1]) for k,q in Q.items()}; Y.update({k:np.interp(np.r_[0,np.cumsum(np.hypot(*np.diff(Q[k],axis=0).T))],np.r_[0,np.cumsum(np.hypot(*np.diff(np.array(v)[:,:2],axis=0).T))],np.array(v)[:,2]) for k,v in L.SCAF.items()}); Y['洞']=np.interp(np.arange(len(Q['洞'])),[0,len(Q['洞'])-1],[-15.1,-20])
par={k:k for k in Q}; f=lambda k:k if par[k]==k else f(par[k])
K=list(Q)
for i,a in enumerate(K):
    for b in K[i+1:]:
        D=np.hypot(Q[a][:,None,0]-Q[b][None,:,0],Q[a][:,None,1]-Q[b][None,:,1]); dy=np.abs(Y[a][:,None]-Y[b][None]); 
        if ((D<6)&(dy<1.2)).any(): par[f(a)]=f(b)
G={}
for k in K: G.setdefault(f(k),[]).append(k)
print([g for g in G.values()])
