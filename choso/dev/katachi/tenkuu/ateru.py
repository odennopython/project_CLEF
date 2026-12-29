#!/usr/bin/env python3
"""天空の都を本体につなぐ当て布。使い方：ateru.py <js の入った所（組み立て前の choso/dev の写し）>
決まった文字列を一度だけ置き換える。見つからない・二つ以上ある時は止まる。中身の説明は js/tenkuu/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1]); F = {}
def nao(f, a, b, n=1):
    s = F.get(f) or (D / f).read_text()
    if s.count(a) != n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f] = s.replace(a, b)
# ここまでの当て布は、すべて本体（claude/new-game の r65 の後）に入った。新しい直しだけを、この下へ足す
E = 'js/engine.js'; G = 'js/game.js'
# 地図：土地の名どうしが重ならないように。主の印とほかの名を避けて、元の場所にいちばん近い空きへ
nao('js/map.js', 'if (ga > .02) for (const r of W.idx.regions ?? []) {', 'const OK9 = []; if (ga > .02) for (const r of W.idx.regions ?? []) {')
nao('js/map.js', "let v = Y(q[1]); for (const g of o.goals ?? []) if (Math.abs(X(g.x) - u) < n + 12 && Math.abs(Y(g.z) - v) < f * .6 + 14) v = Y(g.z) - f * .6 - 22; x.lineWidth", "let v = Y(q[1]); { const v0 = v, ng = v => (o.goals ?? []).some(g => Math.abs(X(g.x) - u) < n + 12 && Math.abs(Y(g.z) - v) < f * .6 + 11) || OK9.some(q => Math.abs(q[0] - u) < q[2] + n && Math.abs(q[1] - v) < f * 1.12); for (let i = 0; i < 40; i++) { const e = v0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 3; if (!ng(e)) { v = e; break; } } OK9.push([u, v, n]); } x.lineWidth")
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
