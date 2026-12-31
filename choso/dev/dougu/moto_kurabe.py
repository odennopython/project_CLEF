# 画の下限と比べる：python3 moto_kurabe.py <基準> <今>。8 画素の升の平均の差（0〜255）で見る。粒や揺れでなく、明るさ・色・形の違いを拾う
# 合格の目安：真ん中 2.0 以下、大きい方から 1% の升が 12 以下。越えた所は、並べた画（<今>/kurabe_*.jpg。左が基準、中が今、右が差の 6 倍）を目で見る
import sys, glob, os, numpy as np
from PIL import Image
a, b = sys.argv[1:3]; ng = 0
def masu(m): h, w, _ = m.shape; h, w = h // 8 * 8, w // 8 * 8; return m[:h, :w].reshape(h // 8, 8, w // 8, 8, 3).mean((1, 3))
for f in sorted(glob.glob(a + '/*.png') + glob.glob(a + '/*.jpg')):
    n = os.path.splitext(os.path.basename(f))[0]; g = b + '/' + n + '.png'
    if n.startswith('kurabe') or not os.path.exists(g): continue
    A, B = (np.asarray(Image.open(q).convert('RGB'), float) for q in (f, g)); d = np.abs(masu(A) - masu(B)).max(2); d[:10, :30] = 0; d[:, 78:] = 0; med, p99 = np.median(d), np.percentile(d, 99); ok = med <= 2 and p99 <= 12; ng += not ok
    print(f"{'○' if ok else '×'} {n}　真ん中 {med:.1f}　大きい1% {p99:.1f}　一番 {d.max():.0f}")
    if not ok: Image.fromarray(np.concatenate([A, B, np.clip(np.abs(A - B) * 6, 0, 255)], 1).astype('uint8')).save(f'{b}/kurabe_{n}.jpg', quality=88)
print('合格' if not ng else f'不合格 {ng}')
