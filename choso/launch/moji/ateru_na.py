#!/usr/bin/env python3
"""画面に出る名を替える。番号（id）は変えない。使い方：python3 ateru_na.py <組み立てた形>
assets/world/index.json の鐘・地・主の名と、js/stand.js の主の名を na.json のとおりに替える。
kumi.sh の中では、awase.mjs の後、pack_start.mjs の前に一度呼ぶ。前の名とも後の名とも違う物があれば、何も書かずに止まる。二度流しても壊れない。"""
import sys, json, pathlib
O = pathlib.Path(sys.argv[1]); N = json.loads((pathlib.Path(__file__).parent / 'na.json').read_text())
P = O / 'assets/world/index.json'; I = json.loads(P.read_text()); bad = []; n = sumi = 0
B = {b['id']: b for b in I['bells']}; mae = {k: v[0] for k, v in N['鐘'].items()}
for i, (a, b) in N['鐘'].items():
    q = B.get(i)
    if q and q['name'] == a: q['name'] = b; n += 1
    elif q and q['name'] == b: sumi += 1
    else: bad.append((i, a, q and q['name']))
for s in I['sites']:  # 鐘と同じ名を持つ拠点も揃える
    i = s['id']
    if i in N['鐘'] and s.get('name') == N['鐘'][i][0]: s['name'] = N['鐘'][i][1]
mi = {'主': set(), '地': set()}
def kae(o, k):
    global n, sumi
    v = o.get('name')
    if v in N[k]: o['name'] = N[k][v]; mi[k].add(v); n += 1
    elif v in N[k].values(): mi[k].add(next(a for a, b in N[k].items() if b == v)); sumi += 1
for b in I['bells']: b['id'] in N['鐘'] or kae(b, '地')  # 地名をそのまま使う鐘
for s in I['sites']:
    kae(s, '地')
    if s.get('boss'): kae(s['boss'], '主')
T = O / 'js/stand.js'; t = T.read_text() if T.exists() else ''
for a, b in N['主'].items():
    c = t.count(f'"{a}"')
    if c == 1: t = t.replace(f'"{a}"', f'"{b}"'); n += 1; mi['主'].add(a)
    elif c > 1: bad.append(('stand.js', a, f'{c}か所'))
    elif f'"{b}"' in t: mi['主'].add(a)
for k in mi: bad += [(k, a, '無い') for a in N[k] if a not in mi[k]]
for q in bad: print('×', *q)
if bad: sys.exit('止めた。何も書いていない')
P.write_text(json.dumps(I, ensure_ascii=False, separators=(',', ':')))
if t: T.write_text(t)
print('替えた名', n, '　前に済み', sumi)
