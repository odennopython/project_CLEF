"""効果音を重ねて作る道具。録音の切り出し・掃除・高さ・帯域・重ね・音量合わせ"""
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, stft, istft
from scipy.ndimage import minimum_filter1d, uniform_filter1d, gaussian_filter
from clips import rd, find, events, SR
db = lambda x: 10 ** (x / 20)
def eq(x, hp=0, lp=0, o=2, shelf=None):  # shelf=(Hz, dB)：その上を増減
    if hp: x = sosfilt(butter(o, hp, 'high', fs=SR, output='sos'), x, axis=0)
    if lp: x = sosfilt(butter(o, min(lp, 23500), 'low', fs=SR, output='sos'), x, axis=0)
    if shelf: x = x + (db(shelf[1]) - 1) * sosfilt(butter(1, shelf[0], 'high', fs=SR, output='sos'), x, axis=0)
    return np.asarray(x, np.float32)
def ps(x, st):  # 高さと長さを一緒に変える（録音機の回転）
    if not st: return x
    r = 2 ** (st / 12); p = np.arange(int((len(x) - 4) / r)) * r; i = p.astype(int); f = (p - i).astype(np.float32); i = i + 1; a, b, c, d = x[i - 1], x[i], x[i + 1], x[np.minimum(i + 2, len(x) - 1)]; y = b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); return eq(y, lp=20000 / 1) if r <= 1 else y
def stretch(x, k, n=2048):  # 高さを保って長さを変える（質感の長い音だけに使う）
    h = n // 4; f, t, Z = stft(x, SR, nperseg=n, noverlap=n - h); m = Z.shape[1]; u = np.arange(0, m - 1, 1 / k); i = u.astype(int); w = u - i; mag = np.abs(Z[:, i]) * (1 - w) + np.abs(Z[:, i + 1]) * w; dp = np.angle(Z[:, 1:]) - np.angle(Z[:, :-1]); ph = np.angle(Z[:, :1]) + np.cumsum(dp[:, i], 1); return istft(mag * np.exp(1j * ph), SR, nperseg=n, noverlap=n - h)[1].astype(np.float32)
def clean(x, amt=1., n=1024):  # 静かなところを雑音の見本にして引く
    if len(x) < n * 6: return x
    f, t, Z = stft(x, SR, nperseg=n, noverlap=n * 3 // 4); M = np.abs(Z); e = M.sum(0); q = np.argsort(e)[:max(3, len(e) // 12)]; N = M[:, q].mean(1, keepdims=True) * 1.5; G = np.clip(1 - (N * amt / (M + 1e-9)) ** 1.5, .06, 1); return istft(Z * gaussian_filter(G, (1, 1.2)), SR, nperseg=n, noverlap=n * 3 // 4)[1][:len(x)].astype(np.float32)
def head(x, thr=.08, pre=.0008):  # 立ち上がりを先頭へ。最初の大きな山が10ms以内に来るように
    e = np.abs(x); pk = e.max(); i = int(np.argmax(e > thr * pk)); i = max(0, i - int(pre * SR)); y = x[i:].copy(); k = int(.0006 * SR); y[:k] *= np.linspace(0, 1, k); return y
def fade(x, dur=None, out=.03, inn=0.):
    n = min(len(x), int(dur * SR)) if dur else len(x); y = np.array(x[:n], np.float32); k = min(n, int(out * SR)); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2; j = int(inn * SR)
    if j: y[:j] *= np.sin(np.linspace(0, np.pi / 2, j)) ** 2
    return y
def decay(x, t60, hold=.0): t = np.maximum(0, np.arange(len(x)) / SR - hold); return (x * 10 ** (-3 * t / t60)).astype(np.float32)
def _tail(x):  # 途中で切った素材の終わりを必ず閉じる（切れ目の破裂音を作らない）
    k = min(len(x) // 3, int(.045 * SR)); return fade(x, None, k / SR) if k > 8 and np.abs(x[-240:]).max() > .008 * np.abs(x).max() else x
def lay(*L):  # (音, dB, 遅れ秒)
    L = [(l + (0., 0.))[:3] if isinstance(l, tuple) else (l, 0., 0.) for l in L]; L = [(_tail(x), g, d) for x, g, d in L]; n = max(len(x) + int(d * SR) for x, g, d in L); y = np.zeros(n, np.float32)
    for x, g, d in L: i = int(d * SR); y[i:i + len(x)] += x * db(g)
    return y
def loud(x):  # 一番大きい50msの、耳の感度に近い重みを掛けた大きさ
    y = eq(x, hp=120, lp=9000, o=1, shelf=(1500, 4)); e = uniform_filter1d(y.astype(np.float64) ** 2, int(.05 * SR)); return 10 * np.log10(e.max() + 1e-12)
def lev(x, target=-14., ceil=-1.):
    y = np.asarray(x, np.float64) * db(target - loud(x)); c = db(ceil); pk = np.abs(y)
    if pk.max() > c: w = int(.0025 * SR); g = np.minimum(1, c / np.maximum(uniform_filter1d(-minimum_filter1d(-pk, w), 1), 1e-9)); g = minimum_filter1d(g, w); y = y * uniform_filter1d(g, w); y = np.clip(y, -c, c)
    return y.astype(np.float32)
norm = lambda x: x / (np.abs(x).max() + 1e-9)
def noise(rng, sec): return rng.standard_normal(int(sec * SR)).astype(np.float32)
def thump(rng, f=70, f1=38, sec=.35, t60=.3):  # 体に来る低い芯
    t = np.arange(int(sec * SR)) / SR; fr = f1 + (f - f1) * np.exp(-t / .035); return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * 10 ** (-3 * t / t60) * np.minimum(1, t / .0015)).astype(np.float32)
def modal(f, parts, sec, hard=1.):  # parts=[(比, 量, 残響秒)]
    t = np.arange(int(sec * SR)) / SR; y = sum(a * np.sin(2 * np.pi * f * r * t + i * 1.7) * 10 ** (-3 * t / d) for i, (r, a, d) in enumerate(parts) if f * r < 20000); return (y * np.minimum(1, t / .0005)).astype(np.float32)
