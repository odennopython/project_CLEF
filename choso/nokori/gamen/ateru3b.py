#!/usr/bin/env python3
"""題字の戻り直し：武具・地図を開くと body の playing が外れ、題字（#dai）が画の上に戻っていた。始めた後は二度と出さない印（hajimeta）に付け替える"""
import sys
G=sys.argv[1]; W='--write' in sys.argv; OUT=next((a[6:] for a in sys.argv if a.startswith('--out=')),G); L={'index.html':[('.playing #dai{opacity:0}.playing #dai .mi{','.hajimeta #dai{opacity:0}.hajimeta #dai .mi{'),('.playing #dai:before{opacity:0;','.hajimeta #dai:before{opacity:0;')],'js/game.js':[("b.add('playing', 'hajime');","b.add('playing', 'hajime', 'hajimeta');")]}
R={}; bad=0
for f,p in L.items():
    s=open(f'{G}/{f}',encoding='utf-8').read()
    for a,b in p:
        if s.count(a)!=1: bad+=1; print('当たらない',s.count(a),f,a)
        s=s.replace(a,b)
    R[f]=s
if bad: print('何も書いていない'); sys.exit(1)
print('全部当たる')
if W:
    import os
    for f,s in R.items(): os.makedirs(os.path.dirname(f'{OUT}/{f}') or '.',exist_ok=True); open(f'{OUT}/{f}','w',encoding='utf-8').write(s)
    print('書いた',OUT)
