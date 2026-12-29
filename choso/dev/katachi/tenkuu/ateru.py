#!/usr/bin/env python3
"""天空の都を本体につなぐ当て布。使い方：ateru.py <js の入った所（組み立て前の choso/dev の写し）>
決まった文字列を一度だけ置き換える。見つからない・二つ以上ある時は止まる。中身の説明は js/tenkuu/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1]); F = {}
def nao(f, a, b, n=1):
    s = F.get(f) or (D / f).read_text()
    if s.count(a) != n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f] = s.replace(a, b)
# 初めの当て布は本体（claude/new-game 09d0e8f 以降）に入った。ここには、その後の直しだけを置く
E = 'js/engine.js'; G = 'js/game.js'
# 雲の海を大陸の下（-330m）へ下げたので、雲に近い所の霞も下げる
nao(E, 'uTk.w+34.', 'uTk.w+300.', 2)
# 日陰を明るく：白い石どうしの返り
nao(E, '*k*(.62+.38*n.y)*.92+vec3(1.,.68,.40)*b*1.85*(1.-.30*n.y)+vec3(.016,.014,.014)', '*(k*1.12+.10*q.x)*(.66+.34*n.y)*1.35+vec3(1.,.74,.50)*b*2.5*(1.-.25*n.y)+vec3(.045,.043,.050)')
nao(G, 'clearFoes: () => clearFoes(),', 'clearFoes: () => clearFoes(), tojiru: () => { if (P.gl) GL.close(P); },')
# 台の上の者（y を持つ者）の屋根の有無を、その高さで見る
nao('js/seki.js', "const y = e.d.y ?? W.raw", "const y = e.d.y !== undefined && e.z < -2590 ? W.raw(e.s.x, e.s.z) + e.d.y : e.d.y ?? W.raw")
# 都と大陸の風を、本体の風の式に並べる
nao('js/kagaku.js', 'this.nobori(p), this.c.kib9?.(p) ?? 0)', 'this.nobori(p), this.c.kib9?.(p) ?? 0, globalThis.TK?.kaze9(p) ?? 0)')
# 地図の上の端を、大陸の北まで
nao('js/map.js', '-3900 + h / 2 / z', '-5260 + h / 2 / z'); nao('js/map.js', 'W.tk ? 6460', 'W.tk ? 7820')
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
