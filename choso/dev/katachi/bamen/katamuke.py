#!/usr/bin/env python3
"""置き物の足を、傾いた地面に付ける（docs/81 §9）：katamuke.py <組み立てた形> <zensu> <shita> <ashi.py の出力> <ashi.cjs の出力> [--kaku] [--moto 初めの taka.bin]
足もと 8点の隙間（ashi.cjs）から、寝ている物（丸太・綱・鎖・舟・板）は地面の傾きに寝かせ、岩は少し傾けて沈め、立つ物は沈める。--kaku で taka.bin（高さの差分に足す）と katamuki.bin（向き。番号と四元数）へ書く。
測る→書く→組む を二、三度くり返すと落ち着く。動かさない物は taka.py と同じ（作り込んだ升・床や物の上・水・橋・壁・建物）"""
import sys,json,base64,zlib,os,re,hashlib,numpy as np
from collections import Counter
from scipy.spatial import cKDTree
H9=os.path.dirname(os.path.abspath(__file__)); a=sys.argv; G=a[1]+'/assets/world/'; J=json.load(open(a[2])); Q=json.load(open(a[3])); A=json.load(open(a[4])); O=json.load(open(a[5])); F=lambda s,t: np.frombuffer(base64.b64decode(s),t); idx=json.load(open(G+'index.json')); raw=lambda f: zlib.decompress(open(f,'rb').read(),-15)
K=np.array(J['kinds']); d=F(J['d'],'<f4').reshape(-1,8); off=np.array(J['off']); f=F(Q['f'],'u1'); w=F(Q['w'],'<f4'); u=F(Q['u'],'<i2'); o=F(O['o'],'<f4').reshape(-1,34); M=F(O['m'],'<f4').reshape(-1,16).astype(float)
b=raw(G+'inst.bin'); o0=np.frombuffer(b,'<u4',401); R=np.frombuffer(b,'<u2',offset=1604).reshape(-1,10); n=len(R); moto=np.full(len(d),-1); 
for t in range(400): moto[off[t]:off[t]+o0[t+1]-o0[t]]=np.arange(o0[t],o0[t+1])   # 組み立てた一覧の番号 → inst.bin の番号（後から足した場面の物は -1）
I=o[:,0].astype(int); k=d[I,0].astype(int); nm=K[k]; Y=o[:,2:10].astype(float); E=o[:,10:18].astype(float); SARA=np.isin(nm,['boulder_d','shorerock_a']); Y+=(np.where(nm=='boulder_d',.13,np.where(nm=='shorerock_a',.42,0))*M[:,15])[:,None]; gap=Y-E; mx=gap.max(1); # boulder_d の形は、足もとに平らな皿（約1m2）が付き、shorerock_a は高さ 20〜45cm に棚が広がる。皿の上の面が土に隠れるまで沈める
org=moto[I]; tide=np.where(org>=0,(R[org,9]>>8)&12,0)
Hh=np.array([A[q]['H'] for q in nm])*M[:,15]
m1=lambda rx: np.array([bool(re.match(rx,q)) for q in K])[k]
SKIP=m1(r'(jetty|bridge|boardwalk|stairs|ledge|lily|wall|citywall|v_|mura_|house|sus_|gake_|iwa_|ki_|kr_|fu_|kane_|cityhouse|butt_tower|foundry|ship_broken|shrine|bell_rope|gate|pier_)')|(org<0)
WA=m1(r'(rope_line|chain_line|weed_line|salt_line)'); NERU=WA|m1(r'(log_|branch_|stick_|column_fallen|mast_fallen|ladder_fallen|plank_|coffin|boat|reed_boat|sledge|pew|bones|bone_beast|cart|cloth_|shovel|jar_broken|bed_straw|crate|oke|slab_|kai|caravan|hay|sari|stone_row|rubble_wall|hull_|bench|basket)')
IWA=m1(r'(boulder|greyrock|mossrock|shorerock|slag|coral|roots|stump|crucible|cairn)'); OO=m1(r'(cliff|basalt|face_|stack|ice_|salt_pillar|root_arch|tree|pine|mangrove|willow|whale_rib)')
kaku=np.where(WA,65,np.where(NERU,32,np.where(IWA,34,np.where(OO,0,np.where(m1(r'(barricade|net_rack|stakes|lantern_string|clothes_line|monohoshi|chain_post|fence|tent|grave)'),9,3))))); sage=np.where(WA,.05,np.where(NERU,np.maximum(.16,.60*Hh),np.where(IWA,.60*Hh,np.where(OO,np.minimum(.72*Hh,6.),np.minimum(.32*Hh,1.3)))))
mizu=w[I]>E.mean(1)+.1; dame=SKIP|(o[:,1]>0)|((f[I]&6)>0)|mizu|(tide>0); T=(mx>np.where(WA|SARA,.10,.25))&~dame
yb=lambda z: np.frombuffer(zlib.decompress(z[16:],-15),'u1').reshape(2,-1).T.copy().view('<i2').ravel().astype(int); z=open(H9+'/taka.bin','rb').read(); D0=np.zeros(len(I))
if '--moto' in a: q=org>=0; D0[q]=(yb(z)-yb(open(a[a.index('--moto')+1],'rb').read()))[org[q]]*idx['yr']/65535; sage=np.maximum(0,sage+np.minimum(D0,0))   # くり返しても、沈める深さの上限は初めからの合計で見る
print('測った',len(I),'25cm超',(mx>.25).sum(),'うち直す相手',T.sum())
def kai(m): return np.stack([m[0:3],m[4:7],m[8:11]],1)   # 列が軸
def yo(R3):  # 行列→四元数
    t=np.trace(R3); q=np.array([1+t,1+R3[0,0]-R3[1,1]-R3[2,2],1-R3[0,0]+R3[1,1]-R3[2,2],1-R3[0,0]-R3[1,1]+R3[2,2]]); i=q.argmax(); s=2*np.sqrt(q[i])
    return np.array({0:[(R3[2,1]-R3[1,2])/s,(R3[0,2]-R3[2,0])/s,(R3[1,0]-R3[0,1])/s,s/4],1:[s/4,(R3[0,1]+R3[1,0])/s,(R3[0,2]+R3[2,0])/s,(R3[2,1]-R3[1,2])/s],2:[(R3[0,1]+R3[1,0])/s,s/4,(R3[1,2]+R3[2,1])/s,(R3[0,2]-R3[2,0])/s],3:[(R3[0,2]+R3[2,0])/s,(R3[1,2]+R3[2,1])/s,s/4,(R3[1,0]-R3[0,1])/s]}[i])
dy=np.zeros(len(I)); qn={}; ato=mx.copy()
for i in np.where(T)[0]:
    R3=kai(M[i]); s=M[i,15]; L=np.c_[o[i,18::2],Y[i]-M[i,13],o[i,19::2]].astype(float); X=L[:,[0,2]]; g=E[i]-M[i,13]; B=np.c_[X,np.ones(8)]; best=None
    if kaku[i]:
        reg=np.diag([.02,.02,0]); cg=np.linalg.solve(B.T@B+reg,B.T@g); ch=np.linalg.solve(B.T@B+reg,B.T@L[:,1]); n0=np.array([-ch[0],1,-ch[1]]); n1=np.array([-cg[0],1,-cg[1]]); n0/=np.linalg.norm(n0); n1/=np.linalg.norm(n1)
        up=R3[:,1]/s; ax=np.cross(n0,n1); sn=np.linalg.norm(ax); an=np.arctan2(sn,n0@n1); lim=np.radians(kaku[i])
        for fr in (1,.75,.5,.25):
            if sn<1e-5: break
            th=min(an,lim)*fr; v=ax/sn; C=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); U=np.eye(3)+np.sin(th)*C+(1-np.cos(th))*C@C
            if np.degrees(np.arccos(np.clip((U@up)[1],-1,1)))>kaku[i]+4 and (U@up)[1]<up[1]: continue
            L2=L@U.T; e=L2[:,1]-g; r=(e.max()-np.median(e),U,e)
            if best is None or r[0]<best[0]-.01: best=r
    e0=L[:,1]-g; r0=e0.max()-np.median(e0)
    if best is not None and best[0]<r0-.05: U,e=best[1:]; qn[i]=yo(U@R3/s)
    else: e=e0
    hi=e.max(); lo=e.min(); D=-(hi-.05)
    if WA[i]: D=-np.sort(e)[-3]+.02
    elif D<0: D=-min(hi-.05,max(sage[i],lo+.08))          # 沈めてよい深さまで。全部の足が浮いているなら、まず地面へ下ろす
    elif i in qn: D=min(D,.25)
    else: D=0
    dy[i]=D; ato[i]=hi+D
print('寝かせる・傾ける',len(qn),'　上下する',(abs(dy)>.02).sum(),'　沈める幅の中央',np.median(-dy[dy<-.02]).round(2),'最大',dy.min().round(2)); r=(ato>.25)&~dame; print('この回の後の見込み 25cm超',r.sum(),Counter(nm[r]).most_common(18))
# 上に載る物は、下の物と同じだけ
pos=M[:,[12,14]]; rr=np.array(J['r'])[k]*M[:,15]; mv=np.where(abs(dy)>.05)[0]; t9=cKDTree(pos[mv]); it=np.where((f[I]&4>0)&(org>=0))[0]; ns=0
for i in it:
    q=[mv[j] for j in t9.query_ball_point(pos[i],12) if mv[j]!=i and k[mv[j]]==u[I[i]] and np.hypot(*(pos[mv[j]]-pos[i]))<rr[mv[j]]]
    if q and not T[i]: j=min(q,key=lambda j:np.hypot(*(pos[j]-pos[i]))); dy[i]=dy[j]; ns+=1
print('載っていて一緒に動く物',ns)
if '--kaku' in a:
    c=yb(z); q=org>=0; np.add.at(c,org[q],np.round(dy[q]/idx['yr']*65535).astype(int)); co=zlib.compressobj(9,zlib.DEFLATED,-15); B2=np.frombuffer(np.clip(c,-32767,32767).astype('<i2').tobytes(),'u1').reshape(-1,2).T.tobytes(); open(H9+'/taka.bin','wb').write(z[:16]+co.compress(B2)+co.flush())
    kf=H9+'/katamuki.bin'; D={}
    if os.path.exists(kf): y=raw(kf); m=len(y)//12; ii=np.frombuffer(y,'<u4',m); qq=np.frombuffer(y,'<i2',m*4,m*4).reshape(-1,4); D={int(e):v for e,v in zip(ii,qq)}
    for i,v in qn.items(): D[int(org[i])]=np.round(v/np.linalg.norm(v)*32767).astype('<i2')
    ks=sorted(D); y=np.array(ks,'<u4').tobytes()+np.array([D[e] for e in ks],'<i2').tobytes(); co=zlib.compressobj(9,zlib.DEFLATED,-15); open(kf,'wb').write(co.compress(y)+co.flush()); print('taka.bin',os.path.getsize(H9+'/taka.bin')//1000,'KB　katamuki.bin',len(ks),'個',os.path.getsize(kf)//1000,'KB')
