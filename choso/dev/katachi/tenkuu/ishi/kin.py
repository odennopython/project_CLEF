# 都の金物の画を、実写の金属（Poly Haven、CC0）から焼く。使い方：python3 kin.py <素材の置き場> <出す所>
#  素材（1k の diff・rough・nor_gl）：metal_plate_02（腐食した板金）・rusty_metal_sheet（緑青に似た薄い錆のむら）・rusty_metal_04（剥げた縁）
#  取り寄せ：https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<名>/<名>_<diff|nor_gl|rough>_1k.jpg
#  出す絵：古い青銅の板。滑らかに残った所に金箔、荒れた所に緑青と煤。形（どこが剥げ、どこが錆びるか）は、ぜんぶ実写の粗さと色から取る
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
S, O = sys.argv[1:3]; N = 1024; f32 = np.float32
rd = lambda p, m='RGB': np.asarray(Image.open(p).convert(m).resize((N, N), Image.LANCZOS), f32) / 255
lum = lambda c: c @ np.array([.30, .55, .15], f32); bl = lambda a, s: nd.gaussian_filter(a, s, mode='wrap')
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rk = lambda a: (np.argsort(np.argsort(a.ravel())) / a.size).reshape(a.shape).astype(f32)
pd, pr, pn = rd(f'{S}/metal_plate_02_diff.jpg'), rd(f'{S}/metal_plate_02_rough.jpg', 'L'), rd(f'{S}/metal_plate_02_nor_gl.jpg')
sd, sr = rd(f'{S}/rusty_metal_sheet_diff.jpg'), rd(f'{S}/rusty_metal_sheet_rough.jpg', 'L'); r4, n4 = rd(f'{S}/rusty_metal_04_rough.jpg', 'L'), rd(f'{S}/rusty_metal_04_nor_gl.jpg')
hi = pr - bl(pr, 70); are = rk(hi * 1.0 + (sr - bl(sr, 90)) * .8 + (r4 - bl(r4, 90)) * .35)          # 荒れ（0 滑らか〜1 荒れ）の順位
hq = 1 - ss(.50, .66, are); ro = ss(.72, .90, are) * ss(.25, .60, rk(sd[..., 2] - sd[..., 0] + .15 * hi)); l = lum(pd); lw = np.clip(l / bl(l, 60), .55, 1.6)
me = np.clip(np.hypot(pn[..., 0] - .5, pn[..., 1] - .5) * 7, 0, 1); kubo = bl(me, 2.2)              # 板の継ぎ目と鋲の際
seidou = np.array([.375, .285, .190], f32); haku = np.array([.800, .640, .400], f32); roku = np.array([.330, .440, .385], f32); susu = np.array([.105, .090, .075], f32)
C = seidou * (lw ** 1.25)[..., None]; C = C * (1 - hq[..., None] * .92) + haku * (lw ** .75)[..., None] * hq[..., None] * .92; C = C * (1 - ro[..., None] * .8) + roku * (lw ** 1.1)[..., None] * ro[..., None] * .8
su = np.clip(kubo * 1.25, 0, 1) * .80; C = C * (1 - su[..., None]) + susu * su[..., None]
R = np.clip(.60 - .30 * hq + .30 * ro + .22 * su + (pr - pr.mean()) * .35 + (sr - sr.mean()) * .4, .16, .98)
Nn = .5 + (pn - .5) * 1.5 + (n4 - .5) * .7; e = bl(hq, 1.0); Nn[..., 0] -= (np.roll(e, -1, 1) - np.roll(e, 1, 1)) * .30; Nn[..., 1] += (np.roll(e, -1, 0) - np.roll(e, 1, 0)) * .30   # 金箔の縁の、紙一枚の段
Image.fromarray((np.clip(C, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/kin_c.webp', quality=88, method=6)
Image.fromarray((np.clip(np.dstack([Nn[..., 0], Nn[..., 1], R]), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/kin_n.webp', quality=90, method=6); print('kin', C.mean((0, 1)).round(3), R.mean().round(3), '金箔', hq.mean().round(2), '緑青', ro.mean().round(2))
