"""遠景の合成形：256m タイルごとに建物を1つの粗い形へまとめ、太陽・空・照り返しを頂点の色へ焼く。pack_world.py から呼ぶ。
頂点12B = u16 x,y,z（x,z は タイル原点-128m から 512m 幅、y は高さと同じ式）＋u16 予備＋RGBA8（√(光/3)）。添字 u32"""
import numpy as np, time
from scipy.spatial.transform import Rotation
import bake_gi as B
import re
NAT=re.compile(r'^(mangrove|willow|pine_dead|salt_pillar|basalt|slag|coral_[ab]|ice_spire|mangrove_b|willow_b|pine_dead_[bc]|salt_pillar_[bc]|coral_[ab]_b|ice_spire_b|grave|bones|(rock|boulder|slab|mossrock|greyrock|tree|log|stump|roots|branch)(_?[0-9a-z])?)$')   # world.js の HNAT と同じ
def simplify(P,I,C,N,cell):
    ax=np.abs(N).argmax(1); f=ax*2+(N[np.arange(len(N)),ax]<0); lo=P.min(0); g=((P-lo)/cell).astype(np.int64); key=(((g[:,0]*4096+g[:,1])*4096+g[:,2])*8)+f; u,inv,cnt=np.unique(key,return_inverse=True,return_counts=True); inv=inv.ravel()
    av=lambda a:np.stack([np.bincount(inv,a[:,k],len(u)) for k in range(3)],-1)/cnt[:,None]
    J=inv[I]; ok=(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2]); J=J[ok]; s=np.sort(J,1); _,k=np.unique(s[:,0]*(1<<42)+s[:,1]*(1<<21)+s[:,2],return_index=True); n=av(N); return av(P),J[k],av(C),n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6)
def run(I,tile,mats,h,shade,gi,yb,yr,log=print,limit=5000,rect=None,root=None):
    """2026-12-25 から：升目で丸めず、輪郭を残した粗い形を並べる（hlod_kata.py）。10秒あまりで全部を焼くので、rect は使わない。前の作りは run_mae"""
    import hlod_kata; return hlod_kata.run(I,tile,mats,h,shade,gi,yb,yr,(root or B.ROOT)+'/build/hl',limit=limit,log=log)
def run_mae(I,tile,mats,h,shade,gi,yb,yr,log=print,limit=6000,rect=None,root=None):
    import pickle,os; keep=f'{root}/build/hlod_last.pkl' if root else None; old=pickle.load(open(keep,'rb')) if rect and keep and os.path.exists(keep) else None; new=[]   # rect なら、触れる区画だけを作り直す
    t0=time.time(); G=B.geo(); al={k:B.tex(next((v for q in('uvtex','scan','tex') if (v:=(mats.get(k) or {}).get(q))),k))*np.array((mats.get(k) or {}).get('tint',[1,1,1])) for k in set(mats)|{'masonry','rock','wood','bark','iron'}}; al.update(metal=np.array([.16,.14,.12]),treewood=al['bark']); src={}
    def mesh(m):
        if m in src: return src[m]
        k=m+'@far' if m+'@far' in G else m; P,J,e=G[k]; J=J.astype(np.int64); r=np.linalg.norm(P,axis=1).max(); c=np.broadcast_to(al.get(e['mat'],al['rock']),(len(P),3)).astype(np.float64).copy()
        for mt,o,n in e.get('g',[]): c[np.unique(J[o//3:(o+n)//3])]=al.get(mt,al['rock'])
        P=P.astype(np.float64); fn=np.cross(P[J[:,1]]-P[J[:,0]],P[J[:,2]]-P[J[:,0]]); N=np.zeros_like(P)
        for q in range(3): np.add.at(N,J[:,q],fn)
        N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        if len(J)>900: P,J,c,N=simplify(P,J,c,N,max(.35,r/22))
        src[m]=(P,J,c,N,r); return src[m]
    out=[];off=[]; pos=0; nt=0
    for t in range(400):
        if old is not None:
            x_=(t%20)*256-2560; z_=(t//20)*256-2560
            if x_>rect[2]+130 or x_+256<rect[0]-130 or z_>rect[3]+130 or z_+256<rect[1]-130:
                o_=old[t]; new.append(o_)
                if o_ is None: off.append((pos,0,0))
                else: V,J_=o_; out.append((V,J_)); off.append((pos,len(V),len(J_))); pos+=len(V)*12+len(J_)*4; nt+=len(J_)//3
                continue
        L=[i for i in np.nonzero(tile==t)[0] if not NAT.match(I[i][0]) and I[i][0] in G and I[i][8]==0]; Ps=[];Js=[];Cs=[];Ns=[];n=0
        for i in L:
            m,x,y,z,a,s,rx,rz=I[i][:8]; P,J,c,N,r=mesh(m)
            if r*s<1.5: continue
            R=Rotation.from_euler('YXZ',[a,rx,rz]).as_matrix(); Ps.append(P@R.T*s+[x,y,z]); Ns.append(N@R.T); Js.append(J+n); Cs.append(c); n+=len(P)
        if not n: off.append((pos,0,0)); new.append(None); continue
        P,J,C,N=[np.concatenate(v) for v in(Ps,Js,Cs,Ns)]; cell=.5
        while len(J)>limit: P,J,C,N=simplify(P,J,C,N,cell); cell*=1.35
        # 光を焼く
        ix=np.clip((P[:,0]+2560)/4,0,1279.99); iz=np.clip((P[:,2]+2560)/4,0,1279.99); i=np.round(ix).astype(int); j=np.round(iz).astype(int); gy=h[::2,::2][j,i]; f=np.clip((P[:,1]-gy-1.2)/7.8,0,1)[:,None]; g=gi[0][j,i]*(1-f)+gi[1][j,i]*f; op=np.clip((P[:,1]-gy-12)/34,0,1)[:,None]
        sk=g[:,:4]*(1-op)+np.array([.5,0,.75,0])*op; lum=np.maximum(g[:,5:6],1e-4); d=np.clip(g[:,7:10]/lum,-2,2); E=np.pi*(B.LK*np.maximum(0,sk[:,:1]+.667*(sk[:,1:]*N).sum(1,keepdims=True))+g[:,4:7]*1.2*(1-op*.6)*np.maximum(0,1+.667*(d*N).sum(1,keepdims=True)))
        nl=np.clip(N@B.SUN,0,1)[:,None]; vis=np.clip((P[:,1]-shade[j,i]+1.2)/2.8,0,1)[:,None]; L_=C/np.pi*(E*.8+B.ES*nl*vis); sn=(P[:,2]<-1300)&(N[:,1]>.6); L_[sn]=np.array([.52,.56,.61])/np.pi*(E+B.ES*nl*vis)[sn]
        x0=(t%20)*256-2560-128; z0=(t//20)*256-2560-128; V=np.zeros(len(P),dtype=[('p','<u2',4),('c','u1',4)]); V['p'][:,0]=np.clip((P[:,0]-x0)/512*65535,0,65535); V['p'][:,1]=np.clip((P[:,1]-yb)/yr*65535,0,65535); V['p'][:,2]=np.clip((P[:,2]-z0)/512*65535,0,65535); V['c'][:,:3]=np.clip(np.sqrt(np.clip(L_,0,3)/3)*255,0,255); V['c'][:,3]=255
        # 6cm・6bit に丸める（440m より遠くでしか使わない。配布量が約半分になる）
        V['p'][:,:3]=np.minimum((V['p'][:,:3].astype(np.int64)+4)//8*8,65528); V['c'][:,:3]=np.minimum((V['c'][:,:3].astype(np.int64)+2)//4*4,252)
        # 並べ替えて差を小さくする：三角形を頂点の初出順に、頂点もその順に
        J=J[np.lexsort((J.max(1),J.min(1)))]; _,first=np.unique(J.ravel(),return_index=True); seq=J.ravel()[np.sort(first)]; inv=np.zeros(len(V),np.int64); inv[seq]=np.arange(len(seq)); V=V[seq]; J=inv[J]
        out.append((V,J.ravel())); new.append(out[-1]); off.append((pos,len(V),len(J)*3)); pos+=len(V)*12+len(J)*12; nt+=len(J)
    if keep: pickle.dump(new,open(keep+'.tmp','wb')); os.replace(keep+'.tmp',keep)
    log('遠景の合成形 タイル',sum(o[1]>0 for o in off),'三角形',nt,'%.0fs'%(time.time()-t0)); 
    zz=lambda d,b:(((d<<1)^(d>>31))&((1<<b)-1)); sp=[np.array(off,'<u4').tobytes()]
    for ch in range(3): a=zz(((np.concatenate([np.diff(v['p'][:,ch].astype(np.int32),prepend=0) for v,_ in out])+32768)&65535)-32768,16); sp+=[(a&255).astype(np.uint8).tobytes(),(a>>8).astype(np.uint8).tobytes()]
    for ch in range(3): sp.append((np.concatenate([np.diff(v['c'][:,ch].astype(np.int32),prepend=0) for v,_ in out])&255).astype(np.uint8).tobytes())
    a=zz(np.concatenate([np.diff(j.astype(np.int64),prepend=0) for _,j in out]).astype(np.int64),24); sp+=[((a>>k)&255).astype(np.uint8).tobytes() for k in(0,8,16)]
    return b''.join(sp)
