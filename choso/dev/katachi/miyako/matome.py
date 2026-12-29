#!/usr/bin/env python3
"""aruku_mina.sh の結果をまとめる：matome.py。範囲の箱をまたぐ物は、どれか一つの箱で着ければ着けるとする"""
import json,os,re,pathlib
T=os.environ['TMPD'];B={};H=pathlib.Path(__file__).parent
for l in (H/'aruku_mina.sh').read_text().split("<<'L'\n")[1].splitlines():
    q=l.split()
    if len(q)==3 and os.path.exists(f'{T}/ng_{q[0]}.json'): B[q[0]]=([float(v) for v in q[1].split(',')],set(json.load(open(f'{T}/ng_{q[0]}.json'))['ng']),json.load(open(f'{T}/ar_ato_{q[0]}.json')),set(json.load(open(f'{T}/mae_{q[0]}.json'))['R']))
A=set().union(*[b[1] for b in B.values()]);R=[]
for q in A:
    x,z=map(float,q.split(' ')[1:3]); ok=any(q not in b[1] and q not in b[2]['R'] and b[0][0]+4<x<b[0][2]-4 and b[0][1]+4<z<b[0][3]-4 for b in B.values())
    if not ok: R.append(q)
print('範囲',len(B),'／13 か所以上で完全','前に着けて、今はどの範囲からも着けない',len(R),'埋まる',sum(len(b[2]['B']) for b in B.values()));print('\n'.join(R))
json.dump(R+[e for b in B.values() for e in b[2]['B']],open(T+'/matome.json','w'))
