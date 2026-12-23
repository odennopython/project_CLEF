"""主人公の息・声・鼓動。息の録音（rubberduck, CC0）から声道の響きを測り、同じ響きで長さと強さの違う息を作る"""
import build_sfx as B; from build_sfx import *
from scipy.ndimage import gaussian_filter1d
def env_of(x):  # 声道の響き：1/5オクターブでならしたスペクトル
    n = 4096; S_ = np.mean([np.abs(np.fft.rfft(x[i:i + n] * np.hanning(n))) ** 2 for i in range(0, max(1, len(x) - n), 512)], 0) ** .5; f = np.fft.rfftfreq(n, 1 / SR); lf = np.linspace(np.log(120), np.log(14000), 240); m = np.interp(np.exp(lf), f, S_); return lf, gaussian_filter1d(np.log(m + 1e-7), 5)
def breathe(rng, tract, dur, atk, k=2.2, bright=0., wob=.12, lo=0.):  # 雑音を声道に通す。流れは乱れる
    n = int(dur * SR); z = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); lf, m = tract; H = np.exp(np.interp(np.log(np.maximum(f, 60)), lf, m)); H *= (np.maximum(f, 100) / 1000) ** (bright / 6); H[f < 230] *= .15; x = np.fft.irfft(z * H, n); t = np.linspace(0, 1, n); e = np.minimum(1, t / (atk / dur)) ** 1.3 * (1 - t) ** (1 / k) * np.clip((1 - t) * 6, 0, 1); w = gaussian_filter1d(rng.standard_normal(n), 900); e = e * (1 + wob * w / w.std()); return (norm(x * e)).astype(np.float32)
def breath():
    b1, b2 = s('80-cc0-creature-sfx', 'breath'), s('80-cc0-creture-sfx-2', 'breath_02'); out, inn = env_of(b1), env_of(b2); g = np.random.default_rng(4)  # 声道の響きは rubberduck の息の録音から測る
    real = [fade(b1, .5, .15), fade(ps(b1, -1.5), .5, .15), fade(ps(b1, 1), .5, .15)]
    put('breath', 'out_soft', [breathe(g, out, 1.0 + .12 * i, .22, 1.6, -4) for i in range(5)], -34, 1.6, .2, keep=True)
    put('breath', 'in_soft', [breathe(g, inn, .85 + .1 * i, .45, 3., -2) for i in range(5)], -37, 1.4, .12, keep=True)
    put('breath', 'out_hard', [lay((norm(real[i % 3]), 0), (breathe(g, out, .5 + .04 * i, .05, 1.8, 1 - i % 2), -5)) for i in range(6)], -25, .75, .12)
    put('breath', 'in_hard', [breathe(g, inn, .42 + .03 * i, .16, 4., 3) for i in range(6)], -28, .6, .06, keep=True)
    v = lambda i: s('15-vocal-male-strainhurtpainjump-sounds', f'slightscream-{i:02d}'); close = lambda x: eq(x, hp=110, lp=1500)  # 口を閉じて堪えた声
    put('breath', 'effort', [lay((breathe(g, out, .24 + .02 * i, .02, 2.4, 2), 0), (norm(close(ps(fade(head(v(j), .25), .2, .1), -3))), -13)) for i, j in enumerate((1, 3, 8, 11, 14))], -27, .32, .1)
    put('breath', 'effort_big', [lay((norm(eq(ps(fade(head(v(j), .25), .45, .2), -3), hp=120, lp=3200)), -3), (breathe(g, out, .55, .03, 2., 2), -4)) for j in (3, 8, 14, 6)], -21, .6, .2)
    put('breath', 'hurt', [lay((norm(ps(head(v(j), .25), -2.5)), 0), (breathe(g, out, .4, .02, 2., 1), -9)) for j in (1, 6, 12, 11, 3)], -17, .6, .15)
    put('breath', 'gasp', [lay((breathe(g, inn, .5 + .1 * i, .2, 5., 5), 0), (norm(fade(ps(v(14), 2), .12, .08)), -22, .0)) for i in range(3)], -23, .75, .06, keep=True)
    put('breath', 'spent', [lay((norm(real[i]), 0), (breathe(g, inn, .4, .15, 4., 4), -4, .52), (norm(real[(i + 1) % 3]), -3, .98)) for i in range(3)], -22, 1.6, .2)   # 持久が尽きた時の、吐・吸・吐
    put('breath', 'die', [lay((norm(ps(v(5), -4)), 0), (breathe(g, out, 2.2, .1, 1.3, -3), -6, .45)), lay((norm(ps(v(10), -4)), 0), (breathe(g, out, 2.4, .1, 1.3, -3), -6, .4))], -17, 3., .8)
    ht = lambda st: lay((eq(thump(R, 62 * 2 ** (st / 12), 42, .22, .17), lp=300), 0), (eq(thump(R, 78 * 2 ** (st / 12), 54, .18, .11), lp=300), -5, .19), (eq(noise(R, .5), lp=140) * np.exp(-np.arange(int(.5 * SR)) / SR / .08).astype(np.float32), -22)); put('breath', 'heart', [ht(0), ht(.6)], -20, .9, .3)  # 鼓動は計算（心音の一音・二音）
if __name__ == '__main__': breath(); json.dump(sorted(SRC), open(f'{B.OUT}/breath/src.json', 'w')); print(REG)
