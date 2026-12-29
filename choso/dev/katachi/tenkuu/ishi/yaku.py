# 都の石の画を、実写の石（Poly Haven、CC0）から焼く。使い方：python3 yaku.py <素材の置き場> <いまの assets/tenkuu/tex> <出す所>
#  素材：large_sandstone_blocks_01（風化した大きな切り石、3m）・sandstone_blocks_04（肌の剥がれた平らな石、3m）・yellow_stone_wall（荒石積み、2m）・stone_pathway_02（踏み減った敷石、2m）。作者は Rob Tuytel／Sơn Nguyễn／Amal Kumar。2k の diff・nor_gl・rough・ao
#  取り寄せ：https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/<名>/<名>_<diff|nor_gl|rough|ao>_2k.jpg
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
S, T, O = sys.argv[1:4]; N = 1024; f32 = np.float32
rd = lambda p, m='RGB': np.asarray(Image.open(p).convert(m).resize((N, N), Image.LANCZOS), f32) / 255
lum = lambda c: c @ np.array([.30, .55, .15], f32); bl = lambda a, s: nd.gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s, mode='wrap')
def moto(k): return rd(f'{S}/{k}_diff.jpg'), rd(f'{S}/{k}_nor_gl.jpg'), rd(f'{S}/{k}_rough.jpg', 'L'), rd(f'{S}/{k}_ao.jpg', 'L')
def totonoeru(c, ao, naka, sat, tai, iro=(1, 1, 1), mura=.55, aok=.9):
    """naka：真ん中の明るさ、sat：色の濃さ、tai：濃淡の強さ。大きなむらは弱めて、くり返しを目立たせない"""
    l = lum(c); lo = bl(l, 150); c = c * (lo.mean() / lo)[..., None] ** mura; l = lum(c); c = l[..., None] + (c - l[..., None]) * sat; c = c * np.array(iro, f32)
    m = np.median(lum(c)); c = naka * np.clip(c / m, 0, 4) ** tai; return np.clip(c * np.clip(ao / np.percentile(ao, 90), 0, 1)[..., None] ** aok, 0, 1)
def dasu(n, c, nr, r):
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/{n}_c.webp', quality=88, method=6)
    Image.fromarray((np.clip(np.dstack([nr[..., 0], nr[..., 1], r]), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/{n}_n.webp', quality=90, method=6); print(n, c.mean((0, 1)).round(3), r.mean().round(3))
nk = lambda n, k: np.dstack([.5 + (n[..., i] - .5) * k for i in (0, 1, 2)])
# 切り石の壁
c, n, r, ao = moto('large_sandstone_blocks_01'); dasu('tsumi', totonoeru(c, ao, .72, .50, .92, (1.0, 1.0, 1.0)), nk(n, 1.25), np.clip(r * 1.05, 0, 1))
# 荒石
c, n, r, ao = moto('yellow_stone_wall'); dasu('ara', totonoeru(c, ao, .66, .55, 1.15, (1.0, 1.0, 1.02)), nk(n, 1.2), np.clip(r * 1.05, 0, 1))
# 平らな石：柱・刳り形・階段。段の継ぎ目が出ないよう、横の筋は抜く
c, n, r, ao = moto('sandstone_blocks_04'); l = lum(c); retu = nd.gaussian_filter1d(l.mean(1), 2, mode='wrap'); c = c * (l.mean() / retu)[:, None, None]; I = totonoeru(c, ao, .80, .40, 1.30, (.972, 1.0, 1.0), .7); In = nk(n, 1.5); Ir = np.clip(r * 1.02, 0, 1); dasu('ishi', I, In, Ir)
# 浮き彫り：形（凹凸）は前の物、肌は本物の石。金は、窪みに残った跡だけ
h, hn = rd(f'{T}/hori_c.webp'), rd(f'{T}/hori_n.webp'); kin = np.clip((h[..., 0] - h[..., 2] - .22) / .2, 0, 1); d = np.hypot(hn[..., 0] - .5, hn[..., 1] - .5); hl = np.clip((lum(h) - .52) / .30, 0, 1); kubo = bl(np.clip(d * 3, 0, 1), 4); g = lum(I); noko = np.clip((bl(g, 3) - np.median(g)) * 9 + .15, 0, 1) * kin
C = I * (.66 + .42 * hl)[..., None] * (1 - .16 * kubo)[..., None] * (1 + .10 * np.clip(hn[..., 1:2] - .5, -.5, .5) * 2); C = C * (1 - noko[..., None] * .75) + np.array([.62, .47, .24], f32) * (g / np.median(g))[..., None] * noko[..., None] * .75; dasu('hori', C, .5 + (hn - .5) * .95 + (In - .5) * .8, Ir)
# 床の寄木：色石の柄を、本物の石の肌の上で褪せさせ、踏まれて欠けた所は下地が出る
y, yn = rd(f'{T}/yuka2_c.webp'), rd(f'{T}/yuka2_n.webp'); yl = lum(y); y = yl[..., None] + (y - yl[..., None]) * .55; g2 = lum(np.roll(I, (211, 377), (0, 1))); w = g2 / np.median(g2); suri = np.clip((bl(g2, 4) - np.median(g2)) * 7 + .05, 0, 1)[..., None]; C = y * .92 * w[..., None] ** 1.3; C = C * (1 - suri * .7) + I * .8 * suri * .7; dasu('yuka2', C, .5 + (yn - .5) + (np.roll(In, (211, 377), (0, 1)) - .5) * .8, np.clip(Ir * .92, 0, 1))
# 敷石：暗い石の敷道を、都の石灰岩の明るさへ。落ち葉の黄は色を抜き、目地の暗さは残す
c, n, r, ao = moto('stone_pathway_02'); l = lum(c); me = nd.median_filter(l, 21, mode='wrap'); ha = np.clip((l - me - .025) / .04, 0, 1); ha = nd.maximum_filter(ha, 3, mode='wrap'); c = c * (1 - ha + ha * me / np.maximum(l, .02))[..., None]; n = n * (1 - .7 * ha[..., None]) + .7 * ha[..., None] * bl(n, 6); dasu('shiki', totonoeru(c, ao, .62, .30, .80, (.985, 1.0, 1.025)), nk(n, 1.3), np.clip(r * 1.02, 0, 1))
