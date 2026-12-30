"""造形の道具：板金・布・革帯・管・有機形。どの部品も「軽い形(lo)」と「高密度の形(hi)」を同じ式から作る。単位 m。"""
import numpy as np, hashlib, os
from scipy.ndimage import map_coordinates, gaussian_filter1d, gaussian_filter
from scipy.spatial import ConvexHull, cKDTree
from base import *
MATS=['steel','brass','leather','wool','linen','skin','bone','mail','barnacle','coral','rope','weed','dark','sole','brocade','teeth','quilt','boot','hair','wood','eye','flesh','eyeball','crust']
M={n:i for i,n in enumerate(MATS)}
D2=np.pi/180
RES=float(os.environ.get('CHOSO_RES','1'))  # 下書きのときは大きくして高密度側を粗くする
# ── 雑音 ──
def _h(i,j,k,s): 
    n=(i*73856093^j*19349663^k*83492791^s*2654435761)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
def noise(p,f=1.,seed=0):
    p=np.asarray(p,float)*f; i=np.floor(p).astype(np.int64); q=p-i; q=q*q*(3-2*q); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_h(i[...,0]+a,i[...,1]+b,i[...,2]+c,seed)*(q[...,0] if a else 1-q[...,0])*(q[...,1] if b else 1-q[...,1])*(q[...,2] if c else 1-q[...,2])
    return r*2-1
def fbm(p,f=1.,o=4,seed=0): return sum(noise(p,f*2**k,seed+k)*.5**k for k in range(o))
# ── 体の断面 ──
class Tube:
    """軸に沿った断面の半径表。d(φ)=cosφ·N+sinφ·B"""
    def __init__(s,pts,ref,side,v,q,nt=72,nf=96,smooth=(1.5,2.),hull=True,sm_axis=6,maxr=.4):
        from mathutils.bvhtree import BVHTree
        pts=np.asarray(pts,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; u=np.linspace(0,L[-1],400); A=np.stack([np.interp(u,L,pts[:,k]) for k in range(3)],1)
        pad=np.r_[2*A[:1]-A[60:0:-1],A,2*A[-1:]-A[-2:-62:-1]]; A=gaussian_filter1d(pad,sm_axis,axis=0)[60:-60]; s.u=u/L[-1]; s.L=L[-1]; s.A=A; T=nz(np.gradient(A,axis=0)); ref=np.asarray(ref,float); ref=np.tile(ref,(400,1)) if ref.ndim==1 else np.stack([np.interp(u,np.linspace(0,L[-1],len(ref)),ref[:,k]) for k in range(3)],1)
        N=nz(ref-T*(ref*T).sum(1,keepdims=True)); B_=np.cross(T,N); s.sg=1 if (B_@np.asarray(side,float)).mean()>0 else -1; s.T,s.N,s.B=T,N,B_*s.sg; s.nt,s.nf=nt,nf
        t=BVHTree.FromPolygons([tuple(x) for x in v],[tuple(f) if f[2]!=f[3] else tuple(f[:3]) for f in q.tolist()]); R=np.full((nt,nf),np.nan)
        for i in range(nt):
            k=i/(nt-1)*399; a=s._i(s.A,k); n=s._i(s.N,k); b=s._i(s.B,k)
            for j in range(nf):
                f=j/nf*2*np.pi; d=np.cos(f)*n+np.sin(f)*b; h=t.ray_cast(tuple(a),tuple(d),maxr); R[i,j]=h[3] if h[0] is not None else np.nan
        for i in range(nt):
            r=R[i]; o=np.isnan(r)
            if o.all(): r[:]=.05
            elif o.any(): x=np.arange(nf); r[o]=np.interp(x[o],np.r_[x[~o]-nf,x[~o],x[~o]+nf],np.tile(r[~o],3))
        s.raw=R.copy()
        if hull:
            for i in range(nt): R[i]=hullr(R[i])
        s.R=gaussian_filter1d(gaussian_filter1d(R,smooth[1],axis=1,mode='wrap'),smooth[0],axis=0,mode='nearest')
    def _i(s,a,k): k=np.clip(k,0,399); i=np.minimum(np.floor(k).astype(int),398); f=np.asarray(k-i)[...,None]; return a[i]*(1-f)+a[i+1]*f
    def r(s,t,f):
        t,f=np.broadcast_arrays(np.asarray(t,float),np.asarray(f,float)); return map_coordinates(np.concatenate([s.R,s.R[:,:4]],1),[np.clip(t,0,1).ravel()*(s.nt-1),(f.ravel()/(2*np.pi)%1)*s.nf],order=1,mode='nearest').reshape(t.shape)
    def P(s,t,f,off=0,r=None):
        t,f=np.broadcast_arrays(np.asarray(t,float),np.asarray(f,float)); k=np.clip(t,0,1)*399; d=np.cos(f)[...,None]*s._i(s.N,k)+np.sin(f)[...,None]*s._i(s.B,k); rr=s.r(t,f) if r is None else r; return s._i(s.A,k)+(t-np.clip(t,0,1))[...,None]*s.L*s._i(s.T,k)+d*(rr+off)[...,None]
    def at(s,p):
        """点 p の (t,φ)"""
        p=np.atleast_2d(p); i=cKDTree(s.A).query(p)[1]; d=p-s.A[i]; return s.u[i],np.arctan2((d*s.B[i]).sum(1),(d*s.N[i]).sum(1))
def hullr(r):
    n=len(r); f=np.arange(n)/n*2*np.pi; p=np.stack([np.cos(f)*r,np.sin(f)*r],1); h=ConvexHull(p); o=np.full(n,np.inf); d=np.stack([np.cos(f),np.sin(f)],1)
    for a,b,c in h.equations: k=d@np.array([a,b]); m=k>1e-9; o[m]=np.minimum(o[m],-c/k[m])
    return o
def prof(x,xs,ys):
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(xs,ys,extrapolate=True)(x)
# ── 部品箱 ──
class Kit:
    def __init__(s,J): s.p=[]; s.J=J; s.lod=0
    def add(s,name,mat,lov,loq,luv,hiv,hiq,w,himat=None,dens=1.,inner=0,hw=None,lw=None): 
        d=dict(name=name,mat=mat,lv=np.asarray(lov,float),lq=np.asarray(loq,int),luv=np.asarray(luv,float),hv=np.asarray(hiv,float),hq=np.asarray(hiq,int),hm=np.full(len(hiq),M[mat]) if himat is None else himat,w=w,dens=dens,hw=hw,lw=lw,k=None,var=getattr(s,'var',None)); s.p.append(d); return d
    def last(s): return s.p[-1]
def quads(nu,nv,o=0): i,j=np.meshgrid(np.arange(nu-1),np.arange(nv-1)); a=(j*nu+i).ravel()+o; return np.stack([a,a+1,a+nu+1,a+nu],1)
def normals(v,q):
    a=v[q]; n=np.cross(a[:,2]-a[:,0],a[:,3]-a[:,1]); r=np.zeros_like(v)
    for k in range(4): np.add.at(r,q[:,k],n)
    return nz(r)
def weld_normals(v,q):
    k=np.round(v*2e5).astype(np.int64); _,f,i=np.unique(k,axis=0,return_index=True,return_inverse=True); i=i.ravel(); return normals(v[f],i[q])[i]
LOPROF=[(.25,.95),(1.,-.35)]; HIPROF=[(np.cos(a),np.sin(a)) for a in np.linspace(np.pi*.97,-np.pi*.62,13)]
def _grid(P,U,V): u,v=np.meshgrid(U,V); return P(u,v)
def _build(P,U,V,closed,roll,t,lip,rims,hi,disp,rope,G=None):
    """格子＋縁。戻り値 v,q,uv(四隅ごと, m)"""
    nu,nv=len(U),len(V); X=_grid(P,U,V) if G is None else G; e=1e-3; uu,vv=np.meshgrid(U,V)
    if G is None: du=P(np.minimum(uu+e,1+0*uu),vv)-P(np.maximum(uu-e,0*uu),vv); dv=P(uu,np.minimum(vv+e,1+0*vv))-P(uu,np.maximum(vv-e,0*vv))
    else: du=np.gradient(X,axis=1); dv=np.gradient(X,axis=0)
    if closed: d0=du[:,0]+du[:,-1]; du[:,0]=du[:,-1]=d0
    N=np.cross(du,dv); ln=np.linalg.norm(N,axis=-1); bad=ln<1e-12
    if bad.any():
        for j in range(nv):
            if bad[j].any(): N[j][bad[j]]=N[max(j-1,0) if j>nv//2 else min(j+1,nv-1)][bad[j]]
    N=nz(N); eu,ev=nz(du),nz(dv); ev=nz(ev)
    su=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=1),axis=2).mean(0))]; sv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=2).mean(1))]; S_,T_=np.meshgrid(su,sv)
    # 縁の丸め分だけ内側へ
    R=dict(u0=0,u1=0,v0=0,v1=0); R.update(roll or {})
    Xd=X.copy()
    if disp is not None: Xd=X+N*disp(uu,vv,S_,T_,X)[...,None]
    vs=[Xd.reshape(-1,3)]; uvs=[np.stack([S_,T_],-1).reshape(-1,2)]; qs=[quads(nu,nv)]; st=[np.arange(nu*nv).reshape(nv,nu)]
    def rim(idx,out,rad,uvout,ring):
        """idx: 縁の頂点(順路), out: 面内の外向き, rad: 丸めの半径"""
        base=Xd.reshape(-1,3)[idx].copy(); n=N.reshape(-1,3)[idx]; rad=rad[:,None]; o=out; b0=uvs[0][idx]; seg=np.linalg.norm(np.diff(X.reshape(-1,3)[idx],axis=0),axis=1); al=np.r_[0,np.cumsum(seg)]
        r=np.maximum(rad,0); has=rad[:,0]>0
        pr=[]
        if has.any():
            k=1. if not(hi and rope) else (1+.16*np.sin(al*rope))[:,None]
            for a,c in (HIPROF if hi else LOPROF): pr.append(np.where(has[:,None],base+o*(r*a)*k+n*(r*c)*k,base-n*t*(.0 if c>.5 else 1.)))
        else: pr.append(base-n*t)
        pr.append(base-o*lip-n*np.maximum(t,rad*.75)); prev=idx; d=np.zeros(len(idx)); last=base; O=sum(len(x) for x in vs)
        rows=[np.asarray(idx)]
        for a in pr:
            d=d+np.linalg.norm(a-last,axis=1).mean(); last=a; vs.append(a); uvs.append(b0+uvout*d[:,None]); k=np.arange(O,O+len(idx)); m=len(idx); i=np.arange(m-1); qs.append(np.stack([prev[i],k[i],k[i+1],prev[i+1]],1)); prev=k; O+=m; rows.append(k)
        st.append(np.stack(rows))
    ix=np.arange(nu*nv).reshape(nv,nu); Eu,Ev=eu.reshape(-1,3),ev.reshape(-1,3)
    if closed:
        if 'v0' in rims: i=ix[0]; rim(i[::-1] if 0 else i,-Ev[i],np.full(nu,R['v0'],float),np.tile([0,-1.],(nu,1)),1); qs[-1:]=qs[-1:]
        if 'v1' in rims: i=ix[-1][::-1]; rim(i,Ev[i],np.full(nu,R['v1'],float),np.tile([0,1.],(nu,1)),1)
    else:
        a=ix[0]; b=ix[:,-1]; c=ix[-1][::-1]; d=ix[:,0][::-1]
        for nm in ('v0','u1','v1','u0'):
            if nm not in rims: pass
        L=[]; O=[]; RR=[]; UO=[]
        for i,o,nm,uo in((a,-Ev,'v0',(0,-1.)),(b,Eu,'u1',(1.,0)),(c,Ev,'v1',(0,1.)),(d,-Eu,'u0',(-1.,0))): L.append(i[:-1]); O.append(o[i[:-1]].copy()); RR.append(np.full(len(i)-1,R[nm],float)); UO.append(np.tile(uo,(len(i)-1,1)).astype(float))
        for k in range(4): # 角は両辺の間
            i=L[k][0]; O[k][0]=nz(O[k][0]+nz({0:-Eu,1:-Ev,2:Eu,3:Ev}[k][i])); O[k][0]*=1.15; RR[k][0]=max(RR[k][0],RR[k-1][0] if len(RR[k-1]) else 0); UO[k][0]=UO[k][0]+UO[k-1][-1]*np.array([1,1])
        for k in range(4): UO[k][0]=np.sign(UO[k][0]); 
        i=np.concatenate(L); o=np.concatenate(O); r=np.concatenate(RR); uo=np.concatenate(UO)
        if rims==('v0','v1','u0','u1'): cl=lambda a:np.concatenate([a,a[:1]]); rim(cl(i),cl(o),cl(r),cl(uo),1)
        else:
            for nm,k in(('v0',0),('u1',1),('v1',2),('u0',3)):
                if nm in rims:
                    j=(a,b,c,d)[k]; oo=(-Ev,Eu,Ev,-Eu)[k][j]; rim(j,oo,np.full(len(j),R[nm],float),np.tile(((0,-1.),(1.,0),(0,1.),(-1.,0))[k],(len(j),1)),0)
    v=np.concatenate(vs); q=np.concatenate(qs); uv=np.concatenate(uvs)
    return v,q,uv[q],(uv,st)
ALL=('v0','v1','u0','u1')
def _pick(n,f,mn): return np.unique(np.round(np.linspace(0,n-1,max(mn,int(np.ceil((n-1)/f))+1))).astype(int)) if n>mn else np.arange(n)
def _sq(I): return np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
def _lod(strips,k,closed):
    """同じ頂点を間引いた遠景用の面。k=1,2"""
    g_=strips[0]; nv,nu=g_.shape; f=(1.7,3.2)[k-1]; r=_pick(nv,f,2 if nv<4 or k==2 else 3); c=_pick(nu,f,(8,5)[k-1] if closed else (4,3)[k-1]); m=g_[np.ix_(r,c)]; q=[_sq(m)]; keep=set(m.ravel().tolist())
    if k==1:
        for s in strips[1:]:
            j=[i for i in range(s.shape[1]) if s[0,i] in keep]; 
            if len(j)<2: continue
            rr=[0,min(2,len(s)-1)]; t=s[np.ix_(rr,j)]; q.append(np.stack([t[:-1,:-1],t[1:,:-1],t[1:,1:],t[:-1,1:]],-1).reshape(-1,4))
    return np.concatenate(q)
def ang(n,a=0.,b=1.): return np.linspace(a,b,n)
def sheet(K,name,mat,P,nu,nv,w,hu=None,hv=None,closed=False,roll=None,t=.0018,lip=.010,rims=ALL,disp=None,rope=0,dens=1.,G=None,U=None,V=None,flip=None,res=.0016,mask=None):
    """P(u,v)→点。u,v∈[0,1]。G(密な格子 Nv×Nu×3) を渡すと布の結果をそのまま使う"""
    if G is not None:
        nn=G.shape; f=lambda u,v:np.stack([map_coordinates(G[...,c],[np.clip(v,0,1)*(nn[0]-1),np.clip(u,0,1)*(nn[1]-1)],order=1,mode='nearest') for c in range(3)],-1)
        Gs=[_spl(G[...,c]) for c in range(3)]; P=lambda u,v:np.stack([g(np.clip(v,0,1),np.clip(u,0,1)) for g in Gs],-1)
        if flip is None: # 体を巻く布は、縦軸から外を向く側を表にする
            a_=np.cross(np.gradient(G,axis=1),np.gradient(G,axis=0)); c_=G.reshape(-1,3).mean(0)*np.array([0,0,0]); flip=bool((a_*(G-c_)*np.array([1,0,1])).sum()<0)
    flip=bool(flip)
    U=ang(nu) if U is None else np.asarray(U,float); V=ang(nv) if V is None else np.asarray(V,float)
    if closed: rims=tuple(r for r in rims if r[0]=='v')
    P0=P
    if flip: P=lambda u,v:P0(1-u,v)
    lv,lq,luv,(uvv,strips)=_build(P,U,V,closed,roll,t,lip,rims,False,None,0)
    X=_grid(P,ang(9),ang(9)); lu=np.linalg.norm(np.diff(X,axis=1),axis=2).sum(1).max(); lv_=np.linalg.norm(np.diff(X,axis=0),axis=2).sum(0).max(); hu=hu or int(np.clip(lu/res/RES,12,900)); hv=hv or int(np.clip(lv_/res/RES,8,900))
    # 高密度側は軽い側の格子点を必ず含む（曲面の食い違いを減らす）
    dd=None
    if disp is not None:
        def dd(u,v,s,t_,X): return disp(u if not flip else 1-u,v,s,t_,X)
    hv_,hq,huv,info=_build(P,ang(hu),ang(hv),closed,roll,t,lip,rims,True,dd,rope)
    d=K.add(name,mat,lv,lq,luv,hv_,hq,w,dens=dens)
    if mask is not None: # (関数(u,v,S,T)→真偽, 素材)
        uu,vv=np.meshgrid((ang(hu)[1:]+ang(hu)[:-1])/2,(ang(hv)[1:]+ang(hv)[:-1])/2); uu=1-uu if flip else uu; m=mask[0](uu,vv).ravel(); d['hm'][:len(m)][m]=M[mask[1]]
    d['hsz']=(hu,hv); _u,_v=np.meshgrid(U,V); d['prm']=np.stack([_u.ravel(),_v.ravel()],1); d['lods']=[_lod(strips,k,closed) for k in(1,2)]; d['uvv']=uvv; d['nm']=(nu-1)*(nv-1); d['P']=P0; d['sg']=-1 if flip else 1; return d
def _spl(g):
    from scipy.interpolate import RectBivariateSpline as RB
    nv,nu=g.shape; s=RB(np.linspace(0,1,nv),np.linspace(0,1,nu),g,kx=min(3,nv-1),ky=min(3,nu-1)); return lambda v,u:s.ev(v,u)
def bump_add(d,v,q,mat):
    """高密度側だけに小物（鋲・貝・縫い目）を足す"""
    o=len(d['hv']); d['hv']=np.concatenate([d['hv'],v]); d['hq']=np.concatenate([d['hq'],q+o]); d['hm']=np.concatenate([d['hm'],np.full(len(q),M[mat])])
def dome(c,n,r,h,seg=14,rings=5,flat=0.):
    n=nz(n); a=nz(np.cross(n,[.31,.2,.9])); b=np.cross(n,a); f=np.linspace(0,2*np.pi,seg,endpoint=False); vs=[]
    for k in range(rings):
        t=k/(rings-1)*np.pi/2; vs.append(c+n*h*np.cos(t)**(1-flat*.7)+r*np.sin(t)*(np.cos(f)[:,None]*a+np.sin(f)[:,None]*b))
    vs.append(c-n*.002+r*1.02*(np.cos(f)[:,None]*a+np.sin(f)[:,None]*b)); v=np.concatenate(vs); q=[]
    for k in range(rings):
        i=np.arange(seg); j=(i+1)%seg; q.append(np.stack([k*seg+i,(k+1)*seg+i,(k+1)*seg+j,k*seg+j],1))
    return v,np.concatenate(q)
def surf(d,u,v,off=0.,e=2e-3):
    P=d['P']; u=np.asarray(u,float); v=np.asarray(v,float); p=P(u,v); n=nz(np.cross(P(np.minimum(u+e,1),v)-P(np.maximum(u-e,0),v),P(u,np.minimum(v+e,1))-P(u,np.maximum(v-e,0))))*d.get('sg',1); return p+n*off,n
def rivets(d,uv,r=.0035,h=.0022,mat='steel',flat=.3):
    for u,v in uv:
        p,n=surf(d,u,v); a,q=dome(p,n,r,h,flat=flat); bump_add(d,a,q,mat)
def tube(K,name,mat,path,rad,w,nl=12,nc=6,closed=False,hl=None,hc=16,disp=None,ref=(.1,.2,1.),dens=1.,caps=True,flat=1.,asp=1.):
    """path: (N,3) の折れ線。rad: 数 or f(s)。flat: 断面の扁平"""
    path=np.asarray(path,float); L=np.linalg.norm(np.diff(np.r_[path,path[:1]] if closed else path,axis=0),axis=1); s=np.r_[0,np.cumsum(L)]; Q=np.r_[path,path[:1]] if closed else path; rf=rad if callable(rad) else (lambda x:np.full_like(x,rad))
    from scipy.interpolate import CubicSpline
    cs=CubicSpline(s/s[-1],Q,bc_type='periodic' if closed else 'natural') if len(Q)>3 else (lambda u:np.stack([np.interp(u,s/s[-1],Q[:,k]) for k in range(3)],-1))
    def mk(nl,nc,hi):
        u=np.linspace(0,1,nl); c=cs(u); T=nz(np.gradient(c,axis=0)); 
        if closed: T[0]=T[-1]=nz(T[0]+T[-1])
        n=[nz(np.asarray(ref,float)-T[0]*np.dot(ref,T[0]))]
        for i in range(1,nl): x=n[-1]-T[i]*np.dot(n[-1],T[i]); n.append(nz(x))
        n=np.array(n)
        if closed: # ねじれを配る
            a=np.arctan2(np.dot(np.cross(n[-1],n[0]),T[0]),np.dot(n[-1],n[0])); an=a*u; b=np.cross(T,n); n=np.cos(an)[:,None]*n+np.sin(an)[:,None]*b
        b=np.cross(T,n); f=np.linspace(0,2*np.pi,nc+1); r=rf(u)[:,None]; r=np.broadcast_to(r,(nl,nc+1)).copy()
        if hi and disp is not None: uu,ff=np.meshgrid(u,f,indexing='ij'); r=r+disp(uu*s[-1],ff,u)
        v=c[:,None]+(np.cos(f)[None,:,None]*n[:,None]*flat+np.sin(f)[None,:,None]*b[:,None]*asp)*r[...,None]; per=2*np.pi*rf(np.array([.5]))[0]; uv=np.stack(np.broadcast_arrays((f/(2*np.pi)*per)[None],(u*s[-1])[:,None]),-1); q=quads(nc+1,nl)
        v=v.reshape(-1,3); uv=uv.reshape(-1,2)[q]
        if caps and not closed:
            for e,o in((0,1),(nl-1,0)):
                ce=len(v); v=np.r_[v,c[e:e+1]+(-T[e:e+1] if e==0 else T[e:e+1])*rf(u[e:e+1])*.35]; i=e*(nc+1)+np.arange(nc); q2=np.stack([i+1,i,np.full(nc,ce),np.full(nc,ce)] if o else [i,i+1,np.full(nc,ce),np.full(nc,ce)],1); q=np.r_[q,q2]
                rr=per/(2*np.pi); base=np.array([rr*1.2+ (0 if o else 2.6*rr)-0*per,(-1.6*rr if o else -1.6*rr)]); g=lambda k:base+rr*np.stack([np.cos(k),np.sin(k)],-1); uv=np.concatenate([uv,np.stack([g(f[1:] if o else f[:-1]),g(f[:-1] if o else f[1:]),np.tile(base,(nc,1)),np.tile(base,(nc,1))],1)])
        return v,q,uv
    lv,lq,lu=mk(nl,nc,False); gi=np.arange(nl*(nc+1)).reshape(nl,nc+1); lods=[_sq(gi[np.ix_(_pick(nl,f,mn),_pick(nc+1,f,4))]) for f,mn in((1.6,4 if closed else 3),(2.6,4 if closed else 3))]; uvv=np.zeros((len(lv),2)); uvv[lq.ravel()]=lu.reshape(-1,2); hl=hl or int(np.clip(s[-1]/.0016/RES,nl*4,900)); hv,hq,_=mk((nl-1)*max(1,round(hl/(nl-1)))+1,hc,True); d=K.add(name,mat,lv,lq,lu,hv,hq,w,dens=dens); d['lods']=lods; d['uvv']=uvv; return d
def strap(K,name,pts,nrm,width,w,mat='leather',t=.0028,nv=10,nu=2,stitch=True,dens=1.,edge=.0011,seed=0):
    """革帯：pts に沿い、nrm を表とする"""
    pts=np.asarray(pts,float); nrm=np.asarray(nrm,float); nrm=np.tile(nrm,(len(pts),1)) if nrm.ndim==1 else nrm; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; L=s[-1]; s=s/L
    from scipy.interpolate import PchipInterpolator as PC
    c=PC(s,pts); n=PC(s,nrm); x=np.linspace(0,1,64); T=PC(x,nz(np.gradient(c(x),axis=0)))
    def P(u,v): a=c(v); N=nz(n(v)); tt=T(v); N=nz(N-tt*(N*tt).sum(-1,keepdims=True)); B=np.cross(tt,N); return a+B*((u-.5)*width)[...,None]+N*(t*(1-(2*u-1)**6*.25))[...,None]
    def disp(u,v,S,T_,X):
        h=.0002*fbm(X,220,3,seed)-.0006*np.exp(-((np.abs(u-.5)*width-(width/2-.0035))/.0006)**2)
        if stitch: h=h+.0007*np.exp(-((np.abs(u-.5)*width-(width/2-.0035))/.0007)**2)*(np.sin(T_/.0052*2*np.pi)>-.2)
        return h
    return sheet(K,name,mat,P,nu+1,nv,w,roll=dict(u0=edge,u1=edge,v0=edge,v1=edge),t=t,lip=.002,disp=disp,dens=dens,res=.0011)
def buckle(K,name,c,n,along,w,size=(.026,.022),r=.0021,mat='brass',nl=9):
    """c: 中心, n: 表, along: 帯の向き。枠と舌"""
    n=nz(n); a=nz(np.asarray(along,float)-n*np.dot(along,n)); b=np.cross(n,a); W,H_=size[0]/2,size[1]/2; f=np.linspace(0,2*np.pi,40,endpoint=False); sq=lambda f,p=.55:np.stack([np.sign(np.cos(f))*np.abs(np.cos(f))**p*W,np.sign(np.sin(f))*np.abs(np.sin(f))**p*H_],-1); p=sq(f); path=c+n*r*.9+p[:,:1]*b+p[:,1:]*a
    tube(K,name,mat,path,r,w,nl=nl,nc=5,closed=True,hl=120,hc=12,ref=n,dens=1.3)
    tube(K,name+'t',mat,np.stack([c+n*r*1.2-a*H_*1.0,c+n*r*2.6,c+n*r*2.2+a*H_*1.1]),r*.62,w,nl=3,nc=4,hc=8,dens=1.2)
def organic(K,name,mat,v,q,tris,W,himat=None,dens=1.,seams=None,angle=1.15,lodsrc=None,uvq=None,sharp=False):
    """有機形：高密度の網を軽くし、展開する。W: 頂点ごとの重み(頂点×骨)"""
    key=hashlib.md5(np.round(v,5).tobytes()+np.asarray(q).tobytes()+str((tris,angle,uvq is not None)).encode()).hexdigest()[:14]; f=C+f'org_{key}.npz'
    if os.path.exists(f): z=np.load(f); lv,lq,luv=z['v'],z['q'],z['uv']
    else:
        import bpy, pv
        o=pv.tomesh('org',v,q); bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        nt=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/nt); m.use_symmetry=False; bpy.ops.object.modifier_apply(modifier='d')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=angle,island_margin=.002,area_weight=.6,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); me=o.data; me.calc_loop_triangles()
        co=np.array([x.co[:] for x in me.vertices]); lv=np.stack([co[:,0],co[:,2],-co[:,1]],1); tr=np.array([t.loops[:] for t in me.loop_triangles]); vi=np.array([l.vertex_index for l in me.loops]); uv=np.array([l.uv[:] for l in me.uv_layers.active.data]); lq=vi[tr]; lq=np.c_[lq,lq[:,2]]; u=uv[tr]; A=np.linalg.norm(np.cross(lv[lq[:,1]]-lv[lq[:,0]],lv[lq[:,2]]-lv[lq[:,0]]),axis=1).sum(); e1,e2=u[:,1]-u[:,0],u[:,2]-u[:,0]; a=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum(); u=u*np.sqrt(A/a); luv=np.concatenate([u,u[:,2:]],1); bpy.data.objects.remove(o); np.savez(f,v=lv,q=lq,uv=luv)
    a=np.sort(lq[:,:3],1); ok=(a[:,0]!=a[:,1])&(a[:,1]!=a[:,2]); _,fi=np.unique(a,axis=0,return_index=True); m_=np.zeros(len(lq),bool); m_[fi]=1; lq,luv=lq[ok&m_],luv[ok&m_]
    lw=None
    if not isinstance(W,(str,dict)) and not callable(W): D,I=cKDTree(v).query(lv,k=3); x=1/(D+1e-5); x/=x.sum(1,keepdims=True); lw=(W[I]*x[...,None]).sum(1)
    d=K.add(name,mat,lv,lq,luv,v,q,W,himat=himat,dens=dens,lw=lw); d['org']=True; return d
def cut_iso(v,q,f,*att):
    """f>0 の側だけ残し、切り口の頂点を f=0 の線へ寄せる（のこぎり状にしない）"""
    k=(f[q]>0).any(1); q=q[k]; nb=np.full(len(v),-1); best=np.full(len(v),0.)
    for a,b in((0,1),(1,2),(2,3),(3,0)):
        for x,y in((a,b),(b,a)):
            i,j=q[:,x],q[:,y]; m=(f[i]<=0)&(f[j]>0); o=np.argsort(f[j][m]); I,J_=i[m][o],j[m][o]; nb[I]=J_
    # 正の隣を持たない負の頂点を含む面は落とす
    ok=(f>0)|(nb>=0); q=q[ok[q].all(1)]; w=np.where((f<=0)&(nb>=0),f/(f-f[np.maximum(nb,0)]+1e-12),0.); lerp=lambda a:a+(a[np.maximum(nb,0)]-a)*w.reshape((-1,)+(1,)*(a.ndim-1)); V2=lerp(np.asarray(v,float)); A=[lerp(np.asarray(a,float)) for a in att]; u,i=np.unique(q,return_inverse=True); return (V2[u],i.reshape(q.shape),u)+tuple(a[u] for a in A)
def hemmed(v,q,W,t=.0035,lip=.012,r=.0014):
    """切り口に厚み（折り返し）を付ける"""
    E={}
    for a,b in np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]).tolist():
        if a!=b: E[(a,b)]=1
    B_=[(a,b) for a,b in E if (b,a) not in E]
    if not B_: return v,q,W
    N=normals(v,q); nx=dict(B_); V_=[v];Q=[q];Wt=[W];o=len(v); idx={}; bv=np.array(sorted({a for a,b in B_}|{b for a,b in B_})); tg=np.zeros((len(v),3))
    for a,b in B_: d=v[b]-v[a]; tg[a]+=d; tg[b]+=d
    tg=nz(tg[bv]); n=N[bv]; out=nz(np.cross(tg,n)); rings=[v[bv]+n*r+out*r*.6,v[bv]+out*r*1.4-n*t*.4,v[bv]-n*t,v[bv]-n*t-out*lip]; pos=np.full(len(v),-1); pos[bv]=np.arange(len(bv)); prev=np.array(bv); A=np.array([a for a,b in B_]); C_=np.array([b for a,b in B_])
    for k,R in enumerate(rings): cur=o+np.arange(len(bv)); V_.append(R); Wt.append(W[bv]); Q.append(np.stack([prev[pos[C_]],prev[pos[A]],cur[pos[A]],cur[pos[C_]]],1)); prev=cur; o+=len(bv)
    return np.concatenate(V_),np.concatenate(Q),np.concatenate(Wt)
def sub(v,q,keep):
    """頂点の真偽で面を残す"""
    k=keep[q].all(1); q=q[k]; u,i=np.unique(q,return_inverse=True); return v[u],i.reshape(q.shape),u
def smooth(v,q,it=5,lam=.5,pin=None):
    import scipy.sparse as sp
    E=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); E=E[E[:,0]!=E[:,1]]; n=len(v); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)).tocsr(); A=((A+A.T)>0).astype(float); D=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for _ in range(it): x=v+(D@v-v)*lam; v=x if pin is None else np.where(pin[:,None],v,x)
    return v
def solid_field(cols,lo,hi,h=.0036,close=2):
    """鎧と体をまとめて一つの塊にした距離場（薄板の隙間は塞ぐ）"""
    from forms import Field
    v=[];q=[];o=0
    for a,b in cols: v.append(a); q.append(np.asarray(b)+o); o+=len(a)
    F=Field(np.array(lo)-.03,np.array(hi)+.03,h); return F,gaussian_filter(F.solid(np.concatenate(v),np.concatenate(q),close),.8)
def drape(G,cols,pin,frames=70,closed=False,sew=None,mass=.35,tension=18,bend=1.2,shrink=None,gap=.004,self_=True,q=6,grav=1.,wind=None,damp=5.,tag='',steps=150,its=9,shear=.30,fin=None,ext=None):
    """布の計算（位置ベースの拘束。塊の距離場で当たりを取るので突き抜けない）。
    G: (nv,nu,3) の型紙＝縫い上がりの寸法。pin: 0..1 で留める強さ。bend: 腰の強さ(0..4)。sew: 縫い合わせる点の組"""
    nv,nu=G.shape[:2]; key=hashlib.md5(np.round(G,5).tobytes()+np.round(pin,3).tobytes()+str(('x5',closed,bend,gap,steps,its,shear,fin,grav,tag,len(sew or ()))).encode()+(b'' if ext is None else np.round(ext,3).tobytes())+b''.join(np.round(c[0][::41],4).tobytes() for c in cols)).hexdigest()[:14]; f=C+f'sim_{key}.npy'
    if os.path.exists(f): return np.load(f)
    X0=G.reshape(-1,3).copy(); lo=X0.min(0)-[.06,.14,.06]; hi=X0.max(0)+[.06,.05,.06]; F,D=solid_field(cols,lo,hi); gr=np.stack(np.gradient(D,F.h),-1).astype(np.float32); ix=np.arange(nu*nv).reshape(nv,nu); P=[]
    def add(A,B,k,mx):
        A,B=A.ravel(),B.ravel(); L=np.linalg.norm(X0[A]-X0[B],axis=1); L=L if ext is None else L*(ext.ravel()[A]+ext.ravel()[B])*.5; ok=L>1e-6; P.append((A[ok],B[ok],L[ok],k,mx))
    for o in(0,1):
        add(ix[:,o:-1:2],ix[:,o+1::2],1.,0) if 1 else 0; add(ix[o:-1:2],ix[o+1::2],1.,0)
        add(ix[o:-1:2,:-1],ix[o+1::2,1:],shear,0); add(ix[o:-1:2,1:],ix[o+1::2,:-1],shear,0)
    kb=np.clip(.05+.10*bend,.05,.5)
    for o in range(4): add(ix[:,o:-2:4],ix[:,o+2::4],kb,1); add(ix[o:-2:4],ix[o+2::4],kb,1)
    for o in range(8): add(ix[:,o:-4:8],ix[:,o+4::8],kb*.35,1); add(ix[o:-4:8],ix[o+4::8],kb*.35,1)
    if closed: P.append((ix[:,0],ix[:,-1],np.zeros(nv),1.,0))
    pw=pin.ravel(); w=np.where(pw>.95,0.,1.); hold=np.where(pw>.95,1.,pw*.12)[:,None]; S=np.array(sew) if sew else None; x=X0.copy(); pv_=x.copy(); vmax=.0032
    def smpl(a,x): return map_coordinates(a,((x-F.lo)/F.h).T,order=1,mode='nearest')
    def push(x,ref=None,fr=.55):
        d=smpl(D,x); k=(d<gap)&(w>0)
        if k.any():
            n=nz(np.stack([smpl(gr[...,c],x[k]) for c in range(3)],-1)); x[k]+=n*(gap-d[k])[:,None]*.9
            if ref is not None: t=x[k]-ref[k]; t-=n*(t*n).sum(1,keepdims=True); x[k]-=t*fr
        return x
    tet=None; rs=np.zeros(nu*nv,np.int8)
    if S is not None:
        sj=S//nu; si=S%nu
        for a_,b_ in S[(np.abs(sj[:,0]-sj[:,1])==0)&(np.abs(si[:,0]-si[:,1])>nu*.02)]: j,i=a_//nu,a_%nu; rs.reshape(nv,nu)[max(0,j-4):j+5,max(0,i-4):i+5]=1; j,i=b_//nu,b_%nu; rs.reshape(nv,nu)[max(0,j-4):j+5,max(0,i-4):i+5]=1
    if (pin[0]>.95).all(): sl=np.r_[np.zeros((1,nu)),np.cumsum(np.linalg.norm(np.diff(G,axis=0),axis=2),0)].ravel(); tet=(np.tile(ix[0],nv),sl*1.012) # 上端からの距離が布の長さを超えない
    for _ in range(30): x=push(x)
    pv_=x.copy()
    for st in range(steps):
        dv=(x-pv_)*(.985 if st<steps*.7 else .90); dv[:,1]-=9.8*grav*(1/90)**2*(1 if st>6 else .2); l=np.linalg.norm(dv,axis=1,keepdims=True); dv*=np.minimum(1,vmax/np.maximum(l,1e-9)); pv_=x.copy(); x=x+dv*w[:,None]; x=x*(1-hold)+X0*hold
        for it in range(its):
            for A,B,L,k,mx in P:
                d=x[B]-x[A]; l=np.linalg.norm(d,axis=1)+1e-9; e=(l-L)/l
                if mx: e=np.minimum(e,0)
                wa,wb=w[A],w[B]; s=k*e/np.maximum(wa+wb,1e-6); d*=s[:,None]; x[A]+=d*wa[:,None]; x[B]-=d*wb[:,None]
            if S is not None: m=(x[S[:,0]]+x[S[:,1]])*.5; x[S[:,0]]=m; x[S[:,1]]=m
            if self_ and it==4 and st>12 and st%2==0: # 布どうしのめり込みを防ぐ
                pr=cKDTree(x).query_pairs(.0085,output_type='ndarray')
                if len(pr):
                    A,B=pr[:,0],pr[:,1]; dj=np.abs(A//nu-B//nu); di=np.abs(A%nu-B%nu); di=np.minimum(di,nu-1-di) if (sew is not None or closed) else di; k=(np.maximum(dj,di)>3)&(rs[np.minimum(A,B)*0+A]==0)&(rs[B]==0); A,B=A[k],B[k]
                    if len(A): d=x[B]-x[A]; l=np.linalg.norm(d,axis=1)+1e-9; s=np.minimum(.0085-l,.0015)*.5/l; np.add.at(x,A,-d*(s*w[A])[:,None]); np.add.at(x,B,d*(s*w[B])[:,None])
            if tet is not None and it%3==1: d=x-x[tet[0]]; l=np.linalg.norm(d,axis=1)+1e-9; x=x[tet[0]]+d*np.minimum(1,tet[1]/l)[:,None]
            if it%3==2: x=push(x,pv_)
    # （布どうしは下の step 内の近接押し戻しで離す）
    # 仕上げ：格子の細かな折れだけを均す
    Y=x.reshape(nv,nu,3)
    for _ in range(2): Z=Y.copy(); Z[1:-1]=Z[1:-1]*.6+.2*(Y[2:]+Y[:-2]); Z2=Z.copy(); Z2[:,1:-1]=Z[:,1:-1]*.6+.2*(Z[:,2:]+Z[:,:-2]); Y=Z2; Y=push(Y.reshape(-1,3)).reshape(nv,nu,3)
    if fin is not None: # fin=(行の割合, 回数)：そこから先の行は張った布として均す
        a_=int(nv*fin[0]); k_=ss(a_-4,a_+4,np.arange(nv))[:,None,None]
        for _ in range(fin[1]):
            Z=Y.copy(); Z[1:-1]=Z[1:-1]*.5+.25*(Y[2:]+Y[:-2]); Z2=Z.copy(); Z2[:,1:-1]=Z[:,1:-1]*.5+.25*(Z[:,2:]+Z[:,:-2]); Y=Y+(Z2-Y)*k_; q_=Y.reshape(-1,3)
            if S is not None: m=(q_[S[:,0]]+q_[S[:,1]])*.5; q_[S[:,0]]=m; q_[S[:,1]]=m
            Y=push(q_).reshape(nv,nu,3)
    x=Y.reshape(-1,3)
    if S is not None: m=(x[S[:,0]]+x[S[:,1]])*.5; x[S[:,0]]=m; x[S[:,1]]=m
    R=x.reshape(nv,nu,3)
    if closed: R[:,-1]=R[:,0]
    np.save(f,R); return R
def m_apply(full,sew):
    m=np.arange(len(full))
    for a,b in sew: m[b]=a
    return m[full]
def shot(K,out,views,hi=False,only=None,W=520,HH=620,lens=70,extra=None):
    import pv; pv.reset()
    n2={'steel':'metal','brass':'brass','leather':'leather','wool':'cloth','linen':'cloth2','skin':'skin','bone':'bone','mail':'mail','barnacle':'crust','coral':'coral','rope':'rope','weed':'weed','dark':'dark','sole':'dark','brocade':'cloth2','teeth':'bone','quilt':'cloth2','boot':'leather'}
    for d in K.p:
        if only and not any(d['name'].startswith(o) for o in only): continue
        if hi:
            for m in np.unique(d['hm']): pv.add(d['name'],d['hv'],d['hq'][d['hm']==m],n2.get(MATS[m],'grey'))
        else: pv.add(d['name'],d['lv'],d['lq'],n2.get(d['mat'],'grey'))
    if extra: extra()
    pv.shots(out,views,W,HH,lens)
def tris(K,var=None):
    r={}
    for d in K.p:
        if var and d.get('var') and var not in d['var']: continue
        r[d['name']]=int((1+(d['lq'][:,2]!=d['lq'][:,3])).sum())
    return r

def stud(K,name,c,n,r,h,w,mat='brass',seg=9):
    lv,lq=dome(np.asarray(c,float),n,r,h,seg=seg,rings=3); hv,hq=dome(np.asarray(c,float),n,r,h,seg=28,rings=8); nn=nz(n); a=nz(np.cross(nn,[.31,.2,.9])); b=np.cross(nn,a); p=lv-c; pr=np.stack([p@a,p@b],-1); rr=np.linalg.norm(pr,axis=1,keepdims=True); hh=(p@nn)[:,None]; pr=pr/np.maximum(rr,1e-6)*(rr+np.maximum(h-hh,0)*.6); return K.add(name,mat,lv,lq[:, ::-1] if 0 else lq,pr[lq],hv,hq,w)

def stoop(K,ang,fwd,down):
    """首を前へ落とす：頭と首に付いた物を、重みに応じて前へ傾ける（関節も動かす）"""
    from tex import weights
    p0=K.J['neck'].copy(); R=rotv([1,0,0],ang); t=np.array([0,-down,fwd]); H_,N_=BONES.index('head'),BONES.index('neck'); mv=lambda v,k:v+k[:,None]*(((v-p0)@R.T+p0+t)-v)
    for d in K.p:
        W=weights(d,d['lv']); W=W/np.maximum(W.sum(1,keepdims=True),1e-9); k=W[:,H_]+.5*W[:,N_]
        if k.max()<.01: continue
        if isinstance(d['w'],dict) and d.get('lw') is None: kh=np.full(len(d['hv']),k[0])
        elif callable(d['w']): w=d['w'](d['hv']); w=w/np.maximum(w.sum(1,keepdims=True),1e-9); kh=w[:,H_]+.5*w[:,N_]
        else: D,I=cKDTree(d['lv']).query(d['hv'],k=3); x=1/(D+1e-5); x/=x.sum(1,keepdims=True); kh=(k[I]*x).sum(1)
        if callable(d['w']): d['lw']=W; d['w']={'hips':1.}
        d['lv']=mv(d['lv'],k); d['hv']=mv(d['hv'],kh); d.pop('P',None)
    K.J['head']=mv(K.J['head'][None],np.ones(1))[0]

def ball(c,r):
    """当たり用の球"""
    f=np.linspace(0,2*np.pi,25); t=np.linspace(0,np.pi,13); a,b=np.meshgrid(f,t); return np.stack([c[0]+r*np.sin(b)*np.cos(a),c[1]+r*np.cos(b),c[2]+r*np.sin(b)*np.sin(a)],-1).reshape(-1,3),quads(25,13)
