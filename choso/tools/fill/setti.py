#!/usr/bin/env python3
"""接地の検査：全部の置き物（inst.bin）の、底の輪郭12方向の点と、段と溝まで入れた地面の差を測る。原点の高さでは測らない。
  python tools/fill/setti.py <根> [--json 出力]
・底の点＝部品の底（一番低い所から 0.15〜0.6m、高さの12% まで）にある頂点。12方向のそれぞれで、中心から縁までの三つの輪の一番低い所を取り、その方向で一番地面に近い差を、その方向の浮きとする（どこかで地面に潜っていれば、下は覗けない）。倒して置いた物（傾き35度超）は、置いた後の形で底を選ぶ
・浮き＝底の点 − 地面。その点の 0.25m 以内に、ほかの置き物の面があれば、支えられている（浮きに数えない）
・全体が浮く：一番低い点でも 3cm 超　／　片側が浮く：一番低い点は着くが、ある方向で 8cm 超　／　深く刺さる：高さの7割以上が地面の下
数えない物：潮で出入りする物、飛ぶ物、水に浮く物（引き潮の水面から 0.8m 以内）、高さ 0.12m 未満の薄い物（紙・縄など）は別に数える"""
import sys,os,json,zlib,collections,subprocess,tempfile; import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else ''
FLY=('gull','crow','cloud'); MIZU=('lily_pads','coffin_raft','raft','net_float','boat','hulk','uki','kiba_fune','fune'); NS=12
def load(R):
    W=R+'/game/assets/world/'; I=json.load(open(W+'index.json')); d=zlib.decompress(open(W+'inst.bin','rb').read(),-15); off=np.frombuffer(d,'<u4',401); D=np.dtype([('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')]); r=np.frombuffer(d,D,int(off[-1]),1604); T=np.repeat(np.arange(400),np.diff(off))
    C=np.stack([T%20*256-2560+r['x']/65535*256,r['y']/65535*I['yr']+I['yb'],T//20*256-2560+r['z']/65535*256],-1); K=[k if isinstance(k,str) else k.get('kind',k.get('name')) for k in I['kinds']]
    G={}; B={}
    for fn in('env','kit'):
        for k,e in json.load(open(f'{R}/game/assets/{fn}.json')).items():
            sz=20 if e.get('uv') else 16; m=e.get('f',fn+'.bin')
            if m not in B: B[m]=open(f'{R}/game/assets/{m}','rb').read() if os.path.exists(f'{R}/game/assets/{m}') else b''
            if e['o']+e['v']*sz+e['i']*2<=len(B[m]): G[k]=(np.frombuffer(B[m],'<f4',e['v']*3,e['o']).reshape(-1,3),np.frombuffer(B[m],'<u2',e['i'],e['o']+e['v']*sz).reshape(-1,3))
    return I,r,C,Rotation.from_quat(r['q']/32767.),r['s']/8192,r['k'],K,G
NR=3
def soko(P):      # 底の点の番号 NS×NR（12方向 × 中・外・縁の三つの輪。その升の一番低い頂点。無い所は -1）
    y=P[:,1]; lo=y.min(); h=np.ptp(y); b=np.nonzero(y<=lo+max(.15,min(h*.12,.6)))[0]; Q=P[b]; c=(Q[:,[0,2]].max(0)+Q[:,[0,2]].min(0))/2; v=Q[:,[0,2]]-c; s=((np.arctan2(v[:,0],v[:,1])/(2*np.pi)*NS+.5)%NS).astype(int); d=np.hypot(v[:,0],v[:,1]); rb=max(d.max(),1e-6); t=np.digitize(d/rb,(.4,.65,.85))-1; o=np.full(NS*NR,-1); e=np.lexsort((-Q[:,1],)); ok=t[e]>=0; e=e[ok]; o[s[e]*NR+t[e]]=b[e]
    return o
def height(xz):
    t=tempfile.mkdtemp(); f,g=t+'/p.f32',t+'/o.f32'; xz.astype('<f4').tofile(f); subprocess.run(['node',HERE+'/setti.mjs',f,g],check=True); o=np.fromfile(g,'<f4').reshape(-1,2); os.remove(f); os.remove(g); os.rmdir(t); return o
def hakaru(R,log=print):
    I,r,C,Q,S,kd,K,G=load(R); n=len(r); M=Q.as_matrix(); tilt=np.degrees(np.arccos(np.clip(M[:,1,1],-1,1))); W=np.full((n,NS*NR,3),np.nan); hgt=np.zeros(n); top=np.zeros(n); rad=np.zeros(n); kr=np.array([(I['kit'].get(k) or {}).get('r',1.5) for k in K])
    for k,m in enumerate(K):
        i=np.nonzero(kd==k)[0]
        if m not in G or not len(i): continue
        P=G[m][0]; o=soko(P); a=i[tilt[i]<=35]; ok=o>=0; rad[i]=np.linalg.norm(P,axis=1).max()*S[i]; hgt[i]=np.ptp(P[:,1])*S[i]; top[i]=C[i,1]+P[:,1].max()*S[i]
        if len(a): w=np.einsum('nab,mb->nma',M[a],P[o[ok]])*S[a,None,None]+C[a][:,None]; t=np.full((len(a),NS*NR,3),np.nan); t[:,ok]=w; W[a]=t
        for j in i[tilt[i]>35]: w=P@M[j].T*S[j]; q=soko(w); W[j,q>=0]=w[q[q>=0]]+C[j]; hgt[j]=np.ptp(w[:,1]); top[j]=C[j,1]+w[:,1].max()
    li=np.where(kr[kd]*S<2.6,height(C[:,[0,2]])[:,1],0.); f=~np.isnan(W[...,0]); g=np.full((n,NS*NR),np.nan); q=height(W[f][:,[0,2]]); g[f]=W[f][:,1]-q[:,0]; g+=li[:,None]; gc=height(C[:,[0,2]])[:,0]
    # ほかの置き物に支えられているか（浮いている点だけ）
    rg=np.random.default_rng(1); SM={}
    def sample(k):
        if k not in SM: P,J=G[K[k]]; a,b,c=P[J[:,0]],P[J[:,1]],P[J[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2; m=int(np.clip(ar.sum()/.03,60,6000)); i=rg.choice(len(J),m,p=ar/ar.sum()) if ar.sum()>0 else np.zeros(m,int); u,v=rg.random((2,m)); w=u+v>1; u[w],v[w]=1-u[w],1-v[w]; SM[k]=(a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*v[:,None]).astype(np.float32)
        return SM[k]
    tr=cKDTree(C); muki=lambda g:np.where(f,g,99.).reshape(-1,NS,NR).min(2); mg=muki(g); mg=np.where(mg<90,mg,-9).max(1); far=np.nonzero(rad>14)[0]; cache={}
    def tree(j):
        if j not in cache:
            if len(cache)>5000: cache.clear()
            p=sample(kd[j])@M[j].T*S[j]+C[j]; p[:,1]+=li[j]; cache[j]=cKDTree(p)
        return cache[j]
    flt=np.array([k.startswith(FLY) for k in K])[kd]|((r['f']&12)>0)
    for j in np.nonzero((mg>.08)&~flt)[0]:
        b=np.nonzero(f[j]&(g[j]>.03))[0]; p=W[j,b].copy(); p[:,1]+=li[j]; ne=[i for i in tr.query_ball_point(C[j],rad[j]+14) if i!=j and rad[i]<=14 and np.linalg.norm(C[i]-C[j])<rad[i]+rad[j]+.3]+[i for i in far if i!=j and np.linalg.norm(C[i]-C[j])<rad[i]+rad[j]+.3]; un=np.ones(len(b),bool)
        for i in sorted(ne,key=lambda i:np.linalg.norm(C[i]-C[j])-rad[i]):
            if K[kd[i]] not in G or not un.any(): continue
            un[un]=tree(i).query(p[un],distance_upper_bound=.25)[0]>=.25
        g[j,b[~un]]=0.
    v_=muki(g); lo=v_.min(1); hi=np.where(v_<90,v_,-9).max(1); mz=np.array([k.startswith(MIZU) for k in K])[kd]&(C[:,1]<I['tide']['low']+.8); has=f.any(1)&~flt&~mz
    st=I['sites']; SX=cKDTree(np.array([(s['x'],s['z']) for s in st])); sd=SX.query(C[:,[0,2]])[1]
    return dict(I=I,C=C,K=K,kd=kd,S=S,M=M,W=W,g=g,f=f,lo=lo,hi=hi,has=has,hgt=hgt,rad=rad,li=li,top=top,gc=gc,usu=hgt<.12,site=np.array([s['id'] for s in st])[sd],tilt=tilt,flag=r['f'],n=n)
def hyou(d,log=print):
    h=d['has']&~d['usu']; al=h&(d['lo']>.03); ka=h&~al&(d['hi']>.08); fu=h&((d['top']+d['li']-d['gc'])<d['hgt']*.3)&(d['tilt']<35); log('置き物',d['n'],'測った',int(h.sum()),'｜全体が浮く',int(al.sum()),'片側が浮く（8cm超）',int(ka.sum()),'合わせて %.1f%%'%((al|ka).sum()/h.sum()*100),'うち15cm超',int((h&(d['hi']>.15)).sum()),'30cm超',int((h&(d['hi']>.3)).sum()),'｜深く刺さる',int(fu.sum()),'｜薄い物で8cm超',int((d['has']&d['usu']&(d['hi']>.08)).sum()))
    c=collections.Counter(); a=collections.Counter(d['K'][k] for k in d['kd'][h]); w=collections.Counter()
    for j in np.nonzero(al|ka)[0]: c[d['K'][d['kd'][j]]]+=1; w[d['K'][d['kd'][j]]]+=float(d['hi'][j])*min(d['rad'][j],4)
    log('多い種類（数／その部品の全部、平均の浮き）'); [log('  %-22s %4d／%4d  %.2fm'%(k,c[k],a[k],np.mean([d['hi'][j] for j in np.nonzero(al|ka)[0] if d['K'][d['kd'][j]]==k]))) for k,_ in w.most_common(40)]
    return al,ka,fu
if __name__=='__main__':
    d=hakaru(R); al,ka,fu=hyou(d)
    if '--json' in sys.argv: json.dump([dict(m=d['K'][d['kd'][j]],x=round(float(d['C'][j,0]),2),z=round(float(d['C'][j,2]),2),lo=round(float(d['lo'][j]),2),hi=round(float(d['hi'][j]),2),s=round(float(d['S'][j]),2),r=round(float(d['rad'][j]),1),site=d['site'][j],how='全体' if al[j] else '片側') for j in np.nonzero(al|ka)[0]],open(sys.argv[sys.argv.index('--json')+1],'w'),ensure_ascii=False)
