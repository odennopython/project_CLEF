"""距離場(SDF)で造形し、メッシュ化する共通道具。座標は Y が上、+Z が正面、単位はメートル。"""
import numpy as np
from scipy.ndimage import map_coordinates, label
from skimage.measure import marching_cubes

_rng = np.random.default_rng(7)
_N = 64
_vol = _rng.random((_N,) * 3).astype(np.float32)

def noise(p, f):
    """滑らかな値ノイズ -1..1（周期 64/f m）"""
    q = np.stack([c * f for c in p]) % _N
    sh = q.shape
    return map_coordinates(_vol, q.reshape(3, -1), order=1, mode='grid-wrap').reshape(sh[1:]) * 2 - 1

def fbm(p, f, o=4):
    r = 0; a = .5
    for i in range(o):
        r = r + a * noise([c + 11.3 * i for c in p], f); f *= 2.03; a *= .5
    return r

def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)

def L(*v): return np.sqrt(sum(c * c for c in v))

def cap(p, a, b, ra, rb=None, flat=1.0):
    """両端の半径が違うカプセル"""
    rb = ra if rb is None else rb
    a = np.array(a, float); b = np.array(b, float); d = b - a
    t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / (d @ d), 0, 1)
    q = [p[i] - a[i] - t * d[i] for i in range(3)]
    q[2] = q[2] / flat
    return L(*q) - (ra + (rb - ra) * t)

def ell(p, c, r):
    q = [(p[i] - c[i]) / r[i] for i in range(3)]
    k0 = L(*q); k1 = L(*[q[i] / r[i] for i in range(3)])
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)

def box(p, c, h, r=0.0):
    q = [np.abs(p[i] - c[i]) - h[i] + r for i in range(3)]
    return L(*[np.maximum(v, 0) for v in q]) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r

def rot(p, c, ax, deg):
    """p を中心 c・軸 ax で回した座標系で見る"""
    a = np.radians(deg); s, k = np.sin(a), np.cos(a)
    q = [p[i] - c[i] for i in range(3)]
    i, j = [(1, 2), (2, 0), (0, 1)][ax]
    qi = k * q[i] + s * q[j]; qj = -s * q[i] + k * q[j]
    q[i], q[j] = qi, qj
    return [q[n] + c[n] for n in range(3)]

class Grid:
    def __init__(s, lo, hi, h):
        s.lo = np.array(lo, float); s.h = h
        s.n = np.ceil((np.array(hi) - s.lo) / h).astype(int) + 1
        s.d = np.full(s.n, 9.0, np.float32); s.id = np.zeros(s.n, np.int16); s.parts = []
    def part(s, name, mat, bones): s.parts.append((name, mat, bones)); return len(s.parts) - 1
    def _sub(s, lo, hi):
        a = np.clip(np.floor((np.array(lo) - s.lo) / s.h).astype(int), 0, s.n - 1)
        b = np.clip(np.ceil((np.array(hi) - s.lo) / s.h).astype(int) + 1, 1, s.n)
        sl = tuple(slice(a[i], b[i]) for i in range(3))
        ax = [(s.lo[i] + s.h * np.arange(a[i], b[i])).astype(np.float32) for i in range(3)]
        return sl, np.meshgrid(*ax, indexing='ij')
    def add(s, pid, f, lo, hi, k=0):
        sl, p = s._sub(lo, hi); d = f(p).astype(np.float32)
        o = s.d[sl]; near = d < o
        s.id[sl] = np.where(near, pid, s.id[sl])
        s.d[sl] = smin(o, d, k) if k else np.minimum(o, d)
    def cut(s, f, lo, hi):
        sl, p = s._sub(lo, hi); s.d[sl] = np.maximum(s.d[sl], -f(p).astype(np.float32))
    def mesh(s, warp=None):
        d = s.d
        if warp is not None:
            _, p = s._sub(s.lo, s.lo + s.h * (s.n - 1)); d = d + warp(p).astype(np.float32)
        d = np.pad(d, 1, constant_values=9.)
        lab, _ = label(d > 0); d = np.where((d > 0) & (lab != lab[0, 0, 0]), -.001, d)  # 外から見えない空洞を埋める
        v, f, n, _ = marching_cubes(np.clip(d, -.5, .5), 0)
        v = (v - 1)
        idx = np.clip(np.round(v).astype(int), 0, s.n - 1)
        pid = s.id[idx[:, 0], idx[:, 1], idx[:, 2]]
        return v * s.h + s.lo, f, pid
