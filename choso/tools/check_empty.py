#!/usr/bin/env python3
"""世界の空きを数える。陸のでたらめな点から見て、敵・品・拠点までの距離と、でたらめな向きへ120m走った時に何かに出会うか（25m以内を通る）。
体も代わり（game/js/stand.js）も無い敵は、実際には出ないので数えない。--nostand は代わりも除く、--all は座標のある敵を全部数える（以前の数え方）。
使い方：python tools/check_empty.py [game の道] [--nostand|--all]。山＝傾き30度以上が周り60mの3割を超える所"""
import json,sys,zlib,math,collections
import numpy as np
_a=[a for a in sys.argv[1:] if a[0]!='-'];R=(_a[0] if _a else 'game')+'/assets/world/';I=json.load(open(R+'index.json'));S=I['sites']
N=2561;h=np.frombuffer(zlib.decompress(open(R+'height.bin','rb').read(),-15),np.uint8);n2=N*N;z=h[:n2].astype(np.int64)|(h[n2:2*n2].astype(np.int64)<<8);d=(z>>1)^-(z&1)
H=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64;gy,gx=np.gradient(H,2.0);sl=np.degrees(np.arctan(np.hypot(gx,gy)))
rb=np.frombuffer(zlib.decompress(open(R+'region.bin','rb').read(),-15),np.uint8).reshape(8,641,641);names=['shio','ashi','oto','kuro','sake','shimo']
import os,re;_h=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,_h+'/../design/regions/oto_src');from real_foes import kinds
LIVE=kinds()|({m for m in re.findall(r'^  ([a-z_0-9]+): \{',open(_h+'/../game/js/stand.js').read(),re.M)} if '--nostand' not in sys.argv else set())|{'mura_chichi','mura_haha'};GONE=0
F=[];P=[];C=[]
for s in S:
    C.append((s['x'],s['z']))
    for f in s.get('foes') or []:
        if f['k'] not in LIVE and '--all' not in sys.argv:GONE+=1;continue
        F.append((s['x']+f.get('x',0),s['z']+f.get('z',0)))
    for f in s.get('items') or []:P.append((s['x']+f.get('x',0),s['z']+f.get('z',0)))
F,P,C=map(np.array,(F,P,C));A=np.vstack([F,P,C]);rng=np.random.default_rng(3);T=collections.defaultdict(list);k=0
while k<6000:
    x,q=rng.uniform(-2450,2450,2);j,i=int((q+2560)/2),int((x+2560)/2)
    if H[j,i]<.8:continue
    k+=1;r=names[int(np.argmax(rb[:6,int((q+2560)/8),int((x+2560)/8)]))];w=sl[max(0,j-30):j+31,max(0,i-30):i+31];mt=(w>30).mean()>.3
    a=rng.uniform(0,6.283);t=np.linspace(0,120,25)[:,None];L=np.hstack([x+np.sin(a)*t,q+np.cos(a)*t]);near=A[np.hypot(A[:,0]-x,A[:,1]-q)<150];nf=F[np.hypot(F[:,0]-x,F[:,1]-q)<150]
    m=lambda B:len(B)>0 and (np.hypot(L[:,None,0]-B[None,:,0],L[:,None,1]-B[None,:,1]).min(0)<25).sum() or 0
    v=(np.hypot(F[:,0]-x,F[:,1]-q).min(),np.hypot(A[:,0]-x,A[:,1]-q).min(),m(near),m(nf));T[r].append(v);T['全部'].append(v)
    if mt:T['山'].append(v)
print('%-5s %6s %10s %10s %14s %14s %10s'%('所','点','敵まで中央','敵まで9割','走って何も無い%','走って敵なし%','出会う数'))
for n in names+['山','全部']:
    v=np.array(T[n]);print('%-5s %6d %8.0fm %8.0fm %12.0f%% %12.0f%% %9.1f'%(n,len(v),np.median(v[:,0]),np.percentile(v[:,0],90),(v[:,2]==0).mean()*100,(v[:,3]==0).mean()*100,v[:,2].mean()))
print('拠点',len(S),'敵',len(F),'品',len(P),'出ないので数えなかった敵',GONE)
