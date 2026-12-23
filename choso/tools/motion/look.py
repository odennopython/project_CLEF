"""元の動作をそのまま21骨へ移した一覧：python look.py 143_42 出力.png [始秒 終秒 枚数 views]"""
import sys, numpy as np
from bvh import *; import sheet
def dump(rot, hip, fps, t0=0, title='', **k):
    P = fk(rot, hip); rest = np.array([J[b] for b in BONES]); F = []
    for i in range(len(rot)):
        m = []
        for b in range(21): t = P[i, b] - rot[i, b] @ rest[b]; m += list(np.c_[rot[i, b], t].ravel())
        F.append({'t': t0 + i / fps, 'm': m, 'pos': [P[i, 0, 0], 0, P[i, 0, 2]], 'face': 0, 'hit': 0})
    return {'frames': F, 'title': title, 'view': k.pop('view', 0), **k}
if __name__ == '__main__':
    n, out = sys.argv[1:3]; a = retarget(n); f = a['fps']; s, e = (float(sys.argv[3]), float(sys.argv[4])) if len(sys.argv) > 4 else (0, 1e9); s, e = int(s * f), min(len(a['rot']), int(e * f)); r, h = a['rot'][s:e], a['hip'][s:e]; v = h[min(len(h) - 1, 30)] - h[0]; sheet.draw(dump(r, h, f, s / f, n, view=float(np.arctan2(v[0], v[2]))), (sys.argv[6] if len(sys.argv) > 6 else 'side,cam').split(','), 200, int(sys.argv[5]) if len(sys.argv) > 5 else 16).save(out)
