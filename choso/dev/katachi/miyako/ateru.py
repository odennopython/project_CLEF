#!/usr/bin/env python3
"""溺れ都が本体につながっているかを確かめる。使い方：ateru.py <js の入った所>
つなぎは統合の係が本体へ入れた（?miyako の時だけ有効）ので、ここでは何も書き換えない。欠けていたら止まる。中身の説明は js/miyako/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1])
def aru(f, a):
    n = (D / f).read_text().count(a)
    if n != 1: raise SystemExit(f'{f}：{n} か所（決まりは 1）：{a[:90]}')
aru('js/game.js', "from './miyako/miyako.js'")
aru('js/game.js', "if (MIYA) W.my = new Miyako({ W, R });")
aru('js/stream.js', "export const MIYA = ")
aru('js/stream.js', "from './miyako/kie.js'")
aru('js/stream.js', "const ki = MIYA && kie(T.x + x, T.z + z, k); if (ki) s.set(0, 0, 0);")
aru('js/stream.js', "m.compose(p.set(x, y, z), q, ki ? s : s.set(sc, sc, sc))")
print('つながっている')
