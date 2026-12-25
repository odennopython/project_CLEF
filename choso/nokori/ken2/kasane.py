# 二段目を鋭く・30コマでも届く距離を縮めない（docs/40 §8-2）：python3 kasane.py <choso> [--tameshi]
import sys, json, os
C = sys.argv[1]; S = {}; bad = 0
for f, a, b in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kasane.json'))):
    t = S.setdefault(f, open(f'{C}/game/js/{f}').read())
    if t.count(a) != 1: print(f'× {f}：文が {t.count(a)} 個：{a[:70]}'); bad = 1; continue
    S[f] = t.replace(a, b)
if bad: print('何も書いていない'); sys.exit(1)
if '--tameshi' not in sys.argv:
    for f, t in S.items(): open(f'{C}/game/js/{f}', 'w').write(t)
print('文は全部合う')
