# 資料の言葉：python3 shiryou.py <元の一式> <書き出し先>。書き出し先には、変わった物だけを置く
import json,sys,os,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from hyou import *; from kouka import *; import ji
M,O=sys.argv[1:3]
def rd(p): return json.load(open(M+'/'+p,encoding='utf8'))
def wr(p,o):
    q=O+'/'+p; os.makedirs(os.path.dirname(q),exist_ok=True); open(q,'w',encoding='utf8').write(o if isinstance(o,str) else json.dumps(o,ensure_ascii=False,separators=(',',':')))
w=rd('assets/world/index.json'); n0=len(json.dumps(w,ensure_ascii=False).encode()); C={'品':0,'物語の紙':0}
for g in w['regions']: g['name']=REGION[g['name']]
for b in w['bells']: b['name']=BELL.get(b['name'],b['name']); b['region']=REGION.get(b.get('region'),b.get('region'))
for s in w['sites']:
    nm=s.get('name')
    if nm:
        k=nm.replace(' ','＿')
        if k in SITE and (s.get('kind') in('legacy','dungeon') or nm[-1] in '村町'): s['name']=SITE[k]
        else: del s['name']
    if s.get('region') in REGION: s['region']=REGION[s['region']]
    for q in('sc','after'): 
        if q=='sc' and isinstance(s.get('sc'),list) or q=='after': s.pop(q,None)
    if s.get('boss'): k=s['boss']['k'].replace('boss_',''); s['boss']['name']=BOSS.get(k,s['boss'].get('name'))
    for f in s.get('foes',[]):
        if f.get('job'): f.pop('role',None)
        if isinstance(f.get('named'),str): f['named']=1
        k=f['k'].replace('boss_','')
        if f.get('name'): f.pop('name') if k not in BOSS else f.__setitem__('name',BOSS[k])
    I=[]
    for i in s.get('items',[]):
        if i['kind']=='lore' and not i.get('gear'): C['物語の紙']+=1; continue
        C['品']+=1; i['name']={'key':KEY.get(i.get('name'),'鍵'),'flask':'回復薬','echo':'魂'}.get(i['kind']); i.pop('text',None); i.pop('na',None)
        if i['name'] is None: i.pop('name')
        I.append(i)
    if 'items' in s: s['items']=I
    for m in s.get('mech',[]):
        for q in('then',):
            if isinstance(m.get(q),str) and re.search('[ぁ-ん]',m[q]): m.pop(q)
wr('assets/world/index.json',w); print('index.json',n0,'→',os.path.getsize(O+'/assets/world/index.json'),C)
a=rd('assets/arsenal/pick.json')
for k,v in a['weapon'].items():
    v['name'],t=BUKI[k][0],KOUKA[k]; v.pop('text',None)
    for x in v['answers']:
        if x['by']=='癖': x['text']=t
for k,v in a['class'].items(): v['name'],v['rule'],v['tame']=KATA[k][0],*KATA2[k]
for k,v in a['skill'].items(): v['name'],v['answer']=WAZA[k][0],WAZA2[k]; v.pop('text',None)
for k,v in a['charm'].items(): v['name'],v['text']=MAMORI[k][0],MAMORI2[k]
wr('assets/arsenal/pick.json',a)
# 頁：題字と、題名の画面
h=open(M+'/index.html',encoding='utf8').read() if len(sys.argv)<4 else open(sys.argv[3],encoding='utf8').read()
def r(a,b,n=None):
    global h
    if a not in h: print('頁に無い',a[:50]); return
    h=h.replace(a,b)
r('<title>潮葬 CHOSO','<title>海鳴り'); r('>始める<','>はじめる<'); r('>整える<','>設定<'); r('触れて戻る','タップで再開'); r('題名へ戻る','タイトルへ戻る'); r('まだ、潮の中','読み込み中'); r('潮を待つ','読み込み中'); r('aria-label="潮葬"','aria-label="海鳴り"')
h=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1海が引いて現れた島を舞台にした、三人称視点のソウルライク・アクション。',h)
d,x=ji.line('yuji-syuku','400','海鳴り',size=720,gap=-20); k=re.search(r'<path id="dj" d="[^"]*"/>',h).group(0); h=h.replace(k,f'<path id="dj" transform="translate({(2120-x)/2:.0f},120)" d="{d}"/>')
q=O+'/index.html'; open(q,'w',encoding='utf8').write(h); m=rd('manifest.webmanifest'); m['name']=m['short_name']='海鳴り'; wr('manifest.webmanifest',m); print('残り',set(re.findall('[^>"]*(?:潮|残響|題名|葬)[^<"]{0,20}',re.sub('/\\*.*?\\*/','',h,flags=re.S))))
