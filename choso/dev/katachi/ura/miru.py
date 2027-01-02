"""彫った体を、遊びへ載せる前に四方から見る： python3 miru.py <c_xxx の前まで> <出力.png>（影と陰だけの簡単な描き）"""
import sys, json, numpy as np
from PIL import Image
p = sys.argv[1]; j = json.load(open(p + '.json')); b = open(p + '.bin', 'rb').read(); N = j['verts']; P = np.frombuffer(b, '<f4', N * 3).reshape(-1, 3); uv = np.frombuffer(b, '<f4', N * 2, N * 12).reshape(-1, 2); nm = np.frombuffer(b, 'i1', N * 4, N * 20).reshape(-1, 4)[:, :3] / 127.; I = np.frombuffer(b, '<u4', j['index'], N * 32).reshape(-1, 3)
T = np.asarray(Image.open(p + '_color.webp').convert('RGB'), float) / 255; O = np.asarray(Image.open(p + '_orm.webp').convert('RGB'), float) / 255
def kaku(az, el, S=620, sc=2.9, at=(0, .42, 0)):
    a, e = np.radians(az), np.radians(el); f = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); r = np.cross([0, 1, 0], f); r /= np.linalg.norm(r); u = np.cross(f, r); q = P - np.array(at); X = (q @ r) / sc * S + S / 2; Y = S / 2 - (q @ u) / sc * S; Z = q @ f; im = np.full((S, S, 3), .55); zb = np.full((S, S), -9.); sun = np.array([.5, .75, .42]); sun /= np.linalg.norm(sun)
    for t in I:
        x, y = X[t], Y[t]; x0, x1, y0, y1 = int(max(0, x.min())), int(min(S - 1, x.max() + 1)), int(max(0, y.min())), int(min(S - 1, y.max() + 1)); d = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if d > -1e-9 or x1 < x0 or y1 < y0: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); w1 = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / d; w2 = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / d; w0 = 1 - w1 - w2; m = (w0 >= -.01) & (w1 >= -.01) & (w2 >= -.01); z = w0 * Z[t[0]] + w1 * Z[t[1]] + w2 * Z[t[2]]; m &= z > zb[gy, gx]
        if not m.any(): continue
        W = np.stack([w0[m], w1[m], w2[m]], 1); n = W @ nm[t]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; c = W @ uv[t]; th, tw = T.shape[:2]; ix = np.clip((c[:, 0] * tw).astype(int), 0, tw - 1); iy = np.clip(((1 - c[:, 1]) * th).astype(int), 0, th - 1); k = T[iy, ix]; zb[gy[m], gx[m]] = z[m]; im[gy[m], gx[m]] = np.clip(k * (.55 + 1.1 * np.clip(n @ sun, 0, 1))[:, None], 0, 1)
    return im
Image.fromarray((np.concatenate([np.concatenate([kaku(35, 16), kaku(-60, 20)], 1), np.concatenate([kaku(160, 22), kaku(20, 30, sc=1.1, at=(.08, .2, 1.1))], 1)], 0) * 255).astype(np.uint8)).save(sys.argv[2])
