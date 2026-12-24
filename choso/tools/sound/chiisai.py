"""小さなスピーカー（iPhone など）で、旋律と拍が残るか。python chiisai.py 曲名…
200Hz 以下を急に切り（4次）、350Hz まで緩く痩せ、900〜3,500Hz が少し張る癖を真似る。旋律（ln で書いた歌）と伴奏を別々に鳴らし、音符ごとに、旋律の倍音のどれかが同じ高さの帯（1/3オクターブ）の伴奏より強く出ているかを数える"""
import sys, numpy as np, moto
import nushi_tochi as NT, nushi_roku as NR, nushi as NU
from orch import SR, Mix
from scipy.signal import butter, sosfilt
from kiku import flux
def speaker(x): y = sosfilt(butter(4, 200, 'high', fs=SR, output='sos'), x, axis=0); y = sosfilt(butter(1, 350, 'high', fs=SR, output='sos'), y, axis=0); return y + .35 * sosfilt(butter(1, [900, 3500], 'band', fs=SR, output='sos'), y, axis=0)
def stems(i):
    N = []
    def ln(P, q, s, at, v, k=0, g=1., **kw):
        if 's' not in P.m: a = P.m['a']; P.m['s'] = Mix(P.sec, 977, a.room, a.wet, a.loop, 7., 0.)
        L = NU.tr(NU.mel(s)[0] if isinstance(s, str) else s, k); N.extend((P.t(at + b), d * P.spb, p) for b, d, p in L); P.line(q, L, at, v, g=g, st='s', **kw)
    NT.ln = ln; P, kw = NT.MU7[i](); P.m['s'].gain = P.m['a'].gain; a, s = P.m['a'].render(), P.m['s'].render(); e = lambda x: x - kw.get('mud', 0) * sosfilt(butter(1, [90, 260], 'band', fs=SR, output='sos'), x, axis=0) + kw.get('pres', 0) * sosfilt(butter(1, 2200, 'high', fs=SR, output='sos'), x, axis=0)
    return e(s), e(a), N, P.spb
def deru(s, a, N, lo):  # 音符ごとの、一番よく出ている倍音の差（dB）
    s, a = s.mean(1), a.mean(1); R = {}
    for t, d, p in N:
        i, n = int((t + .03) * SR), int(max(.12, min(d, .8)) * SR)
        if i + n > len(s): continue
        w = np.hanning(n); S, A = (np.abs(np.fft.rfft(x[i:i + n] * w)) ** 2 for x in (s, a)); f = np.fft.rfftfreq(n, 1 / SR); f0 = 440 * 2 ** ((p - 69) / 12); b = -99.
        for h in range(1, 9):
            F = f0 * h
            if not lo <= F < 6000: continue
            k = (f > F * .89) & (f < F * 1.122); m = abs(f - F) < max(F * .03, 2.2 * SR / n); b = max(b, 10 * np.log10((S[m].sum() + 1e-12) / (A[k].sum() + 1e-12)) if S[m].sum() > 1e-4 * S.sum() else -99.)
        q = (round(t, 2)); R[q] = max(R.get(q, -99.), b)
    return np.array(list(R.values()))
def haku(x, spb):  # 拍の立ち上がりの強さ：拍の頭の山と、拍の間の比
    z = np.maximum(flux(x), 0); n = len(z); B = spb * 100; on = np.mean([z[max(0, int(k * B) - 3):int(k * B) + 5].max() for k in range(int(n / B) - 1)]); return float(on / (z.mean() + 1e-9))
if __name__ == '__main__':
    for i in sys.argv[1:]:
        s, a, N, spb = stems(i); q = lambda x: np.sqrt((x ** 2).mean()); S, A = speaker(s), speaker(a); f, g = deru(s, a, N, 40), deru(S, A, N, 200); m = s + a; M = S + A; F = np.abs(np.fft.rfft(M.mean(1))) ** 2; h = np.fft.rfftfreq(len(M), 1 / SR); mid = F[(h > 600) & (h < 2000)].sum() / F.sum()
        print(i, f'残る力 {20 * np.log10(q(M) / q(m)):.1f}dB  旋律/伴奏 元{20 * np.log10(q(s) / q(a)):+.1f} 小{20 * np.log10(q(S) / q(A)):+.1f}dB  出ている音符 元{(f > 0).mean():.0%} 小{(g > 0).mean():.0%} 真ん中{np.median(g):+.1f}dB 悪い一割{np.percentile(g, 10):+.1f}dB  600-2000Hzの割合{mid:.0%}  拍 元{haku(m, spb):.1f} 小{haku(M, spb):.1f}', flush=True)
