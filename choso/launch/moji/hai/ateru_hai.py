#!/usr/bin/env python3
"""灰の土地の文を当てる。使い方：python3 ateru_hai.py <choso> [--miru]
本体（dev/js）と、文の表（launch/moji）の両方を替える。表も替えないと、次に ateru.py などを流した時に元へ戻る。
一つでも見つからなければ、何も書かずに止まる。二度流しても壊れない。番号（id）と保存の鍵は変えない。"""
import sys, re, json, pathlib, runpy
R = pathlib.Path(sys.argv[1]); miru = '--miru' in sys.argv; H = pathlib.Path(__file__).parent; M = runpy.run_path(str(H / 'okikae_hai.py'))
F = {p: p.read_text() for p in [*R.glob('dev/js/**/*.js'), *R.glob('launch/moji/*.py'), *R.glob('launch/moji/shi/*.py'), R / 'launch/moji/na.json']}; G = dict(F); bad = []; n = 0
hon = [p for p in F if 'dev/js' in p.as_posix()]
def kaeru(pairs, naka=False):
    global n
    for a, b in pairs:
        k = ari = 0
        for p in G:
            for q in ([''] if naka else ["'", '"']):
                c = G[p].count(q + a + q); G[p] = G[p].replace(q + a + q, q + b + q); n += c; k += c if p in hon else 0; ari += G[p].count(q + b + q) if p in hon else 0
        if not k and not ari and not naka: bad.append(a)
kaeru([(a, b) for _, a, b, _ in M['NA'] + M['BUN']]); kaeru(M['KOMENTO'], True)
y = next(p for p in hon if p.name == 'yomeru.js'); s = G[y]
for a, b in M['TOCHI']:
    if f"'{a}': '{b}'" in s: continue
    n += 1; r = re.compile(rf"'{a}': '[^']*'")
    s = r.sub(f"'{a}': '{b}'", s) if r.search(s) else s.replace('\n};', f",\n  '{a}': '{b}'\n}};", 1)
G[y] = s
m = R / 'launch/moji/namae.py'; m = next(p for p in G if p.name == 'namae.py'); G[m] = G[m].replace("'骨壺倉'", "'重ね倉'")
y = next(p for p in hon if p.name == 'yurai.js')
for k, (t, _) in M['YURAI'].items():
    if max(map(len, t.split('／'))) > 20: bad.append('長い ' + t)
    v = f'"{k}": ' + json.dumps(t.replace('／', '\n'), ensure_ascii=False); r = re.compile(rf'"{k}": "(?:[^"\\]|\\.)*"'); L = r.findall(G[y])
    if len(L) != 1: bad.append(k); continue
    if L[0] != v: G[y] = r.sub(lambda _: v, G[y]); n += 1
    e = 0
    for p in G:
        if p.parent.name == 'shi': G[p], c = re.subn(rf"^( '{k}': )(?:'[^']*'|\"[^\"]*\"),", lambda q: q[1] + "'" + t + "',", G[p], flags=re.M); e += c
    if e != 1: bad.append(f'表の {k} が {e} 件')
for b in bad: print('×', b)
if bad: sys.exit('何も書いていない')
if not miru: [p.write_text(G[p]) for p in G if G[p] != F[p]]
print('替えた', n, '（見ただけ）' if miru else '')
