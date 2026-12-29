# 文章の監査：由来・効果・書き置き・調べる文。python3 k5.py <形>
import json,re,sys,glob,collections
O=sys.argv[1]; J=json.load(open(O+'/assets/arsenal/pick.json',encoding='utf8')); y=open('js_t/yurai.js',encoding='utf8').read(); ng=[]
Y=dict(re.findall(r'"?(\w+)"?: ?[\'"]([^\'"]+)[\'"]',y[y.index('YURAI ='):]))
W=J['weapon']; C=J['charm']; G=re.findall(r"(\w+): \{(?: yo: '(\w+)',)? name: '([^']+)'",open('js_t/gaitou.js',encoding='utf8').read())
for i,w in W.items():
    if i not in Y: ng.append('由来なし 武器 '+w['name'])
for i,c in C.items():
    if i not in Y: ng.append('由来なし 守り '+c['name'])
for i,_,n in G:
    if i not in Y: ng.append('由来なし 防具 '+n)
names=collections.Counter([w['name'] for w in W.values()]+[c['name'] for c in C.values()]+[n for *_,n in G]); ng+=['名の重なり '+k for k,v in names.items() if v>1]
k=open('nana/kakioki.js',encoding='utf8').read(); K=[t for m in re.findall(r"\['\w+', ('.+?')\],?\n",k[k.index('const KUSE'):k.index('const TSUZUKI')].replace(' ];',',\n')) for t in re.findall(r"'([^']+)'",m)]; T=[t for m in re.findall(r"\['[^']+', '(?:shio|ashi|oto|kuro|sake|shimo)', (.+?)\](?:,|\s\])",k) for t in re.findall(r"'([^']+)'",m)]; D=re.findall(r"'([^']+)'",k[k.index('const DOKO'):k.index('const h01')]); sb=open('nana/shiraberu_def.mjs',encoding='utf8').read(); B=re.findall(r"'([^']+)'",sb[sb.index('['):])
A={'由来':list(Y.values()),'癖':K,'続き':T,'在りか':D,'場面':B}; print({a:len(b) for a,b in A.items()})
al=[(a,t) for a,b in A.items() for t in b]; c=collections.Counter(t for _,t in al); ng+=['文の重なり '+t for t,v in c.items() if v>1]
BAN=['静かに','まるで','かのよう','永遠','運命','物語','——','…。','記憶','囁','紡','宿る','佇','彼方','誰も知らない','語り継','そっと','かつて','という。','だろうか','いつしか','今もなお','やがて']
for a,t in al:
    for b in BAN:
        if b in t: ng.append(f'決まり文句「{b}」 {a} {t}')
    if a!='癖' and len(t)>46: ng.append(f'長い {len(t)} {a} {t}')
    if a in('由来','場面') and not t.endswith(('。','」','）','.')): ng.append(f'終わり {a} {t}')
# 似た書き出し・同じ型の使い過ぎ
h=collections.Counter(t[:4] for a,t in al if a in('由来','場面')); ng+=[f'書き出し「{x}」{v}回' for x,v in h.items() if v>=5]
e=collections.Counter(re.split('[。、]',t.rstrip('。'))[-1][-5:] for a,t in al if a in('由来','場面')); ng+=[f'結び「{x}」{v}回' for x,v in e.items() if v>=5]
for i,w in W.items():
    t=' '.join(q['text'] for q in w.get('answers',[]))
    if not t.strip(): ng.append('効果の文なし '+w['name'])
print('不合格',len(ng)); print('\n'.join(ng[:60]))
