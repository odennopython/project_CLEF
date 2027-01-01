#!/usr/bin/env python3
"""氷の壁 ice_wall・ice_wall_b：元は薄い二枚が寄り掛かるだけで、中が空。端から見ると紙細工だった。表の面はそのまま残し、二枚の間を割れ目の在る氷で埋める。
koori.py <project_soul の写し> → CHOSO_KIT/ice_wall{,_b}.npz と、詰まった所の当たり（x.json）。詰めるのは yaku.py"""
import sys,os,json,numpy as np
from scipy.ndimage import gaussian_filter,binary_closing,distance_transform_edt,label,map_coordinates
from skimage.measure import marching_cubes
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mura_naosu import hodoku
H=.10
def men_z(P,T,xs,ys,hi):
    """(x,y) の升ごとに、面の z の小さい端と大きい端"""
    A=np.full((len(xs),len(ys)),np.inf); B=np.full_like(A,-np.inf)
    for t in T:
        a,b,c=P[t]; x0,x1=np.searchsorted(xs,[min(a[0],b[0],c[0]),max(a[0],b[0],c[0])]); y0,y1=np.searchsorted(ys,[min(a[1],b[1],c[1]),max(a[1],b[1],c[1])])
        if x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(xs[x0:x1],ys[y0:y1],indexing='ij'); d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9: continue
        u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d; v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d; w=1-u-v; m=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6); Z=u*a[2]+v*b[2]+w*c[2]
        q=A[x0:x1,y0:y1]; q[m]=np.minimum(q[m],Z[m]); q=B[x0:x1,y0:y1]; q[m]=np.maximum(q[m],Z[m])
    return A,B
def heri(V,F,n):
    """短い辺から畳んで、三角を n まで減らす（面の向きが裏返る畳みはしない）"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); me=bpy.data.meshes.new('k'); me.from_pydata(V.tolist(),[],F.tolist()); ob=bpy.data.objects.new('k',me); bpy.context.scene.collection.objects.link(ob)
    d=ob.modifiers.new('d','DECIMATE'); d.ratio=n/len(F); d.use_collapse_triangulate=True; e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    return np.array([v.co[:] for v in e.vertices]),np.array([list(t.vertices) for t in e.polygons])
def tsukuru(n,sd):
    P,N,U,I,g=hodoku(n); I=np.asarray(I).reshape(-1,3); q=np.random.default_rng(sd); lo,hi=P.min(0)-.3,P.max(0)+.3; xs,ys,zs=[np.arange(lo[k],hi[k],H) for k in range(3)]
    A,B=men_z(P,I,xs,ys,None); ok=np.isfinite(A)&(ys[None,:]>-.3); d=B-A
    # 二枚が在る升は、外の面から 6cm 引いて間を埋める。一枚だけの升（高さの揃わない上の縁）は、その裏（平らで細部の無い側）に、縁へ向かって薄くなる厚みを付ける
    fuchi=distance_transform_edt(ok)*H; atsu=np.clip(fuchi*.9,0,1.15); fu=d>.75; naka=(A+B)/2
    a=np.where(fu,A+.06,A+.08-atsu); b=np.where(fu,B-.06,A+.16); a[~ok]=9;b[~ok]=-9
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij'); S=np.minimum(Z-a[:,:,None],b[:,:,None]-Z); S=np.clip(S,-.6,.6); S=gaussian_filter(S,1.0)
    # 割れ：傾いた面で塊に分け、塊ごとに少し出し入れする。目の向きは縦に近い
    L=np.zeros(S.shape); M=np.full(S.shape,9.)
    for i in range(7):
        t=q.uniform(-.28,.28); u=q.uniform(-.5,.5); o=lo[0]+.9+i*1.85+q.uniform(-.5,.5); D=(X-o)+t*(Y-3)+u*Z; L+=(D>0)*q.uniform(-.14,.14); M=np.minimum(M,np.abs(D))
    for h in(2.6,5.4): D=(Y-h-q.uniform(-.7,.7))+q.uniform(-.35,.35)*X+q.uniform(-.55,.55)*Z; L+=(D>0)*q.uniform(-.06,.06); M=np.minimum(M,np.abs(D)*2.2)
    R=gaussian_filter(q.normal(size=S.shape),(2.2,7,2.2)); R/=R.std(); R2=gaussian_filter(q.normal(size=S.shape),(1.1,2.6,1.1)); R2/=R2.std(); S=S+np.clip(L,-.2,.2)-.12*np.exp(-(M/.09)**2)+.07*R+.06*R2
    S[[0,-1]]=-1;S[:,[0,-1]]=-1;S[:,:,[0,-1]]=-1
    m,_=label(S>0); k=np.bincount(m.ravel())[1:]; S[(m>0)&(m!=k.argmax()+1)]=-.1
    V,F,_,_=marching_cubes(S,0,spacing=(H,H,H)); V=V+lo; F=F[:,::-1]; f=V[F]; c=np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0]); vol=(f[:,0]*c).sum()/6; F=F if vol>0 else F[:,::-1]
    V,F=heri(V,F,3600); V=np.asarray(V,float); f=V[F]; c=np.cross(f[:,1]-f[:,0],f[:,2]-f[:,0]); fn=c/(np.linalg.norm(c,axis=1)[:,None]+1e-12)
    # 角ばった面のまま：隣と 32 度より折れる所は、点を分ける
    vf=[[] for _ in V]; [vf[v].append((i,j)) for i,t in enumerate(F) for j,v in enumerate(t)]; PV=[];NV=[];J=F.copy(); C=np.cos(np.radians(32))
    for v,L9 in enumerate(vf):
        nokori=list(L9)
        while nokori:
            n0=fn[nokori[0][0]]; G=[x for x in nokori if fn[x[0]]@n0>C] or [nokori[0]]; s=sum(c[x[0]] for x in G); s=s/(np.linalg.norm(s)+1e-12)
            for i,j in G: J[i,j]=len(PV)
            PV.append(V[v]);NV.append(s); nokori=[x for x in nokori if x not in G]
    PV,NV=np.array(PV),np.array(NV)
    # 奥ほど暗い：外の面と中の詰まりから、面の先 20〜120cm の空きを数える
    full=((Z>A[:,:,None]-.02)&(Z<B[:,:,None]+.02))|(S>0); ao=np.zeros(len(PV))
    for r in(.2,.45,.8,1.2): p=(PV+NV*r-lo)/H; ao+=1-map_coordinates(full.astype(float),p.T,order=1,mode='constant',cval=0)
    ao=.34+.66*ao/4; yuki=fn[:,1]>.72
    yuki&=f[:,:,1].mean(1)>1.2; n0=len(P); G={a:[] for a,_ in [(x[0],0) for x in g]}; o=0
    for a,k_ in g: G[a].append(I[o:o+k_//3]); o+=k_//3
    G.setdefault('ice',[]).append(J[~yuki]+n0); G.setdefault('snow',[]).append(J[yuki]+n0); top=127
    N2=np.column_stack([np.round(NV*127),np.round(ao*top)]).clip(-127,127).astype(np.int8); print(n,'元',len(I),'三角、足した',len(F),'雪',int(yuki.sum()),'元の陰',np.percentile(N[:,3],[1,25,50,75,99]))
    P2=np.vstack([P,PV]); Nn=np.vstack([N,N2]); Io=[];gg=[];o=0
    for a in G: t=np.concatenate(G[a]).ravel(); Io.append(t); gg.append([a,o,len(t)]); o+=len(t)
    np.savez(os.environ['CHOSO_KIT']+f'/{n}.npz',P=P2.astype('<f4'),N=Nn.astype(np.int8),I=np.concatenate(Io).astype('<u4'),g=json.dumps(gg))
    return a_tari(S,xs,ys,zs)
def a_tari(S,xs,ys,zs):
    """詰まった所の当たり：x を 1.3m ごとに切り、人の高さ（.3〜2.2m）の奥行きと、上の高さ"""
    O=[]; w=1.3; i=xs[0]
    while i<xs[-1]:
        s=(xs>=i)&(xs<i+w); Q=S[s]>0; k=(ys>.3)&(ys<2.2); z=Q[:,k].mean((0,1))>.35; ue=np.where(Q.any((1,2)),ys[len(ys)-1-Q.any(2)[:,::-1].argmax(1)],0)
        if z.any(): a,b=zs[z].min(),zs[z].max()+H; top=float(np.median(ue[ue>0])); O.append((dict(x=round(i+w/2,2),z=round((a+b)/2,2),w=round(w/2,2),l=round((b-a)/2,2),h=round(top-.2,2),b=-3),dict(x=round(i+w/2,2),z=round((a+b)/2,2),a=0,w=round(w/2,2),l=round((b-a)/2,2),y0=round(top,2),y1=round(top,2),t=1)))
        i+=w
    return O
if __name__=='__main__':
    KJ=json.load(open(os.path.abspath(sys.argv[1])+'/assets/world/index.json'))['kit']; x=os.environ['CHOSO_KIT']+'/x.json'; X=json.load(open(x)) if os.path.exists(x) else {}
    for n,sd in(('ice_wall',7),('ice_wall_b',19)): c=tsukuru(n,sd); X[n]={**KJ[n],'col':KJ[n]['col']+[a for a,_ in c],'plat':KJ[n]['plat']+[b for _,b in c]}; print('足した当たり',c)
    json.dump(X,open(x,'w'),ensure_ascii=False)
