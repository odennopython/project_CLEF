"""耳の代わりの、曲の検査。音量・継ぎ目・帯域・拍のずれ・濁り・乗り換え・曲どうしの近さを数で出す。
python kiku.py 一つ 曲名…  ／  kiku.py 近さ 曲名…  ／  kiku.py 乗換 前半 後半 周期秒 [前の区切り→後の区切り] ／ kiku.py mp3 曲名…"""
import sys, os, json, numpy as np
from scipy.signal import stft
from orch import SR, lufs, W
from look import bands
G = os.environ.get('ONG', '/tmp/claude-0/s/678062605581/scratchpad/ongaku') + '/game/assets/audio/m'
def ld(i): return np.load(f'{W}/mus/{i}.npy').astype(np.float32), json.load(open(f'{W}/mus/{i}.json'))
def flux(x):  # 立ち上がり（10ms ごと）
    f, t, Z = stft(x.mean(1), SR, nperseg=2048, noverlap=2048 - 480); M = np.log1p(200 * np.abs(Z)); d = np.maximum(0, np.diff(M, axis=1)).sum(0); return d - np.convolve(d, np.ones(41) / 41, 'same')
def chroma(x, hop=None):
    n = 8192; h = hop or 4096; f, t, Z = stft(x.mean(1), SR, nperseg=n, noverlap=n - h); P = np.abs(Z) ** 2; k = (f > 80) & (f < 2500); pc = np.round(69 + 12 * np.log2(np.maximum(f, 1) / 440)).astype(int) % 12; C = np.stack([P[k & (pc == i)].sum(0) for i in range(12)]) ** .5; return C / (np.linalg.norm(C, axis=0) + 1e-9)
def st(x, w=.4): n = int(w * SR); k = len(x) // n; e = (x[:k * n] ** 2).mean(1).reshape(k, n).mean(1); return 10 * np.log10(e + 1e-9)
def one(i):
    x, m = ld(i); r = dict(曲=i, 秒=round(len(x) / SR, 2), LUFS=round(lufs(x), 1), 頂=round(20 * np.log10(np.abs(x).max()), 1)); b = bands(x); r['帯域'] = b; r['濁り80_250対250_4k'] = round(float(10 * np.log10(10 ** (b[1] / 10) / (10 ** (b[2] / 10) + 10 ** (b[3] / 10)))), 1); s = st(x, 3.); r['3秒ごとの幅dB'] = round(float(np.percentile(s, 95) - np.percentile(s, 5)), 1); r['左右'] = round(float(np.corrcoef(x.T)[0, 1]), 2)
    if m['loop']:
        a = np.concatenate([x[-SR:], x[:SR]]); d = np.abs(np.diff(a, axis=0)).max(1); r['継ぎ目の段'] = round(float(d[SR - 3:SR + 2].max() / np.percentile(d, 99)), 2); r['継ぎ目前後dB'] = round(float(st(a, .5)[2] - st(a, .5)[1]), 1); z = flux(np.concatenate([x, x[:SR]])); n = len(x) / SR * 100; beat = m['spb'] * 100
        best = max(((np.abs(np.sum(np.maximum(z[:int(n)], 0) * np.exp(-2j * np.pi * np.arange(int(n)) / (beat * q)))), q) for q in np.linspace(.97, 1.03, 121)), key=lambda t: t[0]); ph = np.angle(np.sum(np.maximum(z[:int(n)], 0) * np.exp(-2j * np.pi * np.arange(int(n)) / beat))); r['拍の比'] = round(float(best[1]), 4); r['拍の位相ms'] = round(float(-ph / 2 / np.pi * m['spb'] * 1000), 1)
    return r
def feat(i):  # 節回し（0.12秒ごとの音級、平均を引いた物）・拍の作り（立ち上がりの周期）・音色
    x, m = ld(i); C = chroma(x, 5760); C = C - C.mean(1, keepdims=True); z = np.maximum(flux(x), 0); z = z - z.mean(); F = np.fft.rfft(z, 1 << 16); A = np.fft.irfft(np.abs(F) ** 2)[10:400]; A = A - np.convolve(np.pad(A, 60, 'edge'), np.ones(121) / 121, 'same')[60:-60]; f, t, Z = stft(x.mean(1), SR, nperseg=4096); P = (np.abs(Z) ** 2).mean(1); e = np.geomspace(60, 14000, 25); B = np.array([10 * np.log10(P[(f >= a) & (f < b)].mean() + 1e-12) for a, b in zip(e[:-1], e[1:])]); return C, A / np.linalg.norm(A), B - B.mean()
def fushi(p, q, w=100):  # p の12秒ずつが、q のどこかと（移調しても、ずらしても）どれだけ重なるか。一番高い所の平均
    o = []; Q = np.pad(q, ((0, 0), (0, max(0, w - q.shape[1])))); E = np.sqrt(np.convolve((Q ** 2).sum(0), np.ones(w), 'valid')) + 1e-9
    for a in range(0, p.shape[1] - w, w):
        z = p[:, a:a + w]; nz = np.linalg.norm(z); best = 0
        for k in range(12): c = sum(np.convolve(Q[(j + k) % 12], z[j][::-1], 'valid') for j in range(12)); best = max(best, float((c / E).max() / nz))
        o.append(best)
    return float(np.mean(o))
def near(L):
    F = {i: feat(i) for i in L}; print('  組： 節回しの重なり（移調込み。2026-12-24 の実測：同じ人の前後 .44、別の人 .26〜.35） 拍の作りの近さ  音色の差dB')
    for a in range(len(L)):
        for b in range(a): p, q = F[L[a]], F[L[b]]; print(f"  {L[b]} ／ {L[a]}： {fushi(q[0], p[0]):.2f}  {float(p[1] @ q[1]):+.2f}  {float(np.sqrt(((p[2] - q[2]) ** 2).mean())):.1f}", flush=True)
def swap(a, b, bar, cyc, to):  # すべての小節の頭で乗り換えてみる。前の曲は .09秒で引き、後の曲は .02秒で入る（audio.js の shift と同じ）
    x, m = ld(a); y, n = ld(b); L = len(x) / SR; out = []
    for k in range(int(round(L / bar))):
        t = k * bar; j = int(t / cyc + 1e-6) if to else 0; u = to[j] * cyc + (t + 1e-6) % cyc if to else t % (len(y) / SR); g = lambda z, s, d: np.take(z, np.arange(int(round(s * SR)), int(round((s + d) * SR))) % len(z), axis=0); A = g(x, t - 2, 4.); B = g(y, u - .02, 2.02); T = np.arange(len(A)) / SR - 2; o = A * np.where(T < 0, 1, np.exp(-np.maximum(T, 0) / .09))[:, None]; o[-len(B):] += B[-len(A):] * np.clip(np.arange(len(B)) / SR / .02, 0, 1)[:, None]; ca, cb = chroma(g(x, t, bar)).mean(1), chroma(g(y, u, bar)).mean(1); s = st(o, .5); out.append((float(20 * np.log10(np.abs(o).max())), float(ca @ cb / np.linalg.norm(ca) / np.linalg.norm(cb)), float(s[4:].mean() - s[:4].mean())))
    o = np.array(out); print(f'乗換 {a}→{b}：小節{len(o)}か所  頂 最大{o[:, 0].max():.1f}dB  和音の近さ 真ん中{np.median(o[:, 1]):.2f} 最小{o[:, 1].min():.2f}（{int(o[:, 1].argmin())}小節目）  音量の変わり 真ん中{np.median(o[:, 2]):+.1f}dB 幅{o[:, 2].min():+.1f}〜{o[:, 2].max():+.1f}')
def mp3(i):  # 書き出した物を読み戻し、元と比べる：ずれ、欠けた高さ、帯域ごとの雑音
    import subprocess; x, m = ld(i); y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{G}/{i}_a.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2); pre = int((42 if m['loop'] else 4) * 1152); s = x[SR * 2:SR * 6].mean(1); w = y[SR * 2:SR * 9].mean(1); c = np.fft.irfft(np.fft.rfft(w, 1 << 20) * np.conj(np.fft.rfft(s, 1 << 20))); d = int(np.argmax(c[:SR * 3])) - pre; z = y[pre + d:pre + d + len(x)]; n = min(len(z), len(x)); e = z[:n] - x[:n]; f = lambda q: np.abs(np.fft.rfft(q[:n].mean(1))) ** 2; X, E, Y = f(x), f(e), f(z); F = np.fft.rfftfreq(n, 1 / SR); r = [round(float(10 * np.log10(X[(F >= a) & (F < b)].sum() / (E[(F >= a) & (F < b)].sum() + 1e-9))), 1) for a, b in ((80, 250), (250, 1000), (1000, 4000), (4000, 8000), (8000, 14000))]; print(i, os.path.getsize(f'{G}/{i}_a.mp3'), 'バイト ずれ', d, '標本  元と写しの比dB（低→高）', r)
if __name__ == '__main__':
    k, a = sys.argv[1], sys.argv[2:]
    if k == '一つ': [print(json.dumps(one(i), ensure_ascii=False, default=lambda v: round(float(v), 2)), flush=True) for i in a]
    if k == '近さ': near(a)
    if k == '乗換': swap(a[0], a[1], float(a[2]), float(a[3]), json.loads(a[4]) if len(a) > 4 else None)
    if k == 'mp3': [mp3(i) for i in a]
