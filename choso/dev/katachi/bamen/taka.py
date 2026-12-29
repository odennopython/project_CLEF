#!/usr/bin/env python3
"""世界の置き物の高さを、細かい地面に合わせ直す差分を作る（docs/81 §8）。taka.py <組み立てた形> <zensu の出力> <shita の出力> [前の差分も足す 1]　→ taka.bin
元の資料（inst.bin）は 2m の粗い地面に合わせて置いてあった。粗い地面との差（埋め方）を保ったまま、画面に出る細かい地面へ移す。
動かさない物：作り込んだ升、床・板道の上、水に浮く物、潮で出入りする物、崖・壁・橋・階段・建物。ほかの物の頂に載る物は、下の物と同じだけ動かす"""
import json,base64,zlib,sys,os,re,hashlib,numpy as np
from collections import Counter
H=os.path.dirname(os.path.abspath(__file__)); G=sys.argv[1]+'/assets/world/'; J=json.load(open(sys.argv[2])); Q=json.load(open(sys.argv[3])); idx=json.load(open(G+'index.json')); F=lambda a,t: np.frombuffer(base64.b64decode(a),t)
raw=lambda f: zlib.decompress(open(f,'rb').read(),-15); mae=G+'inst.moto.bin'; b=raw(mae if os.path.exists(mae) else G+'inst.bin'); o0=np.frombuffer(b,'<u4',401); R=np.frombuffer(b,'<u2',offset=1604).reshape(-1,10); n=len(R)
d=F(J['d'],'<f4').reshape(-1,8); s=F(J['s'],'<f4'); off=np.array(J['off']); org=np.concatenate([np.arange(off[t],off[t]+o0[t+1]-o0[t]) for t in range(400)]); k=d[org,0].astype(int); assert (k==R[:,8]).all()
x,z,y,fine,ara,kasa,koi=d[org,1:].T; f=F(Q['f'],'u1')[org]; w=F(Q['w'],'<f4')[org]; u=F(Q['u'],'<i2')[org]; K=np.array(J['kinds']); r1=np.array(J['r']); r=r1[k]*s[org]; nm=K[k]; tide=(R[:,9]>>8)&12
a0=R[:,2]/65535*idx['yr']+idx['yb']-ara; now=y-fine; sm=r<2.6; mizu=(w>fine+.1)&(abs(y-w)<.7); yuka=(f&2)>0; itadaki=(f&4)>0
SIZEN=np.array([bool(re.match(r'(boulder|greyrock|mossrock|tree|pine|basalt|slag|salt_pillar|column_fallen|log_|shorerock|mangrove|willow|net_rack|beacon_mark|chain_post|barricade|stub|rock|crucible)',a)) for a in K])[k]
KAKERU=np.array([bool(re.match(r'(bell|banner|lantern|rope|chain|flag|v_|mura_|sus_|cage|net_wall)',a)) for a in K])[k]; UGOKANU=np.array([bool(re.match(r'(boat|jetty|bridge|boardwalk|stairs|ledge|lily|weed|wall|citywall|v_|mura_|house|sus_|gake_)',a)) for a in K])[k]
D=np.zeros(n); te=np.zeros(n,int); yoi=~mizu&(tide==0)&~UGOKANU&(koi==0)&(a0>-3)   # 作り込んだ升は、元から細かい地面に合わせてある
A=yoi&sm&~yuka&(a0<=.35)&~(itadaki&(a0>.25)); D[A]=(fine+a0-y)[A]; te[A]=1                       # 地面に置いた小物
B=yoi&~sm&SIZEN&(now>.10)&(a0<=.35)&~yuka; D[B]=(np.minimum(a0,-.05)-now)[B]; te[B]=2                    # 大きな岩・木で、根もとが浮く物だけ
C=yoi&sm&(te==0)&~yuka&~KAKERU                                                                       # 高い所の小物：下の物に付いて動く。下に何も無ければ地面へ下ろす
from scipy.spatial import cKDTree
P=np.stack([x,z],1); T=cKDTree(P); nai=[]
for i in np.where(C)[0]:
    q=[j for j in T.query_ball_point(P[i],14) if j!=i and np.hypot(*(P[j]-P[i]))<max(r[j]*.9,.5) and (r[j]>r[i]*.8)]; q=[j for j in q if not C[j]]
    if itadaki[i]: q=[j for j in q if k[j]==u[i]] or q
    if q: j=min(q,key=lambda j: np.hypot(*(P[j]-P[i]))/r[j]); D[i]=D[j]; te[i]=3
    elif .35<a0[i]: D[i]=-.03-now[i]; te[i]=4; nai.append(i)
kj=json.load(open(G+'k.json')); ev=json.load(open(G+'../env.json')); lo=np.array([kj[q]['lo'][1] if 'lo' in kj.get(q,{}) else ev[q]['z'][1] if 'z' in ev.get(q,{}) else 0 for q in K])[k]*s[org]
for i in np.where((te==1)&(now+D+lo>.12))[0]:   # 下に何も無いのに、底が浮いている物
    if not any(j!=i and np.hypot(*(P[j]-P[i]))<r[j] and r[j]>r[i]*.8 for j in T.query_ball_point(P[i],14)): D[i]-=(now+D+lo)[i]+.03; te[i]=5
D[abs(D)<.02]=0; print('動かす',(D!=0).sum(),'内訳',{a:int((te==b).sum()) for a,b in(('地面の小物',1),('大きな岩と木',2),('載っている物',3),('宙の物を下ろす',4),('底を付ける',5))},'最大',D.max().round(2),D.min().round(2)); print('宙から',Counter(nm[nai]).most_common(12))
y2=now+D; print('直した後の見込み：地面の小物の浮き25cm超',(A&(y2>.25)&(a0<=.25)).sum(),'前',(A&(now>.25)).sum(),'　埋め方からのずれ25cm超 前',(A&(abs(now-a0)>.25)).sum(),'後',(A&(abs(y2-a0)>.25)).sum()); nk=(y2>.25)&(D==0)&~mizu&(tide==0); print('残る浮き',nk.sum(),'床の上',(nk&yuka).sum(),Counter(nm[nk&~yuka]).most_common(24))
c=np.round(D/idx['yr']*65535).astype('<i2'); O=H+'/taka.bin'
if len(sys.argv)>4 and os.path.exists(O): c=c+np.frombuffer(zlib.decompress(open(O,'rb').read()[16:],-15),'u1').reshape(2,-1).T.copy().view('<i2').ravel()
co=zlib.compressobj(9,zlib.DEFLATED,-15); B2=np.frombuffer(c.astype('<i2').tobytes(),'u1').reshape(-1,2).T.tobytes(); open(O,'wb').write(hashlib.sha256(b).digest()[:16]+co.compress(B2)+co.flush()); print('taka.bin',os.path.getsize(O)//1000,'KB')
if '--miru' in sys.argv or len(sys.argv)>5:
    i=np.where(abs(D)>1.2)[0]; print('1.2m 超',len(i)); [print(nm[j],x[j].round(1),z[j].round(1),'D',D[j].round(2),'a0',a0[j].round(2),'now',now[j].round(2),'te',te[j],'fl',R[j,9]>>8,'inside',f[j]&1) for j in i[np.argsort(-abs(D[i]))][:45]]
