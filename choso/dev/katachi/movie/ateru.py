#!/usr/bin/env python3
"""本体への当て布の残り。ateru.py <js の置き場>　初めの九つは本体に入った（c9edb66）ので、足りない物だけ。もう入っていれば飛ばし、決まった文字列が一つに決まらなければ何も書かずに止まる"""
import sys, pathlib
# python3 ateru.py --md > ../../js/movie/tsunagi.md で、統合の係へ渡す文書を書き出す
KAE = [
 ('game.js', "oshieru: (s, d) => tip(s, d) }); AT = new ATO.Ato({", "oshieru: (s, d) => tip(s, d), yobu: (k, x, z, a, o) => { const E9 = EXT.foes?.[k]; if (!E9?.make) return null; if (E9.ready && !E9.ready()) { Promise.resolve(E9.load?.()).catch(() => { }); return null; } if (x === undefined) return null; const f = E9.make(ctx, { k, x, z, a, ...o }); f.ext = E9; f.kind ??= k; f.bid = k; foes.push(f); return f; }, kesu: f => unmake(f) }); AT = new ATO.Ato({"),
 ('game.js', "  if (mode === 'eiga') EG.step(rd); FX.on ||= mode === 'play';", "  if (mode === 'eiga') { EG.step(rd); ringStep(dt); mamo('飛び道具', () => EXT.update?.(dt, ctx)); } else if (mode === 'play') mamo('ムービー', () => EG?.mi?.()); FX.on ||= mode === 'play';"),
]
NAN = ['冒頭の浜の者（墓を掘る者と、起き上がる三人）を出し入れする口', "mode が 'eiga' の間も、足もとの輪と飛ぶ物（火の輪、立つ石、都の主の光）を進める。遊びの間は、都へ渡る場面の番を見る（EG.mi）"]
if len(sys.argv) < 2: sys.exit(__doc__)
if sys.argv[1] == '--md':
    print('# ムービーのつなぎ（統合の係へ）\n\n初めの九か所は本体に入った（c9edb66）。残りは game.js の次の %d か所。`python3 choso/dev/katachi/movie/ateru.py choso/dev/js` で当たる（二度当てても重ならない）。**これが無いと、王の火の輪・ウルゴーンの石・都の主の光が出ず、冒頭の墓掘りと起き上がる三人の画が飛び、都へ渡る場面が始まらない。** この文書は `ateru.py --md` の書き出し。\n' % len(KAE))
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
