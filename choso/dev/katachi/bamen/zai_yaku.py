"""木・鉄・切石の絵を、実写（Poly Haven、CC0）から焼く。使い方：python3 zai_yaku.py <素材の置き場> <出す所>　（素材の名と取り寄せは ishi_yaku.py と同じ）
平均の色と荒さは前の絵に合わせる（遠景の束と、焼いた光を焼き直さないため）"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
S, O = sys.argv[1:3]; N = 1024; f32 = np.float32
rd = lambda p, m='RGB': np.asarray(Image.open(p).convert(m).resize((N, N), Image.LANCZOS), f32) / 255
lum = lambda c: c @ np.array([.3, .6, .1], f32); bl = lambda a, s: nd.gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s, mode='wrap')
#      名       素材                   平均の色（前の絵）           荒さ  傾き 濃さ 濃淡 むら
HYO = [('wood',  'rough_wood',          (.1060, .0945, .0769), .803, .28, .55, 1.00, .75),   # 風化した一本の材。板の継ぎ目が無いので、柱にも板にも貼れる
       ('iron',  'rust_coarse_01',      (.1086, .0806, .0656), .704, .22, .25, 1.50, 1.0),   # 錆びた鍛鉄。前は白い塗装の剥げた現代の鉄板
       ('stone', 'rock_boulder_dry',    (.1650, .1654, .1647), .667, .26, .35, 1.00, .70)]   # 切石の肌。前は鑿の跡と穴を式で描いていた
for n, k, mean, ara, kata, sat, tai, mura in HYO:
    c, nr, r, ao = rd(f'{S}/{k}_diff.jpg') ** 2.2, rd(f'{S}/{k}_nor_gl.jpg'), rd(f'{S}/{k}_rough.jpg', 'L'), rd(f'{S}/{k}_ao.jpg', 'L')
    l = lum(c); lo = bl(l, 34 if n == 'iron' else 110); c = c * (lo.mean() / lo)[..., None] ** mura; l = lum(c); c = l[..., None] + (c - l[..., None]) * sat; c /= c.mean((0, 1))
    if n == 'iron': w = np.clip((bl(l, 3) / np.median(l) - .80) / .45, 0, 1)[..., None]; c = c * (np.array([.80, .95, 1.06], f32) * (1 - w) + np.array([1.12, 1.0, .90], f32) * w)   # 暗い所は黒皮、明るい所は赤錆
    c = np.clip(c / np.median(lum(c)), 1e-3, 5) ** tai * np.clip(ao / np.percentile(ao, 90), 0, 1)[..., None] ** .9; c = c / c.mean((0, 1)) * np.array(mean, f32)
    d = nr[..., :2] * 2 - 1; t = kata / (np.hypot(d[..., 0], d[..., 1]) / np.sqrt(np.clip(1 - (d ** 2).sum(-1), .05, 1))).mean(); d = d * t; d /= np.maximum(1, np.hypot(d[..., 0], d[..., 1]) / .95)[..., None]
    q = np.dstack([.5 + d * .5, np.clip(ara + (r - r.mean()), 0, 1)])
    Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(f'{O}/{n}_c.webp', quality=84, method=6)
    Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/{n}_n.webp', quality=80, method=6)
    print(n, k, c.mean((0, 1)).round(4), '濃淡', (lum(c).std() / lum(c).mean()).round(3))
