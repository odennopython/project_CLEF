"""人体の下地：実物に近い体を、ゲームの骨の姿勢へ動かし、柄を握らせる。"""
import os, numpy as np
H=os.environ.get('CHOSO_HERO','/tmp/claude-0/s/678062605581/scratchpad/hero'); C=H+'/c/'
V=lambda *a: np.array(a,float)
def nz(a): a=np.asarray(a,float); return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def rotv(ax,a):
    ax=nz(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def frame(d,ref):
    """d を第1軸、ref を第2軸の向きに直交化した 3x3（列が軸）"""
    d=nz(d); r=np.asarray(ref,float); r=nz(r-d*np.dot(r,d)); return np.stack([d,r,np.cross(d,r)],1)
S=1.065
# ── 元の体の関節（中心を x=0 に置いた座標。面グループの境の輪と、同梱の骨格の比から） ──
_L=dict(arm=(.163,1.352,-.010),fore=(.292,1.088,-.006),hand=(.378,.878,.062),thigh=(.086,.886,.012),shin=(.134,.468,-.012),foot=(.170,.072,-.058),toe=(.236,.016,.062))
SRC=dict(hips=(0,.955,-.005),spine=(0,1.06,-.01),chest=(0,1.22,-.02),neck=(0,1.425,-.012),head=(0,1.512,.022),htop=(0,1.684,.03))
FING=dict(index=((.410,.805,.130),(.420,.783,.148),(.420,.760,.160),(.424,.742,.170)),middle=((.419,.796,.111),(.430,.769,.123),(.432,.739,.136),(.437,.719,.149)),ring=((.419,.789,.088),(.430,.759,.098),(.428,.733,.106),(.431,.712,.115)),little=((.411,.786,.066),(.421,.758,.063),(.424,.739,.063),(.430,.721,.062)))
THUMB=((.366,.866,.088),(.368,.843,.127),(.370,.818,.158),(.369,.812,.181))
SEX=['m']; _fj={}
def raw(lv):
    """下地の体（中心を x=0 に）。女の体は、頂点の番号が男と同じ"""
    p='f' if SEX[0]=='f' else ''; b0=np.load(C+p+'body0.npz')['v']; d=np.load(C+f'{p}body{lv}.npz'); v=d['v'].astype(float); v[:,0]-=(b0[:,0].min()+b0[:,0].max())/2; return v,d
def male(lv):
    b0=np.load(C+'body0.npz')['v']; v=np.load(C+f'body{lv}.npz')['v'].astype(float); v[:,0]-=(b0[:,0].min()+b0[:,0].max())/2; return v
def f2v(x,val,k=6,e=1e-5):
    """女の体の点 x へ、粗い段（番号が男と同じ）の頂点の値を、位置の近さで写す"""
    from scipy.spatial import cKDTree; D,I=cKDTree(raw(0)[0]).query(x,k=k); w=1/(D+e)**2; w/=w.sum(1,keepdims=True); return (val[I]*w[...,None]).sum(1)
def src():
    J=_src()
    if SEX[0]!='f': return J
    if not _fj: # 男の関節を、まわりの頂点の動きから女の体へ写す
        a,b=male(0),raw(0)[0]
        for k,x in J.items():
            i=np.argsort(((a-x)**2).sum(1))[:48 if len(k)>7 and k[-2].isdigit() else 90]; D=((a[i]-x)**2).sum(1); w=np.exp(-D/D.max())[:,None]; r=np.sqrt(D.max()); X=np.c_[(a[i]-x)/r,np.ones(len(i))]; Y=b[i]-a[i]; _fj[k]=x+np.linalg.lstsq(np.r_[X*w,np.eye(4)[:3]*.6],np.r_[Y*w,np.zeros((3,3))],rcond=None)[0][3]
    return dict(_fj)
def _src():
    J={k:V(*v) for k,v in SRC.items()}
    for s,n in((1,'L'),(-1,'R')):
        m=V(s,1,1)
        for k,v in _L.items(): J[k+n]=V(*v)*m
        J['clav'+n]=V(.045,1.40,.01)*m
        for f,p in FING.items():
            p=[V(*q) for q in p]; p[0]=p[0]+nz(p[0]-p[1])*.017
            for i,q in enumerate(p): J[f'{f}{i}{n}']=q*m
        for i,q in enumerate(THUMB): J[f'thumb{i}{n}']=V(*q)*m
    return J
# ── ゲームの骨（char.js が読む） ──
def rig(grip=.018,ext=None):
    J=dict(hips=V(0,1,0),spine=V(0,1.14,-.004),chest=V(0,1.32,-.010),neck=V(0,1.535,-.012),head=V(0,1.628,.012))
    for s,n in((1,'L'),(-1,'R')):
        J.update({'clav'+n:V(s*.048,1.490,.005),'arm'+n:V(s*.184,1.458,-.012),'fore'+n:V(s*.383,1.221,-.018),'thigh'+n:V(s*.094,.952,.004),'shin'+n:V(s*.114,.512,.012),'foot'+n:V(s*.124,.09,-.016),'toe'+n:V(s*.136,.026,.112)})
        d=nz(V(s*.170,-.205,.022)); J['hand'+n]=J['fore'+n]+d*.268
        if SEX[0]=='f':
            for k in('arm','fore','hand'): J[k+n]=J[k+n]-V(s*.027,.012,0) # 女の体は肩幅が狭く、なで肩
    return J
BONES=['hips','spine','chest','neck','head']+[k+s for s in 'LR' for k in('clav','arm','fore','hand','thigh','shin','foot','toe')]
PAR=dict(spine='hips',chest='spine',neck='chest',head='neck')
for s in 'LR': PAR.update({'clav'+s:'chest','arm'+s:'clav'+s,'fore'+s:'arm'+s,'hand'+s:'fore'+s,'thigh'+s:'hips','shin'+s:'thigh'+s,'foot'+s:'shin'+s,'toe'+s:'foot'+s})
FN=('index','middle','ring','little')
def hand_frame(J,n,C2,t=.023,off=.012):
    """手首の位置と手の向き。武器の中心（ゲーム側の式：hand + d*.068 - n*.024）に柄の中心が来るように解く。C2=(手首からの距離, 掌側の距離)"""
    s=1 if n=='L' else -1; d=nz(J['hand'+n]-J['fore'+n]); Z=V(0,0,1); nn=nz(np.cross(d,Z))*s
    # palm（内側・下）は +n
    G=J['hand'+n]+d*.068-nn*.024 if n=='R' else J['hand'+n]+d*.075; w=None
    # 手首 w は hand 関節から掌の反対へ off、手前へ t。|G-w| を C2 の長さに合わせて t を決める
    w0=J['hand'+n]-nn*off*(1 if n=='R' else .3); L=np.hypot(*C2); a=G-w0; b=np.dot(a,d); c=np.dot(a,a)-L*L; tt=-b+np.sqrt(max(b*b-c,0)); w=w0-d*tt
    g=nz(G-w); e=np.arctan2(C2[1],C2[0]); z=nz(np.cross(d,nn)) # d×n
    # g を掌と逆へ e だけ回したものが手の向き
    side=Z; hd=np.cos(e)*g-np.sin(e)*nz(np.cross(Z,g))*(1 if np.dot(np.cross(Z,g),nn)>0 else -1); p=nz(np.cross(Z,hd)); p=p if np.dot(p,nn)>0 else -p
    return w,hd,p,G
def wrap(m,Lk,Cn,rho,wind=1):
    """2次元：関節 m から、中心 Cn 半径 rho の円に接しながら曲がる指の関節列"""
    P=[np.array(m,float)]
    for L in Lk:
        a=P[-1]; v=np.array(Cn)-a; D=np.linalg.norm(v); rr=min(rho,D*.999); al=np.arcsin(rr/D); b=np.arctan2(v[1],v[0])-al*wind; P.append(a+L*np.array([np.cos(b),np.sin(b)]))
    return P
def pose_body(grip=(.018,.018),lv=2,thick=.0085,C2off=(.013,.0205),slim=0.,pinch=''):
    """→ v,q,uv,fs,W(頂点×骨),骨名,J。grip は (右,左) の柄の太さ（手袋の厚み込み）"""
    v,d=raw(lv)
    A=src(); J=rig(); W,names=(np.load(C+f'bw{lv}.npy').astype(float) if SEX[0]!='f' else f2v(v,np.load(C+'bw0.npy').astype(float))),list(np.load(C+'bwn.npy')); T={}
    def seg(n,a,b,ra,A2,B2,rb,sc=S):
        """元の線分 a→b（参照軸 ra）を A2→B2（rb）へ。太さは sc、長さは比"""
        F=frame(b-a,ra); G=frame(B2-A2,rb); k=np.linalg.norm(B2-A2)/np.linalg.norm(b-a); M=G@np.diag([k,sc,sc])@F.T; T[n]=(M,A2-M@a)
    X,Y,Z=np.eye(3); seg('hips',A['hips'],A['spine'],X,J['hips'],J['spine'],X); seg('spine',A['spine'],A['chest'],X,J['spine'],J['chest'],X); seg('chest',A['chest'],A['neck'],X,J['chest'],J['neck'],X); seg('neck',A['neck'],A['head'],X,J['neck'],J['head'],X); seg('head',A['head'],A['htop'],X,J['head'],J['head']+(A['htop']-A['head'])*S,X); K={}
    for s,n in((1,'L'),(-1,'R')):
        g=grip[1] if n=='L' else grip[0]
        seg('clav'+n,A['clav'+n],A['arm'+n],Y,J['clav'+n],J['arm'+n],Y)
        ha=np.cross(A['fore'+n]-A['arm'+n],A['hand'+n]-A['fore'+n])
        d1=J['fore'+n]-J['arm'+n]; mm=A['middle0'+n]; aL=np.linalg.norm(mm-A['hand'+n])*S; C2=(aL-C2off[0],C2off[1]+g)
        w,hd,p,G=hand_frame(J,n,C2); seg('arm'+n,A['arm'+n],A['fore'+n],ha,J['arm'+n],J['fore'+n],np.cross(d1,Z)); d2=w-J['fore'+n]; seg('fore'+n,A['fore'+n],A['hand'+n],ha,J['fore'+n],w,np.cross(d2,Z))
        # 手：指の付け根の列（人差し指→小指）が柄に斜めに乗る
        sidA=A['index0'+n]-A['little0'+n]; ob=.10; hd2=nz(hd-Z*ob); seg('hand'+n,A['hand'+n],mm,sidA,w,w+hd2*aL,Z); Mh,th=T['hand'+n]; px=lambda q:np.array([np.dot(q-G,hd),np.dot(q-G,p)])
        for f in FN:
            q=[A[f'{f}{i}{n}'] for i in range(4)]; m=Mh@q[0]+th; Lk=[np.linalg.norm(q[i+1]-q[i])*S for i in range(3)]; zf=np.dot(m,Z); P2=wrap(px(m),Lk,(0,0),g+thick*(.92 if f=='little' else 1),1); sp={'index':.004,'middle':.001,'ring':-.002,'little':-.0075}[f]
            P3=[G+hd*u[0]+p*u[1]+Z*(zf-np.dot(G,Z)-sp*i*1.4) for i,u in enumerate(P2)]
            if n in pinch:
                a=0.; P3=[m]; bn={'index':(.50,.95,.42),'middle':(.78,1.05,.55),'ring':(.98,1.12,.60),'little':(1.10,1.05,.55)}[f]; fan={'index':.05,'middle':.0,'ring':-.05,'little':-.12}[f]
                for i in range(3): a+=bn[i]; P3.append(P3[-1]+Lk[i]*nz(hd*np.cos(a)+p*np.sin(a)+Z*fan))
            for i in range(3): seg(f'{f}{i}{n}',q[i],q[i+1],sidA,P3[i],P3[i+1],Z)
            K[f+n]=P3
        # 親指：柄の手前側から人差し指・中指の上へ
        q=[A[f'thumb{i}{n}'] for i in range(4)]; c=Mh@q[0]+th; Lk=[np.linalg.norm(q[i+1]-q[i])*S for i in range(3)]; rt=g+.0105
        t1=G+Z*(.036)+p*(rt*.55)-hd*(rt*.95); t1=c+nz(t1-c)*Lk[0]; t2=G+Z*(.031)+p*(rt*1.32)+hd*(rt*.10); t2=t1+nz(t2-t1)*Lk[1]; t3=G+Z*.017+p*(rt*1.05+.007)+hd*(rt*1.25); t3=t2+nz(t3-t2)*Lk[2]; P3=[c,t1,t2,t3]; bend=np.cross(q[2]-q[1],q[3]-q[2]); bend=bend if np.linalg.norm(bend)>1e-6 else sidA
        nrA=nz(np.cross(q[3]-q[1],A['index0'+n]-q[0])); nrB=nz(np.cross(t3-t1,G+hd*rt-Z*.02-c))
        if n in pinch: # 親指の先を人差し指の腹へ（関節列を両端から詰める）
            it=K['index'+n]; dt=nz(it[3]-it[2]); pad=nz(np.cross(Z,dt)); pad=pad if np.dot(pad,w-it[3])>0 else -pad; tg=it[3]-dt*.007+pad*.0185-Z*.002; X_=[c,t1,t2,t3]
            for _ in range(30):
                X_[3]=tg
                for i in(2,1): X_[i]=X_[i+1]+nz(X_[i]-X_[i+1])*Lk[i]
                X_[0]=c
                for i in(0,1,2): X_[i+1]=X_[i]+nz(X_[i+1]-X_[i])*Lk[i]
            P3=X_; _,t1,t2,t3=X_; K['pinch'+n]=(it[3]-dt*.007+pad*.0092,dt,pad)
        for i in range(3): seg(f'thumb{i}{n}',q[i],q[i+1],nrA,P3[i],P3[i+1],nrB)
        K['thumb'+n]=P3; K['wrist'+n]=w; K['grip'+n]=G; K['hd'+n]=hd; K['palm'+n]=p
        e1A=A['shin'+n]-A['thigh'+n]; fA=A['toe'+n]-A['foot'+n]; fA=fA*V(1,0,1); fB=V(s*.03,0,1)
        seg('thigh'+n,A['thigh'+n],A['shin'+n],nz(V(s*.25,0,1)),J['thigh'+n],J['shin'+n],Z); seg('shin'+n,A['shin'+n],A['foot'+n],nz(V(s*.40,0,1)),J['shin'+n],J['foot'+n],fB)
        up=V(0,1,0); F=frame(up,fA); G2=frame(up,fB); M=G2@np.diag([S,S*1.02,S])@F.T; T['foot'+n]=(M,J['foot'+n]-M@A['foot'+n]); T['toe'+n]=T['foot'+n]
    out=np.zeros_like(v)
    for i,nm in enumerate(names):
        M,t=T[nm]; k=W[:,i]>0; out[k]+=W[k,i:i+1]*(v[k]@M.T+t)
    if slim: # 胴の腰まわりと手足を細くする（骨の位置は変えない）
        G=merge_w(W,names); B=BONES.index; tw=G[:,[B('hips'),B('spine'),B('chest')]].sum(1); k=np.exp(-((out[:,1]-1.13)/.115)**2)*tw*slim; out[:,0]*=1-.95*k; out[:,2]=-.004+(out[:,2]+.004)*(1-.75*k)
        for n in 'LR':
            for x,a,c in(('arm',J['arm'+n],J['fore'+n]),('fore',J['fore'+n],K['wrist'+n]),('thigh',J['thigh'+n],J['shin'+n]),('shin',J['shin'+n],J['foot'+n])):
                w=G[:,B(x+n)]; m=w>.01; ax=nz(c-a); p=out[m]-a; r=p-np.outer(p@ax,ax); out[m]-=r*(w[m]*slim*.55)[:,None]
    return dict(v=out,q=d['q'],uv=d['uv'],fs=d['fs'],W=W,names=names,J=J,K=K,T=T,v0=v)
def merge_w(W,names):
    """指などをゲームの骨へまとめる"""
    O=np.zeros((len(W),len(BONES)),np.float32)
    for i,n in enumerate(names):
        t=n if n in BONES else 'hand'+n[-1]; O[:,BONES.index(t)]+=W[:,i]
    return O
