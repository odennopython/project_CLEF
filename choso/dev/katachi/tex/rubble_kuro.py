# 荒石積みの絵（v_rubble）：太い黒の溜まりを浅くし、細い目地は残す（docs/81 §76）。python3 rubble_kuro.py <元の v_rubble_c.webp> <shisan/assets/tex>
#  元は写真（CC0）。遠目の日陰で、太い黒だけが残って豹柄に見えた。石の輪郭は、細い線で読ませる
import sys, numpy as np
from PIL import Image
def bokasu(a, s):  # 端がつながる絵なので、周波数でぼかす
    h, w = a.shape; fy, fx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), s=(h, w))
I = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255; A = I ** 2.2; L = A @ [.3, .6, .1]; l = np.log(L + .004)
hi, chu, sai = bokasu(l, 90), bokasu(l, 16), bokasu(l, 3.2)           # 大きなむら・石一つ・目地
men, sen, tsubu = chu - hi, sai - chu, l - sai
men = np.where(men < 0, men * .12, men * .6)                           # 黒い溜まりと、白すぎる石
sen = np.where(sen < 0, np.maximum(sen, -.62) * .8, sen * .8)           # 目地の線は残す。底だけ止める
n = np.exp(hi.mean() + (hi - hi.mean()) * .45 + men + sen + tsubu * .7); n *= L.mean() / n.mean()
g = L[..., None]; B = (g + (A - g) * 1.15) * (n / (L + .004))[..., None]
B *= np.array([1.05, 1., .955])   # 日陰の光が青いので、石は暖かい側へ
O = Image.fromarray((np.clip(B, 0, 1) ** (1 / 2.2) * 255 + .5).astype('uint8')); O.save(sys.argv[2] + '/v_rubble_c.webp', quality=88, method=6); O.resize((512, 512), Image.LANCZOS).save(sys.argv[2] + '/h/v_rubble_c.webp', quality=86, method=6)
