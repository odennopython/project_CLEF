#!/usr/bin/env python3
# 瓶と貝の印（docs/120 §6、MIZU9 の内）を式から描き、dev/js/shirushi_kai.js に書き出す：python3 tools/shirushi_kai.py
#  塗りの影絵に、細い溝を抜く（前からの印と同じ作り）。写した絵は使わない
import math, os
from math import sin, cos, pi, hypot
f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')
def poly(P): return 'M' + 'L'.join(f(x) + ' ' + f(y) for x, y in P) + 'Z'
def mizo(P, w):  # 折れ線を、両端の細い溝に
    L, R = [], []; n = len(P)
    for i, (x, y) in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(n - 1, i + 1)]; d = hypot(b[0] - a[0], b[1] - a[1]) or 1; nx, ny = -(b[1] - a[1]) / d, (b[0] - a[0]) / d; u = i / (n - 1); k = w / 2 * min(1, .25 + 3 * min(u, 1 - u)); L.append((x + nx * k, y + ny * k)); R.append((x - nx * k, y - ny * k))
    return poly(L + R[::-1])
def mawasu(P, a, c=(24, 24)): return [(c[0] + (x - c[0]) * cos(a) - (y - c[1]) * sin(a), c[1] + (x - c[0]) * sin(a) + (y - c[1]) * cos(a)) for x, y in P]
# 納める貝：小さな二枚貝。横に広い丸い三角、蝶番が上、縁に沿う輪が三本（放射の筋は引かない。扇の貝と見分ける）
def nimai():
    def rin(k):  # k=1 が外の縁。蝶番 (23,10) から育つ
        P = []
        for i in range(44):
            t = -pi / 2 + 2 * pi * i / 44; x, y = cos(t), sin(t); X = 24 + 19.5 * x * (1 + .05 * y) ; Y = 25 + 14.5 * y - 3.2 * max(0, 1 - abs(x) * 2.6) * (y < 0); P.append((23 + (X - 23) * k, 9.5 + (Y - 9.5) * k))
        return P
    o = poly(rin(1))
    for k in (.80, .60, .40): r = rin(k); o += mizo([p for p in r[7:38]], 1.9)
    return o
# 命の貝：丸い巻貝。真上から見た渦と、右下へ開く口
def uzu():
    C = (22, 22.5); r = lambda t: 12.2 * 1.72 ** (t / (2 * pi)); q = lambda t, k=1: (C[0] + r(t) * k * cos(t + .35), C[1] + r(t) * k * sin(t + .35))  # 一巻きで 1.72 倍に育つ
    o = poly([q(2 * pi * i / 44) for i in range(45)] + [(q(2 * pi)[0] * .62 + q(0)[0] * .38 + 1.6, q(2 * pi)[1] + 3.4), (q(0)[0] + .6, q(0)[1] + 2.4)])
    return o + mizo([q(-2 * pi * 2.0 + 2 * pi * 2.06 * i / 79) for i in range(80)], 2.3)
# 息の貝は、前からの高い巻貝の絵のまま
# 瓶：細い首、丸い胴、口を縛った紐。中の水は別の形（残りで下がる）
BIN = 'M20.2 4.2H27.8L28.3 7.2H19.7Z' + 'M18.6 8.6H29.4V11.6H18.6Z' + 'M20 13H28V17.2C34.6 19 39 24.4 39 31.2 39 38.4 33.6 43.8 24 43.8 14.4 43.8 9 38.4 9 31.2 9 24.4 13.4 19 20 17.2ZM22.3 15.3V18.9C15.6 20.2 11.3 25 11.3 31.2 11.3 37.2 15.8 41.5 24 41.5 32.2 41.5 36.7 37.2 36.7 31.2 36.7 25 32.4 20.2 25.7 18.9V15.3Z'
NAKA = 'M24 20.2C17 20.6 12.7 25.2 12.7 31.2 12.7 36.5 16.6 40.1 24 40.1 31.4 40.1 35.3 36.5 35.3 31.2 35.3 25.2 31 20.6 24 20.2Z'
K = {'kai': nimai(), 'hp': uzu(), 'bin': BIN, 'naka': NAKA}
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../dev/js/shirushi_kai.js'), 'w').write('// 瓶と貝の印（docs/120 §6、MIZU9 の内）。tools/shirushi_kai.py が書き出す。手で直さない\n' + 'export const E = ' + repr(K).replace("': '", "': '") + ';\n' + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shirushi_kai_moto.js')).read())
