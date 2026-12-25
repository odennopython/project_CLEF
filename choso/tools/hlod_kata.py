"""遠景の合成形（bake_hlod.run の代わり）：升目で丸めず、部品ごとに輪郭を残した粗い段（toku_kata.mjs）を選んで並べる。区画の三角の上限の中で、大きい物から細かい段を配り、足りない所は小さい物から落とす。
光の焼き・並べ方・出す形は bake_hlod.py と同じ。bake_hlod.run（pack_world.py）と hlod_yaki.py から呼ぶ"""
import os,json,subprocess,time,numpy as np
import bake_gi as B, bake_hlod as H
from scipy.spatial.transform import Rotation
def kata(G,use,D):
    os.makedirs(D,exist_ok=True);J={};o=0
    with open(D+'/geo.bin','wb') as f:
        for k in sorted(use):
            P,I,e=G[k];P=np.asarray(P,'<f4');I=np.asarray(I,np.int64)
            q=np.round(P*200).astype(np.int64);_,first,inv=np.unique(q[:,0]*(1<<42)+q[:,1]*(1<<21)+q[:,2],return_index=True,return_inverse=True);I=first[inv.ravel()][I];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2])].astype('<u4');b=P.tobytes()+I.tobytes();f.write(b);J[k]=dict(o=o,v=len(P),i=I.size);o+=len(b)
    json.dump(J,open(D+'/geo.json','w'));os.path.exists(D+'/lev.json') and os.remove(D+'/lev.json')
    for _ in range(60):
        r=subprocess.run(['node',os.path.dirname(os.path.abspath(__file__))+'/toku_kata.mjs',D],capture_output=True,text=True)
        if r.returncode==0: break
        if r.returncode!=3: raise SystemExit(r.stderr[-800:])
    os.remove(D+'/geo.bin');L=json.load(open(D+'/lev.json'))
    for v in L.values():                       # いちばん粗い段で脚や柱が抜け、屋根だけが浮く物（葦の小屋など）は、一つ上の段で代える
        if v[3][2]<.66 and len(v[1])<=300: v[2]=v[1];v[3][2]=v[3][1]
    return {k:([np.array(a,np.int64).reshape(-1,3) for a in v[:3]],v[3]) if not k.endswith('_toku') else ([np.asarray(G[k][1],np.int64)]*3,[1,1,1]) for k,v in L.items()}
MEIJI={345:15000,209:13500,334:7000,312:6000}         # 目印の建つ区画の上限：大聖堂・音の都の鐘の塔・七隻・塩税の砦
LAM=float(os.environ.get('HL_LAM','.05'));RMIN=float(os.environ.get('HL_RMIN','2.0'))
KZ=int(os.environ.get('HL_KZ','16'))                    # 位置の丸め（16＝横12cm・縦16cm。440m で画の4分の1点）
KDM=float(os.environ.get('HL_KDM','4'))                  # これより小さい物は、角を分けない（点を増やさない）
def kado(J,fn,maru):
    """点ごとに、面の向きを近い物どうしへまとめる（64度まで）。返り値：元の点の番号・新しい三角・向き"""
    if maru: u,iv=np.unique(J.ravel(),return_inverse=True);N=np.zeros((len(u),3));iv=iv.reshape(-1,3);[np.add.at(N,iv[:,k],fn) for k in range(3)];return u,iv,N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    G={};U=[];NN=[];T=np.empty_like(J)
    for t in range(len(J)):
        n=fn[t]
        for k in range(3):
            v=int(J[t,k]);L=G.setdefault(v,[]);b=-1;bd=.44
            for g in L:
                q=NN[g];d=(q@n)/(np.sqrt(q@q)+1e-9)
                if d>bd: bd=d;b=g
            if b<0: b=len(U);U.append(v);NN.append(n.copy());L.append(b)
            else: NN[b]=NN[b]+n
            T[t,k]=b
    N=np.array(NN);return np.array(U),T,N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def _ita(F,S,z=.72):
    """板の形：正面の三角 F（点の並び）を前後に置き、縁 S を帯でつなぐ"""
    p=sorted({q for t in F for q in t}|{q for a in S for q in a});ix={q:i for i,q in enumerate(p)};n=len(p);P=np.array([(x,y,z) for x,y in p]+[(x,y,-z) for x,y in p],float);J=[]
    for t in F:
        a,b,c=t;w=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);a,b,c=(ix[a],ix[b],ix[c]) if w>0 else (ix[a],ix[c],ix[b]);J+=[(a,b,c),(a+n,c+n,b+n)]
    for a,b in S: a,b=ix[a],ix[b];J+=[(a,a+n,b),(b,a+n,b+n)]      # S は、外を右に見て回る
    return P,np.array(J,np.int64)
def _te():
    """手で起こした粗い形：いちばん多い二つの壁。まとめて減らすと、尖った窓が三角の裂け目になるので"""
    a,b,c,d=(-3.4,-.6),(3.4,-.6),(3.4,10.),(-3.4,10.25);h=[(-1.05,2.9),(1.05,2.9),(1.05,6.7),(0.,8.9),(-1.05,6.7)];W=_ita([(a,b,h[1]),(a,h[1],h[0]),(b,c,h[1]),(h[1],c,h[2]),(c,h[3],h[2]),(c,d,h[3]),(d,h[4],h[3]),(d,a,h[4]),(a,h[0],h[4])],[(b,c),(c,d),(d,a)]+[(h[(i+1)%5],h[i]) for i in range(5)])
    l=[(-3.4,2.3),(-.9,2.3),(-.9,5.6),(-1.9,6.5),(-3.2,6.1)];r=[(1.3,2.3),(3.4,2.3),(3.4,3.4),(1.3,4.4)];V=_ita([(a,b,r[1]),(a,r[1],l[0]),(l[0],l[1],l[2]),(l[0],l[2],l[3]),(l[0],l[3],l[4]),(r[0],r[1],r[2]),(r[0],r[2],r[3])],[(b,r[1]),(r[1],r[2]),(r[2],r[3]),(r[3],r[0]),(r[0],l[1]),(l[1],l[2]),(l[2],l[3]),(l[3],l[4]),(l[4],l[0]),(l[0],a)])
    return dict(wall=(W,.95),wallb=(V,.96))
TE=_te();HITOTSU=('belfry','tower')      # いつも一番細かい段：音の都の鐘の塔（粗いと、尖りを支える細い柱が抜けて宙に浮く）・大聖堂などの塔
def ugoku(G):
    """仕掛けが持つ動く目印（大天秤の腕と皿・風車）を、止まった形で足す。440m より遠くでは、仕掛けの方が隠れる（mech.js の tooi）"""
    p=B.ROOT+'/game/assets/world/index.json';A=[]
    if not os.path.exists(p): return A
    for s in json.load(open(p))['sites']:
        for d in s.get('mech') or []:
            if d.get('type') not in('ootenbin','mawaru'): continue
            x,y,z,a=s['x']+d['x'],s['y']+d['y'],s['z']+d['z'],d.get('a',0);n=lambda k:k+'_toku' if k+'_toku' in G else k
            if d['type']=='mawaru': A.append((n(d['buhin']),x,y,z,a,1.,0,0,0));continue
            th=-np.radians(d.get('hira',5));U=d.get('ude',14.5);A.append((n(d['hari']),x,y,z,a,1.,0,th,0))
            for k,q in zip(d['sara'],(-1,1)): lx=q*U*np.cos(th);A.append((n(k),x+lx*np.cos(a),y+q*U*np.sin(th),z-lx*np.sin(a),a,1.,0,0,0))
    return [q for q in A if q[0] in G]
def run(I,tile,mats,h,shade,gi,yb,yr,D,limit=5000,meiji=MEIJI,log=print):
    t0=time.time();G=B.geo();UG=ugoku(G);I=list(I)+UG;tile=np.r_[np.asarray(tile),[int((q[3]+2560)//256)*20+int((q[1]+2560)//256) for q in UG]].astype(int);UG and log('止まった形',[(q[0],*[round(float(v),1) for v in q[1:4]]) for q in UG]);al={k:B.tex(next((v for q in('uvtex','scan','tex') if (v:=(mats.get(k) or {}).get(q))),k))*np.array((mats.get(k) or {}).get('tint',[1,1,1])) for k in set(mats)|{'masonry','rock','wood','bark','iron'}};al.update(metal=np.array([.16,.14,.12]),treewood=al['bark'])
    ok=[i for i in range(len(I)) if not H.NAT.match(I[i][0]) and I[i][0] in G and I[i][8]==0];far=lambda m:m;use={far(I[i][0]) for i in ok};LV=kata(G,use,D);[LV.__setitem__(k,([LV[k][0][0],q[1],q[1]],[max(LV[k][1][0],c+.01),c,c])) for k,(q,c) in TE.items() if k in LV];[LV.__setitem__(k,([LV[k][0][0]]*3,[LV[k][1][0]]*3)) for k in HITOTSU if k in LV];log('形',len(use),'%.0fs'%(time.time()-t0));SR={}
    def src(m,l):
        if (m,l) in SR: return SR[m,l]
        P0,J0,e=G[far(m)];J=LV[far(m)][0][l];P0=np.asarray(P0,np.float64);c0=np.broadcast_to(al.get(e['mat'],al['rock']),(len(P0),3)).astype(np.float64).copy();J0=np.asarray(J0,np.int64)
        for mt,o,n in e.get('g',[]): c0[np.unique(J0[o//3:(o+n)//3])]=al.get(mt,al['rock'])
        q=np.round(P0*200).astype(np.int64);_,inv=np.unique(q[:,0]*(1<<42)+q[:,1]*(1<<21)+q[:,2],return_inverse=True);inv=inv.ravel();nn=inv.max()+1;w=np.bincount(inv,minlength=nn);c0=np.stack([np.bincount(inv,c0[:,k],nn)/w for k in range(3)],1)[inv]          # 同じ場所の点は、材の色を平らす
        
        if far(m) in TE and l: c0=np.broadcast_to(c0[J0].mean((0,1)),(len(TE[far(m)][0][0]),3));P0=TE[far(m)][0][0]
        fn=np.cross(P0[J[:,1]]-P0[J[:,0]],P0[J[:,2]]-P0[J[:,0]]);fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9);u,iv,N=kado(J,fn,RR[m]<KDM);N=N
        SR[m,l]=(P0[u],iv,c0[u],N);return SR[m,l]
    RR={m:float(np.linalg.norm(G[far(m)][0],axis=1).max()) for m in {I[i][0] for i in ok}};by={};[by.setdefault(int(tile[i]),[]).append(i) for i in ok]
    out=[];off=[];pos=0;nt=0;rep={}
    for t in range(400):
        L=[i for i in by.get(t,[]) if RR[I[i][0]]*I[i][5]>=RMIN]
        if not L: off.append((pos,0,0));continue
        lim=meiji.get(t,limit);sz=np.array([RR[I[i][0]]*I[i][5] for i in L]);cnt=np.array([[0]+[len(LV[far(I[i][0])][0][l]) for l in(2,1,0)] for i in L],float);W=sz[:,None]**2*np.array([[0]+[LV[far(I[i][0])][1][l] for l in(2,1,0)] for i in L],float);W[sz>=4,0]=-1e12;lo,hi=LAM,1e6   # 半径4m以上は、上限の厳しい区画でも必ず粗い形で残す（村の屋根が消えて、壁だけの家に見えた）
        pick=lambda lam:(W-lam*cnt).argmax(1)
        if cnt[np.arange(len(L)),pick(LAM)].sum()<=lim: g=pick(LAM)      # 上限の内でも、得の小さい細かさには使わない
        else:
            for _ in range(50):
                mid=(lo*hi)**.5 if lo>0 else hi/1e3 if hi>1e-6 else hi/2;s=cnt[np.arange(len(L)),pick(mid)].sum()
                if s>lim: lo=mid
                else: hi=mid
                if lo>0 and hi/lo<1.01: break
            g=pick(hi)
        rep[t]=(len(L),int((g==0).sum()),float(sz[g==0].max()) if (g==0).any() else 0.,int(cnt[np.arange(len(L)),g].sum()));Ps=[];Js=[];Cs=[];Ns=[];n=0
        for i,l in zip(L,g):
            if l==0: continue
            m,x,y,z,a,s,rx,rz=I[i][:8];P,J,c,N=src(m,3-l);R=Rotation.from_euler('YXZ',[a,rx,rz]).as_matrix();Ps.append(P@R.T*s+[x,y,z]);Ns.append(N@R.T);Js.append(J+n);Cs.append(c);n+=len(P)
        if not n: off.append((pos,0,0));continue
        P,J,C,N=[np.concatenate(v) for v in(Ps,Js,Cs,Ns)]
        ix=np.clip((P[:,0]+2560)/4,0,1279.99);iz=np.clip((P[:,2]+2560)/4,0,1279.99);i=np.round(ix).astype(int);j=np.round(iz).astype(int);gy=h[::2,::2][j,i];f=np.clip((P[:,1]-gy-1.2)/7.8,0,1)[:,None];gg=gi[0][j,i]*(1-f)+gi[1][j,i]*f;op=np.clip((P[:,1]-gy-12)/34,0,1)[:,None]
        sk=gg[:,:4]*(1-op)+np.array([.5,0,.75,0])*op;lum=np.maximum(gg[:,5:6],1e-4);d=np.clip(gg[:,7:10]/lum,-2,2);E=np.pi*(B.LK*np.maximum(0,sk[:,:1]+.667*(sk[:,1:]*N).sum(1,keepdims=True))+gg[:,4:7]*1.2*(1-op*.6)*np.maximum(0,1+.667*(d*N).sum(1,keepdims=True)))
        nl=np.clip(N@B.SUN,0,1)[:,None];vis=np.clip((P[:,1]-shade[j,i]+1.2)/2.8,0,1)[:,None];L_=C/np.pi*(E*.8+B.ES*nl*vis);sn=(P[:,2]<-1300)&(N[:,1]>.6);L_[sn]=np.array([.52,.56,.61])/np.pi*(E+B.ES*nl*vis)[sn]
        x0=(t%20)*256-2560-128;z0=(t//20)*256-2560-128;V=np.zeros(len(P),dtype=[('p','<u2',4),('c','u1',4)]);V['p'][:,0]=np.clip((P[:,0]-x0)/512*65535,0,65535);V['p'][:,1]=np.clip((P[:,1]-yb)/yr*65535,0,65535);V['p'][:,2]=np.clip((P[:,2]-z0)/512*65535,0,65535);V['c'][:,:3]=np.clip(np.sqrt(np.clip(L_,0,3)/3)*255,0,255);V['c'][:,3]=255
        kz=KZ;V['p'][:,:3]=np.minimum((V['p'][:,:3].astype(np.int64)+kz//2)//kz*kz,65536-kz);V['c'][:,:3]=np.minimum((V['c'][:,:3].astype(np.int64)+2)//4*4,252)
        _,fi,iv=np.unique(V,return_index=True,return_inverse=True);V=V[fi];J=iv.ravel()[J];J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])]
        J=J[np.lexsort((J.max(1),J.min(1)))];_,first=np.unique(J.ravel(),return_index=True);seq=J.ravel()[np.sort(first)];inv=np.zeros(len(V),np.int64);inv[seq]=np.arange(len(seq));V=V[seq];J=inv[J];out.append((V,J.ravel()));off.append((pos,len(V),len(J)*3));pos+=len(V)*12+len(J)*12;nt+=len(J)
    log('遠景の合成形 タイル',sum(o[1]>0 for o in off),'三角形',nt,'点',sum(o[1] for o in off),'落とした物',sum(v[1] for v in rep.values()),'/',sum(v[0] for v in rep.values()),'落とした中で一番大きい半径',round(max(v[2] for v in rep.values()),1),'%.0fs'%(time.time()-t0))
    zz=lambda d,b:(((d<<1)^(d>>31))&((1<<b)-1));sp=[np.array(off,'<u4').tobytes()]
    for ch in range(3): a=zz(((np.concatenate([np.diff(v['p'][:,ch].astype(np.int32),prepend=0) for v,_ in out])+32768)&65535)-32768,16);sp+=[(a&255).astype(np.uint8).tobytes(),(a>>8).astype(np.uint8).tobytes()]
    for ch in range(3): sp.append((np.concatenate([np.diff(v['c'][:,ch].astype(np.int32),prepend=0) for v,_ in out])&255).astype(np.uint8).tobytes())
    a=zz(np.concatenate([np.diff(j.astype(np.int64),prepend=0) for _,j in out]).astype(np.int64),24);sp+=[((a>>k)&255).astype(np.uint8).tobytes() for k in(0,8,16)];return b''.join(sp)
