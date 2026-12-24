"""葬った後の変化（ato）を、世界の資料へ入れる：python3 tools/ato_ireru.py <index.json> [design/ato.json]
正は design/ato.json。世界を焼き直して index.json を作り直したら、もう一度回す（回し直しても同じ結果）。形は docs/27-core.md §13 と game/js/ato.js の頭
--tane  185拠点の after の文を、種ごとに数えて出す（まだ動いていない文の一覧）"""
import json,math,os,re,sys
f=sys.argv[1]; src=next((a for a in sys.argv[2:] if a.endswith('.json')),os.path.join(os.path.dirname(os.path.abspath(__file__)),'../design/ato.json'))
KIND={'hito','hi','kemuri','inochi','oto','to','kiri','mono','utsu','hikari','tomaru'}
D=json.load(open(src)); raw=open(f).read(); J=json.loads(raw); S={s['id']:s for s in J['sites']}; bosses={q['k']:s['id'] for s in J['sites'] for q in s.get('foes',[]) if q['k'].startswith('boss_')}; gates={g['id'] for g in J['gates']}; rung={a['id'] for L in D['sites'].values() for a in L if a['k']=='utsu'}
for s in J['sites']: s.pop('ato',None)
bad=[]
def put(i,L):
    if i not in S: bad.append(f'拠点が無い {i}'); return
    for a in L:
        if a['k'] not in KIND: bad.append(f"{i} 知らない種 {a['k']}")
        for c in a['when'].split('&'):
            k,_,v=c.lstrip('!').partition(':')
            if k=='slain' and v not in bosses or k=='rung' and v not in rung or k not in('slain','laid','known','rung'): bad.append(f'{i} 起きない条件 {c}')
        for g in a.get('g',[]):
            if g not in gates: bad.append(f'{i} 門が無い {g}')
    S[i].setdefault('ato',[]).extend(L)
for i,L in D['sites'].items(): put(i,L)
# 同じ文の拠点（塩の花が一輪立ち、まわりの灯がともる）は、文から起こす。灯の数と並びは場所ごとに変わる
n=0
for s in J['sites']:
    if s['id'] in D['sites'] or '塩の花が一輪立ち' not in s.get('after',''): continue
    b=next((q for q in s['foes'] if q['k'].startswith('boss_')),None)
    if not b: bad.append(f"{s['id']} 主が居ない"); continue
    h=sum(map(ord,s['id'])); m=5+h%4; r=min(s['r']*.55,9+h%7); w='slain:'+b['k']; x,z=b['x'],b['z']
    put(s['id'],[dict(when=w,k='mono',add=[dict(m='flower_shell',x=round(x,2),z=round(z,2),h=0,a=h%6,s=3.2)]),dict(when=w,k='hi',do='on',add=[[round(x+math.sin(h+t*6.283/m)*r*(.8+.4*((h>>t)%2)),1),round(z+math.cos(h+t*6.283/m)*r*(.8+.4*((h>>t)%2)),1),.5+.25*((h>>t)%3),9] for t in range(m)]+[[round(x,2),round(z,2),1.1,14,[.72,.86,1]]])]); n+=1
if bad: print(*bad,sep='\n'); sys.exit(1)
out=json.dumps(J,ensure_ascii=False,separators=(',',':')); open(f+'.t','w').write(out+('\n' if raw.endswith('\n') else '')); os.replace(f+'.t',f)
A=[s for s in J['sites'] if s.get('after')]; K=[s for s in J['sites'] if s.get('ato')]; print(f"after の文 {len(A)}・動く拠点 {len(K)}（手で書いた {len(D['sites'])}、文から {n}）・変化 {sum(len(s['ato']) for s in K)}・文だけの拠点 {len([s for s in A if not s.get('ato')])}")
if '--tane' in sys.argv:
    P=[('hi 灯がともる',r'灯.{0,8}(とも|点|つ[くき])|火が(入|とも)|灯が見える|篝'),('hi 消える・色が変わる',r'(灯|火|赤|光).{0,10}(消え|白く|落ち|低い)'),('hito 去る・動かない',r'去(る|り)|居なくな|立ち去|動かな|伏せ|整列|止まり'),('oto 鳴る・止む',r'鳴|音|沈黙|止む|静|寝息|応える|節'),('to・道',r'開|通れ|橋|道|渡れ|上がれ|梯子|つなが'),('水（潮・溜まり）',r'水|潮|湯|濠|池|流れ|澱み'),('kemuri・kiri',r'煙|霧|湯気|噴気|晴れ|灰'),('inochi 花・鳥・獣',r'花|草|芽|緑|葉|実|鳥|鴎|鷺|海猫|獣|魚|蛙|虫|狼|蟹|鵜|蜂|宿借り|群れ'),('mono 残る・並ぶ・現れる',r'残|現れ|並|置|積|立て|一つ増え|一枚|一本|一足|結ばれ|顔を出す'),('muki 向き・形が変わる',r'向|傾|畳|裏返|揃')]; Z={}
    for s in A: Z.setdefault(next((n for n,r in P if re.search(r,s['after'])),'ほか'),[]).append(s)
    for k,L in sorted(Z.items(),key=lambda q:-len(q[1])): print(f"{len(L):4d} {k}  動く {sum(1 for s in L if s.get('ato'))}"); [print('      ',s['id'],s['after'][:50]) for s in L if not s.get('ato')][:0]
