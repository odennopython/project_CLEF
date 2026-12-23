"""有機の形：距離場、藤壺の群れ、海藻、枝珊瑚、干からびた頭。"""
from geo import *
from scipy.ndimage import distance_transform_edt, label, binary_dilation, binary_erosion
def qsample(v,q,h):
    a,b,c,d=(v[q[:,k]] for k in range(4)); L=max(np.linalg.norm(b-a,axis=1).max(),np.linalg.norm(d-a,axis=1).max(),np.linalg.norm(c-a,axis=1).max()*.7); n=int(np.ceil(L/h))+1; n=min(n,40); R=[]
    for i in np.linspace(0,1,n):
        for j in np.linspace(0,1,n): R.append((a*(1-i)+b*i)*(1-j)+(d*(1-i)+c*i)*j)
    return np.concatenate(R)
class Field:
    def __init__(s,lo,hi,h): s.lo=np.array(lo,float); s.h=h; s.n=np.ceil((np.array(hi)-s.lo)/h).astype(int)+1; s.d=None
    def grid(s): return np.stack(np.meshgrid(*[s.lo[k]+np.arange(s.n[k])*s.h for k in range(3)],indexing='ij'),-1)
    def solid(s,v,q,close=1):
        """面の殻を塗り、外側から満たして中身を詰めた距離場"""
        i=np.round((qsample(v,q,s.h*.7)-s.lo)/s.h).astype(int); k=((i>=0)&(i<s.n)).all(1); m=np.zeros(s.n,bool); m[tuple(i[k].T)]=1; sh=binary_dilation(m,iterations=close) if close else m; l,_=label(~sh); out=l==l[0,0,0]; ins=~out
        if close: ins=binary_erosion(ins,iterations=close)|m
        return s.dist(ins)
    def dist(s,ins): return (distance_transform_edt(~ins)-distance_transform_edt(ins)+np.where(ins,.5,-.5)).astype(np.float32)*s.h
    def mesh(s,d,iso=0.):
        from skimage.measure import marching_cubes
        v,f,_,_=marching_cubes(d,iso,spacing=(s.h,)*3); v=v+s.lo; f=f[:,[0,2,1]] if True else f
        n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]).sum(0); vol=(v[f[:,0]]*np.cross(v[f[:,1]],v[f[:,2]])).sum()/6
        if vol<0: f=f[:,[0,2,1]]
        l=comp(len(v),f); c=np.bincount(l); k=l==c.argmax(); f=f[k[f[:,0]]]; u,i=np.unique(f,return_inverse=True); f=i.reshape(f.shape); return v[u],np.c_[f,f[:,2]]
def comp(n,f):
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
    E=np.concatenate([f[:,[0,1]],f[:,[1,2]]]); return cc(sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)),directed=False)[1]
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
# ── 藤壺 ──
def barnacle(c,n,r,h,rg,na=44,hi=True):
    """六枚の殻板・縦の畝・斜めの口・口の奥の蓋"""
    n=nz(n); a=nz(np.cross(n,rg.normal(size=3))); b=np.cross(n,a); f=np.linspace(0,2*np.pi,na+1)[:-1]; ph=rg.uniform(0,6); ov=1+.13*np.cos(2*f+ph)+.07*np.cos(3*f+ph*2)+.04*np.cos(5*f+ph*3); lean=rg.normal(0,.16,2); op=rg.uniform(.34,.52)
    prof_=[(1.10,-.10),(1.03,.03),(.93,.17),(.80,.38),(.68,.62),(.585,.85),(.53,1.0),(.455,1.0),(.40,.84),(.37,.60),(.36,.46)] if hi else [(1.04,-.04),(.74,.50),(.53,1.),(.40,.84),(.36,.46)]
    v=[]; 
    pl=np.abs(((f*6/(2*np.pi)+.5*ph)%1)-.5)*2 # 板の境で1
    for k,(R,y) in enumerate(prof_):
        w=max(0,1-y); rib=1+(.060*np.cos(f*17+ph+.8*np.sin(f*3))*w*(y<1.01)*(k<7)-.10*(pl>.80)*(k<7)*(.4+.6*w)+.05*g_(pl-.62,.12)*(k<7) if hi else 0)
        top=h*y*(1+(.10*np.cos(f*3+ph)+.05*np.cos(f*6))*y*(k<8)); x=R*(op/.45)**(np.clip(y,0,1)**.7) if k<7 else R*(op/.45); q=r*ov*rib*x; v.append(c+n*top[:,None]+a*(np.cos(f)*q+lean[0]*top)[:,None]+b*(np.sin(f)*q*.94+lean[1]*top)[:,None])
    m=len(v); sl=np.cos(f)*.36*op/.45*r*.98; # 蓋：二対の板が縦の線で合わさる
    if hi:
        for s,y in((.62,.50),(.30,.60),(.04,.52)): u=np.cos(f)*.36*(op/.45)*r*ov; w=np.sin(f)*.36*(op/.45)*r*ov*s; v.append(c+n*(h*(y if s>.05 else .47))+a*(u*(.6+.4*s)+lean[0]*h*y)[:,None]+b*(w*.94+lean[1]*h*y)[:,None])
    v.append(np.tile(c+n*h*.50+a*lean[0]*h*.5+b*lean[1]*h*.5,(na,1))); V_=np.concatenate(v); K=len(v); i=np.arange(na); j=(i+1)%na; q=np.concatenate([np.stack([k*na+i,k*na+j,(k+1)*na+j,(k+1)*na+i],1) for k in range(K-1)])
    if np.dot(np.cross(V_[q[0,1]]-V_[q[0,0]],V_[q[0,3]]-V_[q[0,0]]),V_[q[0,0]]-c)<0 : pass
    rr=[r*1.04]; L=np.r_[0,np.cumsum([np.linalg.norm(v[k+1]-v[k],axis=1).mean() for k in range(K-1)])]; return V_,q,(L,na,r)
g_=lambda x,s:np.exp(-(x/s)**2)
def colony(K,name,host,center,ext,count,sizes,seed=0,up=None,big=.0085,spread=1.,normal=None):
    """群れ：中心ほど大きく密に、縁に稚貝。小さい物は焼き込み、大きい物は軽い形も持つ"""
    rg=np.random.default_rng(seed); hs=[d for d in K.p if any(d['name']==h or (h[-1]=='*' and d['name'].startswith(h[:-1])) for h in host)]; V_=np.concatenate([d['hv'] for d in hs]); N=np.concatenate([normals(d['hv'],d['hq']) for d in hs]); di=np.concatenate([np.full(len(d['hv']),i) for i,d in enumerate(hs)]); ce=np.array(center,float); dst=np.linalg.norm((V_-ce)/np.array(ext),axis=1); k=dst<1
    if normal is not None: k&=(N@nz(normal))>.0
    ix=np.nonzero(k)[0]; 
    if len(ix)==0: print('藤壺の宿主なし',name); return
    P=[];R=[];Bv=[];Bq=[];Bu=[];Bw=[];Hv=[];Hq=[];o=0;oh=0
    pr=np.exp(-2.2*dst[ix]**2); pr/=pr.sum()
    # 先に付いた大きな個体のまわりに、小さな個体が隙間を埋めて増える
    rad=np.sort(np.where(rg.random(count)<.26,rg.uniform(.55,1.,count),rg.beta(1.1,3.2,count)*.6))[::-1]; k_=0; miss=0
    for t in range(count*40):
        if k_>=count: break
        i=rg.choice(ix,p=pr); u=dst[i]; q0=rad[k_]
        if q0>.5 and u>.62: continue
        r=sizes[0]+(sizes[1]-sizes[0])*q0; p=V_[i]
        if P:
            D=np.linalg.norm(np.array(P)-p,axis=1); lim=np.array(R)+r
            if (D<lim*.74).any():
                miss+=1
                if miss>60: miss=0; k_+=1
                continue
        k_+=1; miss=0; P.append(p); R.append(r); n=nz(N[i]+rg.normal(0,.13,3)); h=r*rg.uniform(.62,1.05); h=h if r>=big else min(h,.0056); d=hs[di[i]]; st=rg.bit_generator.state; v,q,_=barnacle(p-n*r*.05,n,r,h,rg,na=44 if r>.004 else 26)
        if r>=big:
            rg2=np.random.default_rng(0); rg2.bit_generator.state=st; lv,lq,(L,na,rr)=barnacle(p-n*r*.05,n,r,h,rg2,na=7,hi=False); Hv.append(v); Hq.append(q+oh); oh+=len(v); nr=len(lv)//na; uv=np.zeros((len(lq),4,2)); per=2*np.pi*r*.72
            for e,qq in enumerate(lq): a=e%na; b=e//na; uv[e]=[(a/na*per,L[b]),((a+1)/na*per,L[b]),((a+1)/na*per,L[b+1]),(a/na*per,L[b+1])]
            uv[...,0]+=len(Bu)*per*1.3+.0; W=_hw(d,p); Bv.append(lv); Bq.append(lq+o); Bu.append(uv); Bw.append(np.tile(W,(len(lv),1))); o+=len(lv)
        else: bump_add(d,v,q,'barnacle')
    if Bv: K.add(name,'barnacle',np.concatenate(Bv),np.concatenate(Bq),np.concatenate(Bu),np.concatenate(Hv),np.concatenate(Hq),{'hips':1.},lw=np.concatenate(Bw)); K.last()['drop']=2
    return P
def _hw(d,p):
    if d.get('lw') is not None: return d['lw'][np.argmin(((d['lv']-p)**2).sum(1))]
    if callable(d['w']): return d['w'](p[None])[0]
    W=np.zeros(len(BONES)); 
    for k,x in d['w'].items(): W[BONES.index(k)]=x
    return W
def weed(K,name,host,start,length,width,seed=0,out=(0,0,1),n=26,nl=8,twist=.5,mat='weed',lobes=0,body=None,stiff=.0):
    """面に貼り付いて垂れる海藻の帯。縁が波打つ"""
    from mathutils.bvhtree import BVHTree
    rg=np.random.default_rng(seed); hs=[d for d in K.p if any(d['name']==h or (h[-1]=='*' and d['name'].startswith(h[:-1])) for h in host)]; V_=[];Q=[];o=0
    for d in hs: V_.append(d['lv']); Q.append(d['lq']+o); o+=len(d['lv'])
    V_=np.concatenate(V_); Q=np.concatenate(Q)
    if body is not None: Q=np.r_[Q,body[1]+len(V_)]; V_=np.r_[V_,body[0]]
    bv=BVHTree.FromPolygons([tuple(x) for x in V_],[tuple(x) if x[2]!=x[3] else tuple(x[:3]) for x in Q.tolist()]); out=nz(np.array(out,float)); p=np.array(start,float); c0,n0,_,_=bv.find_nearest(tuple(p)); p=np.array(c0)+out*.003; P=[p.copy()]; N=[out]; st=length/(n-1); vel=nz(np.array([0,-1.,0])+out*.2)
    for i in range(1,n):
        vel=nz(vel*.45+np.array([0,-1.,0])*.75+rg.normal(0,.10,3)); q=p+vel*st; c,nn,_,D=bv.find_nearest(tuple(q)); c=np.array(c); nn=np.array(nn); s=np.dot(q-c,nn)
        if np.dot(nn,out)<-.3 and s<0: nn=-nn; s=-s
        if s<.004 and D<.05: q=c+nn*.0045
        elif D<.05: q=q-(q-c)/max(D,1e-6)*min(D-.0045,st*.35)*(1 if D<.03 else 0)
        P.append(q); N.append(nz(N[-1]*.6+(nn if D<.04 else out)*.4)); vel=nz(q-p); p=q
    P=gaussian_filter1d(np.array(P),1.,axis=0,mode='nearest'); N=gaussian_filter1d(np.array(N),1.6,axis=0,mode='nearest'); s=np.linspace(0,1,n); from scipy.interpolate import CubicSpline; cp=CubicSpline(s,P); cn=CubicSpline(s,N); ph=rg.uniform(0,6,4)
    def S(u,v):
        c=cp(v); T_=nz(cp(v,1)); nn=nz(cn(v)); nn=nz(nn-T_*(nn*T_).sum(-1,keepdims=True)); B=np.cross(T_,nn); tw=twist*np.sin(v*5+ph[0])*v; B2=B*np.cos(tw)[...,None]+nn*np.sin(tw)[...,None]; x=u*2-1; w=width*.5*ss(0,.10,v)*(1-ss(.72,1.02,v)**1.5*.93)*(1+.16*np.sin(v*17+ph[1])+.10*np.sin(v*31+ph[2])); ruf=.20*width*x**2*np.sin(v*length/.016+ph[3]+x*1.2)*ss(.05,.25,v); return c+B2*(x*w)[...,None]+nn*(ruf*.55+.0015*(1-x*x)+.0008)[...,None]
    d=sheet(K,name,mat,S,3,nl,lambda P_:np.tile(_hw(hs[0],np.array(start)),(len(P_),1)) if stiff else np.stack([_hw(min(hs,key=lambda h:((h['lv']-x)**2).sum(1).min()),x) for x in P_]),rims=(),disp=lambda u,v,S_,T_,X:.0008*g_(u-.5,.05)+.0003*fbm(X,150,2,seed),res=.0011); d['drop']=2; return d
def strand_rope(K,name,path,r,w,nl=20,closed=False,lay=.026,dens=1.,mat='rope'):
    return tube(K,name,mat,path,r,w,nl=nl,nc=6,closed=closed,hc=26,dens=dens,disp=lambda s,f,u:r*.24*(np.abs(np.cos((f*3+s/lay*2*np.pi*1.)/2))-.62)+r*.05*np.sin(f*13+s/lay*40))
# ── 枝珊瑚：空間の取り合いで伸ばし、太さは枝の合流で決める ──
def grow(roots,att,step=.009,di=.075,dk=.020,up=.18,maxit=70,seed=0,dirs=None):
    rg=np.random.default_rng(seed); N=[np.array(r,float) for r in roots]; Pn=[-1]*len(N); Dn=[nz(d) for d in dirs]; A=np.array(att,float)
    for it in range(maxit):
        if len(A)==0: break
        X=np.array(N); d,i=cKDTree(X).query(A); k=d<di
        if not k.any(): di*=1.3; continue
        new=[]
        for n in np.unique(i[k]):
            v=nz(A[k&(i==n)]-X[n]).sum(0); v=nz(nz(v)+Dn[n]*.55+V(0,up,0)+rg.normal(0,.13,3)); q=X[n]+v*step
            if np.linalg.norm(X-q,axis=1).min()>step*.55: new.append((q,n,v))
        if not new: break
        for q,n,v in new: N.append(q); Pn.append(n); Dn.append(v)
        A=A[cKDTree(np.array(N)).query(A)[0]>dk]
    return np.array(N),np.array(Pn)
def pipe(P,par,tip=.0042,ex=2.45,cap=.017):
    r=np.zeros(len(P)); ch=[[] for _ in P]
    for i,p in enumerate(par):
        if p>=0: ch[p].append(i)
    for i in range(len(P)-1,-1,-1): r[i]=tip if not ch[i] else min(cap,sum((r[c]*1.010)**ex for c in ch[i])**(1/ex))
    return r,ch
def coral_mesh(P,par,r,h=.0017,k=.006,seed=0,extra=None,pad=.03):
    F=Field(P.min(0)-pad,P.max(0)+pad,h); d=np.full(F.n,.05,np.float32); G=[F.lo[c]+np.arange(F.n[c])*h for c in range(3)]
    for i,p in enumerate(par):
        if p<0: continue
        a,b=P[p],P[i]; ra,rb=r[p],r[i]; m=max(ra,rb)+.013; lo=np.minimum(a,b)-m; hi=np.maximum(a,b)+m; s=[slice(max(0,int((lo[c]-F.lo[c])/h)),min(F.n[c],int((hi[c]-F.lo[c])/h)+2)) for c in range(3)]; X=np.stack(np.meshgrid(*[G[c][s[c]] for c in range(3)],indexing='ij'),-1); ab=b-a; t=np.clip(((X-a)@ab)/(ab@ab+1e-12),0,1); e=np.linalg.norm(X-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t); d[tuple(s)]=smin(d[tuple(s)],e,k)
    if extra is not None: d=smin(d,extra(F.grid()),k)
    v,q=F.mesh(gaussian_filter(d,.7)); n=normals(v,q); rg=np.random.default_rng(seed) # 莢（珊瑚の小さな口）
    v=v+n*(.0012*fbm(v,95,3,seed))[:,None]; T=cKDTree(v); keep=[]; used=np.zeros(len(v),bool)
    for i in rg.permutation(len(v)):
        if used[i]: continue
        used[T.query_ball_point(v[i],.0050*rg.uniform(.85,1.35))]=True; keep.append(i)
    D,_=cKDTree(v[keep]).query(v); v=v+n*(.00135*g_(D-.0014,.0007)-.0009*g_(D,.0008))[:,None]; return v,q

def acropora(roots,dirs,lens,seed=0,r0=.0105,step=.0065,clear=.0095,env=None):
    """枝珊瑚（ミドリイシ型）：太い枝が弧を描き、約22mmごとに黄金角でずれた脇枝を出し、脇枝は指のような小枝を出す"""
    rg=np.random.default_rng(seed); P=[];par=[];R=[]; Q=[(np.array(p,float),nz(d),l,r0*rg.uniform(.85,1.12),0,-1) for p,d,l in zip(roots,dirs,lens)]; ga=2.39996
    while Q:
        p,d,l,r,o,pa=Q.pop(0); n=max(3,int(l/step)); re=r*(.50 if o==0 else .62); last=pa; ph=rg.uniform(0,6.28); nx=rg.integers(2,4); bend=rg.normal(0,.10,3); a=nz(np.cross(d,rg.normal(size=3))); grown=0
        for i in range(n):
            t=i/(n-1); q=p if i==0 else p+d*step
            if i>1 and len(P)>30:
                X=np.array(P); D=np.linalg.norm(X-q,axis=1); D[max(0,len(P)-6):]=9
                if last>=0: D[last]=9
                if D.min()<clear*(1.2 if o==0 else .95): break
            if env is not None and i>2 and not env(q): break
            P.append(q); par.append(last if (i>0 or pa>=0) else -1); R.append(r+(re-r)*t**1.2); last=len(P)-1; grown+=1; p=q; d=nz(d+bend*.12+rg.normal(0,.055,3)+V(0,.07 if o==0 else .10,0))
            if o<2 and i==nx and i<n-1:
                ph+=ga+rg.normal(0,.3); b=np.cross(d,a); ax=nz(np.cos(ph)*a+np.sin(ph)*b); an=rg.uniform(.75,1.05); dd=nz(d*np.cos(an)+ax*np.sin(an)); ll=(l*(1-t)*.62+.018)*rg.uniform(.6,1.1) if o==0 else rg.uniform(.013,.030); Q.append((q,dd,ll,max(R[-1]*(.70 if o==0 else .78),.0034),o+1,last)); nx+=rg.integers(3,5) if o==0 else rg.integers(3,5)
        if grown and o==0: # 先は二、三本に割れる
            for k in range(rg.integers(2,4)): ax=nz(rg.normal(size=3)); Q.append((p,nz(d+ax*.75),rg.uniform(.018,.040),R[last]*.92,1,last))
    return np.array(P),np.array(par),np.array(R)
