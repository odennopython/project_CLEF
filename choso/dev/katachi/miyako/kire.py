#!/usr/bin/env python3
"""前は歩けて今は行けない所の、入口（いまの歩ける所と隣り合う所）を、道の上だけ書く：kire.py <範囲の名>。大きな塊ごとに一つ"""
import json,os,sys
T=os.environ['TMPD']; r=lambda n:(lambda q:{(q[i]//2,q[i+1]//2,q[i+2]) for i in range(0,len(q),3)})(json.load(open(f'{T}/Qar_{n}_{sys.argv[1]}.json')))
a,b=r('mae'),r('ato'); near=lambda S,p,d=2:any((p[0]+i,p[1]+j,p[2]+k) in S for i in(-1,0,1) for j in(-1,0,1) for k in range(-d,d+1)); D={p for p in a if not near(b,p,3)}; seen=set(); K=[]
for p in D:
    if p in seen: continue
    st=[p]; seen.add(p); c=[]
    while st:
        q=st.pop(); c.append(q)
        for i in(-1,0,1):
            for j in(-1,0,1):
                for k in range(-3,4):
                    e=(q[0]+i,q[1]+j,q[2]+k)
                    if e in D and e not in seen: seen.add(e); st.append(e)
    K.append(c)
K.sort(key=len,reverse=True); print('塊',len(K),'失った升',len(D))
for c in K[:9]:
    if len(c)<12: break
    e=[p for p in c if any((p[0]+i,p[1]+j,p[2]+k) in b for i in range(-3,4) for j in range(-3,4) for k in range(-3,4))][:400]
    G={}
    for p in e: G.setdefault((p[0]//6,p[1]//6),[]).append(p)
    print(len(c),'升 真ん中',sum(p[0] for p in c)*2//len(c),sum(p[1] for p in c)*2//len(c),'入口',[(v[0][0]*2,v[0][1]*2,v[0][2],len(v)) for v in sorted(G.values(),key=len,reverse=True)[:6]])
