"""獣を彫って焼く道具。距離場 → 面 → 展開 → 距離場から直接、凹凸・陰・材の写真を焼く（Cycles は使わない。1体1分以内）
座標は Y が上、+Z が正面、+X が左。単位 m。"""
import os, sys, json, time, numpy as np
_S = '/tmp/claude-0/s/678062605581/scratchpad/beasts'; WORK = os.environ.get('CHOSO_BEASTS', _S)
sys.path.insert(0, WORK + '/py'); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numba as nb
from numba import njit, prange
nb.set_num_threads(int(os.environ.get('CHOSO_THREADS', '2')))
from sdfkit import *
A = lambda *a: np.array(a, float); pi = np.pi
def nrm(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mir(p): return (-p[0], p[1], p[2])
def bb(*ps, r=.1): a = np.array(ps, float); return a.min(0) - r, a.max(0) + r

# ---------- 形 ----------
def smax(a, b, k): return -smin(-a, -b, k)
def rcone(p, a, b, ra, rb, flat=1., up=None, k=1.):
    """断面が楕円の、太さの変わる節。flat=厚み/幅、up=幅の薄い側の向き"""
    a = np.array(a, float); b = np.array(b, float); d = b - a; L2 = d @ d; t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / L2, 0, 1); q = [p[i] - a[i] - t * d[i] for i in range(3)]
    r = (ra + (rb - ra) * t ** k)
    if flat != 1.:
        n = nrm(d); u = np.array(up if up is not None else (0, 1, 0), float); u = nrm(u - n * (u @ n)); c = sum(q[i] * u[i] for i in range(3)); q = [q[i] + u[i] * c * (1 / flat - 1) for i in range(3)]; return (L(*q) - r) * min(1, flat ** .5)
    return L(*q) - r
def path(p, P, R, k=.0, flat=1., up=None):
    """折れ線に沿う管"""
    d = None
    for i in range(len(P) - 1): e = rcone(p, P[i], P[i + 1], R[i], R[i + 1], flat, up); d = e if d is None else (smin(d, e, k) if k else np.minimum(d, e))
    return d
def bez(a, b, c, n=9, d=None):
    t = np.linspace(0, 1, n)[:, None]; a, b, c = (np.array(x, float) for x in (a, b, c))
    if d is None: return (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c
    d = np.array(d, float); return (1 - t) ** 3 * a + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t ** 3 * d
def axes(d, up=(0, 1, 0)):
    """d を第2軸にした直交座標。戻り値の行が x,y,z"""
    y = nrm(np.array(d, float)); u = np.array(up, float); x = np.cross(u, y); x = nrm(x) if np.linalg.norm(x) > 1e-4 else nrm(np.cross((0, .1, 1), y)); return np.stack([x, y, np.cross(x, y)])
def loc(p, c, M): q = [p[i] - c[i] for i in range(3)]; return [sum(M[j][i] * q[i] for i in range(3)) for j in range(3)]

def field(F, h, cl=.25):
    """どんな陰関数でも、傾きで割って距離にする（p が格子のときだけ使える）"""
    g = np.sqrt(sum(q * q for q in np.gradient(F, h))) + 1e-4; return np.clip(F / g, -cl, cl)

class Stamp:
    """面の集まり（人体・骨・スキャン）を距離の箱にし、好きな向き・大きさで彫りに混ぜる"""
    def __init__(s, name, v=None, f=None, h=.004, pad=.05, thick=0.):
        fn = f'{WORK}/cache/st_{name}.npz'
        if v is None or os.path.exists(fn): z = np.load(fn); s.lo, s.h, s.d = z['lo'], float(z['h']), z['d']; return
        from scipy.spatial import cKDTree
        tri = v[f]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); ar = np.linalg.norm(n, axis=1) / 2; vn = np.zeros_like(v)
        for i in range(3): np.add.at(vn, f[:, i], n)
        vn = nrm(vn); k = np.maximum(1, np.ceil(ar / (h * h * .35)).astype(int)); R = np.random.default_rng(1); idx = np.repeat(np.arange(len(f)), k); r = R.random((len(idx), 2)); q = np.sqrt(r[:, :1]); w = np.concatenate([1 - q, q * (1 - r[:, 1:]), q * r[:, 1:]], 1)
        P = np.concatenate([v, (tri[idx] * w[..., None]).sum(1)]); N = np.concatenate([vn, nrm((vn[f[idx]] * w[..., None]).sum(1))])
        s.h = h; s.lo = v.min(0) - pad; m = np.ceil((v.max(0) + pad - s.lo) / h).astype(int) + 1; ax = [s.lo[i] + h * np.arange(m[i]) for i in range(3)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        D, I = cKDTree(P).query(g, k=4, workers=2); w = 1 / (D + h * .3) ** 2; w /= w.sum(1, keepdims=True); sd = ((g[:, None] - P[I]) * N[I]).sum(-1); near = (sd * w).sum(1); sg = np.where((np.sign(sd) * w).sum(1) > 0, 1, -1)
        d = np.where(D[:, 0] < h * 2, near, sg * D[:, 0]); s.d = (d - thick).reshape(m).astype(np.float32); np.savez(fn, lo=s.lo, h=h, d=s.d)
    def f(s, t=(0, 0, 0), R=None, k=1., o=(0, 0, 0), mirror=False):
        """局所の点 o を世界の t へ、向き R（列が軸）、倍率 k"""
        R = np.eye(3) if R is None else np.asarray(R, float)
        def g(p):
            q = [p[i] - t[i] for i in range(3)]; q = [sum(R[i][j] * q[i] for i in range(3)) / k for j in range(3)]
            if mirror: q[0] = -q[0]
            c = np.stack([(q[i] + o[i] - s.lo[i]) / s.h for i in range(3)]); hi = np.array(s.d.shape).reshape(3, *[1] * (c.ndim - 1)) - 1; e = np.clip(c, 0, hi); out = L(*[(c[i] - e[i]) * s.h for i in range(3)]); return (map_coordinates(s.d, e.reshape(3, -1), order=1).reshape(e.shape[1:]) + out) * k
        return g
    def box(s, t, R=None, k=1., o=(0, 0, 0), mirror=False):
        R = np.eye(3) if R is None else np.asarray(R, float); hi = s.lo + s.h * (np.array(s.d.shape) - 1); c = np.array([[(s.lo, hi)[i][0], (s.lo, hi)[j][1], (s.lo, hi)[l][2]] for i in (0, 1) for j in (0, 1) for l in (0, 1)])
        if mirror: c[:, 0] *= -1
        o = np.array(o, float); o = o * ((-1, 1, 1) if mirror else 1); w = (c - o) * k @ R.T + np.array(t); return w.min(0), w.max(0)

class Sculpt(Grid):
    """名札つきの彫刻。part(名, 材, 骨) は Grid と同じ。add の k でなじませる。
    別々に動く物は sub() で層を分ける（くっついて彫ると、動いた時に面が伸びる）"""
    def __init__(s, lo, hi, h, parts=None): super().__init__(lo, hi, h); s.layers = [s]; s.lay = np.zeros(1); s.parts = s.parts if parts is None else parts; s.own = set()
    def sub(s, *pts, r=.12, h=None): lo, hi = bb(*pts, r=r); q = Sculpt(lo, hi, h or s.h, s.parts); s.layers.append(q); return q
    def add(s, pid, f, lo, hi, k=0): s.own.add(pid); super().add(pid, f, lo, hi, k)
    def put(s, pid, st, t, R=None, k=1., o=(0, 0, 0), mirror=False, blend=0, clip=None):
        f = st.f(t, R, k, o, mirror); lo, hi = st.box(t, R, k, o, mirror); s.add(pid, (lambda p: smax(f(p), clip(p), .01)) if clip else f, lo, hi, blend)
    def bump(s, fn, lo, hi, only=None):
        """面を押し引きする（fn は外向きの量 m）"""
        sl, p = s._sub(lo, hi); d = s.d[sl]; m = np.abs(d) < s.h * 14
        if only is not None: m &= np.isin(s.id[sl], only)
        q = [c[m] for c in p]; e = d.copy(); e[m] -= fn(q).astype(np.float32); s.d[sl] = e
    def surf(s, c, d, n=400, only=None):
        """c から向き d へ進んで面に当たる点と法線。当たらなければ None"""
        c = np.array(c, float); d = nrm(d); q = (c[None] + d[None] * (s.h * .6 * np.arange(n))[:, None] - s.lo) / s.h; ok = ((q > 1) & (q < s.n - 2)).all(1); q = q[ok]
        if not len(q): return None
        v = map_coordinates(s.d, q.T, order=1); i = np.flatnonzero(v < 0)
        if not len(i): return None
        q = q[i[0]]; e = np.eye(3); g = np.array([map_coordinates(s.d, (q + e[j])[:, None], order=1)[0] - map_coordinates(s.d, (q - e[j])[:, None], order=1)[0] for j in range(3)]); pid = s.id[tuple(np.round(q).astype(int))]
        if only is not None and pid not in only: return None
        return q * s.h + s.lo, nrm(g), pid
def scatter(g, seed, n, src, only=None, gap=0., tries=30):
    """面の上に散らす点。src(R) が (始点, 向き) を返す"""
    R = np.random.default_rng(seed); out = []; t = 0
    while len(out) < n and t < n * tries:
        t += 1; r = g.surf(*src(R), only=only)
        if r is None or (gap and any(np.linalg.norm(r[0] - o[0]) < gap for o in out)): continue
        out.append(r)
    return out
def barnacles(g, pid, pts, seed, r=(.010, .026), k=.004):
    """藤壺：六枚の板が合わさった切頭の円錐。上に口が開く"""
    R = np.random.default_rng(seed)
    for c, n, _ in pts:
        s = R.uniform(*r) * (R.uniform(.5, 1) if R.random() < .6 else 1); M = axes(n + R.normal(0, .18, 3), (.3, .2, 1)); h = s * R.uniform(.8, 1.5); ph = R.uniform(0, 6)
        def f(p, c=c, M=M, s=s, h=h, ph=ph):
            q = loc(p, c, M); a = np.arctan2(q[0], q[2]); t = np.clip(q[1] / h, 0, 1); rr = s * (1 - .52 * t ** .8) * (1 + .07 * np.abs(np.sin(a * 3 + ph)) + .03 * np.sin(a * 17)); e = L(q[0], q[2]); d = np.maximum(e - rr, np.maximum(q[1] - h, -.4 * h - q[1])); return np.maximum(d * .8, -(np.maximum(e - rr * .62, .35 * h - q[1])) * .8)
        g.add(pid, f, *bb(c, c + M[1] * h, r=s * 1.6), k=k)
def halite(g, pid, pts, seed, r=(.012, .05), k=.003, n=(2, 5)):
    """岩塩：直角に割れる立方の固まり"""
    R = np.random.default_rng(seed)
    for c, nn, _ in pts:
        for _ in range(R.integers(*n)):
            s = R.uniform(*r) * R.uniform(.5, 1); M = axes(nn + R.normal(0, .45, 3), R.normal(0, 1, 3)); o = c + R.normal(0, r[1] * .45, 3); hh = s * np.array([1, R.uniform(.7, 1.4), R.uniform(.7, 1.1)]); g.add(pid, lambda p: box(loc(p, o, M), (0, 0, 0), hh, .0018), *bb(o, r=s * 2.1), k=k)

# ---------- 写真の材 ----------
_T = {}
def photo(n):
    if n in _T: return _T[n]
    fn = f'{WORK}/cache/tx_{n}.npy'
    if not os.path.exists(fn):
        from PIL import Image; T = f'{WORK}/tex/'; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/assets/tex/')
        op = lambda p, m: np.asarray(Image.open(p).convert(m).resize((1024, 1024), Image.LANCZOS), np.float32) / 255
        if os.path.exists(T + n + '_d.jpg'): c = op(T + n + '_d.jpg', 'RGB'); h = op(T + n + '_h.jpg', 'L') if os.path.exists(T + n + '_h.jpg') else c.mean(-1); r = op(T + n + '_r.jpg', 'L') if os.path.exists(T + n + '_r.jpg') else np.full(h.shape, .7, np.float32)
        else: c = op(G + n + '_c.webp', 'RGB'); h = c @ np.array([.3, .5, .2], np.float32); r = np.full(h.shape, .7, np.float32)
        c = np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); lo, hi = np.percentile(h, [1, 99]); h = np.clip((h - lo) / (hi - lo + 1e-6), 0, 1); np.save(fn, np.concatenate([c, h[..., None], r[..., None]], -1).astype(np.float16))
    a = np.load(fn).astype(np.float32); m = a[..., :3].reshape(-1, 3).mean(0); _T[n] = (np.ascontiguousarray(a), m); return _T[n]
@njit(parallel=True, fastmath=True, cache=True)
def _trip(P, N, T, sx, sy, sz, off):
    n = len(P); S = T.shape[0]; C = T.shape[2]; o = np.zeros((n, C), np.float32)
    for i in prange(n):
        w = np.abs(N[i]) ** 6; w = w / (w.sum() + 1e-9)
        for a in range(3):
            if w[a] < .01: continue
            if a == 0: u, v = P[i, 2] * sz, P[i, 1] * sy
            elif a == 1: u, v = P[i, 0] * sx, P[i, 2] * sz
            else: u, v = P[i, 0] * sx, P[i, 1] * sy
            u = (u + off + a * .37) * S; v = (off * .7 + a * .21 - v) * S; x0 = int(np.floor(u)); y0 = int(np.floor(v)); fx = u - x0; fy = v - y0; x0 %= S; y0 %= S; x1 = (x0 + 1) % S; y1 = (y0 + 1) % S
            for c in range(C): o[i, c] += w[a] * ((T[y0, x0, c] * (1 - fx) + T[y0, x1, c] * fx) * (1 - fy) + (T[y1, x0, c] * (1 - fx) + T[y1, x1, c] * fx) * fy)
    return o
def trip(name, P, N, scale, off=0.):
    """三方向から貼った写真。scale は 1m あたりの繰り返し（x,y,z 別でもよい）"""
    s = (scale,) * 3 if np.isscalar(scale) else scale; return _trip(P.astype(np.float32), N.astype(np.float32), photo(name)[0], *map(float, s), float(off))
@njit(parallel=True, fastmath=True, cache=True)
def _tri(D, Q):
    n = len(Q); a, b, c = D.shape; o = np.empty(n, np.float32)
    for i in prange(n):
        x = min(max(Q[i, 0], 0.), a - 1.001); y = min(max(Q[i, 1], 0.), b - 1.001); z = min(max(Q[i, 2], 0.), c - 1.001); X = int(x); Y = int(y); Z = int(z); x -= X; y -= Y; z -= Z
        o[i] = ((D[X, Y, Z] * (1 - x) + D[X + 1, Y, Z] * x) * (1 - y) + (D[X, Y + 1, Z] * (1 - x) + D[X + 1, Y + 1, Z] * x) * y) * (1 - z) + ((D[X, Y, Z + 1] * (1 - x) + D[X + 1, Y, Z + 1] * x) * (1 - y) + (D[X, Y + 1, Z + 1] * (1 - x) + D[X + 1, Y + 1, Z + 1] * x) * y) * z
    return o
@njit(parallel=True, fastmath=True, cache=True)
def _ext(D, lo, h, P, out, far):
    """層の距離。箱の外は、箱までの長さを足す。far より遠い箱は飛ばして今までの最小を残す（far<0 なら必ず書く）"""
    a, b, c = D.shape
    for i in prange(len(P)):
        x = (P[i, 0] - lo[0]) / h; y = (P[i, 1] - lo[1]) / h; z = (P[i, 2] - lo[2]) / h; cx = min(max(x, 0.), a - 1.002); cy = min(max(y, 0.), b - 1.002); cz = min(max(z, 0.), c - 1.002); e = ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) ** .5 * h
        if far >= 0 and e >= min(far, out[i]): continue
        X = int(cx); Y = int(cy); Z = int(cz); x = cx - X; y = cy - Y; z = cz - Z
        v = ((D[X, Y, Z] * (1 - x) + D[X + 1, Y, Z] * x) * (1 - y) + (D[X, Y + 1, Z] * (1 - x) + D[X + 1, Y + 1, Z] * x) * y) * (1 - z) + ((D[X, Y, Z + 1] * (1 - x) + D[X + 1, Y, Z + 1] * x) * (1 - y) + (D[X, Y + 1, Z + 1] * (1 - x) + D[X + 1, Y + 1, Z + 1] * x) * y) * z + e
        out[i] = v if far < 0 else min(out[i], v)
@njit(cache=True)
def _raster(uv, tri, T):
    ti = np.full((T, T), -1, np.int32); ba = np.zeros((T, T, 2), np.float32); far = np.full((T, T), 1e9, np.float32)
    for k in range(len(tri)):
        a = uv[tri[k, 0]] * T; b = uv[tri[k, 1]] * T; c = uv[tri[k, 2]] * T; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        for y in range(max(0, int(min(a[1], b[1], c[1])) - 2), min(T - 1, int(max(a[1], b[1], c[1])) + 2) + 1):
            for x in range(max(0, int(min(a[0], b[0], c[0])) - 2), min(T - 1, int(max(a[0], b[0], c[0])) + 2) + 1):
                px = x + .5 - a[0]; py = y + .5 - a[1]; u = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) / d; v = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / d; out = max(0., -u, -v, u + v - 1)
                if out > 0:
                    uu = min(max(u, 0.), 1.); vv = min(max(v, 0.), 1. - uu); ex = (uu - u) * (b[0] - a[0]) + (vv - v) * (c[0] - a[0]); ey = (uu - u) * (b[1] - a[1]) + (vv - v) * (c[1] - a[1]); out = (ex * ex + ey * ey) ** .5
                    if out > 2.2: continue
                    u, v = uu, vv
                if out < far[y, x]: far[y, x] = out; ti[y, x] = k; ba[y, x, 0] = u; ba[y, x, 1] = v
    return ti, ba

class Tx:
    """焼く時の一画素ずつの情報。P 位置 N 細かい法線 ao 陰 cav 凹み(+)/稜(-) pid 部位"""
    def __init__(s, **k): s.__dict__.update(k); s.n = len(s.P); s.col = np.zeros((s.n, 3), np.float32); s.ro = np.full(s.n, .7, np.float32); s.me = np.zeros(s.n, np.float32); s.h = np.zeros(s.n, np.float32); s.up = s.N[:, 1]
    def noise(s, f, o=3, seed=0): p = s.P + seed * 3.7; return fbm([p[:, 0], p[:, 1], p[:, 2]], f, o)
    def m(s, *names): return np.isin(s.pid, [i for i, p in enumerate(s.parts) if p[0] in names or p[1] in names or any(q.endswith('*') and p[0].startswith(q[:-1]) for q in names)]).astype(np.float32)
    def lay(s, w, col=None, ro=None, me=None, h=None, hk=1.):
        """重ねる。w は 0..1"""
        w = np.clip(w, 0, 1).astype(np.float32); W = w[:, None]
        if col is not None: s.col = s.col * (1 - W) + np.clip(np.asarray(col, np.float32), 0, 1) * W
        if ro is not None: s.ro = s.ro * (1 - w) + np.asarray(ro, np.float32) * w
        if me is not None: s.me = s.me * (1 - w) + np.asarray(me, np.float32) * w
        if h is not None: s.h = s.h * (1 - w * hk) + np.asarray(h, np.float32) * w
    def tex(s, name, scale, tint=(1, 1, 1), sat=1., con=1., off=0.):
        """写真を、平均が tint の色になるように使う → 色, 高さ, 粗さ"""
        a = trip(name, s.P, s.Nl, scale, off); m = photo(name)[1]; r = np.maximum(a[:, :3], 1e-4) / m; g = r.mean(1, keepdims=True); r = np.maximum(g + (r - g) * sat, 0) ** con; return r * np.asarray(tint, np.float32), a[:, 3], a[:, 4]

def simplify(v, f, n):
    import pyfqmr; m = pyfqmr.Simplify(); m.setMesh(v.astype(np.float64), f.astype(np.int32)); m.simplify_mesh(target_count=n, aggressiveness=4, preserve_border=False, verbose=False, max_iterations=80); a, b, _ = m.getMesh(); return a.astype(np.float64), b.astype(np.int32)
def vnorm(v, f):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); o = np.zeros_like(v)
    for i in range(3): np.add.at(o, f[:, i], n)
    return nrm(o)
def auto_weights(P, F, lp, parts, J, par, tails, bones, sharp=7., smooth=3):
    """部位に許された骨だけで、線分までの近さから重みを作る。1本だけの部位は固い"""
    W = np.zeros((len(P), len(bones)), np.float32); B = {b: i for i, b in enumerate(bones)}; soft = np.zeros(len(P), bool)
    for i, (n, mat, bs) in enumerate(parts):
        M = lp == i
        if not M.any(): continue
        p = P[M]
        if len(bs) == 1: W[M, B[bs[0]]] = 1; continue
        soft |= M; D = []
        for b in bs:
            a = np.array(J[b], float); e = np.array(tails[b], float); d = e - a; t = np.clip(((p - a) @ d) / max(d @ d, 1e-9), 0, 1); D.append(np.linalg.norm(p - a - t[:, None] * d, axis=1))
        D = np.stack(D, 1); m = D.min(1, keepdims=True); w = np.exp(-(D - m) / (m * .5 + .012 * SC[0]) * sharp / 4); W[np.ix_(np.flatnonzero(M), [B[b] for b in bs])] = w / w.sum(1, keepdims=True)
    if W.shape[1] < 4: W = np.pad(W, ((0, 0), (0, 4 - W.shape[1])))
    if soft.any() and smooth:
        E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); deg = np.maximum(np.bincount(E[:, 0], minlength=len(P)), 1)[:, None]
        for _ in range(smooth):
            Q = np.zeros_like(W); np.add.at(Q, E[:, 0], W[E[:, 1]]); W = np.where(soft[:, None], W * .4 + Q / deg * .6, W)
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); o = np.where(w > 0, o, 0); return o.astype(np.uint8), w
SC = [1.]
def bake(name, d, out, draft=False):
    """d: g 彫刻, J 骨の位置, par 親, tails 骨の先, paint(tx), tris, tex, alias, weights?"""
    t0 = time.time(); g = d['g']; SC[0] = d.get('sc', 1.); LY = [q for q in g.layers if (q.d < 0).any()]; vs, fs, ps, ls, o0 = [], [], [], [], 0
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    for li, q in enumerate(LY):
        v, f, pid = q.mesh(); f = f[:, ::-1] if np.einsum('ij,ij->', np.cross(v[f[:, 0]], v[f[:, 1]]), v[f[:, 2]]) < 0 else f
        _, lb = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), shape=(len(v),) * 2), directed=False); c = np.bincount(lb); keep = c[lb] > min(max(40, len(v) * d.get('crumb', .0004)), c.max() * .5); f = f[keep[f[:, 0]]]; u, i = np.unique(f, return_inverse=True); v = v[u]; f = i.reshape(-1, 3); vs.append(v); fs.append(f + o0); ps.append(pid[u]); ls.append(np.full(len(v), li)); o0 += len(v)
    v, f, pid, vl = np.concatenate(vs), np.concatenate(fs), np.concatenate(ps), np.concatenate(ls)
    # 層ごとに面を減らす：広さの0.75乗で配り、目や口のような小さい物に多めに残す（q.dens）
    ar = np.array([np.linalg.norm(np.cross(vs[i][fs[i][:, 1] - o] - vs[i][fs[i][:, 0] - o], vs[i][fs[i][:, 2] - o] - vs[i][fs[i][:, 0] - o]), axis=1).sum() / 2 for i, o in enumerate(np.r_[0, np.cumsum([len(q) for q in vs])[:-1]])]); bw = ar ** .75 * np.array([getattr(q, 'dens', 1.) for q in LY]); bw = bw / bw.sum() * (d['tris'] // (2 if draft else 1)); LV, LF, LP, LL, o1, oh = [], [], [], [], 0, 0
    from scipy.spatial import cKDTree
    for i in range(len(vs)):
        a_, b_ = clean(*simplify(vs[i], fs[i] - oh, max(48, int(bw[i])))); LP.append(ps[i][cKDTree(vs[i]).query(a_)[1]]); LV.append(a_); LF.append(b_ + o1); LL.append(np.full(len(a_), i)); o1 += len(a_); oh += len(vs[i])
    lv, lf, lp, ll = np.concatenate(LV), np.concatenate(LF).astype(np.int32), np.concatenate(LP), np.concatenate(LL); print(f'{name}: 彫り {len(f)//1000}k面 → {len(lf)}面 {time.time()-t0:.1f}s', flush=True)
    import xatlas; at = xatlas.Atlas(); at.add_mesh(lv.astype(np.float32), lf.astype(np.uint32), vnorm(lv, lf).astype(np.float32)); co = xatlas.ChartOptions(); co.max_iterations = 1; co.normal_deviation_weight = 1.2; co.max_cost = 3.; po = xatlas.PackOptions(); T = (512 if draft else d.get('tex', 1024)); po.resolution = T; po.padding = 3; po.bilinear = True; at.generate(co, po); vm, tri, uv = at[0]; vm = vm.astype(np.int64); tri = tri.astype(np.int32); uv = np.asarray(uv, np.float64)
    if uv.max() > 1.001: uv = uv / uv.max()
    P0 = lv[vm]; N0 = vnorm(lv, lf)[vm]; print(f'  展開 {len(vm)}点 {time.time()-t0:.1f}s', flush=True)
    ti, ba = _raster(uv, tri, T); M = ti >= 0; k = ti[M]; EY = np.eye(3, dtype=np.float32); zz = d.get('sc', 1.); DD = [(np.ascontiguousarray(q.d.astype(np.float32)), q.lo.astype(np.float32), np.float32(q.h)) for q in LY]
    from scipy.spatial import cKDTree
    TL = ll[vm][tri[:, 0]]; yy, xx = np.nonzero(M); nT = len(k); P = np.empty((nT, 3), np.float32); Nl, Q, N = P.copy(), P.copy(), P.copy(); ao = np.ones(nT, np.float32); cav, cav2 = ao * 0, ao * 0; TP = np.zeros(nT, np.int32); order = np.argsort(TL[k], kind='stable'); ba2 = ba[M]; hv = (yy % 2 == 0) & (xx % 2 == 0) if T > 1024 else np.ones(nT, bool)
    # 層ごとに、少しずつ焼く（記憶を使い過ぎない）
    lay = TL[k][order]; cut = np.flatnonzero(np.diff(lay)) + 1
    for grp in np.split(order, cut):
        li = TL[k[grp[0]]]; D, lo, h = DD[li]; q = LY[li]
        def S(p): o = np.empty(len(p), np.float32); _ext(D, lo, h, p.astype(np.float32), o, np.float32(-1)); return o
        def grad(p, c): e = h * c; return nrm(np.stack([S(p + EY[i] * e) - S(p - EY[i] * e) for i in range(3)], 1) + 1e-9)
        for w in np.array_split(grp, max(1, len(grp) // 260000)):
            t = tri[k[w]]; bw = ba2[w].astype(np.float64); bw = np.stack([1 - bw.sum(1), bw[:, 0], bw[:, 1]], 1)[..., None]; p = (P0[t] * bw).sum(1).astype(np.float32); nl = nrm((N0[t] * bw).sum(1)); qq = p.copy()
            for _ in range(3): qq = (qq - grad(qq, .9) * np.clip(S(qq), -h * 4, h * 4)[:, None]).astype(np.float32)
            far = np.linalg.norm(qq - p, axis=1) > h * 7; qq[far] = p[far]; n = grad(qq, .75); bad = (n * nl).sum(1) < .05; n[bad] = nl[bad]; s0 = S(qq); lap = lambda c: (sum(S(qq + EY[i] * h * c) + S(qq - EY[i] * h * c) for i in range(3)) - 6 * s0) / (h * c)
            cav[w] = np.clip(-lap(2.2) * .5, -1, 1); cav2[w] = np.clip(-lap(5) * .4, -1, 1); P[w] = p; Nl[w] = nl; Q[w] = qq; N[w] = n; ix = np.clip(np.round((qq - n * h * .6 - lo) / h).astype(int), 0, q.n - 1); TP[w] = q.id[ix[:, 0], ix[:, 1], ix[:, 2]]
    hi = np.flatnonzero(hv); r = np.ones(len(hi), np.float32)
    for s, w in ((.010, .30), (.026, .38), (.065, .42), (.15, .42)):
        s = np.float32(s * zz); pp = (Q[hi] + N[hi] * s).astype(np.float32); o = np.full(len(hi), 9., np.float32)
        for D, lo, h in DD: _ext(D, lo, h, pp, o, s)
        r *= 1 - w * np.clip(1 - o / s, 0, 1) ** 1.2
    ao[hi] = np.clip(r * 1.08, 0, 1)
    if T > 1024: im = np.full((T // 2 + 1, T // 2 + 1), -1., np.float32); im[yy[hi] // 2, xx[hi] // 2] = ao[hi]; from scipy.ndimage import distance_transform_edt as edt0; ii = edt0(im < 0, return_distances=False, return_indices=True); im = im[ii[0], ii[1]]; ao = im[yy // 2, xx // 2]
    print(f'  幾何 {time.time()-t0:.1f}s', flush=True); S = None; t = tri[k]
    tx = Tx(P=Q, N=N, Nl=Nl, ao=ao, cav=cav, cav2=cav2, pid=TP, parts=g.parts, S=S, g=g); d['paint'](tx)
    H = np.zeros((T, T), np.float32); H[M] = tx.h
    # 写真の高さ(m)を細かい法線へ：貼った面の上で差を取る
    e1 = P0[tri[:, 1]] - P0[tri[:, 0]]; e2 = P0[tri[:, 2]] - P0[tri[:, 0]]; du1 = uv[tri[:, 1]] - uv[tri[:, 0]]; du2 = uv[tri[:, 2]] - uv[tri[:, 0]]; det = du1[:, 0] * du2[:, 1] - du2[:, 0] * du1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]; tu = (e1 * du2[:, 1:] - e2 * du1[:, 1:]) / det; tv = (e2 * du1[:, :1] - e1 * du2[:, :1]) / det
    tu, tv = tu.astype(np.float32), tv.astype(np.float32); Tu, Tv = tu[k], tv[k]; hx = (H[yy, np.minimum(xx + 1, T - 1)] - H[yy, np.maximum(xx - 1, 0)]); hy = (H[np.minimum(yy + 1, T - 1), xx] - H[np.maximum(yy - 1, 0), xx]); edge = ~(M[yy, np.minimum(xx + 1, T - 1)] & M[yy, np.maximum(xx - 1, 0)] & M[np.minimum(yy + 1, T - 1), xx] & M[np.maximum(yy - 1, 0), xx]); hx[edge] = hy[edge] = 0
    lu = np.maximum((Tu ** 2).sum(1), 1e-9); lv2 = np.maximum((Tv ** 2).sum(1), 1e-9); gr = Tu * (hx * T / 2 / lu)[:, None] + Tv * (hy * T / 2 / lv2)[:, None]; gl = np.linalg.norm(gr, axis=1, keepdims=True); gr *= np.minimum(1, 1.6 / np.maximum(gl, 1e-6)); N2 = nrm(N - gr + N * (gr * N).sum(1, keepdims=True))
    # three.js の接線の作り方に合わせる（画面微分）
    hand = np.sign((np.cross(tu[k], tv[k]) * Nl).sum(1))[:, None]
    Tt = np.cross(tv[k], Nl) * hand; Bt = np.cross(Nl, tu[k]) * hand; ln = np.maximum(np.linalg.norm(Tt, axis=1), np.linalg.norm(Bt, axis=1))[:, None]; Tt /= np.maximum(ln, 1e-9); Bt /= np.maximum(ln, 1e-9); cx = np.cross(Bt, Nl); dt = (Tt * cx).sum(1, keepdims=True); dt = np.where(np.abs(dt) < 1e-6, 1e-6, dt); n3 = np.concatenate([(N2 * cx).sum(1, keepdims=True), (N2 * np.cross(Nl, Tt)).sum(1, keepdims=True), (N2 * np.cross(Tt, Bt)).sum(1, keepdims=True)], 1) / dt; n3[:, 2] = np.maximum(n3[:, 2], .08); n3 = nrm(n3)
    from PIL import Image; from scipy.ndimage import distance_transform_edt as edt
    near = edt(~M, return_distances=False, return_indices=True)
    def save(a, s, q): im = np.zeros((T, T, 3), np.float32); im[M] = a; im = im[near[0], near[1]][::-1]; im = im.reshape(T // 2, 2, T // 2, 2, 3).mean((1, 3)) if s == 'orm' and T > 1024 else im; Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/{name}_{s}.webp', quality=q, method=4)
    c = np.clip(tx.col, 0, 1); save(np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055), 'color', 88); save(np.stack([ao, np.clip(tx.ro, .04, 1), np.clip(tx.me, 0, 1)], 1), 'orm', 86); save(n3 * .5 + .5, 'normal', 90)
    bones = list(d['J']); tl = {b: d.get('tails', {}).get(b) for b in bones}
    for b in bones:
        if tl[b] is None: ch = [c for c in bones if d['par'].get(c) == b]; tl[b] = np.mean([d['J'][c] for c in ch], 0) if ch else np.array(d['J'][b], float) + (0, .02, 0)
    si, sw = d['weights'](lv, lf, lp, g.parts, bones) if 'weights' in d else auto_weights(lv, lf, lp, g.parts, d['J'], d['par'], tl, bones, d.get('sharp', 7.), d.get('smooth', 3)); q = vm; w8 = np.round(sw[q] * 255).astype(np.int32); w8[:, 0] += 255 - w8.sum(1); n8 = np.zeros((len(q), 4), np.int8); n8[:, :3] = np.round(N0 * 127)
    open(f'{out}/{name}.bin', 'wb').write(b''.join([P0.astype('<f4').tobytes(), uv.astype('<f4').tobytes(), n8.tobytes(), si[q].tobytes(), w8.astype(np.uint8).tobytes(), tri.astype('<u4').tobytes()]))
    json.dump(dict(verts=len(q), index=tri.size, bones=bones, joints={b: [round(float(x), 4) for x in d['J'][b]] for b in bones}, tails={b: [round(float(x), 4) for x in tl[b]] for b in bones}, par=d['par'], alias=d.get('alias', {}), info=d.get('info', {})), open(f'{out}/{name}.json', 'w')); print(f'  {name} 点{len(q)} 面{len(tri)} 埋まり{M.mean():.0%} {time.time()-t0:.1f}s', flush=True)
def clean(v, f):
    """潰れた面と使わない点を捨てる"""
    a = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1); f = f[(a > 1e-12) & (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; u, i = np.unique(f, return_inverse=True); return v[u], i.reshape(-1, 3).astype(np.int32)
