#!/usr/bin/env python3
"""天空の都を本体につなぐ当て布。使い方：ateru.py <js の入った所（組み立て前の choso/dev の写し）>
決まった文字列を一度だけ置き換える。見つからない・二つ以上ある時は止まる。中身の説明は js/tenkuu/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1]); F = {}
def nao(f, a, b, n=1):
    s = F.get(f) or (D / f).read_text()
    if s.count(a) == 0 and s.count(b) == n: return  # もう本体に入っている
    if s.count(a) != n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f] = s.replace(a, b)
# ここまでの当て布は、すべて本体（claude/new-game の r65 の後）に入った。新しい直しだけを、この下へ足す
E = 'js/engine.js'; G = 'js/game.js'
O = 'js/ookina.js'
nao(O, "vec3 m8=vZb.z>.05?(vZb.z>.12&&vZb.z<.18?p8.zyx:p8.xzy):p8;", "vec3 m8=vZb.z>.05?p8.xzy:p8; if(vZb.z>.05&&vZb.z<.18){ vec3 l8=vLp*2.+vec3(7.1,3.3,5.7); m8=vZb.z>.155?l8:vZb.z>.12?l8.zyx:l8.xzy; m8.xy*=2.4; }") # 塩の船と足場：木目を細かく。奥（z）向きの目を足す
T = 'js/stream.js'
nao(T, "const ki = MIYA && kie(", "const ki = kieS(T.x + x, T.z + z) || MIYA && kie(") # 塩の主の場：窓壁の三つを消す
nao(T, "import { kie }", "import { kieS } from './shio_kie.js'; import { kie }")
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
