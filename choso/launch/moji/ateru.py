#!/usr/bin/env python3
"""文の置き換えを当てる。使い方：python3 ateru.py <choso/dev の写し> [--miru]
okikae_*.py の (元, 新) を、文字列の引用符ごと探して一度だけ替える。見つからない・二つ以上ある時は、何も書かずに止まる。
もう当たっている物は飛ばすので、二度流しても壊れない。新しい文が空なら、並びの中の一項ごと消す（消し方は js の種類で決まる）。
--miru：書かずに、当たる数だけ見る。pick.json も同じ一覧で、その時の本体へ当たる（ほかの係の直しを上書きしない）。"""
import sys, re, pathlib, runpy
D = pathlib.Path(sys.argv[1]); miru = '--miru' in sys.argv; H = pathlib.Path(__file__).parent
esc = lambda t: t.replace('\n', '\\n')
ZEN = [(f, *q) for p in sorted(H.glob('okikae_*.py')) for f, L in runpy.run_path(str(p))['L'] for q in L]
def saki(f, b):  # 後の便で、さらに替えた文を辿る
    r = [b]
    for g, a, c, *_ in ZEN:
        if g == f and a == r[-1] and c: r.append(c)
        elif g == f and a == r[-1]: return None
    return r
SHI = {x for q in (H / 'shi').glob('[0-9]*.py') for f, L in runpy.run_path(str(q)).get('OKIKAE', []) for x, _ in L}
SB9 = any('SB' in runpy.run_path(str(q)) for q in (H / 'shi').glob('[0-9]*.py'))
kaku = {}; bad = []; n = sumi = kesu = 0
for p in sorted(H.glob('okikae_*.py')):
    for f, L in runpy.run_path(str(p))['L']:
        if f == 'js/shiraberu.js' and SB9: sumi += len(L); continue   # 調べるは、詩（shi/09）が並びごと持つ
        P = D / f; s = kaku.get(P) or P.read_text()
        for a, b, *m in L:
            kazu = m[0] if m else 1
            A, B = esc(a), esc(b); hits = [q + A + q for q in "'\"`" for _ in range(s.count(q + A + q))]
            if not hits:
                if b and (saki(f, b) is None or any(q + esc(x) + q in s for x in saki(f, b) for q in "'\"`")): sumi += 1
                elif not b: sumi += 1; print('無い（消した後か、本体が変わった）', f, a[:24])
                elif f == 'js/yurai.js' or any(x in SHI for x in saki(f, b)): sumi += 1   # 詩（shi/）で、もう一度書き替えた文。詩が上
                else: bad.append((p.name, f, '無い', a))
                continue
            if len(hits) != kazu: bad.append((p.name, f, f'{len(hits)}か所', a)); continue
            h = hits[0]
            if b: s = s.replace(h, h[0] + B + h[0]); n += len(hits); continue
            e = re.escape(h)
            for r in (r'\[-?[\d.]+(?:, ?-?[\d.]+){2}, ?' + e + r'\],? ?',   # 石碑：[x, y, z, '文']
                      r'(?:"[\w]+"|[\w$]+) ?: ?' + e + r',? ?',               # 由来：鍵: '文'
                      e + r', ?', r', ?' + e):                                # 並びの一項
                if len(re.findall(r, s)) == 1: s = re.sub(r, '', s); kesu += 1; break
            else: bad.append((p.name, f, '消し方が決まらない', a))
        kaku[P] = s
for q in bad: print('×', *q)
if bad: sys.exit(f'{len(bad)} 件で止めた。何も書いていない')
if not miru:
    for P, s in kaku.items(): P.write_text(s)
print(f'替えた {n}　消した {kesu}　前に済み {sumi}　{"（見ただけ）" if miru else ""}')
