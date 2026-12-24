"""砂の尖り（0.5m の地面の升に出た三角の角）をならす：<scratchpad/ven の python> togari.py <choso> [--mitsumori]
 浜の鐘の北 (-1147.5, 2165) に、まわり2m より 2.5m 高い二つの角が在る。design/fine/shima_hama.npz の h そのもので、部品ではない。砂（kind 13）は、こんなに尖らない
 決まり：砂の升だけを見て、幅3m より細い出っ張りを削り（開き）、角を丸める。谷・崖・段・ほかの質の地面には触らない。書いた後に、いつもの地形の焼き（fine.py を通す便）が要る"""
import sys, os, glob, numpy as np
from scipy.ndimage import grey_opening, gaussian_filter
C = sys.argv[1]; R = 3; y, x = np.mgrid[-R:R + 1, -R:R + 1]; disc = (x * x + y * y) <= R * R + .5
for f in sorted(glob.glob(C + '/design/fine/shima_*.npz')):
    z = dict(np.load(f, allow_pickle=True)); h = z['h'].astype(np.float64); ok = np.isfinite(h); H = np.where(ok, h, np.nanmin(h)); suna = (z['kind'] == 13) & ok; gy, gx = np.mgrid[:h.shape[0], :h.shape[1]]; suna &= np.hypot(float(z['x0']) + gx * .5 + 1165.5, float(z['z0']) + gy * .5 - 2196.5) > 16  # 船の腹の下と中は触らない
    op = grey_opening(H, footprint=disc); d = np.where(suna, H - op, 0); m = np.clip((d - .35) / .5, 0, 1); m = gaussian_filter(m, 1.2) * suna; m = np.clip(m * 1.8, 0, 1); n = H * (1 - m) + np.minimum(H, gaussian_filter(op, 1.6) + .12) * m; c = np.abs(n - H) > .1
    X, Z = float(z['x0']), float(z['z0']); top = sorted(((H - n)[j, i], X + i * .5, Z + j * .5) for j, i in zip(*np.where(H - n > .8)))[::-1][:8]; print(os.path.basename(f), '砂の升', int(suna.sum()), '直す升', int(c.sum()), f'({c.sum() * .25:.0f}㎡)', '一番', [tuple(round(float(v), 1) for v in t) for t in top])
    if '--mitsumori' in sys.argv or not c.any(): continue
    z['h'] = np.where(ok, n, z['h']).astype(np.float32); np.savez_compressed(f + '.t.npz', **z); os.replace(f + '.t.npz', f); print('書いた', f)
