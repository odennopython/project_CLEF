# build_world.py の carve と pad を、炉浜の切り抜きだけで回す（同じ式）
import numpy as np, json
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(np.float32)
def spline(P,ds=4.):
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]; n=max(2,int(np.hypot(*(c-b))/ds)); t=np.linspace(0,1,n,endpoint=False)[:,None]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.vstack(out+[P[-1:]])
def wob(n):
    i=np.arange(n); an=np.clip(np.sin(np.pi*i/max(1,n-1))*6,0,1); return np.c_[an*(16*np.sin(i*.071)+9*np.sin(i*.19+1)),an*(16*np.cos(i*.063+.5)+9*np.sin(i*.17))]
def invert(W,step=11.):
    """仕上がりが W を通るように、揺れを差し引いた制御点を返す"""
    w=spline(W,2.); d=np.r_[0,np.cumsum(np.hypot(*np.diff(w,axis=0).T))]; m=max(3,int(d[-1]/step)+1); t=np.linspace(0,d[-1],m); G=np.c_[np.interp(t,d,w[:,0]),np.interp(t,d,w[:,1])]; P=G.copy()
    for _ in range(60):
        seg=np.maximum(2,(np.hypot(*np.diff(P,axis=0).T)/4).astype(int)); idx=np.r_[0,np.cumsum(seg)]; n=idx[-1]+1; o=wob(n)[idx]; P=P*.5+.5*(G-o)
    P[0]=G[0]; P[-1]=G[-1]; return P.round(1)
def final(P):
    p=spline(P); return p+wob(len(p))
class Sim:
    def __init__(s,f='crop.npz'):
        d=np.load(f); s.h=d['h'].astype('f4').copy(); s.path=d['path'].copy(); s.reg=d['reg']; s.o=d['o']; s.ox,s.oz=[int(v) for v in s.o]; zz,xx=np.mgrid[0:s.h.shape[0],0:s.h.shape[1]]; s.x=xx*2.+s.ox; s.z=zz*2.+s.oz; s.prof={}
    def at(s,p,h=None): p=np.atleast_2d(np.asarray(p,float)); return map_coordinates(s.h if h is None else h,[(p[:,1]-s.oz)/2,(p[:,0]-s.ox)/2],order=1,mode='nearest')
    def H(s,x,z): return float(s.at([[x,z]])[0])
    def carve(s,id,P,w,maxs=.22,floor=False):
        p=final(P); n=len(p); y=gaussian_filter(s.at(p,gaussian_filter(s.h,3)),6,mode='nearest')
        if not floor: y=np.maximum(y,3.4)
        d=np.r_[0,np.hypot(*np.diff(p,axis=0).T)]
        for i in range(1,n): y[i]=min(max(y[i],y[i-1]-maxs*d[i]),y[i-1]+maxs*d[i])
        for i in range(n-2,-1,-1): y[i]=min(max(y[i],y[i+1]-maxs*d[i+1]),y[i+1]+maxs*d[i+1])
        y=gaussian_filter(y,3,mode='nearest'); sh=s.h.shape; idx=np.full(sh,-1,np.int32); j0=np.clip(np.round((p[:,1]-s.oz)/2).astype(int),0,sh[0]-1); i0=np.clip(np.round((p[:,0]-s.ox)/2).astype(int),0,sh[1]-1); idx[j0,i0]=np.arange(n); q=40; sl=(slice(max(0,j0.min()-q),j0.max()+q),slice(max(0,i0.min()-q),i0.max()+q)); e,(a,b)=distance_transform_edt(idx[sl]<0,return_indices=True); k=idx[sl][a,b]; e=e*2; yy=gaussian_filter(y[k],2.5); cut=np.abs(yy-s.h[sl]); wd=w*1.4+np.minimum(cut*1.5,44); B=S(1,0,np.clip((e-w)/wd,0,1)); s.h[sl]=s.h[sl]*(1-B)+yy*B; s.path[sl]=np.maximum(s.path[sl],S(w*1.35,w*.5,e)); s.prof[id]=np.c_[p,y]
    def pad(s,cx,cz,r,y=None,e=None,rect=None,a=0.):
        e=e or max(8,r*.6); R=r*1.6+e; sh=s.h.shape; i0,i1=[int(np.clip((cz+k*R-s.oz)/2,0,sh[0]-1)) for k in(-1,1)]; j0,j1=[int(np.clip((cx+k*R-s.ox)/2,0,sh[1]-1)) for k in(-1,1)]; sl=(slice(i0,i1+1),slice(j0,j1+1)); X=s.x[sl]-cx; Z=s.z[sl]-cz
        if rect: c,si=np.cos(a),np.sin(a); u=np.abs(X*c-Z*si)-rect[0]; v=np.abs(X*si+Z*c)-rect[1]; q=np.maximum(np.maximum(u,v),0)
        else: q=np.maximum(np.hypot(X,Z)-r,0)
        if y is None: y=float(np.median(s.h[sl][q<=0]))
        w=S(e,0,q); s.h[sl]=s.h[sl]*(1-w)+y*w; return y
    def region(s,g):
        for r in g.get('paths',[]): s.carve(r['id'],r['p'],r.get('w',2.2),r.get('slope',.22),r.get('floor',False))
        for t in g.get('sites',[]):
            for q in t.get('ground',[]): s.pad(t['x']+q.get('x',0),t['z']+q.get('z',0),q.get('r',12),None if q.get('y') is None else (q['y'] if q.get('abs') else s.H(t['x'],t['z'])+q['y']),q.get('e'),q.get('rect'),q.get('a',0.))
    def save(s,f): np.savez(f,h=s.h,reg=s.reg,path=s.path,o=s.o)
