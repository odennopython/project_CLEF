"""効果音の一覧画像と検査：立ち上がり（ms）・大きさ・割れ・重心。python sheet.py 出力.png 組/名前の頭..."""
import sys, glob, numpy as np
from PIL import Image, ImageDraw
from fx import *; from build_sfx import OUT
def thumb(x, w=150, h=110):
    n = 1024; x = np.pad(x, (0, max(0, n + w - len(x)))); hop = max(1, (len(x) - n) // w); S = np.stack([np.abs(np.fft.rfft(x[i * hop:i * hop + n] * np.hanning(n))) for i in range(w)], 1); fr = np.geomspace(60, 18000, h)[::-1]; a = 20 * np.log10(S[(fr * n / SR).astype(int)] + 1e-5); D = np.clip((a - a.max() + 65) / 65, 0, 1); return Image.fromarray(np.stack([D ** .8 * 255, D ** 1.7 * 220, np.sin(D * 3) * 140], 2).clip(0, 255).astype(np.uint8))
def onset_ms(x):  # 最大の40%に初めて届くまで
    e = np.abs(x); return float(np.argmax(e > .4 * e.max()) / SR * 1000)
if __name__ == '__main__':
    fs = [f for p in sys.argv[2:] for f in sorted(glob.glob(f'{OUT}/{p}*.npy'))]; W = 8; im = Image.new('RGB', (W * 154, (len(fs) + W - 1) // W * 126)); d = ImageDraw.Draw(im)
    for i, f in enumerate(fs):
        x = np.load(f); im.paste(thumb(x), (i % W * 154, i // W * 126 + 13)); X = np.abs(np.fft.rfft(x)) ** 2; c = (X * np.fft.rfftfreq(len(x), 1 / SR)).sum() / (X.sum() + 1e-9); d.text((i % W * 154, i // W * 126), f"{f.split('/')[-1][:-4]} {onset_ms(x):.0f}ms {len(x) / SR:.1f}s {c:.0f}", fill=(255, 230, 120))
    im.save(sys.argv[1])
