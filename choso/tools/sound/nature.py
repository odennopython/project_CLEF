"""海・洞の波・焚き火・夜の虫と蛙の計算。録音の代わりに、鳴る仕組みから作る（実録に比べて何が足りないかは docs/16 の欠陥一覧）"""
import numpy as np
from scipy.signal import oaconvolve
from fx import *
def _bubbles(rng, n, dens, lo, hi, d=(.002, .02)):  # 泡：一つずつが高さの決まった短い鳴り（ミナートの共鳴）。dens は一秒の数（時間で変わる配列でよい）
    y = np.zeros(n, np.float32); dens = np.broadcast_to(dens, n) if np.ndim(dens) == 0 else dens; c = np.cumsum(dens) / SR; m = int(c[-1]); at = np.searchsorted(c, np.sort(rng.uniform(0, c[-1], m))); f = np.clip(np.exp(rng.normal((np.log(lo) + np.log(hi)) / 2, (np.log(hi) - np.log(lo)) / 3.4, m)), 90, 15000); T = rng.uniform(*d, m) * (2000 / f) ** .4; a = rng.pareto(2.2, m) + .2; ph = rng.uniform(0, 6.3, m)
    for i, q, t, g, p in zip(at, f, T, np.minimum(a, 6), ph):
        k = int(min(t * 5, .12) * SR); k = min(k, n - i)
        if k > 8: x = np.arange(k) / SR; y[i:i + k] += (g * np.sin(2 * np.pi * q * x * (1 + 1.5 * x) + p) * np.exp(-x / t)).astype(np.float32)
    return y
def wave(rng, size=1., near=1., sec=None):
    """寄せて砕けて引く一つの波。size=大きさ、near=1で足もと 0で沖。→ (n,2)"""
    T = sec or 7.5 * size ** .4; n = int(T * SR); t = np.linspace(0, 1, n); b = .34 + rng.normal(0, .03); I = lambda xs, ys: np.interp(t, xs, ys); out = np.zeros((n, 2), np.float32); mv = rng.uniform(-.5, .5)
    for c in range(2):
        z = rng.standard_normal(n).astype(np.float32); lowr = eq(z, hp=34, lp=230 / size ** .3) * I([0, b * .8, b + .05, .7, 1], [0, .7, 1, .15, 0]) * 1.9  # うねりの胴
        cr = eq(z, hp=180, lp=1500, o=1) * I([0, b - .05, b + .03, b + .2, .8, 1], [0, .12, 1, .45, .05, 0])  # 砕け
        hi = eq(rng.standard_normal(n).astype(np.float32), hp=1500, lp=7500, o=1) * I([0, b - .02, b + .06, b + .3, .92, 1], [0, .03, .8, .5, .07, 0]) * near  # 白く走る泡
        den = 1500 * near * I([0, b, b + .08, b + .32, .95, 1], [0, .05, 1, .7, .15, 0]); fo = _bubbles(rng, n, den * .8, 900, 9000) * .34 + _bubbles(rng, n, den * .25, 260, 2200) * .22; pull = _bubbles(rng, n, 260 * near * I([0, .5, .68, .9, 1], [0, 0, 1, .4, 0]), 1800, 6500, (.001, .004)) * .5  # 引き波が小石を撫でる
        pan = 1 + (.35 if c else -.35) * np.sin(np.pi * (t - .5) * 1.3 + mv); out[:, c] = (lowr + .9 * cr + .55 * hi + fo + pull) * pan
    j = int(.25 * SR); out[-j:] *= np.linspace(1, 0, j)[:, None]; return out / 6.
def ocean(rng, sec, near=1., lap=None):  # 大小の波が重なり続ける。七つに一つ大きいのが来る
    n = int(sec * SR); y = np.zeros((n, 2), np.float32); t = -4.; k = 0
    while t < sec:
        s = float(np.clip(rng.lognormal(-.1, .28) * (1.55 if k % 7 == 6 else 1), .5, 2.2)); w = wave(rng, s, near) * s ** .8; i = int(t * SR); a = max(0, -i); m = min(len(w) - a, n - max(i, 0))
        if m > 0: y[max(i, 0):max(i, 0) + m] += w[a:a + m]
        t += rng.uniform(3.4, 6.2) * s ** .3; k += 1
    bg = np.stack([eq(noise(rng, sec), hp=45, lp=600, o=1) for _ in range(2)], 1) * .05 * (1 + .4 * np.sin(np.arange(n) / SR * 2 * np.pi / 11.3))[:, None]; y += bg
    if lap is not None: L = np.tile(lap, (n // len(lap) + 1, 1))[:n]; y += L * .35 * near  # 実録の川の寄せで、足もとの細かな水を足す
    return y.astype(np.float32)
def fire(rng, sec):  # 爆ぜ：樹脂の泡が割れる短い衝撃。間隔は群れる。下に炎の揺らぐ低い息
    n = int(sec * SR); lam = np.interp(np.arange(n), np.arange(0, n + SR, SR // 2), np.maximum(.3, rng.gamma(1.2, 6., n // (SR // 2) + 3))[:len(np.arange(0, n + SR, SR // 2))]); c = np.cumsum(lam) / SR; y = np.zeros((n, 2), np.float32)
    for i in np.searchsorted(c, rng.uniform(0, c[-1], int(c[-1]))):
        k = int(rng.uniform(.004, .05) * SR); k = min(k, n - i)
        if k > 30: x = np.arange(k) / SR; g = min(rng.pareto(1.6) + .1, 9); z = rng.standard_normal(k) * np.exp(-x / rng.uniform(.0006, .004)) + .5 * np.sin(2 * np.pi * rng.uniform(500, 3200) * x) * np.exp(-x / .004); p = rng.uniform(.25, .75); y[i:i + k, 0] += (g * z * p).astype(np.float32); y[i:i + k, 1] += (g * z * (1 - p)).astype(np.float32)
    fl = np.interp(np.arange(n), np.arange(0, n + 4800, 4800), 1 + .35 * rng.standard_normal(len(np.arange(0, n + 4800, 4800)))); lo = np.stack([eq(noise(rng, sec), hp=50, lp=320, o=1) for _ in range(2)], 1) * fl[:, None]; return (y * .10 + lo * .28).astype(np.float32)
def frog(rng, f=None, n_=None):  # 蛙：声帯の速い開閉（粒の列）が鳴嚢の共鳴を叩く
    f = f or rng.uniform(420, 1500); rate = rng.uniform(28, 60); d = rng.uniform(.18, .5); n = int(d * SR); t = np.arange(n) / SR; y = np.zeros(n, np.float32); p = 0.
    while p < d: i = int(p * SR); k = min(int(.02 * SR), n - i); x = np.arange(k) / SR; y[i:i + k] += (np.sin(2 * np.pi * f * x) * np.exp(-x / .005) + .5 * np.sin(2 * np.pi * f * 2.1 * x) * np.exp(-x / .003)).astype(np.float32); p += 1 / (rate * (1 + .25 * p / d)) * rng.normal(1, .03)
    y *= (np.minimum(1, t / .04) * np.minimum(1, (d - t) / .05)).astype(np.float32); one = norm(y); r = n_ or rng.integers(1, 4); return np.concatenate([np.concatenate([one * rng.uniform(.75, 1), np.zeros(int(rng.uniform(.12, .3) * SR), np.float32)]) for _ in range(r)])
def far(x, room, seat=0., wet=.8, lp=2500):  # 遠くに置く：高い音を落とし、部屋の響きへ
    from rooms import ir
    h = ir(room, seat, 5); y = eq(x, lp=lp) if x.ndim == 1 else np.stack([eq(x[:, c], lp=lp) for c in range(2)], 1); y = y if y.ndim == 2 else y[:, None].repeat(2, 1); return (y * (1 - wet) + wet * np.stack([oaconvolve(y[:, c], h[:, c])[:len(y)] for c in range(2)], 1)).astype(np.float32)
