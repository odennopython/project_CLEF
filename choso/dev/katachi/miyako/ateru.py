#!/usr/bin/env python3
"""溺れ都を本体につなぐ当て布。使い方：ateru.py <js の入った所（組み立て前の choso/dev の写し）>
決まった文字列を一度だけ置き換える。見つからない・二つ以上ある時は止まる。中身の説明は js/miyako/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1]); F = {}
def nao(f, a, b, n=1):
    s = F.get(f) or (D / f).read_text()
    if s.count(a) != n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f] = s.replace(a, b)
# 入口：天空の都のすぐ後に作る（天空の都の包みの外側に、溺れ都の包みが来る）
nao('js/game.js', "import { Tenkuu } from './tenkuu/tenkuu.js';", "import { Tenkuu } from './tenkuu/tenkuu.js'; import { Miyako } from './miyako/miyako.js';")
nao('js/game.js', "big: (...a) => big(...a) }); if (!gl", "big: (...a) => big(...a) }); W.my = new Miyako({ W, R }); if (!gl")
# 建物の下になった小さな置物を、大きさ 0 で当たりも無しに（番号と束は変えない）
nao('js/stream.js', "import { kurashi } from './kurashi.js';", "import { kurashi } from './kurashi.js';\nimport { kie } from './miyako/kie.js';")
nao('js/stream.js', "const hk = HIRAKU[idx.kinds[k]]; if (hk)", "const ki = kie(T.x + x, T.z + z, k); if (ki) s.set(0, 0, 0); const hk = HIRAKU[idx.kinds[k]]; if (hk)")
nao('js/stream.js', "m.compose(p.set(x, y, z), q, s.set(sc, sc, sc)); m.toArray(mat, i * 16); this.kd[i] = k; this.fl[i] = fl;", "m.compose(p.set(x, y, z), q, ki ? s : s.set(sc, sc, sc)); m.toArray(mat, i * 16); this.kd[i] = k; this.fl[i] = ki ? fl | 2 : fl;")
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
