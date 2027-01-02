# 風の下地（bed_wind.mp3）を、人の声・遠い機械の唸り・鳥の声の無い音に作り直す（docs/74。オーナー 2027-01-02「環境音の人の話し声みたいなのは消してくれ」）
#  元の録音（野外の風）から、風の強さの移り変わり（周波数ごとの大きさの、滑らかな形）だけを取り、乱れた波に掛け直す。風は細かい所が乱れなので、音色と息づかいは残る。
#  声・唸り・鳥は、周波数か時間に細い山なので、幅の広い中央値で消える。声の在る 0〜19 秒は、形を取るのにも使わない
#  使い方：python3 kaze_tsukuri.py <元の bed_wind.mp3> <出す mp3>
import sys, subprocess, numpy as np
SR, N, H, SEC = 48000, 4096, 1024, 90.0
src, dst = sys.argv[1:3]
b = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, stdin=subprocess.DEVNULL).stdout
x = np.frombuffer(b, np.float32).reshape(-1, 2).T.copy()
w = np.sin(np.pi * (np.arange(N) + .5) / N).astype('f4')
st = lambda v: np.fft.rfft(np.stack([v[i:i + N] for i in range(0, len(v) - N, H)]) * w, axis=1)
X = [st(c) for c in x]; P = (np.abs(X[0]) ** 2 + np.abs(X[1]) ** 2) / 2
f = np.fft.rfftfreq(N, 1 / SR)
# 1/6 オクターブの帯へ。帯の中は中央値（細い山＝声の倍音・唸りを拾わない）
ed = [0, 30]
while ed[-1] < SR / 2: ed.append(max(ed[-1] * 2 ** (1 / 4), ed[-1] + 24))
B = [np.flatnonzero((f >= a) & (f < z)) for a, z in zip(ed, ed[1:])]; B = [q for q in B if len(q)]
E = np.stack([np.log(np.median(P[:, q], axis=1) + 1e-14) for q in B], 1)
fr = lambda s: int(s * SR / H)
E = E[fr(19.5):]
# 時間の中央値（.45 秒）で、さえずり・物の当たりを消し、少し均す
K = 10; E = np.stack([np.median(E[max(0, i - K):i + K + 1], axis=0) for i in range(len(E))])
# 長い唸りの残り：帯ごとの時間の動きを、隣三帯の中央値に揃える
base = np.median(E, axis=0); D = E - base
D = np.stack([np.median(D[:, max(0, j - 2):j + 3], axis=1) for j in range(D.shape[1])], 1)
D *= 1 + .45 * np.clip(1.6 - np.array([f[q].mean() for q in B]) / 4000, 0, 1)   # 息づかいは、中央値で均した分だけ戻す
bs = np.array([np.median(base[max(0, j - 1):j + 2]) for j in range(len(base))]); E = D + bs
n = int(SEC * SR / H) + 8; L = len(E); xf = fr(3)   # 70 秒の形を 90 秒へ：終わりを、途中から 3 秒重ねて継ぐ
need = n - L + xf; seg = E[fr(22):fr(22) + need]; t = np.linspace(0, 1, xf)[:, None]
E = np.concatenate([E[:-xf], E[-xf:] * (1 - t) + seg[:xf] * t, seg[xf:]])[:n]
fc = np.array([f[q].mean() for q in B]); lf = np.log(f + 20)
A = np.exp(.5 * np.stack([np.interp(lf, np.log(fc + 20), e) for e in E])) * 1.2
r = np.random.default_rng(7); g = lambda: r.normal(size=A.shape) + 1j * r.normal(size=A.shape)
co = np.clip(1.1 - f / 900, .15, .95); M = g(); out = []          # 低い所は左右が同じ、高い所は別
for _ in range(2):
    Y = np.fft.irfft(A * (np.sqrt(co) * M + np.sqrt(1 - co) * g()) / np.sqrt(2), axis=1) * w
    y = np.zeros(len(Y) * H + N)
    for i, v in enumerate(Y): y[i * H:i * H + N] += v
    out.append(y[N:N + int(SEC * SR)])
y = np.stack(out)
rm = lambda v: np.sqrt(np.mean(v ** 2)); y *= rm(x[:, 20 * SR:]) / rm(y); pk = np.abs(y).max(); y *= min(1, .89 / pk)
print('大きさ 元 %.4f 新 %.4f 頂 %.2f' % (rm(x), rm(y), np.abs(y).max()))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', dst], input=y.T.astype('f4').tobytes(), check=True)
