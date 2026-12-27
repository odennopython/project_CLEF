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
        C['品']+=1; i['name']={'key':KEY.get(i.get('name'),'鍵'),'flask':'回復薬','echo':'名残'}.get(i['kind']); i.pop('text',None); i.pop('na',None)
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
r('<title>潮葬 CHOSO','<title>DROVVN'); r('>始める<','>はじめる<'); r('>整える<','>設定<'); r('触れて戻る','タップで再開'); r('題名へ戻る','タイトルへ戻る'); r('まだ、潮の中','読み込み中'); r('潮を待つ','読み込み中'); r('aria-label="潮葬"','aria-label="DROVVN"')
h=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1海が退き、沈んだ国が現れた。死にきれぬ者の名を知り、葬れ。三人称視点のアクション。',h)
import drovvn,re as _r
i9=h.index('<h1 id="dai"'); j9=h.index('</h1>',i9); h=h[:i9]+'<h1 id="dai" aria-label="DROVVN"><svg viewBox="0 0 2120 1000" aria-hidden="true">'+drovvn.dai()+'</svg>'+h[j9:]
h=_r.sub(r'<link rel="(?:apple-touch-)?icon"[^>]*>','',h).replace('</title>','</title><link rel="icon" href="assets/ui/icon-192.png"><link rel="apple-touch-icon" href="assets/ui/icon-180.png"><meta name="apple-mobile-web-app-title" content="DROVVN"><meta property="og:title" content="DROVVN"><meta property="og:description" content="海が退き、沈んだ国が現れた。死にきれぬ者の名を知り、葬れ。"><meta property="og:image" content="https://odennopython.github.io/project_soul/assets/ui/og.jpg"><meta name="twitter:card" content="summary_large_image">',1)
h=h.replace('</style><script type="importmap">',drovvn.CSS+'#big b.hitoji{width:min(calc(var(--vh)*42),190px)}#big b.hitoji svg{display:block;width:100%;fill:#efe8d8;filter:drop-shadow(0 2px 14px #000a)}#jobun{position:fixed;left:0;right:0;top:calc(var(--vh)*44);z-index:6;text-align:center;pointer-events:none;font-size:clamp(19px,calc(var(--vw)*2.7),26px);letter-spacing:.2em;color:#efe8d8;text-shadow:0 0 12px #000,0 1px 3px #000;opacity:1;transition:opacity .6s}</style><script type="importmap">',1)
q=O+'/index.html'; open(q,'w',encoding='utf8').write(h); m=rd('manifest.webmanifest'); m['name']='DROVVN'; m['short_name']='DROVVN'; m['icons']=[{'src':f'assets/ui/icon-{n}.png','sizes':f'{n}x{n}','type':'image/png','purpose':u} for n in (192,512) for u in ('any','maskable')]; wr('manifest.webmanifest',m); print('残り',set(re.findall('[^>"]*(?:潮|残響|題名|葬)[^<"]{0,20}',re.sub('/\\*.*?\\*/','',h,flags=re.S))))
# はじまりの島の山道（村 → 頂の大聖堂）。行きも帰りも25秒、誰も居なかった（docs/45）。行きは待つ者、帰りは司教が倒れたので上がって来る者
rO=lambda p: json.load(open(O+'/'+p,encoding='utf8'))
w5=rO('assets/world/index.json'); s5=next(s for s in w5['sites'] if s['id']=='shima_nanzan')
for k,x,z,a,ro,wh in [
 ('axe',-1144.2,1945.5,2.8,'石段の砂を掃く。背を向けている',None),
 ('spear',-1123,1946.4,-1.5,'曲がり角で、登って来る者を止める',None),('axe',-1117.4,1944.2,-1.4,'槍の後ろで待つ',None),
 ('axe',-1100.6,1930,3.0,'石段に腰を折って休む',None),
 ('axe',-1099,1906,3.1,'主が倒れたので上がって来る','slain:boss_oldrek'),('hound',-1099,1912,3.1,'先を走る','slain:boss_oldrek'),
 ('spear',-1129,1947,1.5,'主が倒れたので上がって来る','slain:boss_oldrek'),('axe',-1133,1948,1.5,'槍に付いて行く','slain:boss_oldrek'),
 ('axe',-1077.5,1959.4,-.8,'村の東の下りを上がって来る',None),('hound',-1084,1964.6,-.8,'先を走る',None),
 ('hound',-1138,1959,3.1,'石段を嗅ぐ','slain:boss_oldrek')]:
    f={'k':k,'x':round(x-s5['x'],2),'z':round(z-s5['z'],2),'a':a,'role':ro}
    if wh: f['when']=wh
    s5['foes'].append(f)
wr('assets/world/index.json',w5)
w6=rO('assets/world/index.json')
for s6 in w6['sites']:
    if s6['id']=='shio_b_ferryman': s6['name']='渡し場'
wr('assets/world/index.json',w6)
# 足裏のサキガケは一対一：場の中の船長と、対岸の弓は、倒した後に出る（docs/46）
w7=rO('assets/world/index.json'); s7=next(s for s in w7['sites'] if s['id']=='shimo_kagami')
for f7 in s7['foes']:
    if f7['k'] in ('captain','archer'): f7['when']='slain:boss_shimo_zou'
wr('assets/world/index.json',w7)
# 名（na.py、docs/47-na.md）。いちばん後に載せる
import na; w9=rO('assets/world/index.json')
for g in w9['regions']: g['name']=na.CHI.get(g['name'],g['name'])
for b in w9['bells']: b['name']=na.KANE[b['id']]; b['region']=na.CHI.get(b.get('region'),b.get('region'))
for s in w9['sites']:
    if s.get('name'): s['name']=na.TOKO[s['id']]
    if s.get('region') in na.CHI: s['region']=na.CHI[s['region']]
    N9={**{'boss_'+k:v for k,v in na.KATAKI.items()},**na.NUSHI}
    if s.get('boss') and s['boss']['k'] in N9: s['boss']['name']=N9[s['boss']['k']]
    for f in s.get('foes',[]):
        if f.get('name') and f['k'] in N9: f['name']=N9[f['k']]
wr('assets/world/index.json',w9); print('名',[g['name'] for g in w9['regions']],[g['name'] for g in w9['bells']][:4])
