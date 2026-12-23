from scipy.spatial import cKDTree
"""build_world.py の道・整地を王都の窓だけで再現する（同じ式）"""
import numpy as np, json
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
R='/home/user/project_CLEF/choso/'
X0,X1,Z0,Z1=-1000,1000,-900,1000; ST=2
xs=np.arange(X0,X1+1,ST); zs=np.arange(Z0,Z1+1,ST); z,x=np.meshgrid(zs,xs,indexing='ij'); x=x.astype(np.float32); z=z.astype(np.float32)
W=(slice((Z0+2560)//2,(Z1+2560)//2+1),slice((X0+2560)//2,(X1+2560)//2+1))
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(np.float32)
import os,glob
if not os.path.exists('fine.npy'): np.save('fine.npy',np.load(sorted(glob.glob(R+'build/base_*.npz'))[0])['fine'][W])
fine=np.load('fine.npy')
class T:
    def __init__(s): s.h=np.load('h0.npy')[W].copy(); s.path=np.zeros_like(s.h)
    def at(s,X,Z,f=None): return map_coordinates(s.h if f is None else f,[(np.atleast_1d(Z).astype(float)-Z0)/ST,(np.atleast_1d(X).astype(float)-X0)/ST],order=1,mode='nearest')
    def pad(s,cx,cz,r=12,y=None,e=None,rect=None,a=0.):
        e=e or max(8,r*.6); i0,i1=[int(np.clip((cz+k*(r*1.6+e)-Z0)/ST,0,len(zs)-1)) for k in(-1,1)]; j0,j1=[int(np.clip((cx+k*(r*1.6+e)-X0)/ST,0,len(xs)-1)) for k in(-1,1)]; sl=(slice(i0,i1+1),slice(j0,j1+1)); X=x[sl]-cx; Z=z[sl]-cz
        if rect: c,n=np.cos(a),np.sin(a); u=np.abs(X*c-Z*n)-rect[0]; v=np.abs(X*n+Z*c)-rect[1]; q=np.maximum(np.maximum(u,v),0)
        else: q=np.maximum(np.hypot(X,Z)-r,0)
        w=S(e,0,q); s.h[sl]=s.h[sl]*(1-w)+y*w
    def carve(s,P,w,maxs=.22):
        p=wob(P); n=len(p); h=s.h
        y=gaussian_filter(s.at(p[:,0],p[:,1],gaussian_filter(h,3)),6,mode='nearest'); y=np.maximum(y,3.4)
        d=np.r_[0,np.hypot(*np.diff(p,axis=0).T)]
        for i in range(1,n): y[i]=min(max(y[i],y[i-1]-maxs*d[i]),y[i-1]+maxs*d[i])
        for i in range(n-2,-1,-1): y[i]=min(max(y[i],y[i+1]-maxs*d[i+1]),y[i+1]+maxs*d[i+1])
        y=gaussian_filter(y,3,mode='nearest'); j=np.round((p-[X0,Z0])/ST).astype(int); j[:,0]=j[:,0].clip(0,len(xs)-1); j[:,1]=j[:,1].clip(0,len(zs)-1)
        idx=np.full(h.shape,-1,np.int32); idx[j[:,1],j[:,0]]=np.arange(n); q=40; sl=(slice(max(0,j[:,1].min()-q),j[:,1].max()+q),slice(max(0,j[:,0].min()-q),j[:,0].max()+q))
        e,(ia,ib)=distance_transform_edt(idx[sl]<0,return_indices=True); k=idx[sl][ia,ib]; e=e*ST; yy=gaussian_filter(y[k],2.5); cut=np.abs(yy-h[sl]); wd=w*1.4+np.minimum(cut*1.5,44); b=S(1,0,np.clip((e-w)/wd,0,1)); h[sl]=h[sl]*(1-b)+yy*b; s.path[sl]=np.maximum(s.path[sl],S(w*1.35,w*.5,e+1.6*fine[sl])); return p,y
def spline(P,ds=4.):
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]; n=max(2,int(np.hypot(*(c-b))/ds)); t=np.linspace(0,1,n,endpoint=False)[:,None]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.vstack(out+[P[-1:]])
def wobv(n):
    t=np.arange(n)/max(1,n-1); an=np.clip(np.sin(np.pi*t)*6,0,1); k=np.arange(n)
    return np.c_[an*(16*np.sin(k*.071)+9*np.sin(k*.19+1)),an*(16*np.cos(k*.063+.5)+9*np.sin(k*.17))]
def wob(P): p=spline(P); return p+wobv(len(p))
def _uw(P,L,step,es):
    T_=L[-1]; e=max(.09*T_,14); u=[0.]
    while u[-1]<T_-1e-6:   # 端は横揺れが急に立ち上がるので細かく刻む
        nx=u[-1]+(es if (u[-1]<e or u[-1]>T_-e-step) else step)
        for c in L[1:]:
            if u[-1]+.5<c<nx+es*.4: nx=c; break
        u.append(min(nx,T_) if T_-nx>es*.4 else T_)
    u=np.array(u); D=np.c_[np.interp(u,L,P[:,0]),np.interp(u,L,P[:,1])]; Q=D.copy(); best=(9e9,Q)
    dl=np.linspace(0,T_,max(20,int(T_/1.5))); Z=np.c_[np.interp(dl,L,P[:,0]),np.interp(dl,L,P[:,1])]
    for k in range(40):
        idx=np.r_[0,np.cumsum([max(2,int(np.hypot(*(b-a))/4.)) for a,b in zip(Q[:-1],Q[1:])])]
        Q=(.5*Q+.5*(D-wobv(idx[-1]+1)[idx])) if k<20 else D-wobv(idx[-1]+1)[idx]
        if k in(19,23,27,31,35,39):
            q=wob(np.round(Q,1)); m=max(cKDTree(Z).query(q)[0].max(),0); v=np.diff(q,axis=0); l=np.hypot(*v.T); bk=l.sum()/T_-1
            j_=max(1,int(4/max(np.median(l),.1)+.5)); A=q[j_:-j_]-q[:-2*j_]; B_=q[2*j_:]-q[j_:-j_]; c_=((A*B_).sum(1)/(np.hypot(*A.T)*np.hypot(*B_.T)+1e-9)).min() if len(A) else 1; sc=m+30*max(bk-.05,0)+6*max(0,.3-c_)
            if sc<best[0]: best=(sc,Q.copy())
    return best[0],best[1],D
def unwob(P,step=11):
    """build_world の横揺れを打ち消す制御点を返す（刻みをいくつか試し、いちばん元の線に近いもの）"""
    P=np.array(P,float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; r=None
    for es in((3.6,3,2.5,4.4,2.1,1.8,1.5,1.2) if L[-1]>150 else (2.5,1.8,1.5,1.2,.9,.75,.6)):
        for st in((step,8,es) if L[-1]>150 else (es,)):
            o=_uw(P,L,st,es)
            if r is None or o[0]<r[0]: r=o
            if r[0]<.8: return r[1],r[2]
    return r[1],r[2]
