"""焼く前の拠点の JSON から数える版（村の班の ukimi.py を元に）。 python uki_json.py oto [別のJSON] [--tsugi] [--json 出力]
浮いた物の検査（docs/29 層A の A3）：焼いた inst.bin の全部の置き物について、底が 地面・水底・ほかの部品 のどれにも着いていない物を数える。
python ukimi.py <根> [--json 出力]     止める線は無い。数と場所を出す（1m 以上の物と、2m 以上浮いた物を分ける）
着いている＝①形のどこかの点が地面から 0.12m 以内か下 ②着いている物の面と 0.30m 以内で触れる（鎖のように順に広げる）。海の水面には着いた事にしない（水底まで見る）"""
import json,sys,zlib,os,collections,math
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
R='/home/user/project_CLEF/choso'; REG=sys.argv[1]; J=json.load(open(sys.argv[2] if len(sys.argv)>2 and sys.argv[2].endswith('.json') else f'{R}/design/regions/{REG}.json')); I=json.load(open(R+'/game/assets/world/index.json')); N=2561; HM=np.load(R+'/build/'+('world_tsugi' if '--tsugi' in sys.argv else 'world_yama')+'.npz')['h'].astype(float)
if '--ground' in sys.argv:   # 埋めの整地を、いまの *_ume.json から当てた地面で見る（build/world_tsugi.npz を待たない）
    sys.path[:0]=[R+'/tools',R+'/tools/fill']; import importlib.util; av,sys.argv=sys.argv,['x']; sp=importlib.util.spec_from_file_location('fill',R+'/tools/fill.py'); F_=importlib.util.module_from_spec(sp); sys.modules['fill']=F_; sp.loader.exec_module(F_); W_=F_.World(R+'/game',False); F_.ground_all(W_.h,W_.path); HM=W_.h.astype(float); sys.argv=av
def ground(x,z):
    def bl(Q,k,u,v):
        a=np.clip(u.astype(int),0,Q.shape[-1]-2); c=np.clip(v.astype(int),0,Q.shape[-2]-2); fx,fz=u-a,v-c; g=(lambda i,j:Q[k,i,j]) if k is not None else (lambda i,j:Q[i,j]); A,B,C,D=g(c,a),g(c,a+1),g(c+1,a),g(c+1,a+1); return np.where(fx+fz<1,A+(B-A)*fx+(C-A)*fz,D+(C-D)*(1-fx)+(B-D)*(1-fz))
    x=np.clip(x,-2559,2559); z=np.clip(z,-2559,2559); return bl(HM,None,(x+2560)/2,(z+2560)/2)
_=[]; K=[]
for s in J['sites']:
    y0=float(ground(np.array([s['x']]),np.array([s['z']]))[0])
    for n_,b in enumerate(s.get('build') or []):
        if b['m'] not in K: K.append(b['m'])
        x,z=s['x']+b.get('x',0),s['z']+b.get('z',0); y=y0+b['y'] if b.get('y') is not None else float(ground(np.array([x]),np.array([z]))[0])-b.get('sink',0); _.append((x,y,z,b.get('a',0),b.get('rx',0),b.get('rz',0),b.get('s',1),K.index(b['m']),s['id'],n_,b.get('v')))
X,Y,Z=[np.array([q[i] for q in _],float) for i in range(3)]; Q=Rotation.from_euler('YXZ',np.array([q[3:6] for q in _],float)); Sc=np.array([q[6] for q in _],float); kd=np.array([q[7] for q in _]); r=_
# 形
G={}; B={}
for fn in('env','kit'):
    for k,e in json.load(open(f'{R}/game/assets/{fn}.json')).items():
        sz=20 if e.get('uv') else 16; m=e.get('f',fn+'.bin')
        if m not in B: B[m]=open(f'{R}/game/assets/{m}','rb').read() if os.path.exists(f'{R}/game/assets/{m}') else b''
        if e['o']+e['v']*sz+e['i']*2<=len(B[m]): G[k]=(np.frombuffer(B[m],'<f4',e['v']*3,e['o']).reshape(-1,3),np.frombuffer(B[m],'<u2',e['i'],e['o']+e['v']*sz).reshape(-1,3))
rg=np.random.default_rng(1); SM={}; LOW={}
def sample(k,s=1.):   # 面から、およそ0.35mごとに点を取る
    if k in SM: return SM[k]
    P,J=G[k]; a,b_,c=P[J[:,0]],P[J[:,1]],P[J[:,2]]; ar=np.linalg.norm(np.cross(b_-a,c-a),axis=1)/2; n=int(np.clip(ar.sum()/.10,40,3000)); i=rg.choice(len(J),n,p=ar/ar.sum()) if ar.sum()>0 else np.zeros(n,int); u,v=rg.random((2,n)); w=u+v>1; u[w],v[w]=1-u[w],1-v[w]; SM[k]=(a[i]+(b_[i]-a[i])*u[:,None]+(c[i]-a[i])*v[:,None]).astype(np.float32); return SM[k]
def lows(k):   # 底の当たりを見る点：頂点を 0.3m の升で間引き、升ごとに一番低い点
    if k in LOW: return LOW[k]
    P,_=G[k]; g=np.round(P/.3).astype(int); o=np.argsort(P[:,1],kind='stable'); _,i=np.unique(g[o][:,[0,2]],axis=0,return_index=True); L=P[o[i]]; _,i2=np.unique(g,axis=0,return_index=True); A=P[i2]; A=A if len(A)<400 else A[rg.choice(len(A),400,replace=False)]; LOW[k]=np.concatenate([L[:600],A]); return LOW[k]
n=len(r); gap=np.full(n,np.inf); size=np.zeros(n); nog=collections.Counter()
for k in range(len(K)):
    idx=np.nonzero(kd==k)[0]
    if K[k] not in G: nog[K[k]]+=len(idx); gap[idx]=-9; continue
    L=lows(K[k]); size[idx]=np.ptp(G[K[k]][0],axis=0).max()*Sc[idx]
    for c in range(0,len(idx),400):
        j=idx[c:c+400]; w=np.einsum('nab,mb->nma',Q[j].as_matrix(),L)*Sc[j,None,None]+np.stack([X[j],Y[j],Z[j]],-1)[:,None]; gap[j]=(w[...,1]-ground(w[...,0].ravel(),w[...,2].ravel()).reshape(w.shape[:2])).min(1)
fl=np.nonzero(gap>.12)[0]; print('置き物',n,'地面に着いていない',len(fl),'形の無い部品',dict(nog))
# ほかの部品に触れているか
R_=np.array([np.linalg.norm(G[k][0],axis=1).max() if k in G else 0 for k in K])[kd]*Sc; C=np.stack([X,Y,Z],-1); tr=cKDTree(C); pts=lambda j:Q[j].apply(sample(K[kd[j]])*Sc[j])+C[j]; ok=gap<=.12; cache={}
def tree(j):
    if j not in cache:
        if len(cache)>4000: cache.clear()
        cache[j]=cKDTree(pts(j))
    return cache[j]
big=np.sort(np.unique(np.round(R_,0))); todo=list(fl); nb={}; far=np.nonzero(R_>14)[0]
for j in fl:
    c=[i for i in tr.query_ball_point(C[j],R_[j]+14) if i!=j and R_[i]<=14 and np.linalg.norm(C[i]-C[j])<R_[i]+R_[j]+.3]; c+=[i for i in far if i!=j and np.linalg.norm(C[i]-C[j])<R_[i]+R_[j]+.3]; nb[j]=c
for it in range(8):
    new=[]
    for j in todo:
        g=[i for i in nb[j] if ok[i]]
        if not g: continue
        p=pts(j)
        for i in sorted(g,key=lambda i:np.linalg.norm(C[i]-C[j])-R_[i]):
            if tree(i).query(p,distance_upper_bound=.30)[0].min()<.30: new.append(j); break
    if not new: break
    ok[new]=True; s=set(new); todo=[j for j in todo if j not in s]
FLY=('gull','crow','cloud'); MIZU=('lily_pads','coffin_raft','raft','net_float','boat','hulk'); lo,hi=I['tide']['low'],I['tide']['high']; out=[]
for j in todo:
    if K[kd[j]].startswith(FLY) or (K[kd[j]].startswith(MIZU) and lo-.8<Y[j]<hi+.8 and Y[j]-gap[j]<hi): continue
    out.append(dict(m=K[kd[j]],x=round(float(X[j]),1),y=round(float(Y[j]),1),z=round(float(Z[j]),1),浮き=round(float(gap[j]),2),大きさ=round(float(size[j]),1),拠点=_[j][8],n=_[j][9],v=_[j][10]))
out.sort(key=lambda q:-q['浮き']*min(q['大きさ'],8)); bg=[q for q in out if q['大きさ']>=1]; print('どこにも着いていない',len(out),'うち1m以上の物',len(bg),'2m以上浮いた物',sum(q['浮き']>2 for q in bg))
for k,v in collections.Counter(q['m'] for q in bg).most_common(30): print('  ',k,v)
for q in bg[:40]: print(q)
if '--json' in sys.argv: json.dump(out,open(sys.argv[sys.argv.index('--json')+1],'w'),ensure_ascii=False,indent=0)

if '--fix' in sys.argv:
    """どこにも着いていない物を、真下にある最初の面（地面か、着いている部品）まで下ろす。下ろした物はその場で「着いた」とみなし、低い物から順に"""
    P=f'{R}/design/regions/{REG}.json'; moved=[]; D={s['id']:s for s in J['sites']}
    for j in sorted([j for j in todo if not K[kd[j]].startswith(FLY)],key=lambda j:Y[j]):
        if K[kd[j]].startswith(MIZU) and lo-.8<Y[j]<hi+.8: continue
        p=pts(j); g=float((p[:,1]-ground(p[:,0],p[:,2])).min()); c=[i for i in tr.query_ball_point(C[j],R_[j]+14) if i!=j and ok[i] and np.hypot(*(C[i]-C[j])[[0,2]])<R_[i]+R_[j]]
        for i in c:
            q=pts(i); q=q[q[:,1]<p[:,1].max()]
            if len(q): d_,k_=cKDTree(q[:,[0,2]]).query(p[:,[0,2]],distance_upper_bound=.22); m=np.isfinite(d_); 
            if len(q) and m.any(): v_=p[m][:,1]-q[k_[m]][:,1]; v_=v_[v_>0]; g=min(g,float(v_.min())) if len(v_) else g
        if g>.02: Y[j]-=g+.02; C[j,1]=Y[j]; cache.pop(j,None); b=D[_[j][8]]['build'][_[j][9]]; y0=float(ground(np.array([D[_[j][8]]['x']]),np.array([D[_[j][8]]['z']]))[0]); b['y']=round(float(Y[j])-y0,2); moved.append((_[j][8],b['m'],round(g,2)))
        ok[j]=True
    print('下ろした',len(moved),moved[:40]); json.dump(J,open(P+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(P+'.t',P)
