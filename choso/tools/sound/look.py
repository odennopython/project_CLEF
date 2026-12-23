"""耳の代わり：対数周波数のスペクトログラム画像と数値（LUFS・頂点・帯域比・継ぎ目）。python look.py 出力.png 音声..."""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw
from orch import SR, lufs
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
def spec(x, w=1100, h=300, lo=30, hi=16000):
    m = x.mean(1); n = 8192; hop = max(1, (len(m) - n) // w); idx = np.arange(0, max(1, len(m) - n), hop)[:w]; S = np.stack([np.abs(np.fft.rfft(m[i:i + n] * np.hanning(n))) if len(m) >= n else np.abs(np.fft.rfft(np.pad(m, (0, n - len(m))) * np.hanning(n))) for i in idx], 1); fr = np.geomspace(lo, hi, h)[::-1]; k = fr * n / SR; a = S[np.clip(k.astype(int), 0, n // 2)]; D = 20 * np.log10(a + 1e-6); D = np.clip((D - D.max() + 75) / 75, 0, 1); c = np.stack([D ** .8 * 255, D ** 1.8 * 230, np.clip(np.sin(D * 3.1) * 150 + D ** 4 * 100, 0, 255)], 2).astype(np.uint8); im = Image.fromarray(c); d = ImageDraw.Draw(im)
    for f in (55, 110, 220, 440, 880, 1760, 3520, 7040): y = int(np.log(hi / f) / np.log(hi / lo) * h); d.line([(0, y), (6, y)], fill=(255, 255, 255)); d.text((8, y - 5), str(f), fill=(180, 180, 180))
    return im
def bands(x):
    X = np.abs(np.fft.rfft(x.mean(1))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); e = [X[(f >= a) & (f < b)].sum() for a, b in ((20, 80), (80, 250), (250, 1000), (1000, 4000), (4000, 16000))]; t = sum(e) + 1e-12; return [round(10 * np.log10(v / t + 1e-9), 1) for v in e]
def stat(x, loop=False):
    r = dict(sec=round(len(x) / SR, 2), lufs=round(lufs(x), 1), peak=round(20 * np.log10(np.abs(x).max() + 1e-9), 1), bands=bands(x), corr=round(float(np.corrcoef(x.T)[0, 1]), 2))
    if loop: k = 256; a = np.concatenate([x[-SR // 10:], x[:SR // 10]]); d = np.abs(np.diff(a, axis=0)).max(1); j = len(d) // 2; r['seam'] = round(float(d[j - 2:j + 2].max() / (np.percentile(d, 99) + 1e-9)), 2)  # 1 を大きく超えると継ぎ目で跳ねている
    return r
if __name__ == '__main__':
    ims = []
    for f in sys.argv[2:]: x = rd(f); print(f.split('/')[-1], stat(x, True)); ims.append(spec(x))
    W = Image.new('RGB', (max(i.width for i in ims), sum(i.height + 14 for i in ims))); y = 0; d = ImageDraw.Draw(W)
    for i, f in zip(ims, sys.argv[2:]): d.text((2, y + 1), f.split('/')[-1], fill=(255, 255, 0)); W.paste(i, (0, y + 14)); y += i.height + 14
    W.save(sys.argv[1])
