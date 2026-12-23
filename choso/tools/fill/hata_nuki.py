"""焼き上がった索引から、壊れた旗を抜く：python tools/fill/hata_nuki.py <game の道>。場面の旗は、布の高さと竿の高さを取り違えていて、縦8mの白い板に見える（2026-12-24）。
fill.py を直した後の *_ume.json では起きないので、その前に焼いた版だけに使う。拠点の life から、高さ2.4mを超える flag（y の無い物）を外すだけ"""
import json,sys,os
f=sys.argv[1]+'/assets/world/index.json'; J=json.load(open(f)); n=0
for s in J['sites']:
    L=s.get('life')
    if not L or not s['id'].startswith(('ume_','itadaki','hashi','michi')): continue
    k=[l for l in L if not(l['k']=='flag' and l.get('h',0)>2.4 and 'y' not in l)]; n+=len(L)-len(k); s['life']=k
t=open(f).read(200); json.dump(J,open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f); print('外した旗',n)
