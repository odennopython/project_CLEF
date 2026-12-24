"""崖を岩に見せる：2m の全域地形の急な面を、傾いた地層の棚・節理で割れた塊・縦の割れ目へ 0.5m で彫り、硬い層に走査した岩を帯で貼り、裾に崩れ石を落とす。
層の番号と位置は phase(x,y,z)。engine.js の GLSL `bedAt` と同じ式なので、彫った棚と色の層がそろう。式を変える時は両方を変える。"""
import numpy as np, json, glob, re
from scipy.ndimage import gaussian_filter, maximum_filter, map_coordinates, distance_transform_edt
H0=2560
# 彫る範囲（世界の m）：x0,z0,x1,z1,何度以上を崖と見るか（傾き）
AREAS=[(-1300,1750,-1030,2060,1.15)]
def bed(x,z): return 1.6*np.sin(x*.031+1.3*np.sin(z*.023))+1.3*np.sin(z*.041+x*.017)+.055*(x+1150)-.03*(z-1900)
def phase(x,y,z): q=y+bed(x,z); return q/11.5+.13*np.sin(q*.23)
def h21(a,b):
    a,b=np.broadcast_arrays(np.asarray(a,np.float64),np.asarray(b,np.float64)); x=np.mod(a*123.34,1.); y=np.mod(b*456.21,1.); d=x*(x+45.32)+y*(y+45.32); return np.mod((x+d)*(y+d),1.)
_Y=np.linspace(-80,700,15601); _P=_Y/11.5+.13*np.sin(_Y*.23)
def vor(x,z,k,s):
    """塊の番号ごとのずれと、割れ目までの近さ"""
    u,v=x/s+k*17.3,z/s+k*9.7; iu,iv=np.floor(u),np.floor(v); f1=np.full(x.shape,9.); f2=f1.copy(); id_=np.zeros(x.shape)
    for a in(-1,0,1):
        for b in(-1,0,1):
            cu,cv=iu+a,iv+b; du=cu+.12+.76*h21(cu,cv)-u; dv=cv+.12+.76*h21(cu+37,cv+17)-v; d=np.hypot(du,dv); r=h21(cu+5,cv+71); n=d<f1; f2=np.where(n,f1,np.minimum(f2,d)); id_=np.where(n,r,id_); f1=np.where(n,d,f1)
    return id_,f2-f1
def vn(x,z,s,k=0):
    u,v=x/s+k*13.7,z/s+k*7.1; i,j=np.floor(u),np.floor(v); f,g=u-i,v-j; f=f*f*(3-2*f); g=g*g*(3-2*g); return (h21(i,j)*(1-f)+h21(i+1,j)*f)*(1-g)+(h21(i,j+1)*(1-f)+h21(i+1,j+1)*f)*g
def rim(P,I):
    """殻の縁（一度しか使われない辺）の点。継ぎ目で割れた点は 1cm でまとめてから数える"""
    _,inv=np.unique(np.round(P*100).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel(); J=inv[I.astype(np.int64)]; E=np.concatenate([J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]]); V=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); E.sort(1); _,k,c=np.unique(E[:,0]*(1<<32)+E[:,1],return_index=True,return_counts=True); return P[np.unique(V[k[c==1]])]
SHELL=re.compile(r'^(cliff|face)_[a-z]$'); BACK=6.
def solid(P,N,U,I,mat='_cliff'):
    """走査の殻の縁を奥（-z）へ BACK m 押し出し、側面のある岩の塊にする。側面は別の材（世界座標で貼る岩）。戻り値：P,N,U,I,側面の添字の数"""
    _,inv=np.unique(np.round(P*100).astype(np.int64),axis=0,return_inverse=True); inv=inv.ravel(); T=I.reshape(-1,3); V=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); E=np.sort(inv[V],1); _,k,c=np.unique(E[:,0]*(1<<32)+E[:,1],return_index=True,return_counts=True); V=V[k[c==1]]; V=V[inv[V[:,0]]!=inv[V[:,1]]]
    ids,j=np.unique(inv[V],return_inverse=True); j=j.reshape(-1,2); rep=np.zeros(len(ids),np.int64); rep[j.ravel()]=V.ravel(); A=P[rep].astype(np.float64); c=(A.min(0)+A.max(0))/2; R=np.random.default_rng(3); n=len(ids); d=A-c; d[:,2]=0; r=np.linalg.norm(d,axis=1,keepdims=True)+1e-6; out=d/r
    def ease(X,k):   # 縁のぎざぎざを、隣とならして消す
        for _ in range(k): Y=np.zeros_like(X); w=np.zeros((n,1)); [np.add.at(Y,j[:,q],X[j[:,1-q]]) for q in(0,1)]; [np.add.at(w,j[:,q],1.) for q in(0,1)]; X=X*.4+Y/np.maximum(w,1)*.6
        return X
    S1=ease(A,5); S2=ease(A,22); L=[A,S1+out*R.uniform(-.10,.34,(n,1))+np.stack([np.zeros(n),R.uniform(-.15,.15,n),-R.uniform(.35,.8,n)],-1),S2+out*R.uniform(-.35,.25,(n,1))-np.stack([np.zeros(n),np.zeros(n),R.uniform(1.8,2.8,n)],-1),S2-out*r*.16-np.array([0,0,BACK])]; m=len(P); Q=np.concatenate([P]+[l.astype(np.float32) for l in L]).astype(np.float32); a,b=j[:,0],j[:,1]; F=[]
    for t in(0,1,2): o=m+t*n; F+=[np.stack([o+b,o+a,o+n+a],1),np.stack([o+b,o+n+a,o+n+b],1)]
    F=np.concatenate(F); fn=np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]]); M=np.zeros((len(Q),3)); [np.add.at(M,F[:,q],fn) for q in range(3)]; M/=np.linalg.norm(M,axis=1,keepdims=True)+1e-9; K=np.zeros((len(Q),4),np.int8); K[:m]=N; K[m:,:3]=np.round(M[m:]*126); K[m:,3]=np.concatenate([np.full(n,v) for v in(104,92,60,30)]); W=np.zeros((len(Q),2),np.uint16); W[:m]=U
    return Q,K,W,np.concatenate([I,F.ravel()]),F.size
class Cliff:
    def __init__(s,root,hq,path,W,KIT,log=print):
        s.log=log; s.hq=hq.astype(np.float64); N=hq.shape[0]; s.N=N; guard=path>.12
        for f in glob.glob(root+'/design/regions/*.json'):   # 建物・道具・人の居場所の足もとは彫らない
            try: g=json.load(open(f))
            except Exception: continue
            for t in g.get('sites',[]):
                if not any(a[0]-60<t['x']<a[2]+60 and a[1]-60<t['z']<a[3]+60 for a in AREAS): continue
                for b in t.get('build',[]):
                    c=KIT['modules'].get(b['m'],{}).get('size') or [4,0,4]; x,z=t['x']+b.get('x',0),t['z']+b.get('z',0); r=max(c[0],c[2])/2*b.get('s',1)
                    if b.get('y') is None and r<2.6: continue   # 地面に置く小物は、彫った後の高さへ一緒に動く
                    s.disc(guard,x,z,r+.4)
        s.guard=guard; s.gd=distance_transform_edt(~guard)*2.
        s.fields()
        log('崖の彫り',int((s.W>.5).sum()*4),'m2（上から見て）')
    def fields(s):
        N=s.N
        g=gaussian_filter(s.hq,2.5); s.gz,s.gx=np.gradient(g,2.); s.top=maximum_filter(s.hq,7); s.sl=np.hypot(s.gx,s.gz); s.W=np.zeros((N,N))
        for x0,z0,x1,z1,t in AREAS:
            j,i=np.s_[(z0+H0)//2:(z1+H0)//2],np.s_[(x0+H0)//2:(x1+H0)//2]; S=s.sl[j,i]; w=np.clip((gaussian_filter(np.clip((S-t*.75)/(t*.5),0,1),1.2)-.15)/.6,0,1); s.W[j,i]=w*w*(3-2*w)*np.clip((s.gd[j,i]-.8)/3,0,1)
    def zone(s):
        m=np.zeros((s.N,s.N),bool)
        for x0,z0,x1,z1,_ in AREAS: m[(z0+H0)//2:(z1+H0)//2,(x0+H0)//2:(x1+H0)//2]=1
        return m
    def disc(s,m,x,z,r):
        j0,j1,i0,i1=[int(np.clip((v+H0)/2,0,s.N-1)) for v in(z-r,z+r+2,x-r,x+r+2)]; J,I=np.mgrid[j0:j1+1,i0:i1+1]; m[j0:j1+1,i0:i1+1]|=np.hypot(I*2-H0-x,J*2-H0-z)<=r
    def at(s,A,x,z,o=1): return map_coordinates(A,[(z+H0)/2,(x+H0)/2],order=o,mode='nearest')
    def carve(s,x,z):
        """(x,z) の新しい高さと、混ぜる重み"""
        w=s.at(s.W,x,z); gx,gz,sl=s.at(s.gx,x,z),s.at(s.gz,x,z),s.at(s.sl,x,z)+1e-6; tx,tz=-gz/sl,gx/sl; T=np.linspace(-9,9,13); K=np.exp(-(T/5.5)**2); K/=K.sum(); b=sum(k*s.at(s.hq,x+tx*t,z+tz*t) for t,k in zip(T,K))   # 等高線に沿ってならし、縦の襞を消す
        g=np.minimum(sl,3.4); b=b+g*((vn(x,z,17)-.5)*5.+(vn(x,z,8,3)-.5)*1.6)   # 張り出した岩の柱と、その間の沢
        k0=np.floor(phase(x,b,z)); d,e=vor(x,z,k0,6.8); d2,e2=vor(x,z,k0+50,2.9); b=b+g*((d-.5)*2.1+(d2-.5)*.75)-g*(.95*(1-np.clip(e/.13,0,1))+.32*(1-np.clip(e2/.2,0,1)))
        # 棚は所々で途切れ（m）、上下の層が一枚の壁につながる
        f=phase(x,b,z); k=np.floor(f); t=f-k; r=.26+.20*h21(k+3,np.floor(x/23)+np.floor(z/23)*7)*1.; S=np.where(t<r,t/r*.08,.08+.92*(1-(1-np.clip((t-r)/(1-r),0,1))**1.15)); m=np.clip((vn(x,z,21,k)*.7+vn(x,z,9,k+4)*.3-.22)/.32,.12,1); y=np.interp(k+t*(1-m)+S*m,_P,_Y)-bed(x,z)
        return y,w
    def tiles(s,acc,coarse,S=65,T=32):
        """Fine の貯まり acc へ、崖のタイルを足す。人が描いた所（性質の番号があるか、全域地形と違う高さ）には触らない"""
        n=0; s.auth=np.zeros((s.N,s.N),bool)
        for (tx,tz),a in acc.items(): sl=np.s_[tz*16:tz*16+17,tx*16:tx*16+17]; s.hq[sl]=a[0][::4,::4]; A,B=np.meshgrid(tx*T-H0+np.arange(S)*.5,tz*T-H0+np.arange(S)*.5); gz,gx=np.gradient(gaussian_filter(a[0],2),.5); s.auth[sl]|=(((a[1]>0)&(a[1]!=7))|((a[1]==0)&(abs(a[0]-coarse(A,B))>.12)&(np.hypot(gx,gz)<1.)))[::4,::4]   # 道・庭・床・石垣と、ならした地面。岩肌（7）は彫ってよい
        s.fields(); ad=distance_transform_edt(~s.auth)*2.; s.W*=np.clip((ad-1.)/3,0,1); jj,ii=np.nonzero(s.W>.12); s.log('崖の彫り（区画の地面を入れて）',int((s.W>.5).sum()*4),'m2')
        for tx,tz in sorted(set(zip((ii//16).tolist(),(jj//16).tolist()))):
            A,B=np.meshgrid(tx*T-H0+np.arange(S)*.5,tz*T-H0+np.arange(S)*.5); y,w=s.carve(A,B)
            if w.max()<.1: continue
            if (tx,tz) not in acc: acc[tx,tz]=[coarse(A,B),np.zeros((S,S),np.uint8),np.zeros((S,S),np.uint8),0]; n+=1
            a=acc[tx,tz]; a[0]=a[0]*(1-w)+y*w; a[3]+=int((w>0).sum())
        s.log('崖の細かい地面 +',n,'タイル')
    # ---- 岩を貼る
    def plates(s,raw,GE,MOD,seed=91):
        from scipy.spatial.transform import Rotation as Ro
        R=np.random.default_rng(seed); out=[]; step=1.
        for x0,z0,x1,z1,_ in AREAS:
            X,Z=np.meshgrid(np.arange(x0,x1,step),np.arange(z0,z1,step)); X,Z=X.ravel(),Z.ravel(); m=(s.at(s.W,X,Z)>.55)&(s.at(s.sl,X,Z)>1.5); X,Z=X[m],Z[m]; Y=raw(X,Z); f=phase(X,Y,Z); t=f-np.floor(f); m=(t>.42)&(t<.72); X,Y,Z,f=X[m],Y[m],Z[m],f[m]; o=R.permutation(len(X)); P=np.zeros((0,4)); keep=[]
            for i in o:   # 層の中では横に詰め、上下の層とは段をずらす
                r=5.2+3.2*h21(np.floor(f[i]),float(int(X[i]//19)))
                if len(P) and (((P[:,:3]-[X[i],Y[i],Z[i]])*[1,.95,1])**2).sum(1).min()<r*r: continue
                P=np.vstack([P,[X[i],Y[i],Z[i],0]]); keep.append(i)
            X,Y,Z=X[keep],Y[keep],Z[keep]; n=len(X); gx,gz=s.at(s.gx,X,Z),s.at(s.gz,X,Z); a0=np.arctan2(-gx,-gz); nr=np.stack([np.sin(a0),np.zeros(n),np.cos(a0)],-1); top=np.interp(np.floor(phase(X,Y,Z))+1.,_P,_Y)-bed(X,Z); TH=top-(np.interp(np.floor(phase(X,Y,Z)),_P,_Y)-bed(X,Z)); best=np.full(n,-1e9); sel=[None]*n; res=np.zeros((n,7)); C0=np.stack([X,Y,Z],-1)
            for k in('cliff_a','cliff_b','face_a','face_b'):
                if k not in MOD: continue
                P_,I_,_=GE[k]; P_=P_.astype(np.float64); fn=np.cross(P_[I_[:,1]]-P_[I_[:,0]],P_[I_[:,2]]-P_[I_[:,0]]); w=np.maximum(0,fn[:,2]); q=P_[I_[R.choice(len(w),150,p=w/w.sum())]].mean(1); lo,hi_=np.percentile(q,[12,88],0); edge=(q[:,0]<lo[0])|(q[:,0]>hi_[0])|(q[:,1]>hi_[1]); mid=np.array([0,P_[:,1].max()/2,0]); B=rim(P_,I_); LO=B[B[:,1]<np.percentile(B[:,1],35)]; B=B*[.9,.9,1]-[0,0,BACK]; B=B[R.permutation(len(B))[:140]]
                for _k in range(9):
                    HK=P_[:,1].max(); sc=np.clip(TH*R.uniform(.62,.98,n)/HK,.9,2.1 if k!='cliff_b' else 1.5); a=a0+R.uniform(-.3,.3,n); lean=-np.clip(np.pi/2-np.arctan(s.at(s.sl,X,Z)*1.25),.02,.6)*R.uniform(.25,.8,n); rz=R.uniform(-.07,.07,n)+.05*np.cos(a0); M=Ro.from_euler('YXZ',np.stack([a,lean,rz],-1)).as_matrix(); L=np.einsum('nij,kj->nki',M,q-mid)*sc[:,None,None]; off=np.zeros(n); C0=np.stack([X,top-HK*sc*.5+R.uniform(-.5,.35,n),Z],-1)
                    d=lambda:s.sd(raw,C0[:,None]+nr[:,None]*off[:,None,None]+L)
                    pc=(38,45,52,59,66)[_k%5]
                    for _i in range(5): off-=np.clip(np.percentile(d(),pc,axis=1,keepdims=False),-3,3)
                    D=d(); C=C0+nr*off[:,None]; ed=np.percentile(D[:,edge],82,axis=1); hi=D.max(1); out_=(D>.05).mean(1); w_=C[:,None]+L; ov=(w_[...,1]-s.at(s.top,w_[...,0],w_[...,2])).max(1);   # 山の縁より上へは突き出さない
                    DB=s.sd(raw,C[:,None]+np.einsum('nij,kj->nki',M,B-mid)*sc[:,None,None]); eb=np.percentile(DB,92,axis=1); dn=s.sd(raw,C[:,None]+np.einsum('nij,kj->nki',M,LO-mid)*sc[:,None,None]); dn=np.percentile(dn,80,axis=1); g=((s.at(s.gd,w_[...,0],w_[...,2])<1.)|(s.at(s.auth.astype(np.float64),w_[...,0],w_[...,2])>.2))&(D>.05); sc_=out_*1.4-np.maximum(0,ed-1.)*.5-np.maximum(0,hi-2.8)*.4-np.maximum(0,dn-.7)*.7-(1.1 if k=='cliff_a' else 0)+R.uniform(0,.5,n); ok=(ov<.8)&(out_>.26)&(eb<-.4)&(ed<2.6)&(hi<4.8)&(dn<1.8)&~g.any(1)&(sc_>best); base=C-np.einsum('nij,j->ni',M,mid)*sc[:,None]; best[ok]=sc_[ok]; res[ok]=np.concatenate([base,a[:,None],sc[:,None],lean[:,None],rz[:,None]],1)[ok]
                    for u in np.nonzero(ok)[0]: sel[u]=k
            for u in range(n):
                if sel[u]: x,y,z,a,sc,le,rz=res[u]; out.append((sel[u],x,y,z,a,sc,le,rz))
            s.log('崖に貼る岩 候補',n,'採用',sum(q is not None for q in sel),{k:sel.count(k) for k in set(sel)})
        return out
    def sd(s,raw,P):   # 地面からの離れ（面に垂直な向きのおよその m）
        x,y,z=P[...,0],P[...,1],P[...,2]; return (y-raw(x,z))/np.sqrt(1+s.at(s.sl,x,z)**2)
    def talus(s,raw,MOD,seed=92):
        R=np.random.default_rng(seed); out=[]; BG=[k for k in('boulder_a','boulder_b','boulder_c','boulder_d','boulder_e') if k in MOD]; SM=[k for k in['greyrock_%d'%q for q in range(1,8)] if k in MOD]; st=s.W>.45; d,(aj,ai)=distance_transform_edt(~st,return_indices=True); d*=2; up=s.hq[aj,ai]-s.hq; ok=(d>0)&(d<26)&(up>-1)&(s.sl<1.3)&(s.gd>2)&(distance_transform_edt(~s.auth)*2>1.5)&(s.hq>-1.5)
        for j,i in zip(*np.nonzero(ok)):
            f=np.exp(-d[j,i]/7.); c=.25+1.1*np.clip(np.sin(i*.31)*np.sin(j*.27)+.45,0,1)   # 沢の出口に寄せて溜める
            for _ in range(R.poisson(.62*f*c)):
                x,z=i*2-H0+R.uniform(-1,1),j*2-H0+R.uniform(-1,1); big=R.random()<.30*f+.06; sc=R.uniform(.45,1)*(1+1.9*f*R.random()**2) if big else R.uniform(.5,1.5); m=(BG if big else SM); out.append((m[int(R.integers(len(m)))],x,float(raw(x,z))-.30*sc,z,R.uniform(0,6.283),sc,R.uniform(-.4,.4),R.uniform(-.4,.4)))
        # 棚に溜まった石と、しがみつく枯れ木
        X,Z=np.meshgrid(np.arange(-1300,-1030,1.),np.arange(1750,2060,1.)); X,Z=X.ravel(),Z.ravel(); m=s.at(s.W,X,Z)>.5; X,Z=X[m],Z[m]; Y=raw(X,Z); g=np.hypot(raw(X+.5,Z)-raw(X-.5,Z),raw(X,Z+.5)-raw(X,Z-.5)); m=(g<.75)&(R.random(len(X))<.20); n=0
        for x,y,z in zip(X[m],Y[m],Z[m]):
            r=R.random(); q=('tree_a','tree_b','tree_c')[int(R.integers(3))] if r<.045 else SM[int(R.integers(len(SM)))] if r<.75 else ('branch_1','branch_2')[int(R.integers(2))]
            if q in MOD: out.append((q,x,y-(.2 if r<.045 else .08),z,R.uniform(0,6.283),R.uniform(.3,.55) if r<.045 else R.uniform(.4,1.3),R.uniform(-.25,.25),R.uniform(-.25,.25))); n+=1
        s.log('崩れ石と棚の物',len(out),'うち棚',n); return out
