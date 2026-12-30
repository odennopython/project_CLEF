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
nao('js/ookina.js', 'vec3 m8=vZb.z>.05?p8.xzy:p8;', 'vec3 m8=vZb.z>.05?(vZb.z>.12&&vZb.z<.18?p8.zyx:p8.xzy):p8;') # 木目を横（x）へも通す（塩の難破船の梁）
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
