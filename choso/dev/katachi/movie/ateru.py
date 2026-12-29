#!/usr/bin/env python3
"""本体への当て布の残り。ateru.py <js の置き場>　ほかは本体に入ったので、足りない物だけ。もう入っていれば飛ばし、決まった文字列が一つに決まらなければ何も書かずに止まる"""
import sys, pathlib
# python3 ateru.py --md > ../../js/movie/tsunagi.md で、統合の係へ渡す文書を書き出す
KAE = [
 ('game.js', "mamo('飛び道具', () => EXT.update?.(dt, ctx)); } FX.on ||= mode === 'play';", "mamo('飛び道具', () => EXT.update?.(dt, ctx)); } else if (mode === 'play') mamo('ムービー', () => EG?.mi?.()); FX.on ||= mode === 'play';"),
]
NAN = ['遊びの間、都へ渡る場面の番を見る（道が降りる・都に初めて着く）']
if len(sys.argv) < 2: sys.exit(__doc__)
if sys.argv[1] == '--md':
    print('# ムービーのつなぎ（統合の係へ）\n\nほかはすべて本体に入った。残りは game.js の次の %d か所。`python3 choso/dev/katachi/movie/ateru.py choso/dev/js` で当たる（二度当てても重ならない）。都の主3体の登場は、これが無くても出る。この文書は `ateru.py --md` の書き出し。\n' % len(KAE))
    for (f, a, b), w in zip(KAE, NAN): print(f'## {w}（{f}）\n\n```js\n// 前\n{a.strip()}\n// 後\n{b.strip()}\n```\n')
    sys.exit()
D = pathlib.Path(sys.argv[1]); yaru = []
for f, a, b in KAE:
    s = (D / f).read_text()
    if b in s: continue
    if s.count(a) != 1: sys.exit(f'当てる所が {s.count(a)} 個：{f} … {a[:60]}')
    yaru.append((f, a, b))
for f, a, b in yaru:
    p = D / f; p.write_text(p.read_text().replace(a, b))
print('当てた', len(yaru), '所。もう入っていた', len(KAE) - len(yaru), '所')
