#!/usr/bin/env python3
"""作った部品（CHOSO_KIT の npz）を、遊びの中の形（world/k の詰め方。粗い三段つき）へ詰めて shisan/assets/arsenal/ba/ へ置く。
yaku.py <project_soul の写し> 名前…　→ ba/<名前>.bin と ba.json。組み立ての時に awase.mjs が本体の一覧へ混ぜる"""
import sys,os,json,zlib,re,shutil,subprocess,tempfile,numpy as np
from scipy.spatial import ConvexHull
from scipy.ndimage import label
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/../..'; S=os.path.abspath(sys.argv[1]); KIT=os.environ['CHOSO_KIT']; O=D+'/shisan/assets/arsenal/ba'; os.makedirs(O,exist_ok=True)
src=open(D+'/../tools/pack_kit.py').read(); exec('\n'.join(re.findall(r'^(?:zz=.*|def planes.*|def wrap16.*)$',src,re.M))); exec(src[src.index('def feet('):src.index('for n,e in K.items()')])
AL={'cloth':'burlap','shell':'salt','blackcut':'slate_one','blacksand':'peat','ash':'salt'}; J=O+'/ba.json'; B=json.load(open(J)) if os.path.exists(J) else {}; T=tempfile.mkdtemp(); os.makedirs(T+'/assets/world/k'); kj={}
for n in sys.argv[2:]:
    z=np.load(f'{KIT}/{n}.npz'); P=z['P'].astype(np.float32); N=z['N']; I=z['I'].astype(np.int64); U=np.round(z['U'].astype(float)*(1/8 if 'T' in z else 1)).astype(np.int64) if 'U' in z else None; g=[]
    for a,b,c in json.loads(str(z['g'])):
        a=AL.get(a,a)
        if g and g[-1][0]==a: g[-1][2]+=c
        else: g.append([a,b,c])
    L=[]
    for _,a,c in g: t=I[a:a+c].reshape(-1,3); r=t.argmin(1)[:,None]; t=np.take_along_axis(t,(np.arange(3)[None]+r)%3,1); L.append(t[np.lexsort((t[:,1],t[:,0]))].ravel())
    I=np.concatenate(L); _,first=np.unique(I,return_index=True); seq=I[np.sort(first)]; inv=np.zeros(len(P),np.int64); inv[seq]=np.arange(len(seq)); I=inv[I]; P,N=P[seq],N[seq]; U=U[seq] if U is not None else None; m=len(seq); assert m<65536
    lo=P.min(0); sc=float((P.max(0)-lo).max()); q=np.round((P-lo)/sc*65535).astype(np.int64); Z=b''.join(wrap16(q[:,k]) for k in range(3))+b''.join((np.diff(N[:,k].astype(np.int16),prepend=0)&255).astype(np.uint8).tobytes() for k in range(4))+(b''.join(wrap16(U[:,k]) for k in range(2)) if U is not None else b'')+wrap16(I)
    o=zlib.compressobj(9,zlib.DEFLATED,-15); open(f'{T}/assets/world/k/{n}.bin','wb').write(o.compress(Z)+o.flush()); r=round(float(np.linalg.norm(P,axis=1).max()),2)
    kj[n]=dict(s=[m,len(I),r,'arsenal/ba.nai',0],v=m,i=len(I),lo=[round(float(x),5) for x in lo],sc=round(sc,6),g=[[a,int(c)] for a,_,c in g],b=feet(P.astype(float),I),**({'uv':1} if U is not None else {}))
    B[n]=dict(e=dict(f='arsenal/ba.nai',mat=g[0][0],v=m,i=len(I),o=0,r=r,g=[[a,int(b),int(c)] for a,b,c in g],**({'uv':1} if U is not None else {})))
# 新しい名も大きさを知らせる。無いと大きい部品と見なされ、近くでも粗くなる。大きい布（庇・天幕・物干し）も、段の減らし方だけは小物と同じ細かさ（段2で誤差4cm）にする
json.dump(kj,open(T+'/assets/world/k.json','w')); ix=json.load(open(S+'/assets/world/index.json')); XK_=json.load(open(KIT+'/x.json')) if os.path.exists(KIT+'/x.json') else {}; ix['kit'].update({n:XK_[n] for n in sys.argv[2:] if n in XK_}); [ix['kit'][n].__setitem__('r',min(ix['kit'][n].get('r',2.5),2.5)) for n in sys.argv[2:] if n in ix['kit']]; json.dump(ix,open(T+'/assets/world/index.json','w')); open(T+'/assets/env.json','w').write('{}'); open(T+'/assets/env.bin','w').close(); os.symlink(os.path.abspath(D+'/vendor'),T+'/vendor')
# 布の厚みは7mm。段1の決まり（1.2cm）のままだと表と裏が潰れて角張るので、ここで作る部品だけ段1を4mm・段2を2cmで減らす（段を替える距離は本体の決まりのまま）
shutil.copytree(D+'/js',T+'/js'); w_=open(T+'/js/geo-worker.js').read(); a_='[Math.min(.012, R * .008), Math.min(.04, R * .024)'; assert w_.count(a_)==1; open(T+'/js/geo-worker.js','w').write(w_.replace(a_,'[Math.min(.004, R * .004), Math.min(.02, R * .012)'))
r=subprocess.run(['node',D+'/../tools/pack_lod.mjs',T,T,T+'/js'],capture_output=True,text=True); print(r.stdout.strip().split('\n')[-1],r.stderr[-900:]); kj=json.load(open(T+'/assets/world/k.json'))
X=json.load(open(KIT+'/x.json')) if os.path.exists(KIT+'/x.json') else {}
for n in kj:
    if n in X: B[n]['x']=X[n]   # 本体に無い、新しい名
    assert 'l' in kj[n]; B[n]['k']=kj[n]; shutil.copy(f'{T}/assets/world/k/{n}.bin',O)
json.dump(dict(sorted(B.items())),open(J,'w'),ensure_ascii=False,separators=(',',':')); shutil.rmtree(T); print('ba',len(B),'個',sum(os.path.getsize(f'{O}/{f}') for f in os.listdir(O))//1000,'KB')
