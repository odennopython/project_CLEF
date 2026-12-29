#!/usr/bin/env python3
"""歩きの検査（aruku.sh）で着けなくなった物・埋まった物のまわりを「建てない所」に足す：yokeru.py → yokeru.json [[x,z,半径]…]。同じ物が続けて出たら半径を広げる"""
import json, os, pathlib
T=os.environ['TMPD']; f=pathlib.Path(__file__).parent/'yokeru.json'; Y=json.loads(f.read_text()) if f.exists() else []
a=json.load(open(T+'/ar_mae.json')); b=json.load(open(T+'/ar_ato.json')); A=set(a['R']); L=[q for q in b['R'] if q not in A]+b['B']; n=0
for q in sorted(set(L)):
    _,x,z,*_=q.split(' '); x,z=float(x),float(z); o=next((p for p in Y if abs(p[0]-x)<1.5 and abs(p[1]-z)<1.5),None)
    if o: o[2]=min(34,o[2]+6)
    else: Y.append([x,z,8]); n+=1
f.write_text(json.dumps(Y,separators=(',',':'))); print('足した',n,'計',len(Y))
