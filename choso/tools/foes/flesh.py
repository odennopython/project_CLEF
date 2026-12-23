"""敵の体。人物班の base.py（実物に近い体と骨の姿勢）を土台に、体つきだけを変える。
 rigged(...)   関節の位置を変えた体   bones(b)  同梱の実物比の骨格を同じ姿勢へ   starve(b,s,amt)  肉を落とし、皮を骨へ張らせる   bulk(b,...)  肉を足す"""
import sys, os, numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../hero'))
import base
from base import *
from scipy.spatial import cKDTree
import scipy.sparse as sp
def rigged(over=None,**k):
    """over={'foreL':(x,y,z),…}（左だけ書く。右は鏡）で骨の位置を変えて pose_body を呼ぶ"""
    r0=base.rig
    def r(*a,**kw):
        J=r0(*a,**kw)
        for n,p in (over or {}).items():
            J[n]=V(*p)
            if n[-1]=='L': J[n[:-1]+'R']=V(-p[0],p[1],p[2])
        return J
    base.rig=r
    try: return base.pose_body(**k)
    finally: base.rig=r0
def tris(q): q=np.asarray(q); a=q[:,[0,1,2]]; b=q[q[:,2]!=q[:,3]][:,[0,2,3]]; return np.concatenate([a,b])
def vnorm(v,t):
    n=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); o=np.zeros_like(v)
    for i in range(3): np.add.at(o,t[:,i],n)
    return nz(o)
def lap(n,q):
    E=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); E=E[E[:,0]!=E[:,1]]; M=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)).tocsr(); M=((M+M.T)>0).astype(float); return sp.diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1))@M
# 骨格の関節（骨格の中心 x=-7.4105 を 0 に置いた座標）。骨の端の実測から
SK=dict(hips=(0,.955,-.02),spine=(0,1.055,-.005),chest=(0,1.22,-.045),neck=(0,1.485,-.02),head=(0,1.606,.010),htop=(0,1.762,.05))
_SL=dict(clav=(.022,1.448,.050),arm=(.180,1.436,-.004),fore=(.338,1.160,.004),hand=(.418,.944,.056),palm=(.432,.885,.085),thigh=(.090,.925,.004),shin=(.106,.480,.008),foot=(.122,.075,.004),toe=(.150,.022,.105))
def skel_joints():
    S_={k:V(*v) for k,v in SK.items()}
    for s,n in((1,'L'),(-1,'R')):
        for k,v in _SL.items(): S_[k+n]=V(*v)*V(s,1,1)
    return S_
def bone_of(n):
    s=n[-1] if n[-2:] in('.L','.R') else ''
    m=n.replace('GEO-skeletion.','')
    if m.startswith('skull') or 'cervical_c1' in m or 'cervical_c2' in m or 'jaw' in m or 'teeth' in m: return 'head'
    if 'cervical' in m: return 'neck'
    if 'lumbar' in m: return 'spine'
    if 'pelvis' in m or 'sacr' in m or 'hip' in m or 'coccy' in m: return 'hips'
    if m.startswith(('distal.','middle.','proximal.','metacarpal.','metatarsal.')): return ('foot' if m.split('.')[1].isdigit() else 'hand')+s
    if 'thoracic' in m or 'ripcage' in m or 'sternum' in m or 'costal' in m: return 'chest'
    if 'clavicle' in m or 'scapula' in m: return 'clav'+s
    if 'humerus' in m: return 'arm'+s
    if 'radius' in m or 'ulna' in m: return 'fore'+s
    if m.startswith('hand') or 'finger' in m or 'phal' in m and 'hand' in m or 'metacarp' in m: return 'hand'+s
    if 'femur' in m: return 'thigh'+s
    if 'patella' in m or 'tibula' in m or 'tibia' in m or 'fibula' in m: return 'shin'+s
    if m.startswith('foot') or 'toe' in m or 'metatars' in m: return 'foot'+s
    return None
def bones(b,sc=1.0,skip=('hand','foot'),fit=True):
    """→ (v,t,骨の番号)。手足の細骨は皮の下に収まらないので既定では外す"""
    d=np.load(C+'skel.npz'); v=d['v'].astype(float); v[:,0]+=7.4105; J=b['J']; K=b['K']; A=skel_joints(); T={}; X,Y,Z=np.eye(3)
    def seg(n,a,c,ra,A2,B2,rb,s=sc): F=frame(c-a,ra); G=frame(B2-A2,rb); k=np.linalg.norm(B2-A2)/np.linalg.norm(c-a); M=G@np.diag([k,s,s])@F.T; T[n]=(M,A2-M@a)
    seg('hips',A['hips'],A['spine'],X,J['hips'],J['spine'],X); seg('spine',A['spine'],A['chest'],X,J['spine'],J['chest'],X); seg('chest',A['chest'],A['neck'],X,J['chest'],J['neck'],X); seg('neck',A['neck'],A['head'],X,J['neck'],J['head'],X); seg('head',A['head'],A['htop'],X,J['head'],J['head']+V(0,.172*1.05,.030),X,1.05)
    for s,n in((1,'L'),(-1,'R')):
        w=K['wrist'+n]; seg('clav'+n,A['clav'+n],A['arm'+n],Y,J['clav'+n]+V(-s*.02,-.012,.045),J['arm'+n],Y); seg('arm'+n,A['arm'+n],A['fore'+n],Z,J['arm'+n],J['fore'+n],Z); seg('fore'+n,A['fore'+n],A['hand'+n],Z,J['fore'+n],w,Z); seg('hand'+n,A['hand'+n],A['palm'+n],Z,w,w+K['hd'+n]*.09,Z)
        seg('thigh'+n,A['thigh'+n],A['shin'+n],Z,J['thigh'+n],J['shin'+n],Z); seg('shin'+n,A['shin'+n],A['foot'+n],Z,J['shin'+n],J['foot'+n],Z); seg('foot'+n,A['foot'+n],A['toe'+n],Y,J['foot'+n],J['toe'+n],Y)
    nm=[bone_of(str(x)) for x in d['names']]; un=[str(x) for x,y in zip(d['names'],nm) if y is None]
    if un: print('行き先の無い骨',un[:20])
    ok=np.array([x is not None and not any(x.startswith(k) for k in skip) for x in nm]); out=v.copy()
    for i,x in enumerate(nm):
        if x is None: continue
        k=d['id']==i; M,t=T[x]; out[k]=v[k]@M.T+t
    # 皮の内側へ収める：骨の群ごとに、皮から4mm以上内側になるよう少しずつ寄せる
    sk=b['v']; sn=vnorm(sk,tris(b['q'])); tr=cKDTree(sk); grp=[None if x is None else x.rstrip('LR') if x[:-1] in('clav',) else x for x in nm]
    if fit:
        for g in sorted({x for x in nm if x and not x.startswith(skip)}):
            k=np.isin(d['id'],[i for i,x in enumerate(nm) if x==g]); P=out[k]; Q=P[::max(1,len(P)//4000)]; c=P.mean(0); sh=np.zeros(3); m=1.
            for _ in range(40):
                X_=(Q-c)*m+c+sh; D,I=tr.query(X_); dp=((X_-sk[I])*sn[I]).sum(1)+.0045; bad=dp>0
                if not bad.any(): break
                e=-(sn[I]*np.maximum(dp,0)[:,None]); mv=e[bad].mean(0)*.7; sh+=mv; m*=1-.004*min(1,bad.mean()*8)
            out[k]=(P-c)*m+c+sh
    keep=ok[d['id']]; t=d['t'][keep[d['t'][:,0]]]; return out,t,d['id'],nm
def surf(v,t,step):
    """面の上に一様に点を撒く（位置と外向き法線）"""
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]; n=np.cross(b-a,c-a); A_=np.linalg.norm(n,axis=1); r=np.random.default_rng(1); N=int(A_.sum()/2/step**2); i=r.choice(len(t),N,p=A_/A_.sum()); u=np.sqrt(r.random(N)); w=r.random(N); return a[i]*(1-u)[:,None]+b[i]*(u*(1-w))[:,None]+c[i]*(u*w)[:,None],nz(n[i])
def region(b,*names): return sum(b['W'][:,b['names'].index(n)] for n in names if n in b['names'])
def starve(b,amt=1.,skin=.0022,it=5):
    """肉を落とす。まず部位ごとに内側へ、次に骨の外へ皮一枚まで押し戻し、間をならす"""
    v=b['v'].copy(); q=b['q']; t=tris(q); n=vnorm(v,t); y,z=v[:,1],v[:,2]; f=np.zeros(len(v)); two=lambda k:[k+'L',k+'R']
    f+=region(b,*two('arm'))*.017+region(b,*two('fore'))*.011+region(b,*two('thigh'))*.024+region(b,*two('shin'))*.012+region(b,*two('clav'))*.020+region(b,'chest')*.027+region(b,'spine')*.026+region(b,'hips')*.022+region(b,'neck')*.012+region(b,*two('hand'))*.0025+sum(region(b,*[x for x in b['names'] if x.startswith(k)]) for k in FN+('thumb',))*.0012
    belly=np.exp(-((y-1.13)/.085)**2)*ss(-.02,.06,z)*(region(b,'spine','hips','chest')); f+=belly*.024                         # 落ちた腹
    J=b['J']; h=v-J['head']; hd=np.maximum(region(b,'head'),ss(-.105,-.070,h[:,1])*ss(-.05,.0,h[:,2]))*(region(b,'head','neck')>.3); f*=1-hd; ch=np.exp(-(((np.abs(h[:,0])-.056)/.020)**2+((h[:,1]-.003)/.024)**2+((h[:,2]-.058)/.030)**2)); tm=np.exp(-(((np.abs(h[:,0])-.070)/.018)**2+((h[:,1]-.095)/.026)**2+((h[:,2]-.045)/.028)**2)); lip=np.exp(-((h[:,0]/.042)**4+((h[:,1]+.025)/.030)**4))*(h[:,2]>.03); eye=np.exp(-(((np.abs(h[:,0])-.034)/.024)**4+((h[:,1]-.065)/.016)**4))*(h[:,2]>.03); soc=np.exp(-(((np.abs(h[:,0])-.034)/.021)**2+((h[:,1]-.047)/.009)**2))*(h[:,2]>.05)
    f+=hd*np.clip(1-lip-eye,0,1)*(.0020+.013*ch+.007*tm+.004*soc)
    M=lap(len(v),q)
    for _ in range(10): f=.4*f+.6*(M@f)
    v0=v.copy(); v-=n*(f*amt)[:,None]; bv,bt,_,_=bones(b); P,N=surf(bv,bt,.0035); D0,I0=cKDTree(b['v']).query(P); on=vnorm(b['v'],t)[I0]; k=(N*on).sum(1)>.35; P,N=P[k],N[k]; T=cKDTree(P); body=1-hd-region(b,*[x for x in b['names'] if x.startswith(('hand','index','middle','ring','little','thumb','foot','toe'))]); lim=region(b,*two('arm'),*two('fore'),*two('thigh'),*two('shin')); body=np.clip(body,0,1); pw=np.clip(1-lim*1.6,0,1)
    for i in range(it):
        v=v+(M@v-v)*(.40*body)[:,None]; D,I=T.query(v,k=8); e=v[:,None]-P[I]; s=(e*N[I]).sum(2); near=D<.030; w=np.where(near,1/(D+1e-4)**2,0); sd=np.where(w.sum(1)>0,(s*w).sum(1)/np.maximum(w.sum(1),1e-9),9); nn=nz((N[I]*w[...,None]).sum(1)); out=(nn*n).sum(1)>.35; push=np.clip(skin-sd,0,.016)*out*body
        for _ in range(9): push=np.maximum(push*.55,.4*push+.6*(M@push))
        push*=pw
        v+=n*push[:,None]; over=((v-v0)*n).sum(1); v-=n*(np.maximum(over+.0006,0)*body)[:,None]   # 元の皮より外へは出ない
    b=dict(b); b['v']=v; return b
def bulk(b,add,it=6):
    """add(部位名)->厚み(m) で肉を足し、なだらかにする"""
    v=b['v'].copy(); q=b['q']; t=tris(q); M=lap(len(v),q); f=np.zeros(len(v))
    for i,n in enumerate(b['names']): f+=b['W'][:,i]*add(n)
    for _ in range(12): f=.5*f+.5*(M@f)
    for i in range(it): v+=vnorm(v,t)*(f/it)[:,None]
    b=dict(b); b['v']=v; return b
