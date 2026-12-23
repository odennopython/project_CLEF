"""部品（game/assets/kit/*.bin、env.bin は対象外）を、1つずつの小さなファイル game/assets/world/k/<名前>.bin に詰め直す。
造形班が bake_kit.py で書き出した後に回す（約20秒）。k.json に元の頂点数・添字数・半径を控え、kit.json と食い違う部品は、読む側が元のファイルを使う。
中身（deflate-raw）：位置 u16×3（箱の割合）・法線と遮蔽 i8×4・UV u16×2（あれば）・添字。どれも前の値との差を、下位・上位の桁ごとに並べる"""
import json,os,zlib,numpy as np
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=ROOT+'/game/assets'; O=A+'/world/k'; os.makedirs(O,exist_ok=True); K=json.load(open(A+'/kit.json')); F={}; out={}; raw=tot=0
zz=lambda d:(((d<<1)^(d>>31))&0xffffffff)
def planes(v,n): z=zz(np.diff(v.astype(np.int64),prepend=0).astype(np.int32).astype(np.int64)); return b''.join(((z>>(8*k))&255).astype(np.uint8).tobytes() for k in range(n))
def wrap16(v): d=np.diff(v.astype(np.int64),prepend=0); d=((d+32768)&65535)-32768; z=((d<<1)^(d>>31))&65535; return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
for n,e in K.items():
    if '@' in n: continue
    b=F.setdefault(e['f'],open(f"{A}/{e['f']}",'rb').read()); v,i,o=e['v'],e['i'],e['o']; P=np.frombuffer(b,'<f4',v*3,o).reshape(-1,3); N=np.frombuffer(b,'i1',v*4,o+v*12).reshape(-1,4); U=np.frombuffer(b,'<u2',v*2,o+v*16).reshape(-1,2) if e.get('uv') else None; I=np.frombuffer(b,'<u2',i,o+v*(20 if U is not None else 16)).astype(np.int64)
    G=e.get('g') or [[e['mat'],0,i]]; J=[]                                   # 材質の組の中で、三角形を番号の近い順に
    for _,a,c in G: T=I[a:a+c].reshape(-1,3); r=T.argmin(1)[:,None]; T=np.take_along_axis(T,(np.arange(3)[None]+r)%3,1); J.append(T[np.lexsort((T[:,1],T[:,0]))].ravel())
    I=np.concatenate(J); _,first=np.unique(I,return_index=True); seq=I[np.sort(first)]; inv=np.zeros(v,np.int64); inv[seq]=np.arange(len(seq)); I=inv[I]; P,N=P[seq],N[seq]; U=U[seq] if U is not None else None; m=len(seq)
    lo=P.min(0); sc=float((P.max(0)-lo).max()) or 1.; q=np.round((P-lo)/sc*65535).astype(np.int64); D=b''.join(wrap16(q[:,k]) for k in range(3))+b''.join((np.diff(N[:,k].astype(np.int16),prepend=0)&255).astype(np.uint8).tobytes() for k in range(4))+(b''.join(wrap16(U[:,k]) for k in range(2)) if U is not None else b'')+wrap16(I)
    z=zlib.compressobj(9,zlib.DEFLATED,-15); d=z.compress(D)+z.flush(); p=f'{O}/{n}.bin'
    if not(os.path.exists(p) and open(p,'rb').read()==d): open(p+'.tmp','wb').write(d); os.replace(p+'.tmp',p)
    out[n]=dict(s=[v,i,e['r'],e['f'],zlib.crc32(b[o:o+v*(20 if U is not None else 16)+i*2])],v=m,i=i,lo=[round(float(x),5) for x in lo],sc=round(sc,6),g=[[a,int(c)] for a,_,c in G],**({'uv':1} if U is not None else {})); raw+=v*(20 if U is not None else 16)+i*2; tot+=len(d)
for f in os.listdir(O):
    if f[:-4] not in out: os.remove(f'{O}/{f}')
json.dump(out,open(A+'/world/.k.json','w'),separators=(',',':')); os.replace(A+'/world/.k.json',A+'/world/k.json'); print(f'部品 {len(out)}　{raw/1e6:.1f} → {tot/1e6:.1f} MB')
