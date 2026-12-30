"""地上の石積みの絵を、実写の石壁（Poly Haven、CC0）から焼く。使い方：python3 ishi_yaku.py <素材の置き場> <いまの assets/tex> <出す所>
素材（2k の diff・nor_gl・rough・ao。<名>_<diff|nor_gl|rough|ao>.jpg）：下の HYO の二つ目。
取り寄せ：https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/<名>/<名>_<…>_2k.jpg
平均の明るさは、前の masonry_c.webp に合わせる（遠景の束と、焼いた光を焼き直さないため）。色みは土地ごとに少しだけ変える。前の絵は tools/bake_photo.py の masonry2（割りと目地が式）で、もう使わない"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
S, T, O = sys.argv[1:4]; N = 1024; f32 = np.float32
rd = lambda p, m='RGB': np.asarray(Image.open(p).convert(m).resize((N, N), Image.LANCZOS), f32) / 255
lum = lambda c: c @ np.array([.3, .6, .1], f32); bl = lambda a, s: nd.gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s, mode='wrap')
# 目標：前の絵の、直線の明るさの平均。前の絵を焼き直してしまった後でも同じ数になるよう、数で持つ
MEAN = np.array([.1637, .1551, .1436], f32); ARA = .844; KATA = .33   # 凹凸の傾きの平均。ほかの質感は .24〜.27、素材のままは .6〜.8 で、遠目に石が膨らんで見えた
if len(sys.argv) > 4: m = (rd(f'{T}/masonry_c.webp') ** 2.2).mean((0, 1)); n = rd(f'{T}/masonry_n.webp'); print('前の平均', m.round(4), '荒さ', n[..., 2].mean().round(3)); sys.exit()
#      出す名        素材                    色の濃さ 濃淡  むら  凹凸  色み（明るさは変えない）
HYO = [('masonry',   'medieval_blocks_03',   .45, 1.25, .70, 1.00, (1.00, 1.00, 1.00)),   # 都・始まりの島：大きな切り石、段の高さがそろう。癖の強い石が無く、くり返しが目立たない
       ('ishi_kiri', 'sandstone_blocks_05',  1.35, 1.10, .45, 1.05, (1.01, 1.00, .97)),    # 塩：割り肌の切り石、段の高さがそろう
       ('ishi_no',   'stone_wall',           .50, 1.10, .60, 1.10, (.95, 1.02, .97)),     # 葦：丸い野石
       ('ishi_kuro', 'rock_wall_08',         .45, 1.00, .60, 1.05, (1.02, 1.00, .98)),    # 黒・裂け：煤けて角の丸い小さな切り石
       ('ishi_ita',  'castle_wall_slates',   .40, .66,  .80, 1.10, (.96, 1.00, 1.05))]    # 霜：薄い板石の荒積み
for n, k, sat, tai, mura, oto, iro in HYO:
    c, nr, r, ao = rd(f'{S}/{k}_diff.jpg'), rd(f'{S}/{k}_nor_gl.jpg'), rd(f'{S}/{k}_rough.jpg', 'L'), rd(f'{S}/{k}_ao.jpg', 'L')
    c = c ** 2.2; l = lum(c); lo = bl(l, 130); c = c * (lo.mean() / lo)[..., None] ** mura   # 大きなむらを弱めて、くり返しを目立たせない
    l = lum(c); c = l[..., None] + (c - l[..., None]) * sat; c = c / c.mean((0, 1)) ** .8    # 素材ごとの色かぶりを大半抜く
    m = np.median(lum(c)); c = np.clip(c / m, 0, 6) ** tai; c *= np.clip(ao / np.percentile(ao, 90), 0, 1)[..., None] ** .9
    g = np.clip(lum(c) / np.percentile(lum(c), 97), 0, None); c /= np.maximum(1, g ** .6)[..., None]   # 白い目地や石の飛びを抑える
    i = np.array(iro, f32) * MEAN; i *= lum(MEAN) / lum(i); c = c / c.mean((0, 1)) * i
    if k == 'medieval_blocks_03': nr[..., 1] = 1 - nr[..., 1]   # この素材だけ、配られている nor_gl の縦が逆（石の上の縁が下を向く。横は正しい）
    d = nr[..., :2] * 2 - 1; oto = KATA * oto / (np.hypot(*np.moveaxis(d, -1, 0)) / np.sqrt(np.clip(1 - (d ** 2).sum(-1), .05, 1))).mean()
    r = np.clip(r + ARA - r.mean(), 0, 1); q = np.dstack([.5 + (nr[..., 0] - .5) * oto, .5 + (nr[..., 1] - .5) * oto, r])
    Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(f'{O}/{n}_c.webp', quality=84, method=6)
    Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/{n}_n.webp', quality=80, method=6)
    print(n, k, c.mean((0, 1)).round(4), '濃淡', (lum(c).std() / lum(c).mean()).round(3), '荒さ', r.mean().round(3))
