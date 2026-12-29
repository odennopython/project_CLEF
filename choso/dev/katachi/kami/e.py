# 装備の画面の絵：python3 e.py <組んだ頁の assets/kami/> 名…。武器は w/<名>.bin を描いて i/<名>.webp（384x192）へ。描き方は ../icon2.py に同じ
import json, sys, os, numpy as np
from PIL import Image
from tsume import yomu
from concurrent.futures import ProcessPoolExecutor
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../shisan/assets/kami/'); os.makedirs(D + 'i', exist_ok=True)
MC = np.array([(.62,.64,.68),(.27,.26,.27),(.62,.44,.18),(.36,.235,.14),(.24,.15,.105),(.55,.45,.30),(.8,.75,.6),(.9,.9,.86),(.2,.2,.23),(.6,.8,.9),(.8,.5,.4),(.45,.32,.3),(1,.76,.3),(.12,.32,.32),(.62,.59,.53),(.9,.4,.12)])
def draw(k, W=1152, H=576, mu=None):  # mu：(横, 縦) の角。置き物を見る時
    m = json.load(open(D + f'w/{k}.json')); b = yomu(D + f'w/{k}.bin'); n = m['v']; P = np.frombuffer(b, np.float32, n * 3).reshape(-1, 3); na = np.frombuffer(b, np.int8, n * 4, n * 20).reshape(-1, 4) / 127; am = np.frombuffer(b, np.uint8, n * 4, n * 24).reshape(-1, 4); I = np.frombuffer(b, np.uint16, m['i'], n * 28).reshape(-1, 3); T = '_tate_' in k; yk = k == 'tk_ishiyumi'
    a = -1.05 if T else -1.2 if yk else .42; c, s = np.cos(a), np.sin(a); R1 = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); t = -.35 if T else -1.05; c, s = np.cos(t), np.sin(t); R2 = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); R = R2 @ R1
    if yk: x = .5; R = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]]) @ R
    if mu: c, s = np.cos(mu[0]), np.sin(mu[0]); q, r = np.cos(mu[1]), np.sin(mu[1]); R = np.array([[1, 0, 0], [0, q, -r], [0, r, q]]) @ np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    p = P @ R.T; nn = na[:, :3] @ R.T; lo, hi = p.min(0), p.max(0); z = min((W - 60) / (hi[0] - lo[0]), (H - 50) / (hi[1] - lo[1])); X = (p[:, 0] - (lo[0] + hi[0]) / 2) * z + W / 2; Y = H / 2 - (p[:, 1] - (lo[1] + hi[1]) / 2) * z
    L = np.array([-.45, .70, .55]); L /= np.linalg.norm(L); df = np.clip(nn @ L, 0, 1); hv = L + np.array([0, 0, 1]); hv /= np.linalg.norm(hv); mt = am[:, 0] & 15; sp = np.clip(nn @ hv, 0, 1) ** np.where(mt < 3, 38, 9) * np.where(mt == 0, .85, np.where(mt < 3, .45, .10)); col = MC[mt] * (.72 + .42 * am[:, 1:2] / 255) * ((.20 + .95 * df) * (.35 + .65 * na[:, 3]))[:, None] + (sp * na[:, 3])[:, None] * np.array([1, .97, .9]); col += np.clip(1 - nn[:, 2:3], 0, 1) ** 3 * .10; col = np.where((mt == 15)[:, None], np.array([1.0, .62, .22]), col)
    im = np.zeros((H, W, 3)); A = np.zeros((H, W)); zb = np.full((H, W), -1e9)
    for f in I:
        x, y = X[f], Y[f]; x0, x1 = int(max(0, x.min())), int(min(W - 1, x.max() + 1)); y0, y1 = int(max(0, y.min())), int(min(H - 1, y.max() + 1)); d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if abs(d) < 1e-6 or x1 < x0 or y1 < y0: continue
        yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1]; u = ((y[1] - y[2]) * (xx - x[2]) + (x[2] - x[1]) * (yy - y[2])) / d; v = ((y[2] - y[0]) * (xx - x[2]) + (x[0] - x[2]) * (yy - y[2])) / d; w = 1 - u - v; ok = (u >= -.02) & (v >= -.02) & (w >= -.02); zz = u * p[f[0], 2] + v * p[f[1], 2] + w * p[f[2], 2]; ok &= zz > zb[yy, xx]
        if ok.any(): im[yy[ok], xx[ok]] = (u[..., None] * col[f[0]] + v[..., None] * col[f[1]] + w[..., None] * col[f[2]])[ok]; zb[yy[ok], xx[ok]] = zz[ok]; A[yy[ok], xx[ok]] = 1
    o = Image.fromarray(np.dstack([np.clip(im, 0, 1) ** .62 * 255, A * 255]).astype(np.uint8), 'RGBA'); o = o if mu else o.resize((384, 192), Image.LANCZOS); mu or o.save(D + f'i/{k}.webp', quality=88, method=6); return o
if __name__ == '__main__':
    K = [a for a in sys.argv[1:] if a[0] != '/'] or sorted(f[:-4] for f in os.listdir(D + 'w') if f[:3] in ('tk_', 'ch_') and f.endswith('.bin'))
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(draw, K))
    s = Image.new('RGB', (5 * 390, -(-len(R) // 5) * 200), (30, 30, 33)); [s.paste(r, (i % 5 * 390, i // 5 * 200), r) for i, r in enumerate(R)]; s.save(os.environ.get('KAMI_TMP', '/tmp/') + 'e.png'); print(K)
    M = {f[:-5]: json.load(open(D + 'w/' + f)) for f in sorted(os.listdir(D + 'w')) if f[:3] in ('tk_', 'ch_') and f.endswith('.json')}   # 形の数を、遊びの側へ
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../js/tenkuu/kami_m.js'), 'w').write('// 武器と盾の形の数（katachi/kami/e.py が書く。手で直さない）\nexport const M9 = {\n' + ''.join(f"  {k}: {json.dumps(v)},\n" for k, v in M.items()) + '};\n')
