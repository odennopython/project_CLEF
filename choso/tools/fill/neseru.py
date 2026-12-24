#!/usr/bin/env python3
"""浮いた岩・木・倒木を、地面に寝かせる（傾けて、下げる）。焼いた inst.bin を直に直す。測り方は setti.py と同じ（底の12方向、段と溝まで入れた地面）。
  python tools/fill/neseru.py <根> <出す inst.bin>
・自然の物：岩・玄武岩・滓・倒木・切り株・根・枝・木・塩柱・珊瑚・氷柱、崖の部品。人の作った物のうち、置いてあるだけの物（車・箱・棺・舟・像など）は、傾け16度・像と柱3度・0.45m まで。壁・階段・橋・家は動かさない（数だけ出す）。始まりの島は、村の班が歩いて確かめた物なので、1個も動かさない
・傾き：底が乗る地面の面に合わせる。種類ごとの上限まで（岩22度・倒木と枝30度・切り株と根14度・立ち木と柱4度・崖は0度）
・下げる：どの方向からも下が覗けなくなるまで＋3cm。ただし、物の高さの 25% まで（統括の決め）。ほかに、背の4割（立つ物は3割、遠景に焼いてある崖は 0.6m）より多くは沈めず、背の4割は必ず地面の上に残す。見えている高さは、元の半分より低くしない。それでも浮く物は、そのまま残して数える"""
import sys,os,re,json,zlib,collections; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); import numpy as np, setti
from scipy.spatial.transform import Rotation
KU=[('^(boulder|greyrock|mossrock|slab|rock)',22,.4),('^(log|branch)',30,.45),('^(stump|roots)',14,.45),('^(basalt|slag|salt_pillar|coral|ice_spire|stack)',4,.3),('^(tree|willow|pine_dead|mangrove)',3,.08),('^(cliff_|face_|shorerock)',0,.6),
    ('^(cart|sledge|boat|reed_boat|crate|coffin|bier|wheel|door_leaf|hay|pack$|bedroll|net_rack|net_mend|tent|shield|oke|barrel|sack|rubble_small|grave_slab|column_fallen|canvas|creels|eel_trap|reed_sheaves|kiwa_|throne|crucible|barricade|driftwood|salt_|whale_|bones|bone_|helmet|lamp_broken|pot_|stone_carry|mast_fallen|hulk|coffin_raft)',16,.4),('^(statue|colossus|cairn|lantern_|wind_mark|chain_post|grave$|grave_ring|stub$|shrine_small|nageishi|offering)',3,.35)]
TEMA=re.compile(KU[6][0]+'|'+KU[7][0])      # 人の作った、置いてあるだけの物。ほかの物に少しでも支えられていれば動かさない（床の上の物を沈めない）。沈めるのは 0.45m まで
def kind(k):
    for p,t,d in KU:
        if re.match(p,k): return t,d,.6 if k.startswith(('cliff_','face_','shorerock')) else .45 if TEMA.match(k) else 9.
def main(R,out):
    d=setti.hakaru(R); print('前'); setti.hyou(d); K,kd,C,S,M,W,g,f=[d[k] for k in('K','kd','C','S','M','W','g','f')]; NS,NR=setti.NS,setti.NR; h=d['has']&~d['usu']; bad=h&((d['lo']>.03)|(d['hi']>.08)); cls=[kind(k) for k in K]; SI=(C[:,0]>-1340)&(C[:,0]<-1000)&(C[:,2]>1700)&(C[:,2]<2260); J=np.array([j for j in np.nonzero(bad&~SI)[0] if cls[kd[j]] and not(TEMA.match(K[kd[j]]) and (g[j]==0).any())]); print('直す相手',len(J),'人の作った物で浮く',int(bad.sum())-len(J))
    P=W[J]-C[J][:,None]; F=f[J]; G=W[J][...,1]-g[J]+d['li'][J][:,None]      # 点の所の地面（本編で小物が持ち上がる分は、物の側に足して比べる）
    # 底の下の地面の面（最小二乗）→ 傾ける
    Rt=np.zeros((len(J),3,3)); 
    for n,j in enumerate(J):
        T=cls[kd[j]][0]; q=F[n]; Rt[n]=np.eye(3)
        if not T or q.sum()<4: continue
        A=np.c_[P[n][q][:,[0,2]],np.ones(q.sum())]; a,b,_=np.linalg.lstsq(A,G[n][q],rcond=None)[0]; no=np.array([-a,1,-b]); no/=np.linalg.norm(no); ang=np.degrees(np.arccos(np.clip(no[1],-1,1)))
        if ang<2: continue
        # 今の底の面の向きも見る（もう傾けてある物を、二重に傾けない）
        c=np.linalg.lstsq(A,P[n][q][:,1],rcond=None)[0]; nb=np.array([-c[0],1,-c[1]]); nb/=np.linalg.norm(nb); nb=nb if np.degrees(np.arccos(nb[1]))<40 else np.array([0,1.,0]); ax=np.cross(nb,no); s=np.linalg.norm(ax); 
        if s<1e-4: continue
        th=min(np.arcsin(min(1,s)),np.radians(T)); Rt[n]=Rotation.from_rotvec(ax/s*th).as_matrix()
    P2=np.einsum('nab,nmb->nma',Rt,np.nan_to_num(P)); X=P2+C[J][:,None]; q=setti.height(X[F][:,[0,2]]); gg=np.full(F.shape,np.nan); gg[F]=X[F][:,1]-q[:,0]; gg+=d['li'][J][:,None]; gg[F&(g[J]==0)]=0.   # ほかの物に支えられていた点は、そのまま
    mu=np.where(F,gg,99.).reshape(-1,NS,NR).min(2); hi=np.where(mu<90,mu,-9).max(1); lo=mu.min(1); lim=np.array([min(cls[kd[j]][2],cls[kd[j]][1]*d['hgt'][j] if cls[kd[j]][2]!=.6 else 9.) for j in J]); lim=np.clip(np.minimum(lim,(d['top']+d['li']-d['gc'])[J]-.4*d['hgt'][J]),0,.25*d['hgt'][J]); lim=np.minimum(lim,np.clip(.5*(d['top']+d['li']-d['gc'])[J],0,None)); need=hi+.03;   # 背の4割は、必ず地面の上に残す（刺さった物を増やさない）
    drop=np.clip(np.where(need>0,need,np.maximum(lo,0)),0,lim); left=need>lim+.05; print('傾けた',int((np.abs(Rt-np.eye(3)).max((1,2))>.01).sum()),'下げた',int((drop>.01).sum()),'下げの真ん中 %.2fm 9割 %.2fm'%(np.median(drop),np.quantile(drop,.9)),'沈める限りを超えて、まだ浮く',int(left.sum()),collections.Counter(K[kd[j]] for j in J[left]).most_common(14))
    W_=R+'/game/assets/world/'; b=bytearray(zlib.decompress(open(W_+'inst.bin','rb').read(),-15)); D=np.dtype([('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')]); r=np.frombuffer(b,D,len(kd),1604).copy(); I=d['I']; r['y'][J]=np.clip(np.round((C[J,1]-drop-I['yb'])/I['yr']*65535),0,65535); r['q'][J]=np.round(Rotation.from_matrix(np.einsum('nab,nbc->nac',Rt,M[J])).as_quat()*32767); b[1604:]=r.tobytes(); c=zlib.compressobj(9,zlib.DEFLATED,-15); z=c.compress(bytes(b))+c.flush(); open(out+'.t','wb').write(z); os.replace(out+'.t',out); print('書いた',out)
if __name__=='__main__': main(os.path.abspath(sys.argv[1]),sys.argv[2])
