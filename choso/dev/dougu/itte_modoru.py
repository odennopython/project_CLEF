#!/usr/bin/env python3
# te/itte_modoru.js の控えの突き合わせ：itte_modoru.py <返さない形の出力…> -- <返す形の出力…>　返さない形で描かれていたのに、返す形で描かれない種類（と、数が半分より減った種類）を、鐘と周ごとに出す
import sys,json
A=sys.argv[1:];i=A.index('--')
def yomu(L):
    d={}
    for f in L:
        for l in open(f,encoding='utf8'):
            if l.startswith('控え'): d.update(json.loads(l[2:]))
    return d
a,b=yomu(A[:i]),yomu(A[i+1:]);n=ng=0
for k,v in b.items():
    m=a.get(k.split('#')[0]+'#1')
    if not m: continue
    n+=1;M={t[0]:t for t in m['T']};L=[]
    for t in v['T']:
        q=M.get(t[0])
        if q and q[2] and not t[2]: L.append(f'{t[0]} {q[2]}→0')
        elif q and t[2]<q[2]*.5 and q[2]>3: L.append(f'{t[0]} {q[2]}→{t[2]}')
    if set(M)-{t[0] for t in v['T']}: L.append('置いた種類が無い '+' '.join(set(M)-{t[0] for t in v['T']}))
    if any(abs(x-y)>.3 for x,y in zip(m['atari'],v['atari'])): L.append('当たりの高さが違う '+' '.join(f'{x}→{y}' for x,y in zip(m['atari'],v['atari']) if abs(x-y)>.3)[:120])
    if v['sina']<m['sina']: L.append(f"品 {m['sina']}→{v['sina']}")
    if v['hito']<m['hito']-2: L.append(f"人 {m['hito']}→{v['hito']}")
    if L: ng+=1;print('×',k,'｜'.join(L))
print(f'比べた {n}　食い違い {ng}')
