#!/usr/bin/env python3
"""着けなくなった物ごとに、元の版で人がそこへ入った最初の口を探す：iriguchi.py <範囲の名>…（aruku_mina.sh の後）。元の版の歩きは広がった順なので、切れたかたまりの一番早い点が口"""
import json,os,sys
T=os.environ['TMPD']; f=lambda n:[tuple(L[i:i+3]) for L in [json.load(open(f'{T}/{n}'))] for i in range(0,len(L),3)]
for n in sys.argv[1:]:
    a,b=f(f'Qar_mae_{n}.json'),f(f'Qar_ato_{n}.json'); B={}
    for x,z,y in b: B.setdefault((x,z),[]).append(y)
    near=lambda q:any(abs(q[2]-y)<2 for u in(-1,0,1) for v in(-1,0,1) for y in B.get((q[0]+u,q[1]+v),()))
    M={}
    for i,q in enumerate(a):
        if not near(q): M.setdefault((q[0],q[1]),[]).append((i,q[2]))
    for g in json.load(open(f'{T}/ng_{n}.json'))['ng']:
        _,x,z,y,nm=g.split(' ',4); x,z,y=float(x),float(z),float(y); S=[k for k in M if (k[0]-x)**2+(k[1]-z)**2<16]; seen=set(S); m=[]
        while S:
            c=S.pop(); m.append(c)
            for u in range(-2,3):
                for v in range(-2,3):
                    e=(c[0]+u,c[1]+v)
                    if e in M and e not in seen: seen.add(e); S.append(e)
        if m: i,yy=min(M[c][0] for c in m); print(n,nm[:26],'かたまり',len(m),'口',a[i])
        else: print(n,nm[:26],'まわりは歩けている')
