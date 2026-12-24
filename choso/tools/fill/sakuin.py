#!/usr/bin/env python3
"""品だけが変わった時に、焼いてある index.json の品の欄だけを、設計の物へ差し替える（場面の置き物・敵・灯が変わった時は sashikae.py と pack_world.py --out を使う）。
  python tools/fill/sakuin.py <今の index.json> <design/regions の道> <出す index.json>      品のほかに違いがあれば止まる（焼く時に灯の部品から足された火は、違いに数えない）"""
import sys,json,glob,os
def main(f,D,out):
    I=json.load(open(f)); S={s['id']:s for g in glob.glob(D+'/*_ume.json') for s in json.load(open(g))['sites']}; n=0; ng=[]
    for s in I['sites']:
        q=S.get(s['id'])
        if q is None: continue
        if s.get('foes')!=q.get('foes') or any(l not in (s.get('life') or []) for l in q.get('life') or []) or [round(s['x'],3),round(s['z'],3)]!=[round(q['x'],3),round(q['z'],3)]: ng.append(s['id'])
        if (s.get('items') or [])!=(q.get('items') or []): s['items']=q.get('items') or []; n+=1
    assert not ng,('品のほかも違う',len(ng),ng[:5]); ids=[i['id'] for s in I['sites'] for i in s.get('items') or []]; import collections; d=[k for k,c in collections.Counter(ids).items() if c>1]; assert not d,('番号の重なる品',len(d),d[:12])
    open(out+'.t','w').write(json.dumps(I,ensure_ascii=False,separators=(',',':'))); os.replace(out+'.t',out); print('品を差し替えた場面',n,'品の数',len(ids))
if __name__=='__main__': main(*sys.argv[1:4])
