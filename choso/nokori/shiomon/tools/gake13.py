#!/usr/bin/env python3
"""崖の縁に置かれて落ちる敵を、役の読める床へ移す（便13b）。  gake13.py <regionsの道> <index.jsonの道>
design と 焼いた世界の両方の「敵の置き場所」だけを書き換える。書き方(字下げ・詰め)は元のまま。"""
import json,sys,glob,os
R,I=sys.argv[1:3]
# 場所, 種, 役の一部, 書き換え
N=[
('shima_cathedral','spear','裏口',dict(x=7.19,z=-45.94)),
('shima_nanzan','spear','手すり',dict(x=-6.5,z=-4.5)),
('ume_kuro_4','spear','丘を回る',dict(x=-7,z=-17,a=5.35,job={'k':'march','path':[[-7,-17,1],[-12.5,-9.5],[-15,-1],[-17,7.5,1]]})),
('ashi_kiri_kudari','reedknight','溝の出口',dict(x=6.11,z=13.66)),
('shimo_hashira2','axe','氷の上の段',dict(x=9,z=-4.6,y=0.0,role='氷の段の、上り口を守る')),
('shima_kitahama','hound','羊の塚',dict(x=41,z=20.4)),
('hashi_shimo_6','axe','橋の縄',dict(x=9.43,z=-13.22)),
]
def kakikae(d,ran):
    n=[]
    for s in d.get('sites',[]):
        for i,(sid,k,r,c) in enumerate(N):
            if s['id']!=sid: continue
            for f in s.get('foes',[]):
                if f['k']==k and (r in f.get('role','') or f.get('role')==c.get('role')):
                    f.update(c); n.append(i)
    return n
def yomu(p):
    t=open(p,encoding='utf-8').read(); return t,json.loads(t)
def kata(t,d):          # 元の書き方のまま書き出した文字。元の書き方が分からなければ止まる
    for kw in (dict(separators=(',',':')),dict(indent=1),dict(indent=2),dict(),dict(indent=1,separators=(',',':'))):
        for asc in (False,True):
            for tail in ('','\n'):
                if json.dumps(json.loads(t),ensure_ascii=asc,**kw)+tail==t: return json.dumps(d,ensure_ascii=asc,**kw)+tail
    raise SystemExit('★書き方が読めない。何も書かずに止まった')
a=set();W=[]
for p in sorted(glob.glob(os.path.join(R,'*.json'))):
    t,d=yomu(p)
    if not isinstance(d,dict): continue
    n=kakikae(d,0)
    if n: W.append((p,kata(t,d)));a|=set(n);print(os.path.basename(p),len(n))
t,d=yomu(I);n=kakikae(d,0);W.append((I,kata(t,d)));miss=[N[i][0] for i in range(len(N)) if i not in a or i not in n]
if miss: raise SystemExit('★見つからない敵がある。何も書かずに止まった：'+' '.join(miss))
for p,s in W: open(p,'w',encoding='utf-8').write(s)
print('敵の置き場所を直した',len(n))
