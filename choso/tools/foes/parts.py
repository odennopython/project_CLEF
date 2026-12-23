"""敵だけに要る部品：鐘形の兜や鐘（ろくろ）、富士壺、昆布、岩塩、巻き布、垂れ布。人物班の geo/armor/player の道具の上に作る。"""
import sys, os, bpy
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../hero')); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from flesh import *
import flesh
from player import *          # armor / geo / base を含む
import geo
_shot=geo.shot
def lathe(K,name,mat,prof_,c,w,nu=17,nv=9,ax=(0,1,0),fr=(0,0,1),ov=1.,disp=None,mod=None,roll=None,rims=('v0',),t=.0022,lip=.012,dens=1.,**k):
    """prof_: [(半径,高さ)…] を軸 ax の周りに回す。ov=奥行きの比。mod(φ,v,r)->r"""
    p=np.array(prof_,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; s/=s[-1]; ax=nz(V(*ax)); fr=nz(V(*fr)-ax*np.dot(ax,fr)); sd=np.cross(ax,fr); c=V(*c)
    from scipy.interpolate import PchipInterpolator as PC
    f=PC(s,p)
    def P(u,v): a=(np.asarray(u)%1.)*2*np.pi+np.pi; q=f(np.clip(v,0,1)); r=q[...,0]; r=r if mod is None else mod(np.arctan2(np.sin(a),np.cos(a)),v,r,q[...,1]); return c+(np.cos(a)*r*ov)[...,None]*fr+(np.sin(a)*r)[...,None]*sd+q[...,1:2]*ax
    e=1e-3; h=np.array(.3); m=np.array(.45); nn=np.cross(P(h+e,m)-P(h-e,m),P(h,m+e)-P(h,m-e)); out=P(h,m)-c-ax*np.dot(P(h,m)-c,ax)
    return sheet(K,name,mat,P,nu,nv,w,closed=True,flip=nn@out<0,disp=disp,roll=roll,rims=rims,t=t,lip=lip,dens=dens,**k)
def bell(K,name,c,h,w,seed=0,mat='brass',tilt=(0,1,0),nu=13):
    """小鐘。c は吊り点。厚い口縁・帯・撞木・竜頭"""
    ax=nz(V(*tilt)); r=h*.52; pr=[(r*1.0,-h),(r*.965,-h*.965),(r*.80,-h*.86),(r*.62,-h*.62),(r*.53,-h*.34),(r*.47,-h*.16),(r*.33,-h*.055),(r*.12,-h*.02),(r*.015,-h*.015)]
    d=lathe(K,name,mat,pr,c,w,nu=nu,nv=9,ax=ax,roll=dict(v0=h*.030),t=h*.05,lip=h*.30,disp=lambda u,v,S,T_,X:.0006*fbm(X,60,3,seed)+h*.012*(g(v-.14,.018)+g(v-.20,.012)+g(v-.70,.016))-.0008*np.maximum(noise(X,40,seed+3)-.45,0)*4)
    a=np.linspace(0,2*np.pi,13)[:-1]; s=nz(np.cross(ax,[.3,.1,1.])); q=V(*c)+ax*h*.085; tube(K,name+'l',mat,q+np.cos(a)[:,None]*ax*h*.10+np.sin(a)[:,None]*s*h*.085,h*.026,w,nl=9,nc=5,closed=True,hl=60,hc=10,ref=np.cross(ax,s))
    cl=V(*c)-ax*h*.94; tube(K,name+'c','steel',np.stack([V(*c)-ax*h*.12,V(*c)-ax*h*.6,cl]),h*.028,w,nl=3,nc=4,hc=8); v,qd=dome(cl,-ax,h*.085,h*.085,seg=12,rings=5); bump_add(K.last(),v,qd,'steel'); v2,q2=dome(cl,ax,h*.085,h*.085,seg=8,rings=3); L=K.last(); 
    return d
def barnacles(K,name,spots,w,seed=0,R=(.006,.016),big=.0105,dens=1.):
    """富士壺の群れ。spots:(点,法線)。六枚の殻板が寄り、縦に肋、口は菱形に開き、奥に蓋板が見える。大きい物は軽い側にも形を残す"""
    r=np.random.default_rng(seed); hv=[];hq=[];lv=[];lq=[];luv=[];hm=[];o=0;lo=0; seg=48
    for c,n in spots:
        s=r.uniform(*R)*(1.25 if r.random()<.15 else 1); n=nz(n+r.normal(0,.18,3)); a=nz(np.cross(n,[.3,.8,.1]+r.normal(0,.2,3))); b=np.cross(n,a); f=np.linspace(0,2*np.pi,seg,endpoint=False); ph=r.uniform(0,6.28); H=s*r.uniform(.75,1.25); el=r.uniform(.72,.95)
        plates_=.5+.5*np.cos(6*(f+ph)); rib=.05*np.abs(np.sin(17*f+ph))+.035*np.sin(41*f); grow=lambda t:.025*np.sin(t*34)
        prf=[(1.02,-.16),(1.0,.0),(.90,.22),(.76,.50),(.64,.78),(.545,.96),(.50,1.0),(.44,.97),(.40,.82),(.36,.55),(.33,.42)]
        P=[]
        for i,(rr_,h) in enumerate(prf): x=rr_*(1+(rib*(1-.4*h)+grow(h)-.10*(1-plates_)**6)*(i<7)); zz=h*H*(1-.13*(1-plates_)**2*(i in(5,6,7))); P.append(c+n*(zz if np.ndim(zz) else np.full(seg,zz))[:,None]+s*x[:,None]*(np.cos(f)[:,None]*a+np.sin(f)[:,None]*b*el))
        P.append(np.tile(c+n*H*.50,(seg,1))+s*.10*(np.cos(f)[:,None]*a+np.sin(f)[:,None]*b*.3)); vv=np.concatenate(P); nn_=len(P); i=np.arange(seg); j=(i+1)%seg
        q=np.concatenate([np.stack([k*seg+i,k*seg+j,(k+1)*seg+j,(k+1)*seg+i],1) for k in range(nn_-1)]); hv.append(vv); hq.append(q+o); o+=len(vv); hm.append(np.r_[np.full(seg*(nn_-2),M['barnacle']),np.full(seg,M['dark'])])
        m=7 if s>big else 5; f2=np.linspace(0,2*np.pi,m,endpoint=False); Lp=[]; 
        for rr_,h in ((1.03,-.12),(.72,.60),(.50,1.0),(.30,.45)): Lp.append(c+n*h*H+s*rr_*(np.cos(f2)[:,None]*a+np.sin(f2)[:,None]*b*el))
        lvv=np.concatenate(Lp); i=np.arange(m); j=(i+1)%m; ql=np.concatenate([np.stack([k*m+i,k*m+j,(k+1)*m+j,(k+1)*m+i],1) for k in range(3)]); lv.append(lvv); lq.append(ql+lo); lo+=len(lvv); rad=np.repeat([1.35,.85,.55,.2],m)*s; uv=np.stack([np.cos(np.tile(f2,4))*rad,np.sin(np.tile(f2,4))*rad],1); luv.append(uv[ql])
    if hv: K.add(name,'barnacle',np.concatenate(lv),np.concatenate(lq),np.concatenate(luv),np.concatenate(hv),np.concatenate(hq),w,himat=np.concatenate(hm),dens=dens)
def on(d,n,seed,mask=None):
    """部品 d の表に撒く点（P を持つ板・布）"""
    r=np.random.default_rng(seed); o=[]
    while len(o)<n:
        u,v=r.uniform(.03,.97,2)
        if mask is None or mask(u,v,r): p,nr=surf(d,np.array(u),np.array(v)); o.append((p,nr))
    return o
def clump(d,cs,n,sp,seed):
    """中心 cs のまわりに寄り集まる（富士壺は群れて付く）"""
    r=np.random.default_rng(seed); o=[]
    for (u,v) in cs:
        for _ in range(n): a,b=np.clip([u+r.normal(0,sp[0]),v+r.normal(0,sp[1])],.02,.98); p,nr=surf(d,np.array(a),np.array(b)); o.append((p,nr))
    return o
def kelp(K,name,p,out,L,wd,w,seed=0,nv=9,mat='weed'):
    """昆布の葉：根元は細い茎、葉は波打つ縁を持って垂れる"""
    r=np.random.default_rng(seed); p=V(*p); out=nz(V(*out)*V(1,.15,1)); sd=np.cross(V(0,1,0),out); a1,a2,a3=r.uniform(0,6,3); lean=r.normal(0,.10,2)
    def ct(v): s=v*L; return p+out*(.022*np.sqrt(np.clip(v*4,0,1))+lean[0]*s*.6+.006*np.sin(v*9+a1))[...,None]+sd*(lean[1]*s+.010*np.sin(v*6+a2))[...,None]-V(0,1,0)*(s-.012*np.clip(v*8,0,1))[...,None]
    def P(u,v): x=2*u-1; W=wd*(.16+.84*ss(.04,.30,v))*(1-.55*ss(.55,1,v)**2)*.5; tw=.9*np.sin(v*3.1+a3)*v; s=sd*np.cos(tw)[...,None]+out*np.sin(tw)[...,None]; nn=out*np.cos(tw)[...,None]-sd*np.sin(tw)[...,None]; ruf=np.abs(x)**2.2*W*.55*np.sin(v*L/.021+a1+x*1.2)*ss(.12,.35,v); return ct(v)+s*(x*W)[...,None]+nn*(ruf+W*.18*(1-x*x))[...,None]
    return sheet(K,name,mat,P,4,nv,w,rims=ALL,t=.0012,lip=.0008,roll={},disp=lambda u,v,S,T_,X:.0010*g(u-.5,.05)+.0004*np.sin(T_/.004+np.abs(u-.5)*22)+.0006*fbm(X,90,2,seed),res=.0014,dens=.8)
def bandage(K,name,T,t0,t1,turns,wd,off,w,seed=0,mat='linen',f0=0.,nl=None):
    """手足に巻いた布：螺旋の帯。端は少しめくれ、重なりで段が付く"""
    r=np.random.default_rng(seed); N=int(turns*14); v=np.linspace(0,1,N)
    def P(u,v): a=f0+v*turns*2*np.pi; t=t0+(t1-t0)*v+(u-.5)*wd/T.L+.004*np.sin(v*turns*9+seed); return T.P(np.clip(t,0,1),a,off+.0012*np.sin(a*.5)+.0022*(1-u)+.0006*np.sin(a*3+seed))
    return sheet(K,name,mat,P,3,nl or int(turns*7)+1,w,rims=('u0','u1'),t=.0010,lip=.003,roll=dict(u0=.0006,u1=.0006),flip=T.sg<0,disp=lambda u,v,S,T_,X:.0007*fbm(X,70,3,seed)+.0009*np.sin(T_/.011+4*u+2*noise(X,20,seed))*g(noise(X,14,seed+2),.35))
def halite(K,name,spots,w,seed=0,size=(.010,.034),dens=1.,up=0.):
    """岩塩：立方体の結晶が埋まり合う。面は階段状にくぼむ（骸晶）"""
    r=np.random.default_rng(seed); hv=[];hq=[];lv=[];lq=[];lu=[];o=lo=0; n=9; gx=np.linspace(-1,1,n); base_q=quads(n,n)
    for c,nr in spots:
        s=r.uniform(*size)*(1.7 if r.random()<.12 else 1); z=nz(nr+r.normal(0,.35,3)+V(0,up,0)); x=nz(np.cross(z,r.normal(size=3))); y=np.cross(z,x); dm=V(1,r.uniform(.7,1.15),r.uniform(.6,1.3))*s*.5; cc=c+z*dm[2]*r.uniform(-.1,.55); R_=np.stack([x,y,z],1)
        for k in range(6):
            ax=k//2; sg=1 if k%2 else -1; A,B_=np.meshgrid(gx,gx); m=np.maximum(np.abs(A),np.abs(B_)); step=.10*(m<.62)+.07*(m<.34); F=np.zeros((n,n,3)); F[...,ax]=sg*(1-step*r.uniform(.2,1.)); F[...,(ax+1)%3]=A*sg; F[...,(ax+2)%3]=B_; F*=1-.05*((np.abs(F)>.93).sum(-1)>=2)[...,None]; P=(F.reshape(-1,3)*dm)@R_.T+cc; P=P+.0009*noise(P,130,seed)[:,None]*(P-cc)/s; hv.append(P); hq.append(base_q+o); o+=n*n
            C4=np.zeros((4,3)); C4[:,ax]=sg; C4[:,(ax+1)%3]=V(-1,1,1,-1)*sg; C4[:,(ax+2)%3]=V(-1,-1,1,1); C4*=.985; lv.append((C4*dm)@R_.T+cc); lq.append(np.arange(4)[None]+lo); lo+=4; e=V(-1,1,1,-1)*dm[(ax+1)%3],V(-1,-1,1,1)*dm[(ax+2)%3]; lu.append(np.stack(e,1)[None]+V(k*s*2.2,0))
    K.add(name,'salt' if 'salt' in M else 'bone',np.concatenate(lv),np.concatenate(lq),np.concatenate(lu),np.concatenate(hv),np.concatenate(hq),w,dens=dens)
def look(K,out,views,hi=False,W=420,HH=540,smp=10,**k):
    import bpy; s0=pv_reset()
    geo.shot(K,out,views,hi=hi,W=W,HH=HH,**k)
def pv_reset():
    import pv,bpy
    if not hasattr(pv,'_r0'):
        pv._r0=pv.reset
        def r(): pv._r0(); bpy.context.scene.cycles.samples=10; bpy.context.scene.render.threads=2
        pv.reset=r
def staged_tex(name,T):
    """人物班の tex.py を読み、焼きの一枚ごとに結果を置いて、続きから再開できるようにする（形を変えたら WORK/bk_* を消す）"""
    import types, tex
    p=tex.__file__; s=open(p).read(); a='uv,mpt=layout(K)'; b='    def run(kind,T,sel,sm=1,**k):\n'; assert a in s and b in s,'tex.py の形が変わった'
    s=s.replace(a,'uv,mpt=_keep("lay",lambda:layout(K))').replace(b,'    def run(kind,T,sel,sm=1,**k):\n        _n[0]+=1; return _keep(f"{_n[0]}{kind}",lambda:_run(kind,T,sel,sm,**k))\n    def _run(kind,T,sel,sm=1,**k):\n')
    m=types.ModuleType('tex_staged'); m.__file__=p; m._n=[0]
    def keep(k,f):
        q=f'{WORK}/bk_{name}_{T}_{k}.npz'
        if os.path.exists(q): z=np.load(q); r=[z[x] for x in z.files]; return r[0] if len(r)==1 else tuple(r)
        r=f(); np.savez(q,*(r if isinstance(r,tuple) else (r,))); print('  済',k,flush=True); return r
    m._keep=keep; exec(compile(s,p,'exec'),m.__dict__); return m
# ---------- 段階に分けて進める（1回の処理を1分以内に収めるため、途中を置いておく） ----------
WORK=os.environ.get('FOE_WORK',H+'/../foes/work'); os.makedirs(WORK,exist_ok=True)
def wmat(d,P):
    """部品の重みを（頂点×骨）の表にする"""
    w=d['w']
    if d.get('lw') is not None and len(d['lw'])==len(P): return np.asarray(d['lw'],np.float32)
    if callable(w): return np.asarray(w(P),np.float32)
    O=np.zeros((len(P),len(BONES)),np.float32)
    for k,x in w.items(): O[:,BONES.index(k)]=x
    return O
def save(K,name):
    import pickle
    L=[{**{k:d[k] for k in('name','mat','lq','luv','hq','hm','dens')},'lv':d['lv'].astype(np.float32),'hv':d['hv'].astype(np.float32),'lw':wmat(d,d['lv']),'w':None,'hw':None} for d in K.p]; pickle.dump((K.J,L),open(f'{WORK}/{name}.pkl','wb'),4)
def load(*names):
    import pickle
    K=None
    for n in names:
        J,L=pickle.load(open(f'{WORK}/{n}.pkl','rb')); K=K or Kit(J)
        for d in L:  # 三角の重なり頂点は末尾に置く（管の蓋は先頭に来る）
            q=d['lq']; m=(q[:,0]==q[:,1])&(q[:,2]!=q[:,3]); d['lq']=np.where(m[:,None],np.roll(q,2,1),q); d['luv']=np.where(m[:,None,None],np.roll(d['luv'],2,1),d['luv']); q=d['hq']; m=(q[:,0]==q[:,1])&(q[:,2]!=q[:,3]); d['hq']=np.where(m[:,None],np.roll(q,2,1),q)
        K.p+=L
    return K
def stage(name,body,build,cloths,dress,views):
    """python <敵>.py build | cloth:<番号> | dress | view:<番号>[:hi] | tris"""
    import time; t=time.time(); a=sys.argv[1]; 
    if a=='build': b=body(); K,T=build(b); save(K,name+'_a'); print('部品',len(K.p))
    elif a.startswith('cloth:'): b=body(); T=tubes(b); K=load(name+'_a'); n=len(K.p); cloths[int(a[6:])](K,b,T); K.p=K.p[n:]; save(K,f'{name}_c{a[6:]}')
    elif a=='dress': b=body(); K,T=build(b); n=len(K.p); dress(K,b,T); K.p=K.p[n:]; save(K,name+'_d')
    elif a.startswith('view:'):
        x=a.split(':'); K=load(*[f[:-4] for f in sorted(os.listdir(WORK)) if f.startswith(name+'_')]); v=views[int(x[1])]; look(K,f"{os.environ['FOE_OUT']}/{name}_v{x[1]}.png",v[0],hi='hi' in x,**(v[1] if len(v)>1 else {}))
    elif a.startswith('bake:') or a.startswith('make:'):
        import tex; T=int(a[5:]); K=load(*[f[:-4] for f in sorted(os.listdir(WORK)) if f.startswith(name+'_')]); 
        if a[0]=='b': staged_tex(name,T).bake(K,name,T)
        else:
            R=tex.bake(K,name,T); m=sys.modules['__main__']; c,o,n=tex.compose(K,R,getattr(m,'CFG',{}),T); O=os.environ.get('CHOSO_OUT',WORK+'/out'); os.makedirs(O,exist_ok=True); print('画像',tex.save(c,o,n,f'{O}/{name}',T)); tex.export(K,R,name,O)
    elif a=='tris':
        K=load(*[f[:-4] for f in sorted(os.listdir(WORK)) if f.startswith(name+'_')]); r=geo.tris(K); print(sum(r.values()),sorted(r.items(),key=lambda x:-x[1])[:15])
    print(a,round(time.time()-t,1),'秒')
