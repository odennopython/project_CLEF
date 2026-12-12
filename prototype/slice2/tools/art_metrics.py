# art_metrics.js の画から数を出す（docs/147）。python3 tools/art_metrics.py <場所> <名>_<秒> …
#  T2 空の面積：全体の画と空だけの画の差（RGB の最大）が 10 未満の画素の割合
#  T3 黒を置かない：輝度（Rec.709、sRGB の値のまま）0.05 未満の割合／最も暗い 1% の画素の平均彩度（HSV の S）
#  T13 平らな単色の面：空を除き、24px の升で RGB の標準偏差が 2.5 未満の升をつなげ、横幅が画の 8% を超える塊の数
#  輝度の層（T8 の代わりの粗い目安）：空・画の上半分の空でない所・下半分の空でない所 の平均輝度
import sys, numpy as np
from PIL import Image
from scipy import ndimage
d = sys.argv[1]
for n in sys.argv[2:]:
    A = np.asarray(Image.open(f'{d}/{n}.png').convert('RGB')).astype(float); B = np.asarray(Image.open(f'{d}/{n}_sky.png').convert('RGB')).astype(float)
    H, W, _ = A.shape; sky = np.abs(A - B).max(2) < 10
    a = A / 255; lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]; mx = a.max(2); mn = a.min(2); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    k = max(1, int(lum.size * 0.01)); idx = np.argsort(lum.ravel())[:k]
    g = 24; gh, gw = H // g, W // g; flat = np.zeros((gh, gw), bool)
    for y in range(gh):
        for x in range(gw):
            c = A[y*g:(y+1)*g, x*g:(x+1)*g]; s = sky[y*g:(y+1)*g, x*g:(x+1)*g]
            if s.mean() < 0.3 and c.reshape(-1, 3).std(0).max() < 2.5: flat[y, x] = True
    lab, nl = ndimage.label(flat); big = sum(1 for i in range(1, nl + 1) if (np.ptp(np.where(lab == i)[1]) + 1) * g > 0.08 * W)
    top = ~sky; top[H // 2:] = False; bot = ~sky; bot[:H // 2] = False
    L = lambda m: lum[m].mean() if m.any() else float('nan')
    print(f'{n:10s} T2 sky {sky.mean()*100:5.1f}%  T3 dark<5% {(lum<0.05).mean()*100:4.2f}% darkest1%sat {sat.ravel()[idx].mean():.2f}  T13 flat {big}  lum sky/top/bottom {L(sky):.2f}/{L(top):.2f}/{L(bot):.2f}')
