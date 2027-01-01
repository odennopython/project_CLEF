#!/usr/bin/env python3
"""名残 → 貝、回復薬 → 澄み水 を当てる。使い方：python3 ateru_kai.py <choso> [--miru]
本体（js・pick.json）と、文の表（launch/moji）の両方を替える。一つでも見つからなければ何も書かずに止まる。二度流しても壊れない。保存の鍵（echo・flask）と番号は変えない。"""
import sys, pathlib, runpy
R = pathlib.Path(sys.argv[1]); miru = '--miru' in sys.argv; K = runpy.run_path(str(pathlib.Path(__file__).parent / 'okikae_kai.py'))['KAE']
D = R / 'dev'; HON = [*D.glob('js/**/*.js'), D / 'shisan/assets/arsenal/pick.json']; HYO = [*R.glob('launch/moji/*.py'), *R.glob('launch/moji/shi/*.py'), *R.glob('launch/moji/hai/okikae*.py'), *R.glob('launch/moji/arau/okikae*.py')]
F = {p: p.read_text() for p in [*HON, *HYO]}; G = dict(F); n = 0; bad = []
for f, a, b, _ in K:
    k = 0
    for p in (HON if f == '*' else [D / f]):
        if b in G[p] and a in b: k += 1; continue  # もう当たっている
        c = G[p].count(a); G[p] = G[p].replace(a, b); n += c; k += c
    if f == '*' or a[0] not in '`"/p': # 文の表の「後」も合わせる（前の版の文と取り違えないよう、長い文だけ）
        for p in HYO:
            if len(a.strip("'")) > 4 or '|' in a: G[p] = G[p].replace(a, b)
    if not k and not any(b in G[p] for p in (HON if f == '*' else [D / f])): bad.append((f, a))
for q in bad: print('×', *q)
if bad: sys.exit('何も書いていない')
if not miru: [p.write_text(G[p]) for p in G if G[p] != F[p]]
print('替えた', n, '（見ただけ）' if miru else '')
