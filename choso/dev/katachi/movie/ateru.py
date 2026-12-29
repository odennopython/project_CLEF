#!/usr/bin/env python3
"""本体への当て布（tsunagi.md と同じ中身）。ateru.py <js の置き場>　決まった文字列が一つだけ見つからなければ止まる"""
import sys, pathlib
# python3 ateru.py --md > ../../js/movie/tsunagi.md で、統合の係へ渡す文書を書き出す
D = pathlib.Path(sys.argv[1]); KAE = [
 ('game.js', "import { tame } from './tame.js';", "import { tame } from './tame.js'; import { eiga } from './movie/movie.js';"),
 ('game.js', "let KT = null; /* 強敵 */", "let EG = null; /* ムービー */ let KT = null; /* 強敵 */"),
 ('game.js', "AT = new ATO.Ato({", "EG = eiga({ get P() { return P; }, get W() { return W; }, get R() { return R; }, get T() { return T; }, get foes() { return foes; }, A, S, cam, ctx, save, setMode: v => mode = v, oriru: () => mount?.riding && mount.toggle(), nuku: () => IN.drop(), oshieru: (s, d) => tip(s, d), yobu: (k, x, z, a, o) => { const E9 = EXT.foes?.[k]; if (!E9?.make) return null; if (E9.ready && !E9.ready()) { Promise.resolve(E9.load?.()).catch(() => { }); return null; } if (x === undefined) return null; const f = E9.make(ctx, { k, x, z, a, ...o }); f.ext = E9; f.kind ??= k; f.bid = k; foes.push(f); return f; }, kesu: f => unmake(f) }); AT = new ATO.Ato({"),
 ('game.js', "() => AR?.teki(f) ? kawari(f, d8)", "() => EG?.kakaru(f) ? 0 : AR?.teki(f) ? kawari(f, d8)"),
 ('game.js', "  FX.on ||= mode === 'play';", "  if (mode === 'eiga') { EG.step(rd); ringStep(dt); mamo('飛び道具', () => EXT.update?.(dt, ctx)); } FX.on ||= mode === 'play';"),
 ('game.js', "camera(Math.max(d9, .004)); W.update(", "camera(Math.max(d9, .004)); EG?.ato(d9); W.update("),
 ('game.js', "R.aim = lock && !lock.dead ? lock.body?.root : null;", "R.aim = lock && !lock.dead ? lock.body?.root : EG?.aim ?? null;"),
 ('game.js', "shoreStart(); P.play('wake'); P.c = M.wake; P.kiri = 1; evalClip(M.wake, 0, M.wake.ks[0].p, P.buf); P.from.set(P.buf); cam.pitch = .34; cam.intro = 6.2; jobun(); IN.hint = T; KO.t0 = T; KO.n = 0;",
  "shoreStart(); const okiru = nuke => { P.play('wake'); P.c = M.wake; P.kiri = 1; evalClip(M.wake, 0, M.wake.ks[0].p, P.buf); P.from.set(P.buf); cam.pitch = .34; cam.intro = 6.2; if (nuke) jobun(); IN.hint = T; KO.t0 = T; KO.n = 0; }; if (!EG?.hajime(okiru)) okiru(1);"),
 ('game.js', "yomu9: K =>", "get EG() { return EG; }, yomu9: K =>"),
]
NAN = ['読み込み', '置き場', '口を渡す（値は全部その時の物を取る。yobu・kesu は冒頭の浜の者を出し入れする）', '眠っている主の頭の代わりに、ムービーを先に聞く', "mode が 'eiga' の間、体・足もとの輪・飛ぶ物（火の輪、立つ石）を進める", '普段の目を決めた後に、上書きする', '近づいた主の本物の絵を先に読む', '初めての始まり：冒頭の後に、目を覚ます動きへ続く。飛ばした時だけ、三つの文を今までどおり出す', '撮る道具のための口（遊びには使わない）']
if sys.argv[1] == '--md':
    print('# ムービーのつなぎ（統合の係へ）\n\n本体への変更は、game.js の次の %d か所だけ。`python3 choso/dev/katachi/movie/ateru.py choso/dev/js` で同じ物が当たる（決まった文字列が一つに決まらなければ、何も書かずに止まる。早い版がもう入っていれば、足りない所だけを足す）。この文書は `ateru.py --md` の書き出し。\n\n- 新しく要る物：`choso/dev/js/movie/` の 4本（`kumi.sh` がそのまま束ねる）。画・音・形の追加は無い\n- 保存に増える物：`S.eiga`（見た主の番号）だけ\n- 新しい主を足す時：`import { tasu } from "./movie/movie.js"` で `tasu("boss_tk_mon", 表)`。表が無い主は今までどおり始まる\n' % len(KAE))
    for (f, a, b), w in zip(KAE, NAN): print(f'## {w}（{f}）\n\n```js\n// 前\n{a.strip()}\n// 後\n{b.strip()}\n```\n')
    sys.exit()
# 早い版（c9edb66 で本体に入った形）からの書き足し
MAE = {
 2: "oshieru: (s, d) => tip(s, d) }); AT = new ATO.Ato({",
 4: "  if (mode === 'eiga') EG.step(rd); FX.on ||= mode === 'play';",
}
ATO = {2: KAE[2][2][KAE[2][2].index('oshieru: (s, d) => tip(s, d)'):], 4: KAE[4][2]}
yaru = []
for i, (f, a, b) in enumerate(KAE):
    s = (D / f).read_text()
    if b in s: continue                                   # もう入っている
    if i in MAE and s.count(MAE[i]) == 1: a, b = MAE[i], ATO[i]
    if s.count(a) != 1: sys.exit(f'当てる所が {s.count(a)} 個：{f} … {a[:60]}')
    yaru.append((f, a, b))
for f, a, b in yaru:
    p = D / f; p.write_text(p.read_text().replace(a, b))
print('当てた', len(yaru), '所。もう入っていた', len(KAE) - len(yaru), '所')
