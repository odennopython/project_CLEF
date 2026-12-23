#!/usr/bin/env python3
"""選んだ武具だけを、一つずつ読める形に詰める：tools/light.sh python3 tools/arsenal/pack.py
  元：design/arsenal（言葉と値）、game/assets/arsenal/<種>.bin（形）、mat/（質感 512）
  先：game/assets/arsenal/pick.json（選んだ物の表と、世界の品との対応）、w/<id>.bin（形ひとつ）、m/<材>_{d,n}.webp（質感 256）
  絵（i/<id>.webp）は tools/arsenal/icon.cjs が撮る。選び方と理由は tools/arsenal/pick.py"""
import json,os,sys,glob
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H); R=os.path.join(H,'../..'); A=os.path.join(R,'game/assets/arsenal')
from pick import WEAPON,NPC,CHARM,NEWCHARM,SKILL
from place import place
J=lambda n:{x['id']:x for x in json.load(open(f'{A}/data/{n}.json'))['items']}
W,C,S,K,SP=J('weapons'),J('classes'),J('skills'),J('charms'),J('spirits'); os.makedirs(A+'/w',exist_ok=True); os.makedirs(A+'/m',exist_ok=True)
keep=('id','name','class','tier','dmg','stam','poise','trait','push','answers','skill','region','text'); out={'weapon':{},'class':{},'skill':{},'spell':{},'charm':{},'spirit':{}}; idx={}; size=0; used=set()
# 動きの質感に要る材（結晶：塩・氷・骨・貝・燠）
LAYER=['steel','iron','brass','wood','leather','rope','bone','salt','basalt','ice','coral','cloth','gold','glass','stone','ember']; MATOF={'gold':'brass','glass':'ice','ember':'basalt'}
for i in list(WEAPON)+[n for n in NPC if n not in WEAPON]:
    w=W[i]; c=w['class']; idx.setdefault(c,json.load(open(f'{A}/{c}.json'))); e=idx[c][i]; b=open(f'{A}/{c}.bin','rb').read()[e['o']:e['o']+e['v']*28+e['i']*2]; assert len(b)==e['v']*28+e['i']*2
    open(f'{A}/w/{i}.bin','wb').write(b); size+=len(b); q={k:w[k] for k in keep}; q.update({k:v for k,v in WEAPON.get(i,{}).items() if k!='x'}); q['dmg']=round(q['dmg']*WEAPON.get(i,{}).get('x',1),1); q['m']={k:e[k] for k in ('v','i','len','lo','hi','mats')}; used|=set(e['mats'])|{0,1}
    if i not in WEAPON: q['npc']=1
    s=q['skill']; q['answers']=[a for a in q['answers'] if a['by']=='癖']; out['weapon'][i]=q; out['class'][c]={k:C[c][k] for k in ('id','name','rule','push','sound','haptic')}; out['skill'][s]={**{k:v for k,v in S[s].items() if k not in ('ready','state','answerKey')},**SKILL.get(s,{})}
for f in os.listdir(A+'/w'):
    if f[:-4] not in out['weapon']: os.remove(f'{A}/w/{f}')
for i,ic in CHARM.items():
    q=out['charm'][i]={k:K[i][k] for k in ('id','name','fx','region','text')}; q['ic']=ic if isinstance(ic,str) else ic[0]
    if not isinstance(ic,str): q['fx']=ic[1]
for c in NEWCHARM: out['charm'][c['id']]=c
from PIL import Image
for m in sorted({MATOF.get(LAYER[u],LAYER[u]) for u in used}|{'salt','ice','bone','coral','basalt'}):
    for k in 'dn':
        p=f'{A}/m/{m}_{k}.webp'
        if not os.path.exists(p): Image.open(f'{A}/mat/{m}_{k}.webp').resize((256,256),Image.LANCZOS).save(p,quality=88,method=6)
        size+=os.path.getsize(p)
out['place'],out['boss'],rep=place(out['weapon'],out['charm']); json.dump(out,open(A+'/pick.json','w'),ensure_ascii=False,separators=(',',':'))
print('武器',len(WEAPON),'護符',len(out['charm']),'技',len(out['skill']),'形と質感',round(size/1e6,1),'MB 表',os.path.getsize(A+'/pick.json')//1000,'KB'); print(rep)
