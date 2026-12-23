"""対抗表：今ある数を数えて docs/14-parity.md を書く。設計だけの物と、遊べる物を分けて数える。"""
import json, glob, os, re, numpy as np
R=os.path.dirname(os.path.abspath(__file__))+'/..'; P=json.load(open(R+'/design/parity.json')); J=lambda p,d=None: json.load(open(R+'/'+p)) if os.path.exists(R+'/'+p) else d
plan={i['k']:0 for i in P['items']}; play=dict(plan)
sites=[s for f in glob.glob(R+'/design/regions/*.json') for s in json.load(open(f)).get('sites',[])]
foes=[f['k'] for s in sites for f in s.get('foes',[])]; plan['bells']=sum('bell' in s for s in sites); plan['legacy']=sum(s.get('kind')=='legacy' for s in sites); plan['dungeons']=plan['legacy']+sum(s.get('kind')=='dungeon' for s in sites); b={k for k in foes if k.startswith('boss')}; plan['bosses']=plan['bosses_unique']=len(b); plan['foes']=len(set(foes)-b); plan['sites']=len(sites); plan['elites']=sum(bool(f.get('named')) for s in sites for f in s.get('foes',[])); plan['npcs']=sum(s.get('kind')=='npc' for s in sites)
for k,f in dict(weapons='weapons',armor_sets='armor',spells='spells',skills='skills',charms='charms',spirits='spirits').items():
    d=J(f'design/arsenal/{f}.json',[]); d=d if isinstance(d,list) else d.get('items',[]); plan[k]=len(d); play[k]=sum(bool(x.get('ready')) for x in d)
c=J('design/arsenal/classes.json',[]); c=c if isinstance(c,list) else c.get('items',[]); plan['weapon_classes']=len(c); play['weapon_classes']=sum(bool(x.get('ready')) for x in c)
m=J('design/music.json',{}); plan['music_min']=round(sum(t.get('sec',0) for t in m.get('tracks',[]))/60,1); play['music_min']=round(sum(t.get('sec',0) for t in m.get('tracks',[]) if t.get('ready'))/60,1)
if os.path.exists(R+'/build/world.npz'):
    w=np.load(R+'/build/world.npz'); h=w['h']; g=np.hypot(*np.gradient(h,2)); plan['area']=round(float(((h>-1.15)&(g<1.1)).sum()*4/1e6),1)
# 遊べる数：game/ に実際に載っている物
play.update(J('design/playable.json',{}))
# 広さ・見つかる物・体験の種類は、中身を確かめる tools/count_world.py の数を使う（書いた人の申告を使わない）
import sys; sys.path.insert(0,R+'/tools'); import count_world as CW; _,_,Q=CW.main()
plan.update(area=round(Q['area'],1),sites=Q['finds'],modality=Q['kinds'],npcs=Q['people'][0]); play.update(area=round(Q['area'],1),sites=Q['finds_live'],modality=Q['kinds'],npcs=Q['people'][1])
o=['# 対抗表 — エルデンリングに並び、超える','',P['rule']+'。','','「設計」はデータとして存在する数、「遊べる」は今の版で実際に触れる数。相手の数は集計サイトによるもので公式ではない。','','| 項目 | エルデンリング | 目標 | 設計 | 遊べる | 達成 |','|---|---:|---:|---:|---:|---:|']
for i in P['items']: s=f"[{i['er']}]({i['src']})" if i['src'] else i['er']; o.append(f"| {i['name']} | {s} | {i['target']} | {plan[i['k']]} | {play[i['k']]} | {min(100,100*play[i['k']]/i['target']):.0f}% |")
o+=['','## 質の目標（数では測れないもの）','','| 項目 | 目指すこと | 確かめ方 |','|---|---|---|']+[f"| {q['name']} | {q['aim']} | {q['test']} |" for q in P['quality']]+['']
open(R+'/docs/14-parity.md','w').write('\n'.join(o)); print('\n'.join(o[6:24]))
