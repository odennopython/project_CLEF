#!/usr/bin/env python3
"""docs/108 §19 の文を当てる。使い方：python3 ateru_arau.py <choso> [--miru]
本体（js・index.html・pick.json）と、文の表（launch/moji）の両方を替える。見つからない文が一つでも在れば、何も書かずに止まる。二度流しても壊れない。番号（id）は変えない。"""
import sys, re, json, pathlib, runpy
R = pathlib.Path(sys.argv[1]); miru = '--miru' in sys.argv; H = pathlib.Path(__file__).parent; M = runpy.run_path(str(H / 'okikae_arau.py')); K = M['KOUKA']
JS = [*R.glob('dev/js/**/*.js')]; HYO = [p for p in [*R.glob('launch/moji/*.py'), *R.glob('launch/moji/shi/*.py')]]; IX = R / 'dev/index.html'; PK = R / 'dev/shisan/assets/arsenal/pick.json'
F = {p: p.read_text() for p in [*JS, *HYO, IX, PK]}; G = dict(F); bad = []; n = 0; mita = set()
def gyou(t, sep='\n'):
    """効果の文を一行ずつ替える。一行も当たらなければ元のまま"""
    o = []
    for l in t.split(sep):
        b = '！' if l.startswith('！') else ''; a, s, v = l[len(b):].partition('|')
        if a in K:
            mita.add(a); c = K[a]; v = v.replace('威力', '') if a == '攻撃に遅れて二撃目が発生' else v.replace('10秒に1度', '10秒に一度'); l = b + c + s + v
            if c == '命中で体力' and not v: l = '命中で体力回復'
        o.append(l)
    return sep.join(o)
LIT = re.compile(r"'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"|`(?:[^`\\\n]|\\.)*`")
def lit(m):
    s = m[0]; t = s[1:-1]; u = gyou(t, '\\n'); return s[0] + u + s[0]
def herasu(p, f):
    global n
    a = G[p]; b = f(a)
    if a != b: n += 1; G[p] = b
for p in [*JS, *HYO]: herasu(p, lambda s: LIT.sub(lit, s))
J = json.loads(G[PK])
def w(o):
    for k, v in (o.items() if isinstance(o, dict) else enumerate(o)):
        if isinstance(v, str) and k in ('text', 'rule'): o[k] = gyou(v)
        elif isinstance(v, (dict, list)): w(v)
w(J); t = json.dumps(J, ensure_ascii=False, separators=(',', ':')) + ('\n' if F[PK].endswith('\n') else '')
if json.loads(F[PK]) != J: G[PK] = t; n += 1
zen = lambda: '\n'.join(G[p] for p in [*JS, IX, PK])
for a, b in M['BUN']:
    k = 0
    for p in [*JS, *HYO]:
        for q in "'\"`":
            c = G[p].count(q + a + q)
            if c and p in JS: k += c
            G[p] = G[p].replace(q + a + q, q + b + q); n += c
    if not k and b and not any(q + b + q in zen() for q in "'\"`"): bad.append(a)
for f, a, b in M['NAKA']:
    if b.strip() and not (b in a or a in b):
        for h in HYO: n += G[h].count(a); G[h] = G[h].replace(a, b)
    p = R / 'dev' / f; c = G[p].count(a)
    if b and b in G[p] and a in b: continue
    if c: G[p] = G[p].replace(a, b); n += c
    elif b.strip() and b not in G[p]: bad.append(a)
for a, b in M['SORA']:
    k = 0
    for o in ('／', '\\n'):
        for p in [*JS, *HYO]: c = G[p].count(a.replace('／', o)) if o in a.replace('／', o) or o == '／' else 0; G[p] = G[p].replace(a.replace('／', o), b.replace('／', o if p in JS else '／')) if c else G[p]; n += c; k += c
    if not k and b.replace('／', '\\n') not in zen(): bad.append(a)
y = R / 'dev/js/yurai.js'
for k, t in M['YURAI'].items():
    if max(map(len, t.split('／'))) > 20: bad.append('長い ' + t)
    v = f'"{k}": ' + json.dumps(t.replace('／', '\n'), ensure_ascii=False); r = re.compile(rf'"{k}": "(?:[^"\\]|\\.)*"'); L = r.findall(G[y])
    if len(L) != 1: bad.append(k); continue
    if L[0] != v: G[y] = r.sub(lambda _: v, G[y]); n += 1
    e = 0
    for p in HYO:
        if p.parent.name == 'shi': G[p], c = re.subn(rf"^(\s*'{k}': )(?:'[^']*'|\"[^\"]*\"),", lambda q: q[1] + "'" + t + "',", G[p], flags=re.M); e += c
    if e != 1: bad.append(f'表の {k} が {e} 件')
Z = zen()
for a, b in K.items():
    if a not in mita and b.split('|')[0] not in Z: bad.append('効果 ' + a)
    if re.search('(?<=[\'"`n！])' + re.escape(a) + '(?=[|\\\\\'"`])', Z): bad.append('残り ' + a)
for b in bad: print('×', b)
if bad: sys.exit('何も書いていない')
if not miru: [p.write_text(G[p]) for p in G if G[p] != F[p]]
print('替えた', n, '（見ただけ）' if miru else '')
