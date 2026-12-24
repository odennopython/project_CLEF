#!/usr/bin/env python3
"""場面の置き物だけを差し替える焼き。pack_world.py で全部を回すと、場面が一つ変わっただけで自然の散らし（岩・崖の4割弱）が全部置き直り、遠景・登り道・敵の足もとと食い違う。
これは、焼いてある inst.bin から「前の設計の場面の物」を抜き、「新しい設計の場面の物」を入れる。散らし・手で直した物は、1個も動かさない。
  1. python tools/fill/sashikae.py nb <根> <出す.pkl> [--mae]  （--mae は前の設計。品の番号の重なりを調べない）     その根の design から、場面の物だけを、本番と同じ式で並べる（pack_world.py の拠点の所までを、そのまま読んで回す）
  2. python tools/fill/sashikae.py awaseru <今の inst.bin> <今の index.json> <前.pkl> <新.pkl> <出す inst.bin>
  3. python tools/fill/sashikae.py sakuin <今の index.json> <新.pkl> <出す index.json> → yase.py      拠点・灯・鐘・門だけを新しくする
この後に neseru.py → yoseru.py（接地）→ eco.py。先に接地を直した inst.bin へ足す時は、2 に --nokosu を付ける（付けないと、接地の直しが設計の高さへ戻る）。地面の形・整地は作り直さない"""
import sys,os,json,zlib,pickle,collections; import numpy as np
D=np.dtype([('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')]); H0=2560; YB,YR=-64.,640.
def nb(root,out):
    import subprocess; '--mae' in sys.argv or subprocess.run([sys.executable,os.path.dirname(os.path.abspath(__file__))+'/teire.py','kaburi',os.path.abspath(root)+'/design/regions'],check=True)      # 品の番号の重なりがあれば、ここで止まる
    p=os.path.abspath(root)+'/tools/pack_world.py'; s=open(p).read(); i=s.index('nb=len(I);'); s=s[:s.index('\n',i)]+"\nimport pickle; pickle.dump(dict(I=I[:nb],sites=sites,lights=lights,bells=bells,gates=gates),open(NB_OUT,'wb')); sys.exit(0)\n"; import tempfile; t=tempfile.mkdtemp(); sys.argv=[p,'--out',t]; sys.path.insert(0,os.path.dirname(p)); exec(compile(s,p,'exec'),{'__file__':p,'__name__':'__main__','NB_OUT':os.path.abspath(out)})
def rec(I,ki):      # pack_world.py と同じ丸め
    from scipy.spatial.transform import Rotation
    A=np.array([v[1:10] for v in I],np.float64); tx=np.clip((A[:,0]+H0)//256,0,19).astype(int); tz=np.clip((A[:,2]+H0)//256,0,19).astype(int); r=np.zeros(len(I),D); r['x']=np.clip(np.round((A[:,0]+H0-tx*256)/256*65535),0,65535); r['z']=np.clip(np.round((A[:,2]+H0-tz*256)/256*65535),0,65535); r['y']=np.clip(np.round((A[:,1]-YB)/YR*65535),0,65535); r['s']=np.clip(np.round(A[:,4]*8192),1,65535); r['q']=np.round(Rotation.from_euler('YXZ',A[:,[3,5,6]]).as_quat()*32767); r['k']=[ki[v[0]] for v in I]; r['f']=A[:,7]; r['t']=A[:,8]; return r,tz*20+tx
def awaseru(inst,index,a,b,out):
    I=json.load(open(index)); K=[k if isinstance(k,str) else k.get('kind',k.get('name')) for k in I['kinds']]; ki={k:n for n,k in enumerate(K)}; d=zlib.decompress(open(inst,'rb').read(),-15); off=np.frombuffer(d,'<u4',401); r=np.frombuffer(d,D,int(off[-1]),1604).copy(); T=np.repeat(np.arange(400),np.diff(off)); A,B=[(lambda q:q['I'] if isinstance(q,dict) else q)(pickle.load(open(f,'rb'))) for f in(a,b)]; bad={v[0] for v in B}-set(ki); assert not bad,('索引に無い部品',bad)
    ra,ta=rec(A,ki); rb,tb=rec(B,ki); key=lambda r,t:[(int(q['k']),int(u),int(q['x']),int(q['z']),int(q['y']),int(q['s']),*map(int,q['q']),int(q['f'])) for q,u in zip(r,t)]; ka,kb=key(ra,ta),key(rb,tb); ca,cb=collections.Counter(ka),collections.Counter(kb); ng=list((ca-cb).elements()); pl=cb-ca
    kr=key(r,T); at=collections.defaultdict(list); [at[k].append(i) for i,k in enumerate(kr)]; kill=[]; miss=[]
    for k in ng:
        if at[k]: kill.append(at[k].pop())
        else:      # 高さや向きを、焼いた後に直してある物：同じ部品が 0.3m 以内にあれば、それ
            j=[i for i in np.nonzero((T==k[1])&(r['k']==k[0]))[0] if np.hypot(int(r['x'][i])-k[2],int(r['z'][i])-k[3])*256/65535<.3]; (kill.append(j[0]) if j else miss.append((K[k[0]],k[1]%20*256-2560+k[2]/65535*256,k[1]//20*256-2560+k[3]/65535*256)))
    nao=[]
    for k,n in ({} if '--nokosu' in sys.argv else (ca&cb)-collections.Counter(kr)).items():      # 両方の設計に在って、焼いた物と高さ・向きだけ違う（焼いた後に設計が直った）物は、設計の方へ合わせる
        j=[i for i in np.nonzero((T==k[1])&(r['k']==k[0]))[0] if i not in kill and np.hypot(int(r['x'][i])-k[2],int(r['z'][i])-k[3])*256/65535<.3]
        if j: kill.append(j[0]); pl[k]+=1; nao.append(K[k[0]])
    keep=np.ones(len(r),bool); keep[kill]=0; add=[]; need=collections.Counter(pl)
    for i,k in enumerate(kb):
        if need[k]>0: need[k]-=1; add.append(i)
    R=np.concatenate([r[keep],rb[add]]); U=np.concatenate([T[keep],tb[add]]); cx=np.clip(R['x']/65535*256//32,0,7).astype(int); cz=np.clip(R['z']/65535*256//32,0,7).astype(int); o=np.lexsort((R['k'],cz*8+cx,U)); R,U=R[o],U[o]; n=np.searchsorted(U,np.arange(401)).astype('<u4'); c=zlib.compressobj(9,zlib.DEFLATED,-15); z=c.compress(n.tobytes()+R.tobytes())+c.flush(); open(out+'.t','wb').write(z); os.replace(out+'.t',out)
    print('置き物',len(r),'→',len(R),'抜いた',len(kill),'入れた',len(add),'うち高さ・向きを設計に合わせた',nao,'抜くはずが見つからない',len(miss),miss[:6])
def sakuin(index,b,out):
    # 拠点・灯・鐘・門だけを新しくした索引。ほかの欄（部品・質感・水面・地方）は、焼いてある物のまま。この後に design/regions/shima_src/mura/yase.py <出す index.json> を回して軽くする
    I=json.load(open(index)); q=pickle.load(open(b,'rb')); I.update({k:q[k] for k in('sites','lights','bells','gates')}); open(out+'.t','w').write(json.dumps(I,ensure_ascii=False,separators=(',',':'))); os.replace(out+'.t',out); print('索引　拠点',len(I['sites']),'灯',len(I['lights']))
if __name__=='__main__': nb(*sys.argv[2:4]) if sys.argv[1]=='nb' else sakuin(*sys.argv[2:5]) if sys.argv[1]=='sakuin' else awaseru(*sys.argv[2:7])
