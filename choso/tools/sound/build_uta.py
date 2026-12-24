"""仕事をしながら漏れる音（game/js/uta.js）。声は作らない：口笛・歯の間の息・足・響かない打ち。python build_uta.py [前からある効果音の npy の場所] → 作業場/sfx/uta/*.npy
fue 口笛（ラ＝880Hz。高さは鳴らす時の速さで変える）・ha 歯の間の笛・su 歯の間から吸う息・ashi 踏み板を踏む足・kara 響かない木槌"""
import sys, os, glob, numpy as np
import build_sfx as B
from build_sfx import *
g_ = lambda k: np.random.default_rng(9100 + k); N = lambda s: int(s * SR); OLD = sys.argv[1] if len(sys.argv) > 1 else B.OUT
def reso(x, f, q):  # 時間で動く細い共鳴（二極）。f は列
    r = np.exp(-np.pi * (f / q) / SR); c = 2 * r * np.cos(2 * np.pi * f / SR); y = np.zeros(len(x)); a = b = 0.; k = (1 - r)
    for i in range(len(x)): v = x[i] * k[i] + c[i] * a - r[i] ** 2 * b; y[i] = v; b, a = a, v
    return y.astype(np.float32)
def yure(k, n, amt, rate=9):  # 息のゆらぎ
    g = g_(k); m = int(n / SR * rate) + 3; return np.interp(np.arange(n), np.linspace(0, n, m), g.normal(0, amt, m))
def fue(k, sec=.78):
    n = N(sec); t = np.arange(n) / SR; g = g_(k); c = -90 * np.exp(-t / .028) + 14 * np.clip((t - .22) / .2, 0, 1) * np.sin(2 * np.pi * 5.1 * t + g.uniform(0, 6)) + yure(k, n, 7) - 45 * np.clip((t - sec + .12) / .12, 0, 1) ** 2; f = 880 * 2 ** (c / 1200); p = 2 * np.pi * np.cumsum(f) / SR
    e = np.clip(t / .045, 0, 1) ** 1.4 * np.clip((sec - t) / .17, 0, 1) ** 1.3 * (1 + yure(k + 50, n, .09, 14)); z = g.standard_normal(n).astype(np.float32); s = np.sin(p) + .022 * np.sin(2 * p) + .008 * np.sin(3 * p)
    iki = np.clip(t / .015, 0, 1) * np.clip((sec - t) / .10, 0, 1); return (s * e + 5.5 * reso(z, f, 28) * e + .030 * eq(z, hp=1500, lp=7000) * iki).astype(np.float32)
def ha(k, sec=.5):  # 歯の間：高さが、かろうじて分かる息
    n = N(sec); t = np.arange(n) / SR; z = g_(k + 100).standard_normal(n).astype(np.float32); f = 2640 * 2 ** ((yure(k + 100, n, 14) - 60 * np.exp(-t / .03)) / 1200); e = np.clip(t / .03, 0, 1) * np.clip((sec - t) / .22, 0, 1) ** 1.5; return ((9 * reso(z, f, 22) + 2.2 * reso(z, f * 2.03, 14) + .10 * eq(z, hp=4200, lp=9500)) * e).astype(np.float32)
def su(k, sec=.6):  # 吸う：細く始まり、急に止む
    n = N(sec); t = np.arange(n) / SR; z = g_(k + 200).standard_normal(n).astype(np.float32); f = np.linspace(3300, 5200, n) * (1 + yure(k + 200, n, .02)); e = (t / sec) ** .8 * np.clip((sec - t) / .018, 0, 1); return ((3. * reso(z, f, 6) + .25 * eq(z, hp=2500, lp=9000)) * e * (1 + yure(k + 210, n, .15, 22))).astype(np.float32)
if __name__ == '__main__':
    old = lambda n: [np.load(q) for q in sorted(glob.glob(f'{OLD}/{n}_*.npy'))]; ma, st = old('work/mallet'), old('step/wood'); assert ma and st, '木槌か板の足音が無い'
    put('uta', 'fue', [fue(i) for i in range(4)], -20, .78, .02, keep=True); put('uta', 'ha', [ha(i) for i in range(4)], -23, .5, .02, keep=True); put('uta', 'su', [su(i) for i in range(3)], -25, .6, .01, keep=True)
    put('uta', 'ashi', [lay((norm(decay(eq(x, lp=2200), .09)), 0), (norm(decay(eq(ps(x, -5), lp=420), .07)), -4)) for x in st[:4]], -21, .24, .06)
    put('uta', 'kara', [decay(eq(ps(x, -2), hp=120, lp=620), .055) for x in ma[:4]], -20, .2, .05); print({k: v for k, v in REG.items()})
