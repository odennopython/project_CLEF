"""空間の響き。鏡像法の初期反射＋帯域ごとに減衰の違う拡散残響。ir(名前) → (n,2) float32"""
import numpy as np, functools
SR = 48000; C = 343.
# dims=部屋(幅,高さ,奥行), rt=帯域別の残響秒 [125,250,500,1k,2k,4k,8k], ab=壁の反射率, er=初期反射の量, tail=残響の量, pre=残響の立ち上がり秒
ROOMS = {
  'hall':  dict(dims=(24, 14, 38), rt=[2.6, 2.4, 2.2, 2.0, 1.7, 1.3, .8], ab=.78, er=.9, tail=1., pre=.028),       # 演奏の場
  'nave':  dict(dims=(17, 26, 74), rt=[7.2, 6.8, 6.2, 5.4, 4.2, 2.6, 1.3], ab=.86, er=.7, tail=1.15, pre=.055),     # 大聖堂
  'rift':  dict(dims=(11, 90, 160), rt=[6.0, 5.2, 4.2, 3.4, 2.4, 1.4, .6], ab=.9, er=1., tail=.95, pre=.09, flutter=.21), # 大裂け目：岩壁の間を往復する
  'cave':  dict(dims=(9, 5, 21), rt=[2.4, 2.3, 2.1, 1.8, 1.3, .8, .4], ab=.84, er=1.1, tail=.8, pre=.012),
  'shore': dict(dims=(90, 60, 140), rt=[1.6, 1.4, 1.2, .9, .6, .35, .2], ab=.45, er=.5, tail=.35, pre=.12),         # 開けた浜：返りは遠く薄い
  'marsh': dict(dims=(40, 30, 50), rt=[1.4, 1.3, 1.3, 1.2, .9, .5, .25], ab=.55, er=.6, tail=.5, pre=.04),          # 森：幹の散乱
  'snow':  dict(dims=(70, 50, 70), rt=[1.8, 1.2, .7, .45, .3, .2, .12], ab=.3, er=.35, tail=.4, pre=.03),            # 雪：高い音を吸う
  'forge': dict(dims=(30, 18, 44), rt=[3.4, 3.2, 3.0, 2.7, 2.1, 1.3, .7], ab=.88, er=1., tail=.9, pre=.03),
}
FC = np.array([125, 250, 500, 1000, 2000, 4000, 8000.])
def _bands(n, gains_t):  # 帯域ごとの包絡を掛けた雑音の和（位相だけ乱数、FFT 上で帯域を分ける）
    pass
@functools.lru_cache(None)
def ir(name, seat=0., seed=1, tail=True, early=True):
    R = ROOMS[name]; rng = np.random.default_rng(seed); n = int(SR * max(R['rt']) * 1.02) if tail else int(SR * .35); out = np.zeros((n, 2), np.float32)
    if tail:
        t = np.arange(n) / SR; F = np.fft.rfftfreq(n, 1 / SR)
        for ch in range(2):
            z = np.fft.rfft(rng.standard_normal(n)); 
            for i, f in enumerate(FC):
                lo = 0 if i == 0 else np.sqrt(FC[i - 1] * f); hi = 1e9 if i == 6 else np.sqrt(FC[i + 1] * f); w = 1 / (1 + (lo / np.maximum(F, 1)) ** 12) * 1 / (1 + (F / hi) ** 12) if i else 1 / (1 + (F / hi) ** 12)
                g = 10 ** (-3 * t / R['rt'][i]); out[:, ch] += (np.fft.irfft(z * w, n) * g * (.9 if f < 200 else 1) * min(1, (3500 / f) ** .5)).astype(np.float32)
        on = np.clip((t - R['pre'] * .35) / (R['pre'] * 1.6), 0, 1) ** 1.5; out *= (on * R['tail'] / np.sqrt((out ** 2).sum() / 2))[:, None].astype(np.float32)
    if early:
        W, H, D = R['dims']; s = np.array([W * (.5 + .33 * seat), 1.4, D * .35]); l = np.array([W * .5, 1.8, D * .62]); e = np.zeros((n, 2)); O = 4
        d0 = np.linalg.norm(s - l)
        for ix in range(-O, O + 1):
            for iy in range(-1, 3):
                for iz in range(-3, 4):
                    k = abs(ix) + abs(iy) + abs(iz)
                    if not k or k > 6: continue
                    p = np.array([ix * W + (s[0] if ix % 2 == 0 else W - s[0]), iy * H + (s[1] if iy % 2 == 0 else H - s[1]), iz * D + (s[2] if iz % 2 == 0 else D - s[2])]) + rng.normal(0, .12, 3); v = p - l; d = np.linalg.norm(v)
                    a = R['ab'] ** k * d0 / d * rng.choice([1, 1, -1]); az = v[0] / d; dt = (d - d0) / C
                    for ch, sg in ((0, -1), (1, 1)):
                        q = int((dt + .0003 * -sg * az) * SR); L = 10 + 7 * k  # 反射するほど鈍る
                        if 0 <= q < n - L: w = np.hanning(L + 2)[1:-1]; e[q:q + L, ch] += a * np.sqrt(np.clip(.5 + .5 * sg * az, .08, 1)) * w / w.sum()
        if 'flutter' in R:
            for j in range(1, 9): q = int(SR * R['flutter'] * j); L = 60 + 40 * j; w = np.hanning(L); e[q:q + L, j % 2] += (.45 * .72 ** j * w / w.sum())[:len(e[q:q + L])] if q + L < n else 0
        out += (e * R['er']).astype(np.float32)
    return out
