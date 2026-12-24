"""主の「葬る瞬間」の音（game/js/shu_oto.js）。python build_nushi_oto.py [前からある効果音の npy の場所] → 作業場/sfx/nushi/*.npy
kaishu 会衆の低い一声（息が半分。言葉は無い）・zeni 渡し賃が掌に落ちる・kane 割れない鐘の一打・tick 冷めていく鉄・wa 濡れた硝子の縁"""
import sys, glob, numpy as np
import moto
import build_sfx as B
from build_sfx import *
from orch import voice
OLD = sys.argv[1] if len(sys.argv) > 1 else B.OUT; g_ = lambda k: np.random.default_rng(8800 + k); N = lambda s: int(s * SR)
def kaishu(k):  # 四人が、少しずつ遅れて。低いレとラ。息の方が大きい
    g = g_(k); iki = sorted(glob.glob(f'{OLD}/breath/out_soft_*.npy')); L = []
    for i in range(4):
        f0 = 73.42 * (1, 1.5, 1, 2)[i] * 2 ** (g.normal(0, 14) / 1200); d = float(g.uniform(1.1, 1.5)); x = voice(np.random.default_rng(k * 10 + i), [(0, d, 69 + 12 * np.log2(f0 / 440), .7, 'u')], d + .3, 'M', 2, 'u', tail=.5, breath=.35).mean(1); L.append((norm(eq(x, lp=900)), -3 * (i == 3) - 2 * (i == 1), float(g.uniform(0, .28))))
    for i in range(3): L.append((norm(eq(ps(np.load(iki[(k + i) % len(iki)]), -7 - i), hp=180, lp=2600)), -1, float(g.uniform(0, .3))))
    return fade(lay(*L), 2.0, .5, .12)
def zeni(k):  # 小さな銅の一枚。掌に落ちて、すぐ鳴り止む
    f = 3150 * 1.04 ** k; c = modal(f, [(1, 1, .10), (1.83, .8, .07), (2.71, .5, .05), (4.1, .35, .03)], .3); s = modal(f * 1.01, [(1, 1, .045), (1.83, .7, .03)], .12); return lay((norm(c), 0), (norm(s), -7, .075), (norm(eq(B.R.standard_normal(N(.05)).astype(np.float32) * np.exp(-np.arange(N(.05)) / N(.008)), lp=900)), -5, .002))
def kane():  # うなりの無い、澄んだ一打（この主の曲と戦いの鐘は、割れてうなる）
    return modal_bell(g_(5), 174.61, 6., .45, 9., spread=0.).mean(1)
def tick(k): f = 2300 * (1, 1.31, .82, 1.6)[k]; return lay((norm(modal(f, [(1, 1, .03), (2.41, .6, .018), (3.9, .4, .01)], .12)), 0), (norm(modal(f * .31, [(1, 1, .02)], .06)), -9))
def wa(k):  # 縁を撫でた一音。ラ（880Hz）
    n = N(1.5); t = np.arange(n) / SR; g = g_(40 + k); f = 880 * 2 ** (np.interp(t, np.linspace(0, 1.5, 12), g.normal(0, 3, 12)) / 1200); p = 2 * np.pi * np.cumsum(f) / SR; e = np.clip(t / .16, 0, 1) ** 1.5 * np.exp(-np.maximum(0, t - .3) / .45) * np.clip((1.5 - t) / .1, 0, 1); return ((np.sin(p) + .18 * np.sin(2.76 * p) + .06 * np.sin(5.4 * p)) * (1 + .08 * np.sin(2 * np.pi * 6.3 * t)) * e + .02 * eq(g.standard_normal(n).astype(np.float32), hp=2500, lp=8000) * e).astype(np.float32)
if __name__ == '__main__':
    put('nushi', 'kaishu', [kaishu(i) for i in range(4)], -19, 2.0, .5, keep=True); put('nushi', 'zeni', [zeni(i) for i in range(3)], -18, .3, .05); put('nushi', 'kane', [kane()], -14, 6., 1.5); put('nushi', 'tick', [tick(i) for i in range(4)], -22, .12, .03); put('nushi', 'wa', [wa(i) for i in range(2)], -21, 1.5, .1, keep=True); print(REG)
