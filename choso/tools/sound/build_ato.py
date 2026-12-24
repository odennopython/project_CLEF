"""葬った後の土地の音。python build_ato.py [前からある効果音の npy の場所] → 作業場/sfx/ato/*.npy
naruko 鳴子：綱に下がった竹と板が、風で続けて触れ合う。一打ずつ鳴らすと間引きで欠けるので、一まとまりにしてある"""
import sys, glob, numpy as np
import build_sfx as B
from build_sfx import *
OLD = sys.argv[1] if len(sys.argv) > 1 else B.OUT; g = np.random.default_rng(6100)
if __name__ == '__main__':
    w = [head(np.load(p), .2) for p in sorted(glob.glob(f'{OLD}/impact/wood_hammer_*.npy'))]; assert w; V = []
    for k in range(4):
        L = []; t = 0.
        for i in range(int(g.integers(5, 9))): a = -3.5 * abs(i - 2) / 2 - g.uniform(0, 3); L += [(norm(eq(decay(ps(pick(w, i + k), 9.7 + g.uniform(-.8, .8)), .12), hp=500)), a, t), (norm(eq(decay(ps(pick(w, i + k + 1), 7.6 + g.uniform(-.8, .8)), .14), hp=380)), a - 3, t + .05 + g.uniform(0, .02))]; t += .13 * g.uniform(.75, 1.3)
        V.append(lay(*L))
    put('ato', 'naruko', V, -17, 1.5, .1, keep=True); print(REG)
