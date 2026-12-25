"""大石段の竪穴を埋める石三つを、設計・部品・索引・置き物へ。 python okuU.py <choso の写し>   二度回しても同じ"""
import sys,os,json,zlib,math,numpy as np
H=os.path.dirname(os.path.abspath(__file__));T=os.path.abspath(sys.argv[1]);assert '/tomo/' in T+'/';sys.path.insert(0,T+'/tools/fill');import sashikae as SK
OKI=dict(v_ume_oyabashira=(-1143.,39.,1963.),v_ume_fuchi=(-1140.,38.,1963.5),v_ume_san=(-1139.7,59.1,1946.8));KF='kit/mura_ume.bin';SID='shima_mura'
def wr(p,s): open(p+'.t','wb' if isinstance(s,bytes) else 'w',**({} if isinstance(s,bytes) else dict(encoding='utf-8'))).write(s);os.replace(p+'.t',p)
r3=lambda v:round(float(v),3);MJ=json.load(open(H+'/kitc/meta.json'));W=T+'/game/assets/world/';ik=T+'/game/assets/kit.json';IX=json.load(open(W+'index.json'));kr=open(ik,encoding='utf-8').read();K=json.loads(kr);kn=IX['kinds'];b=b'';A=[];s=[x for x in IX['sites'] if x['id']==SID][0]
for i,n in enumerate(OKI):
    z=np.load(f'{H}/kitc/{n}.npz');P=z['P'];g=json.loads(str(z['g']));q=P.tobytes()+z['N'].tobytes()+(z['U'].astype('<u2').tobytes() if 'U' in z.files else b'')+z['I'].astype('<u2').tobytes();q+=b'\0'*(-len(q)%4);p=MJ['part'][n]
    K[n]=dict(f=KF,mat=g[0][0],v=len(P),i=len(z['I']),o=len(b),r=round(float(np.linalg.norm(P,axis=1).max()),2),g=g,**({'uv':1} if 'U' in z.files else {}));b+=q;bb=P.max(0)-P.min(0);IX['kit'][n]=dict(col=p['col'],plat=p['plat'],size=[round(float(v),1) for v in bb],r=K[n]['r'],cl=.29);n in kn or kn.append(n);x,y,zz=OKI[n];A.append((n,x,y,zz,0.,1.,0.,0.,0,(i*37+11)%251))
wr(T+'/game/assets/'+KF,b);d=zlib.decompress(open(W+'inst.bin','rb').read(),-15);off=np.frombuffer(d,'<u4',401);r=np.frombuffer(d,SK.D,int(off[-1]),1604).copy();U=np.repeat(np.arange(400),np.diff(off));m=~np.isin(r['k'],[kn.index(n) for n in OKI]);ra,ta=SK.rec(A,{k:n for n,k in enumerate(kn)});R=np.concatenate([r[m],ra]);V=np.concatenate([U[m],ta]);cx=np.clip(R['x']/65535*256//32,0,7).astype(int);cz=np.clip(R['z']/65535*256//32,0,7).astype(int);o=np.lexsort((R['k'],cz*8+cx,V));R,V=R[o],V[o];n=np.searchsorted(V,np.arange(401)).astype('<u4');c=zlib.compressobj(9,8,-15);wr(W+'inst.bin',c.compress(n.tobytes()+R.tobytes())+c.flush())
wr(W+'index.json',json.dumps(IX,ensure_ascii=False,separators=(',',':')));wr(ik,json.dumps(K,ensure_ascii=False,**({} if ', "' in kr[:200] else dict(separators=(',',':')))))
dump=lambda raw,o:json.dumps(o,ensure_ascii=False,**(dict(indent=1) if raw[:4].count('\n') else dict(separators=(',',':'))))
p=T+'/design/regions/shima.json';raw=open(p,encoding='utf-8').read();g=json.loads(raw);q=[x for x in g['sites'] if x['id']==SID][0];q['build']=[e for e in q['build'] if e['m'] not in OKI]+[dict(m=n,x=r3(x-q['x']),z=r3(z-q['z']),y=r3(y-s['y']),a=0.0) for n,(x,y,z) in OKI.items()];wr(p,dump(raw,g))
p=T+'/design/kit.json';raw=open(p,encoding='utf-8').read();g=json.loads(raw)
for n in OKI: g['modules'][n]=dict(size=IX['kit'][n]['size'],desc=MJ['part'][n]['desc'],col=MJ['part'][n]['col'],plat=MJ['part'][n]['plat'])
wr(p,dump(raw,g));print('置いた',len(A),'置き物',len(r),'→',len(R))
