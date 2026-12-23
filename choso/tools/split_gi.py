"""焼いた光（空の見え方と照り返し）を、始まりの周りだけ先に読めるように分ける。
  gi_lo.webp   … 世界全体を1/4の細かさ（16m）で。20成分を 321² ずつ、5列×4段
  gi/<rz>_<rx>.webp … 160 目（640m）四方ずつの本物。20成分を 164² ずつ、5列×4段。端は隣の値で埋める
使い方：python3 tools/split_gi.py（今ある gi0〜4.webp から作る。pack_world.py は焼いた値から直に呼ぶ）"""
import os, io, sys, numpy as np
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/world'); M = 1281; R = 160
def enc(A, q=92): b = io.BytesIO(); Image.fromarray(A).convert('RGB').save(b, 'WEBP', quality=q, method=4); return b.getvalue()
def sheet(T, n):
    A = np.zeros((n * 4, n * 5), np.uint8)
    for k, t in enumerate(T): A[k // 5 * n:(k // 5 + 1) * n, k % 5 * n:(k % 5 + 1) * n] = t
    return A
def split(T):   # T：20枚の 1281²（gi の4枚組みと同じ順：0,1,3,4 層の4成分、2,5 層の2成分）
    out = {}; P = [np.pad(t, ((0, 3), (0, 3)), 'edge') for t in T]
    out['gi_lo.webp'] = enc(sheet([np.round(p.reshape(321, 4, 321, 4).mean((1, 3))).astype(np.uint8) for p in P], 321))
    for j in range(8):
        for i in range(8): out[f'gi/{j}_{i}.webp'] = enc(sheet([p[j * R:j * R + 164, i * R:i * R + 164] for p in P], 164))
    return out
if __name__ == '__main__':
    T = []
    for i in range(5):
        a = np.asarray(Image.open(f'{W}/gi{i}.webp').convert('RGB'))[:, :, 1]
        for k in range(4): T.append(a[k // 2 * 1296:k // 2 * 1296 + M, k % 2 * 1296:k % 2 * 1296 + M])
    os.makedirs(W + '/gi', exist_ok=True); n = 0
    for f, b in split(T).items(): open(f'{W}/{f}', 'wb').write(b); n += len(b)
    print('gi_lo %.0fKB、区画 %d枚、計 %.2fMB' % (os.path.getsize(W + '/gi_lo.webp') / 1e3, 64, n / 1e6))
