"""展開・焼き込み・質感・書き出し。形の情報は一度だけ焼いて保存し、質感は数値計算で重ねる。"""
import bpy, os, sys, json, time
from geo import *
from scipy.ndimage import distance_transform_edt, zoom
import scipy.sparse as sp
from PIL import Image
SC=os.environ.get('CHOSO_SCAN',H+'/scan')
def explode(n,gap=2.4): m=int(np.ceil(n**(1/3))); i=np.arange(n); return np.stack([i%m,i//m%m,i//m//m],1)*gap
def joined(K,hi):
    vk,qk=('hv','hq') if hi else ('lv','lq'); ex=explode(len(K.p)); V_=[];Q=[];I=[];o=0
    for i,d in enumerate(K.p): V_.append(d[vk]); Q.append(d[qk]+o); I.append(np.full(len(d[vk]),i)); o+=len(d[vk])
    return np.concatenate(V_),np.concatenate(Q),np.concatenate(I),ex
def layout(K,T=2048,margin=3.):
    """全部品の展開を一枚へ詰める。戻り値：面ごとの uv(0..1) と、部品ごとの 1画素の長さ(m)"""
    import pv
    v,q,I,ex=joined(K,False); uv=np.concatenate([d['luv']*np.sqrt(d['dens']) for d in K.p]); o=pv.tomesh('lay',v+ex[I],q); me=o.data; me.uv_layers.new(name='u'); L=len(me.loops); t=q[:,2]==q[:,3]; m=np.ones(q.shape,bool); m[t,3]=False
    if L!=m.sum():
        bad=[d['name'] for d in K.p if len(set(map(tuple,np.sort(d['lq'],1).tolist())))!=len(d['lq']) or ((lambda a:(a[:,0]==a[:,1])|(a[:,1]==a[:,2])|(a[:,0]==a[:,2])|(a[:,0]==a[:,3]))(d['lq'])).any()]; raise SystemExit(f'面が落ちた {L} {m.sum()} {bad[:20]}')
    u=uv[m]; u=u/ (np.abs(u).max()*1.0001); 
    # 部品どうしの uv が重なっていても島は面のつながりで決まるよう、部品ごとにずらす
    pi=np.repeat(I[q[:,0]][:,None],4,1)[m]; mm=np.zeros((len(K.p),2)); np.minimum.at(mm,pi,u); u=u-mm[pi]; W_=np.zeros(len(K.p)); np.maximum.at(W_,pi,u[:,0]); off=np.r_[0,np.cumsum(W_+.01)[:-1]]; u[:,0]+=off[pi]
    me.uv_layers[0].data.foreach_set('uv',u.astype(np.float32).ravel()); bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin_method='FRACTION',margin=margin/T,rotate=True,rotate_method='CARDINAL',shape_method='CONCAVE',scale=True); bpy.ops.object.mode_set(mode='OBJECT')
    r=np.empty(L*2,np.float32); me.uv_layers[0].data.foreach_get('uv',r); r=r.reshape(-1,2); out=np.zeros((len(q),4,2)); out[m]=r; out[t,3]=out[t,2]; bpy.data.objects.remove(o)
    e=lambda a:np.abs(np.cross(np.c_[a[:,2]-a[:,0],0*a[:,0,0]],np.c_[a[:,3]-a[:,1],0*a[:,0,0]])[:,2])/2
    A=e(np.where(t[:,None,None],np.concatenate([out[:,:3],out[:,:1]],1),out)) ; vv=v[q]; A3=np.linalg.norm(np.cross(vv[:,2]-vv[:,0],vv[:,3]-vv[:,1]),axis=1)/2; pf=I[q[:,0]]; a=np.bincount(pf,A,len(K.p)); b=np.bincount(pf,A3,len(K.p)); mpt=np.sqrt(b/np.maximum(a,1e-12)); print('充填率 %.2f  1画素 %.2fmm'%(A.sum(),np.median(mpt)/T*1000)); return out,mpt
def curv(v,q,its=(1,6)):
    E=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); E=E[E[:,0]!=E[:,1]]; n=len(v); A=sp.coo_matrix((np.ones(len(E),np.float32),(E[:,0],E[:,1])),(n,n)).tocsr(); A=A+A.T; A.data[:]=1; D=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A; N=normals(v,q); R=[]; x=v
    k=0
    for t in range(max(its)):
        x=D@x; k+=1
        if k in its: R.append(((v-x)*N).sum(1))
    return N,R
def split(p,q):
    """四角を短い対角で三角に。戻り値：(三角の頂点, 元の面番号, 元の隅番号)。書き出しと焼きで同じ割り方を使う"""
    a,b,c,e=p[q[:,0]],p[q[:,1]],p[q[:,2]],p[q[:,3]]; sh=np.linalg.norm(a-c,axis=1)<=np.linalg.norm(b-e,axis=1)+1e-9; t=q[:,2]==q[:,3]; c1=np.where((sh|t)[:,None],[[0,1,2]],[[0,1,3]]); c2=np.where(sh[:,None],[[0,2,3]],[[1,2,3]])[~t]; f=np.r_[np.arange(len(q)),np.nonzero(~t)[0]]; cc=np.r_[c1,c2]; return q[f[:,None],cc],f,cc
def raster(uv,T):
    """uv(M,3,2) → 画素ごとの三角番号と重心座標。縁は約0.7画素ぶん広げる"""
    idx=np.full((T,T),-1,np.int32); bary=np.zeros((T,T,2),np.float32); bd=np.full((T,T),-9.,np.float32); P=uv*T-.5; lo=np.maximum(np.floor(P.min(1)-1).astype(int),0); hi=np.minimum(np.ceil(P.max(1)+1).astype(int),T-1); A=P[:,0]; e1=P[:,1]-A; e2=P[:,2]-A; D=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; L=np.stack([np.linalg.norm(P[:,2]-P[:,1],axis=1),np.linalg.norm(e2,axis=1),np.linalg.norm(e1,axis=1)],1); X=np.arange(T,dtype=np.float32)
    for k in range(len(P)):
        d=D[k]
        if abs(d)<1e-7: continue
        x=X[lo[k,0]:hi[k,0]+1]-A[k,0]; y=(X[lo[k,1]:hi[k,1]+1]-A[k,1])[:,None]; u=(x*e2[k,1]-y*e2[k,0])/d; v=(e1[k,0]*y-e1[k,1]*x)/d; w=1-u-v; h=abs(d)/L[k]; m=np.minimum(np.minimum(w*h[0],u*h[1]),v*h[2]); s=(slice(lo[k,1],hi[k,1]+1),slice(lo[k,0],hi[k,0]+1)); b=bd[s]; z=(m>-.75)&(m>b)&((b<0)|(m>=0))
        if z.any(): b[z]=np.minimum(m[z],0) if 0 else m[z]; idx[s][z]=k; bb=bary[s]; bb[...,0][z]=u[z]; bb[...,1][z]=v[z]
    return idx[::-1],bary[::-1]
JIT=((-.25,-.25),(.25,.25),(.25,-.25),(-.25,.25))
def bakef(name,T,j=None): return H+f'/c/bk_{name}_{T}'+('' if j is None else f'_{j}')+'.npz'
def bake(K,name,T,force=False,j=None,ao=None):
    """高密度の形へ光線を一度だけ飛ばし、当たった所の値を数値側で引く → nrm(接線), pos, wn, mat, cv, st, ao"""
    import pv
    # j: 標本を半画素の内側でずらす番号（重ね焼き用）。ao: 既に測った遮蔽を使い回す
    f=bakef(name,T,j)
    if os.path.exists(f) and not force: return dict(np.load(f))
    t0=time.time(); lay=H+f'/c/lay_{name}.npz'; sig=np.array([len(K.p),sum(len(d['lq']) for d in K.p),float(sum(d['luv'].sum()*d['dens'] for d in K.p))])
    if os.path.exists(lay) and np.allclose(np.load(lay)['sig'],sig): z=np.load(lay); uv,mpt=z['uv'],z['mpt']
    else: uv,mpt=layout(K); np.savez(lay,uv=uv,mpt=mpt,sig=sig)
    print(' 展開',round(time.time()-t0,1),flush=True)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    lv,lq,lI,ex=joined(K,False); hv,hq,hI,_=joined(K,True); hm=np.concatenate([d['hm'] for d in K.p]); N=np.zeros(hv.shape,np.float32); cv=np.zeros((len(hv),2),np.float32); o=0
    for d in K.p: n=len(d['hv']); N[o:o+n],(cv[o:o+n,0],cv[o:o+n,1])=curv(d['hv'],d['hq']); o+=n
    o=0
    for d in K.p: # 縫い合わせた頂の行は、左右の向きを揃える
        if d.get('top9'): a_,b_=d['hsz']; t_=o+(b_-1)*a_+np.arange(a_); N[t_]=nz(N[t_]+N[t_[::-1]])
        o+=len(d['hv'])
    cv*=1000; vm=np.zeros(len(hv),np.int16); vm[hq.ravel()]=np.repeat(hm,4); nn=np.concatenate([weld_normals(d['lv'],d['lq']) for d in K.p]); tr,fi,cc=split(lv,lq); tuv=uv[fi[:,None],cc]
    if j is not None: tuv=tuv+np.array(JIT[j])/T
    lo=pv.tomesh('lo',lv+ex[lI],np.c_[tr,tr[:,2]]); hi=pv.tomesh('hi',hv+ex[hI],hq); assert len(lo.data.polygons)==len(tr); s=bpy.context.scene; s.render.engine='CYCLES'; s.render.threads_mode='FIXED'; s.render.threads=4; s.cycles.use_denoising=False; print(' 用意',round(time.time()-t0,1),flush=True)
    lo.data.normals_split_custom_set_from_vertices(np.stack([nn[:,0],-nn[:,2],nn[:,1]],1).astype(np.float32)); lo.data.uv_layers.new(name='u'); lo.data.uv_layers[0].data.foreach_set('uv',tuv.astype(np.float32).ravel())
    mh=bpy.data.materials.new('h'); mh.use_nodes=True; nt=mh.node_tree; nt.nodes.clear(); ge=nt.nodes.new('ShaderNodeNewGeometry'); em=nt.nodes.new('ShaderNodeEmission'); ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0],ou.inputs[0]); nt.links.new(ge.outputs['Position'],em.inputs[0]); hi.data.materials.append(mh)
    ml=bpy.data.materials.new('l'); ml.use_nodes=True; n2=ml.node_tree; tn=n2.nodes.new('ShaderNodeTexImage'); n2.nodes.active=tn; lo.data.materials.append(ml); b=s.render.bake; b.cage_extrusion=.0068; b.max_ray_distance=.018; b.margin=0
    def run(kind,T,sel,sm=1):
        img=bpy.data.images.new('b',T,T,alpha=True,float_buffer=True); img.colorspace_settings.name='Non-Color'; tn.image=img; s.cycles.samples=sm; b.use_selected_to_active=sel; bpy.ops.object.select_all(action='DESELECT'); hi.hide_render=not sel; hi.select_set(sel); lo.select_set(True); bpy.context.view_layer.objects.active=lo; bpy.ops.object.bake(type=kind); px=np.empty(T*T*4,np.float32); img.pixels.foreach_get(px); bpy.data.images.remove(img); return px.reshape(T,T,4)[::-1]
    h=run('EMIT',T,True)[...,:3]; bpy.data.objects.remove(hi); print(' 光線',round(time.time()-t0,1),flush=True)
    lo.data.vertices.foreach_set('co',np.stack([lv[:,0],-lv[:,2],lv[:,1]],1).astype(np.float32).ravel()); lo.data.update(); w=s.world or bpy.data.worlds.new('w'); s.world=w; w.light_settings.distance=.16; R={}; ta=min(T//2,2048); vs=sorted(set(''.join(d.get('var') or '' for d in K.p))); fv=[K.p[i].get('var') for i in lI[tr[:,0]]]
    if ao is not None: R['ao']=ao
    elif not vs: R['ao']=_run_ao(lo,tn,s,b,ta)
    else: # 差し替えの部品は、同じ組の物だけを並べて遮蔽を測る
        from scipy.ndimage import binary_dilation; ia,_=raster(tuv,ta); base=None
        for g in vs:
            k_=np.array([x is None or g in x for x in fv]); o2=pv.tomesh('lg',lv,np.c_[tr,tr[:,2]][k_]); o2.data.normals_split_custom_set_from_vertices(np.stack([nn[:,0],-nn[:,2],nn[:,1]],1).astype(np.float32)) if len(o2.data.vertices)==len(nn) else None; o2.data.uv_layers.new(name='u'); o2.data.uv_layers[0].data.foreach_set('uv',tuv[k_].astype(np.float32).ravel()); o2.data.materials.append(lo.data.materials[0]); lo.hide_render=True; im_=_run_ao(o2,tn,s,b,ta); bpy.data.objects.remove(o2)
            if base is None: base=im_
            else: sp_=np.array([x is not None and g in x and not any(q in x for q in vs[:vs.index(g)]) for x in fv]); m_=binary_dilation((ia>=0)&sp_[np.maximum(ia,0)],iterations=3); base[m_]=im_[m_]
        lo.hide_render=False; R['ao']=base
    hi=lo; print(' 遮蔽',round(time.time()-t0,1),flush=True); bpy.data.objects.remove(lo)
    idx,ba=raster(tuv,T); ins=idx>=0; ii=np.nonzero(ins); k=idx[ii]; u=ba[ii]; w3=np.stack([1-u[:,0]-u[:,1],u[:,0],u[:,1]],1); print(' 走査',round(time.time()-t0,1),flush=True)
    im=lambda a:np.einsum('ij,ijk->ik',w3,a.astype(np.float32)); lp=(lv+ex[lI])[tr]; P=np.stack([h[...,0],h[...,2],-h[...,1]],-1)[ii]; Q=im(lp[k]) if 0 else np.einsum('ij,ijk->ik',w3,lp[k]).astype(np.float32); hit=(np.abs(P).sum(1)>1e-6)&(np.linalg.norm(P-Q,axis=1)<.022)
    D,I=cKDTree(hv+ex[hI]).query(np.where(hit[:,None],P,Q),k=3,workers=3); W=1/(D+2e-5); W/=W.sum(1,keepdims=True); W=W.astype(np.float32); I_ray,W_ray=I.copy(),W.copy(); at=lambda a:(a[I]*W[...,None]).sum(1); print(' 外れ %.2f%%'%(100*(~hit).mean()),round(time.time()-t0,1),flush=True)
    # 同じ式の格子から作った部品は、光線でなく格子の番地で引く（布が重なる所で別の層を拾わない）
    pr=np.concatenate([np.r_[d['prm'],np.full((len(d['lv'])-len(d['prm']),2),np.nan)] if 'prm' in d else np.full((len(d['lv']),2),np.nan) for d in K.p]); q2=np.einsum('ij,ijk->ik',w3,pr[tr[k]]); gm=np.isfinite(q2).all(1)
    if gm.any():
        hs=np.array([d.get('hsz',(2,2)) for d in K.p]); ho=np.r_[0,np.cumsum([len(d['hv']) for d in K.p])[:-1]]; pg=lI[tr[k[gm],0]]; nu_,nv_=hs[pg].T; x=np.clip(q2[gm,0],0,1)*(nu_-1); y=np.clip(q2[gm,1],0,1)*(nv_-1); i0=np.minimum(x.astype(int),nu_-2); j0=np.minimum(y.astype(int),nv_-2); fx,fy=x-i0,y-j0; a=ho[pg]+j0*nu_+i0
        I=np.c_[I,I[:,:1]]; W=np.c_[W,0*W[:,:1]]; I[gm]=np.stack([a,a+1,a+nu_,a+nu_+1],1); W[gm]=np.stack([(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy],1); b_=np.argmax(W,1); I0=I[np.arange(len(I)),b_]; print(' 番地で引いた %.0f%%'%(100*gm.mean()),flush=True)
        # 鋲・縫いの小物は光線の当たりを残す：格子より外に出た当たりだけ
        ng=hs[lI[tr[k,0]]].prod(1)+ho[lI[tr[k,0]]]; ki=I_ray[:,0]>=ng; ki&=hit&gm; I[ki]=np.c_[I_ray[ki],I_ray[ki,:1]]; W[ki]=np.c_[W_ray[ki],0*W_ray[ki,:1]]; I0=np.where(ki,I_ray[:,0],I0)
    else: I0=I[:,0]
    def put(x,dt=np.float16): r=np.zeros((T,T)+x.shape[1:],dt); r[ii]=x; return r
    n_=nz(at(N)).astype(np.float32); R['pos']=put(at(hv.astype(np.float32)),np.float32); R['wn']=put(n_); R['cv']=put(at(cv)); R['mat']=put(vm[I0]); st=np.concatenate([d['luv'] for d in K.p])[fi[:,None],cc]; R['st']=put(np.c_[np.einsum('ij,ijk->ik',w3,st[k]),lI[tr[k,0]]].astype(np.float32),np.float32)
    # three.js と同じ接線の組で、狙った法線になる値を逆に解く
    q=lv[tr]; e1=(q[:,1]-q[:,0]).astype(np.float32); e2=(q[:,2]-q[:,0]).astype(np.float32); d1=(tuv[:,1]-tuv[:,0]).astype(np.float32); d2=(tuv[:,2]-tuv[:,0]).astype(np.float32); Nn=nz(np.einsum('ij,ijk->ik',w3,nn[tr[k]])).astype(np.float32); a=np.cross(e2[k],Nn); c=np.cross(Nn,e1[k]); Tn=a*d1[k,:1]+c*d2[k,:1]; Bn=a*d1[k,1:]+c*d2[k,1:]; sc=1/np.sqrt(np.maximum(np.maximum((Tn**2).sum(1),(Bn**2).sum(1)),1e-20))[:,None]; Tn*=sc; Bn*=sc
    det=np.einsum('ij,ij->i',Tn,np.cross(Bn,Nn)); det=np.where(np.abs(det)<1e-3,1e-3,det); x=np.einsum('ij,ij->i',n_,np.cross(Bn,Nn))/det; y=np.einsum('ij,ij->i',n_,np.cross(Nn,Tn))/det; z=np.einsum('ij,ij->i',n_,np.cross(Tn,Bn))/det; rim=np.concatenate([np.arange(len(d['lq']))>=d.get('nm',1<<30) for d in K.p])[fi[k]]; q_=np.where(rim,.30,1.) # 縁の細い帯は画素が足りないので、形の法線に任せる
    m=nz(np.stack([np.clip(x*q_,-3,3),np.clip(y*q_,-3,3),np.maximum(z,.12)],1)); R['nrm']=put(m*.5+.5); R['ins']=ins; R['uv']=uv; R['mpt']=mpt; np.savez(f,**R); print(' 済',round(time.time()-t0,1),flush=True); return R
def _run_ao(lo,tn,s,b,T):
    img=bpy.data.images.new('a',T,T,float_buffer=True); img.colorspace_settings.name='Non-Color'; tn.image=img; s.cycles.samples=24; b.use_selected_to_active=False; b.margin=4; bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); bpy.context.view_layer.objects.active=lo; bpy.ops.object.bake(type='AO'); px=np.empty(T*T*4,np.float32); img.pixels.foreach_get(px); bpy.data.images.remove(img); a=px.reshape(T,T,4)[::-1,:,0]; return gaussian_filter(a,.7).astype(np.float16)
# ── 雑音の箱（繰り返し） ──
_vol={}
def vol(beta=1.8,n=128,seed=0):
    k=(beta,n,seed)
    if k not in _vol:
        f=np.fft.fftfreq(n)*n; r=np.sqrt(f[:,None,None]**2+f[None,:,None]**2+f[None,None]**2); r[0,0,0]=1e9; x=np.real(np.fft.ifftn(np.fft.fftn(np.random.default_rng(seed).normal(size=(n,)*3))*r**-beta)); _vol[k]=((x-x.mean())/x.std()).astype(np.float32)
    return _vol[k]
def nv(p,scale,beta=1.8,seed=0,ax=(1,1,1),off=0.):
    """p(N,3) → 標準偏差1の雑音。scale: 箱一辺の長さ(m)"""
    n=128; q=(p*np.asarray(ax)/scale+off)*n; return map_coordinates(vol(beta,n,seed),q.T%n,order=1,mode='wrap')
_sc={}
PXM=[1.] # 画素が粗い画像では、写真素材も同じだけ粗くしてから拾う（ちらつきと模様の化けを防ぐ）
def scan(n,ch,size,px=.00045):
    """写真素材を一辺 size(m) の布見本として、px(m) の細かさへ縮めて返す（色は線形）"""
    px=px*max(1.,round(PXM[0]*4)/4); k=(n,ch,size,px)
    if k not in _sc:
        s=int(np.clip(size/px,64,2048)); im=Image.open(f'{SC}/{n}_{ch}.jpg').convert('RGB' if ch in 'dn' else 'L').resize((s,s),Image.LANCZOS); a=np.asarray(im).astype(np.float32)/255; _sc[k]=a**2.2 if ch=='d' else a
    return _sc[k]
def smp(n,ch,size,s,t,off=(0,0),px=.00045):
    a=scan(n,ch,size,px); N_=a.shape[0]; c=[((-t/size+off[1])*N_)%N_,((s/size+off[0])*N_)%N_]
    if a.ndim==2: return map_coordinates(a,c,order=1,mode='wrap')
    return np.stack([map_coordinates(a[...,i],c,order=1,mode='wrap') for i in range(3)],-1)
def tri(n,ch,size,p,wn,px=.00045,off=(0,0)):
    """三方向から貼る"""
    w=np.abs(wn)**4+1e-4; w/=w.sum(1,keepdims=True); r=0
    for i,(a,b) in enumerate(((2,1),(0,2),(0,1))): x=smp(n,ch,size,p[:,a],p[:,b],off,px); r=r+(x*w[:,i:i+1] if x.ndim==2 else x*w[:,i])
    return r
lum=lambda c:c@np.array([.3,.6,.1],np.float32)
def mix(a,b,t):
    """a,b は色(…,3)か値。t は画素ごと"""
    t=np.clip(t,0,1); c=np.ndim(a)==2 or np.ndim(b)==2 or np.shape(a)==(3,) or np.shape(b)==(3,); t=t[...,None] if c and np.ndim(t) else t; return a*(1-t)+b*t
sm=lambda a,b,x:ss(a,b,x).astype(np.float32)
_ring={}
def ringtile(px=.0004,P_=.0106,wire=.00092,rad=.0046):
    """四つ通しの鎖：本物の環（円環体）を並べて真上から測った高さ・遮蔽。1周期 = P_ × P_*.78"""
    if _ring: return _ring['a']
    W=P_; Hh=P_*.80; n=12; nx,ny=int(W/px)*n//4,int(Hh/px)*n//4; x,y=np.meshgrid((np.arange(nx)+.5)/nx*W,(np.arange(ny)+.5)/ny*Hh); z=np.full(x.shape,-.0022)
    for row in range(-3,5):
        for col in range(-2,4):
            cy=row*Hh/2; cx=(col+.5*(row%2))*W; tilt=.46*(1 if row%2 else -1); f=np.linspace(0,2*np.pi,260)
            for a in f: # 環の中心線を球で近似
                px_,py_=cx+rad*np.cos(a),cy+rad*np.sin(a)*np.cos(tilt); pz=rad*np.sin(a)*np.sin(tilt); r2=wire**2-(x-px_)**2-(y-py_)**2; m=r2>0; z[m]=np.maximum(z[m],pz+np.sqrt(r2[m]))
    ao=np.clip((z-gaussian_filter(z,nx*.10,mode='wrap'))/.0011*.5+.62,.04,1); _ring['a']=(z.astype(np.float32),ao.astype(np.float32),W,Hh); return _ring['a']
def scratches(n=1024,seed=0,cnt=900,ln=(.02,.25)):
    from PIL import ImageDraw
    r=np.random.default_rng(seed); im=Image.new('L',(n*2,n*2),0); d=ImageDraw.Draw(im)
    for _ in range(cnt):
        x,y=r.uniform(0,2*n,2); a=r.normal(.5,.9); l=r.uniform(*ln)**1.3*n*2; b=int(r.uniform(40,220)); dx,dy=np.cos(a)*l,np.sin(a)*l
        for ox in(-2*n,0,2*n):
            for oy in(-2*n,0,2*n): d.line((x+ox,y+oy,x+dx+ox,y+dy+oy),fill=b,width=int(r.integers(1,3)))
    return np.asarray(im.resize((n,n),Image.LANCZOS)).astype(np.float32)/255
_scr=[None]
class Px:
    """一つの素材の画素の束"""
    pass
def compose(K,R,cfg,T):
    t0=time.time(); st=R['st']; valid=np.zeros((T,T),bool); part=np.round(st[...,2]).astype(int); pos=R['pos']; uv=R['uv']
    # 島の中か：座標の焼きが当たった所（st は 0 起点なので、位置の焼きと合わせて判定）
    inside=R['ins'] if 'ins' in R else (np.abs(pos).sum(-1)>1e-6)|(np.abs(st[...,:2]).sum(-1)>1e-7); ao=R['ao'].astype(np.float32)
    if ao.shape[0]!=T: ao=zoom(ao,T/ao.shape[0],order=1)
    for k_,f_ in(cfg.get('aolift') or {}).items(): m_=np.array([d['name'].startswith(k_) for d in K.p])[np.clip(part,0,len(K.p)-1)]&inside; q_=np.clip((ao[m_]-.03)/.09,0,1); ao[m_]=np.maximum(ao[m_],f_*q_) # 腕や脚の板金：体に近い姿勢で焼いた陰を、外の面だけ薄くする（内側の闇は残す）
    for k_,f_ in(cfg.get('aomin') or {}).items(): m_=np.array([d['name'].startswith(k_) for d in K.p])[np.clip(part,0,len(K.p)-1)]&inside; ao[m_]=f_+(1-f_)*ao[m_] # よく動く布は、襞の奥が表へ出ても黒い穴に見えないよう、焼き込む影を浅くする
    col=np.zeros((T,T,3),np.float32); rou=np.full((T,T),.8,np.float32); met=np.zeros((T,T),np.float32); hgt=np.zeros((T,T),np.float32); aox=np.ones((T,T),np.float32); mat=np.round(R['mat'].astype(np.float32)).astype(int); rngp=np.random.default_rng(5).uniform(0,1,(len(K.p),4))
    from mats import MAT
    for m in np.unique(mat[inside]):
        ii=np.nonzero(inside&(mat==m)); p=Px(); p.p=R['pos'][ii].astype(np.float32); w=R['wn'][ii].astype(np.float32); p.n=w/np.maximum(np.linalg.norm(w,axis=1,keepdims=True),1e-6); cv=R['cv'][ii].astype(np.float32); p.c1,p.c2=cv[:,0],cv[:,1]; p.s,p.t=st[...,0][ii],st[...,1][ii]; p.part=part[ii]; p.r=rngp[p.part].astype(np.float32); p.ao=ao[ii]; p.name=np.array([d['name'] for d in K.p]); p.cfg=cfg
        PXM[0]=float(np.median(R['mpt'][np.unique(p.part)])/T/.0009) if cfg.get('pack') else 1.; c,r,k,h,a=MAT[MATS[m]](p); PXM[0]=1.; col[ii]=np.clip(c,0,1); rou[ii]=np.clip(r,.08,1); met[ii]=np.clip(k,0,1); hgt[ii]=h; aox[ii]=a
        print('  ',MATS[m],len(ii[0]),round(time.time()-t0,1),flush=True)
    # 細かな高さ → 法線
    if True:
        i=distance_transform_edt(~inside,return_distances=False,return_indices=True); hgt=hgt[i[0],i[1]]
    mp=R['mpt'][np.clip(part,0,len(K.p)-1)]/T; gx=(np.roll(hgt,-1,1)-np.roll(hgt,1,1))/(2*mp); gy=-(np.roll(hgt,-1,0)-np.roll(hgt,1,0))/(2*mp); e=mat; ed=(np.roll(e,1,0)!=e)|(np.roll(e,-1,0)!=e)|(np.roll(e,1,1)!=e)|(np.roll(e,-1,1)!=e)|(np.roll(part,1,0)!=part)|(np.roll(part,-1,0)!=part)|(np.roll(part,1,1)!=part)|(np.roll(part,-1,1)!=part); gx[ed]=0; gy[ed]=0; gx=np.clip(gx,-1.4,1.4); gy=np.clip(gy,-1.4,1.4)
    n=R['nrm'].astype(np.float32)*2-1; n=n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-6); n[...,0]-=gx*n[...,2]; n[...,1]-=gy*n[...,2]; n[...,2]=np.maximum(n[...,2],.15); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    A=np.clip(ao,0,1)**1.1*aox
    for a in(col,rou,met,A,n): a[~inside]=a[i[0][~inside],i[1][~inside]]
    return col,np.stack([A,rou,met],-1),n
def save(col,orm,n,out,T=2048,Q=(88,86,90)):
    f=col.shape[0]//T
    dn=lambda a:a if f<=1 else a.reshape(T,f,T,f,-1).mean((1,3))
    c=dn(col); c=np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-6,None)**(1/2.4)-.055); m=dn(n); l=np.linalg.norm(m,axis=-1,keepdims=True); o=dn(orm); o[...,1]=np.sqrt(np.clip(o[...,1]**2+np.clip(1-l[...,0],0,.5)*.35,0,1)); m=m/np.maximum(l,1e-6)*.5+.5; by=0
    for k,a,q in(('color',c,Q[0]),('orm',o,Q[1]),('normal',m,Q[2])): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{out}_{k}.webp',quality=q,method=6); by+=os.path.getsize(f'{out}_{k}.webp')
    return by
def weights(d,P):
    w=d['w']
    if d.get('lw') is not None and len(d['lw'])==len(P): W=d['lw'].astype(float)
    elif isinstance(w,dict): W=np.zeros((len(P),len(BONES))); 
    else: W=w(P)
    if isinstance(w,dict) and d.get('lw') is None:
        for k,x in w.items(): W[:,BONES.index(k)]=x
    return W
DET=dict(linen=0,quilt=0,brocade=0,rope=0,wool=1,crust=1,flesh=2,skin=2,leather=2,boot=2,sole=2) # 共用の細かい目の段（detail.webp の赤・緑・青）
DTILE=(.115,.150,.060) # 一枚ぶんの長さ(m)
def detcode(mat,mpt):
    """法線の4つ目の値へ、段と繰り返しの細かさを詰める：段×32＋6×log2(画像一枚の長さ÷目の一枚の長さ)。無しは -1"""
    if mat not in DET: return -1
    k=DET[mat]; return k*32+int(np.clip(np.round(6*np.log2(max(mpt/DTILE[k],1.))),0,31))
def export(K,R,name,OUT,var=None,tex=None,pack=False):
    """char.js の並び：pos f32×3, uv f32×2, normal i8×4, joints u8×4, weights u8×4, index u32"""
    o=0; F=R['uv']; info={}; off=[]
    for i_,d in enumerate(K.p): off.append(o); o+=len(d['lq']); d['_i']=i_
    for lod in(0,1,2):
        P=[];U=[];N=[];S=[];Wt=[];I=[];Dc=[];base=0; prt={}
        for d,of in sorted(zip(K.p,off),key=lambda x:x[0].get('part') or ''): # 切り替える部品は後ろへまとめる
            if var and d.get('var') and var not in d['var']: continue
            uvf=F[of:of+len(d['lq'])]; q=d['lq']; v=d['lv']; nn=weld_normals(v,q); W=weights(d,v)
            if lod and d.get('drop',9)<=lod: continue
            if d.get('org'):
                if lod: v,q,uvf,W=org_lod(d,uvf,W,(.42,.16)[lod-1]); nn=weld_normals(v,q)
                key=np.concatenate([q.reshape(-1,1),np.round(uvf.reshape(-1,2)*16384).astype(int)],1); u,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); vi=q.ravel()[fi]; uu=uvf.reshape(-1,2)[fi]; Q=inv.ravel().reshape(-1,4)
            else:
                vi=np.arange(len(v)); uu=np.zeros((len(v),2)); uu[q.ravel()]=uvf.reshape(-1,2); Q=q
                # 蓋など、同じ頂点に別の uv が来る所を分ける
                bad=np.abs(uu[q]-uvf).max(-1)>1e-5
                if bad.any(): b=np.nonzero(bad); n0=len(vi); vi=np.r_[vi,q[b]]; uu=np.r_[uu,uvf[b]]; Q=q.copy(); Q[b]=n0+np.arange(len(b[0]))
                if lod: Q=d['lods'][lod-1] if 'lods' in d else Q
                use=np.unique(Q); re=np.full(len(vi),-1); re[use]=np.arange(len(use)); Q=re[Q]; vi=vi[use]; uu=uu[use]
            p=v[vi]; w=W[vi]; w=w/np.maximum(w.sum(1,keepdims=True),1e-9); j=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,j,1); ww/=ww.sum(1,keepdims=True); w8=np.round(ww*255).astype(int); w8[:,0]+=255-w8.sum(1); j[w8==0]=0
            tr=split(p,Q)[0]; x=p[tr]; tr=tr[np.linalg.norm(np.cross(x[:,1]-x[:,0],x[:,2]-x[:,0]),axis=1)>1e-10]
            if d.get('part'): x_=prt.setdefault(d['part'],[sum(len(t) for t in I)*3,0]); x_[1]+=len(tr)*3
            Dc.append(np.full(len(p),detcode(d['mat'],R['mpt'][d['_i']]))); P.append(p);U.append(uu);N.append(nn[vi]);S.append(j);Wt.append(w8);I.append(tr+base); base+=len(p)
        P,U,N,S,Wt,I=[np.concatenate(x) for x in(P,U,N,S,Wt,I)]; n8=np.zeros((len(P),4),np.int8); n8[:,:3]=np.round(N*127); n8[:,3]=np.concatenate(Dc) if pack else 0; suf='' if lod==0 else f'_l{lod}'
        lo_,sz_=P.min(0)-1e-4,np.ptp(P,axis=0)+2e-4
        if pack: assert len(P)<65536; p4=np.zeros((len(P),4),'<u2'); p4[:,:3]=np.round((P-lo_)/sz_*65535); open(f'{OUT}/{name}{suf}.bin','wb').write(b''.join([p4.tobytes(),np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes(),n8.tobytes(),S.astype(np.uint8).tobytes(),Wt.astype(np.uint8).tobytes(),I.astype('<u2').tobytes()]))
        else: open(f'{OUT}/{name}{suf}.bin','wb').write(b''.join([P.astype('<f4').tobytes(),U.astype('<f4').tobytes(),n8.tobytes(),S.astype(np.uint8).tobytes(),Wt.astype(np.uint8).tobytes(),I.astype('<u4').tobytes()]))
        js=dict(verts=len(P),index=int(I.size),bones=BONES,joints={k:[round(float(x),5) for x in K.J[k]] for k in BONES}); 
        if lod or tex: js['tex']=tex or name
        if prt: js['parts']=prt
        if getattr(K,'tools',None): js['tools']=K.tools
        if pack: js['fmt']=2; js['lo']=[round(float(x),6) for x in lo_]; js['sz']=[round(float(x),6) for x in sz_]
        json.dump(js,open(f'{OUT}/{name}{suf}.json','w')); info[lod]=(len(P),len(I),os.path.getsize(f'{OUT}/{name}{suf}.bin')); print(name+suf,'verts',len(P),'tris',len(I),info[lod][2])
    return info
def org_lod(d,uvf,W,ratio):
    import pv
    o=pv.tomesh('ol',d['lv'],d['lq']); me=o.data; me.uv_layers.new(name='u'); t=d['lq'][:,2]==d['lq'][:,3]; m=np.ones(d['lq'].shape,bool); m[t,3]=False; me.uv_layers[0].data.foreach_set('uv',uvf[m].astype(np.float32).ravel()); bpy.context.view_layer.objects.active=o; md=o.modifiers.new('d','DECIMATE'); md.ratio=ratio; bpy.ops.object.modifier_apply(modifier='d'); me=o.data; me.calc_loop_triangles(); co=np.array([x.co[:] for x in me.vertices]); v=np.stack([co[:,0],co[:,2],-co[:,1]],1); tr=np.array([x.loops[:] for x in me.loop_triangles]); vi=np.array([l.vertex_index for l in me.loops]); uv=np.array([l.uv[:] for l in me.uv_layers[0].data]); q=vi[tr]; bpy.data.objects.remove(o); D,I=cKDTree(d['lv']).query(v,k=3); w=1/(D+1e-5); w/=w.sum(1,keepdims=True); return v,np.c_[q,q[:,2]],np.concatenate([uv[tr],uv[tr][:,2:]],1),(W[I]*w[...,None]).sum(1)
