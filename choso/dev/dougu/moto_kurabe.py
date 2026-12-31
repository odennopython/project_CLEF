# 画の下限と比べる：python3 moto_kurabe.py <今の置き場> [基準の置き場（既定 docs/moto124）]
# 基準は同じ版を二度撮った二枚（名.jpg と 名_b.jpg）。草・雲・布・立つ影は、同じ版でも撮るたびに違うので、8 画素の升ごとに「二枚のどちらか、まわり一升までのどれかに近ければ良し」とする
# 合格の目安：真ん中 2.5 以下、大きい方から 2% の升が 25 以下。越えた所は、並べた画（<今>/kurabe_*.jpg。左が基準、中が今、右が拾った所）を目で見る。合格でも、物が一つ消えた事までは分からないので、目でも一度見る
import sys, glob, os, numpy as np
from PIL import Image
b = sys.argv[1]; a = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../docs/moto124'); ng = 0
yomu = lambda f: np.asarray(Image.open(f).convert('RGB'), float)
def masu(m): h, w, _ = m.shape; h, w = h // 8 * 8, w // 8 * 8; return m[:h, :w].reshape(h // 8, 8, w // 8, 8, 3).mean((1, 3))
def tikai(N, M):
    p = np.pad(M, ((1, 1), (1, 1), (0, 0)), 'edge'); h, w, _ = N.shape; return np.min([np.abs(N - p[i:i + h, j:j + w]).max(2) for i in range(3) for j in range(3)], 0)
for f in sorted(glob.glob(a + '/*.jpg')):
    n = os.path.basename(f)[:-4]; g = f'{b}/{n}.png'
    if n.endswith('_b') or not os.path.exists(g): continue
    A, N = yomu(f), yomu(g); fb = f'{a}/{n}_b.jpg'; L = [masu(A)] + ([masu(yomu(fb))] if os.path.exists(fb) else []); d = np.min([tikai(masu(N), q) for q in L], 0); d[:10, :30] = 0; d[:, 78:] = 0
    med, p98 = np.median(d), np.percentile(d, 98); ok = med <= 2.5 and p98 <= 25; ng += not ok; print(f"{'○' if ok else '×'} {n}　真ん中 {med:.1f}　大きい2% {p98:.1f}　一番 {d.max():.0f}")
    if not ok: k = np.kron(d > 25, np.ones((8, 8)))[:N.shape[0], :N.shape[1]]; C = N[:k.shape[0], :k.shape[1]] * .35; C[k > 0] = [255, 60, 40]; h = min(A.shape[0], C.shape[0]); Image.fromarray(np.concatenate([A[:h], N[:h], C[:h]], 1).astype('uint8')).save(f'{b}/kurabe_{n}.jpg', quality=88)
print('合格' if not ng else f'不合格 {ng}')
