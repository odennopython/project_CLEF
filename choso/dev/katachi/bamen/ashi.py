#!/usr/bin/env python3
"""部品ごとの足もとの点（8方向で一番外の、底に近い点）を形から取る：ashi.py <組み立てた形> <出力.json>　→ ashi.cjs が実物の置き場で地面との隙間を測る（docs/81 §9）"""
import sys,json,zlib,numpy as np
from scipy.spatial import ConvexHull
G=sys.argv[1]+'/assets/world/'; K=json.load(open(G+'k.json')); kinds=json.load(open(G+'index.json'))['kinds']; o={}
def yomu(n):
    m=K[n]; b=zlib.decompress(open(G+f'k/{n}.bin','rb').read(),-15); v=m['v']; P=[]
    for k in range(3): a=np.frombuffer(b,'u1',v,2*v*k).astype(int)|np.frombuffer(b,'u1',v,2*v*k+v).astype(int)<<8; d=(a>>1)^-(a&1); P.append((np.cumsum(d)&65535)/65535*m['sc']+m['lo'][k])
    return np.stack(P,1)
def kado(P):   # 外側の点を間引いて（倒した・伏せた物は、置かれた向きで底を取り直す）
    try: q=P[ConvexHull(P).vertices]
    except Exception: q=P
    e=np.round((q-q.min(0))/max(np.ptp(P,axis=0).max()/9,1e-6)).astype(int); return q[np.unique(e,axis=0,return_index=True)[1]].round(3).tolist()
for n in kinds:
    if n not in K or 'lo' not in K[n]: continue
    P=yomu(n); lo,hi=P.min(0),P.max(0); H=hi[1]-lo[1]; L=max(hi[0]-lo[0],hi[2]-lo[2])
    if max(H,L)<.45: continue
    q=P[P[:,1]<max(lo[1],-.05*H if lo[1]<-.3 else lo[1])+max(.06,min(.35,.10*H))] if lo[1]>-.3 else P[P[:,1]<max(.12,.05*H)]   # 埋めて置く形は、地面の線（y=0）のあたりを足もとと見る
    p=[]
    for a in range(8): d=np.array([np.cos(a*np.pi/4),np.sin(a*np.pi/4)]); e=q[(q[:,[0,2]]@d).argmax()]; p.append([round(float(e[0]),3),round(float(max(e[1],0) if lo[1]<-.3 else e[1]),3),round(float(e[2]),3)])
    o[n]=dict(p=p,H=round(float(H),2),L=round(float(L),2),lo=round(float(lo[1]),2),hi=round(float(hi[1]),2),v=kado(P))
json.dump(o,open(sys.argv[2],'w')); print(len(o),'種')
