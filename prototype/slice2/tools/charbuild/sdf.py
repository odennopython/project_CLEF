# sdf.py：人物の素体を「距離の場（SDF）」で書くための道具（numpy、点の配列 (N,3) にまとめて効く）。
# 座標は glTF／VRM 1.0 の向き（+Y 上、+Z 正面、+X 人物の左）、単位は m。
# 形を書く → marching cubes で面にする（mesh.py）→ 四角の面へ組み直す → 面を場の 0 へ寄せ直す、の順で使う。
import numpy as np


def smin(a, b, k):
    """多項式の滑らかな和（k：混ぜる幅 m）。k<=0 は普通の min。"""
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def round_cone(p, a, b, ra, rb):
    """a→b の、半径 ra→rb の丸い円錐（iq の式）。"""
    a = np.asarray(a, float); b = np.asarray(b, float)
    ba = b - a; l2 = ba @ ba; rr = ra - rb; a2 = l2 - rr * rr; il2 = 1.0 / l2
    pa = p - a; y = pa @ ba; z = y - l2
    xv = pa * l2 - np.outer(y, ba); x2 = np.einsum('ij,ij->i', xv, xv)
    y2 = y * y * l2; z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    out = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - ra
    m1 = np.sign(z) * a2 * z2 > k
    out = np.where(m1, np.sqrt(x2 + z2) * il2 - rb, out)
    m2 = np.sign(y) * a2 * y2 < k
    out = np.where(m2 & ~m1, np.sqrt(x2 + y2) * il2 - ra, out)
    return out


def sweep(p, pts, k=0.0):
    """点の列 [(x,y,z,r),...] を丸い円錐でつないだ管。k：節の継ぎ目を滑らかに。"""
    d = None
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        di = round_cone(p, a[:3], b[:3], a[3], b[3])
        d = di if d is None else smin(d, di, k)
    return d


def ellipsoid(p, c, r, R=None):
    """楕円体（iq の近似の距離）。R：3×3 の回転（局所→世界）。"""
    q = p - np.asarray(c, float)
    if R is not None:
        q = q @ np.asarray(R, float)
    r = np.asarray(r, float)
    k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)


def round_box(p, c, h, rad, R=None):
    q = p - np.asarray(c, float)
    if R is not None:
        q = q @ np.asarray(R, float)
    q = np.abs(q) - (np.asarray(h, float) - rad)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(np.max(q, axis=1), 0) - rad


def plane(p, n, d):
    n = np.asarray(n, float); n = n / np.linalg.norm(n)
    return p @ n - d


def loft_y(p, table, n_exp=None):
    """y に沿った輪切りの表で書く胴：table＝[(y, 半幅x, 半奥z, 中心z, 指数), ...]（y は昇順）。
    各高さの輪切りは超楕円。距離は「中心から外への半径方向の差」（平たい所では本当の距離より少し大きい）。上下の端は輪切りで閉じる。"""
    T = np.asarray(table, float)
    y = p[:, 1]
    yc = np.clip(y, T[0, 0], T[-1, 0])
    a = np.interp(yc, T[:, 0], T[:, 1]); b = np.interp(yc, T[:, 0], T[:, 2]); cz = np.interp(yc, T[:, 0], T[:, 3]); ne = np.interp(yc, T[:, 0], T[:, 4])
    # 表の間を滑らかに（区分線形の折れを消す）：近くの高さで平均
    x = np.abs(p[:, 0]); z = p[:, 2] - cz
    r = (np.power(x / a, ne) + np.power(np.abs(z) / b, ne)) ** (1.0 / ne)
    rho = np.sqrt(x * x + z * z)
    d = rho * (1.0 - 1.0 / np.maximum(r, 1e-6))
    # 上下の端
    dy = np.maximum(T[0, 0] - y, y - T[-1, 0])
    return np.where(dy > 0, np.sqrt(np.maximum(d, 0) ** 2 + dy * dy) + np.minimum(d, 0) * 0, d)


def smooth_table(table, n=4):
    """輪切りの表を細かく、滑らかに（Catmull-Rom）。"""
    T = np.asarray(table, float); out = []
    for i in range(len(T) - 1):
        p0 = T[max(0, i - 1)]; p1 = T[i]; p2 = T[i + 1]; p3 = T[min(len(T) - 1, i + 2)]
        for s in range(n):
            t = s / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(T[-1])
    return np.array(out)


def rot_y(a):
    c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rot_z(a):
    c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def rot_x(a):
    c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def grad(f, p, h=2e-4):
    """数値の勾配（中心差分）。"""
    g = np.zeros_like(p)
    for i in range(3):
        e = np.zeros(3); e[i] = h
        g[:, i] = (f(p + e) - f(p - e)) / (2 * h)
    return g


def project(f, p, iters=6, h=2e-4):
    """点を場の 0 へ寄せる（ニュートン法）。"""
    p = p.copy()
    for _ in range(iters):
        d = f(p); g = grad(f, p, h); gl = np.einsum('ij,ij->i', g, g)
        p -= (d / np.maximum(gl, 1e-9))[:, None] * g
    return p


def mc(f, lo, hi, cell, band=None, chunk=400000):
    """場 f を箱 [lo,hi] の中で cell の格子に取り、marching cubes で面にする。
    band：粗い格子（cell×4）で面から遠い所を飛ばす（速さ）。戻り値 (頂点, 三角形)。"""
    from skimage.measure import marching_cubes
    lo = np.asarray(lo, float); hi = np.asarray(hi, float)
    n = np.ceil((hi - lo) / cell).astype(int) + 1
    vol = np.full(n, 1.0, np.float32)
    if band:
        cc = cell * 4; nc = np.ceil((hi - lo) / cc).astype(int) + 1
        gx, gy, gz = [lo[i] + np.arange(nc[i]) * cc for i in range(3)]
        P = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1).reshape(-1, 3)
        dc = np.concatenate([f(P[i:i + chunk]) for i in range(0, len(P), chunk)]).reshape(nc)
        near = np.abs(dc) < cc * 1.8
        # 粗い格子の外の符号で細かい格子を埋めてから、面の近くだけ細かく測る
        ix = np.minimum((np.arange(n[0]) * cell / cc + 0.5).astype(int), nc[0] - 1)
        iy = np.minimum((np.arange(n[1]) * cell / cc + 0.5).astype(int), nc[1] - 1)
        iz = np.minimum((np.arange(n[2]) * cell / cc + 0.5).astype(int), nc[2] - 1)
        vol[:] = np.sign(dc[np.ix_(ix, iy, iz)]) * cc
        nr = near[np.ix_(ix, iy, iz)]
        idx = np.argwhere(nr)
        for i in range(0, len(idx), chunk):
            q = idx[i:i + chunk]; P = lo + q * cell
            vol[q[:, 0], q[:, 1], q[:, 2]] = f(P)
    else:
        gx, gy, gz = [lo[i] + np.arange(n[i]) * cell for i in range(3)]
        for ix0 in range(0, n[0], 32):
            P = np.stack(np.meshgrid(gx[ix0:ix0 + 32], gy, gz, indexing='ij'), -1)
            sh = P.shape[:3]; vol[ix0:ix0 + 32] = f(P.reshape(-1, 3)).reshape(sh)
    v, t, _, _ = marching_cubes(vol, 0.0, spacing=(cell, cell, cell))
    return v + lo, t


def loft_y2(p, table):
    """前後で形が違う輪切りの表：table＝[(y, 半幅x, 前 z, 後 z, 前の指数, 後の指数), ...]（y は昇順）。顔・頭に使う。
    輪切りは左右対称の超楕円を前後で 2 つにつないだもの（中心 z は前と後の中点ではなく、z=0 の線をはさんだ前の半分と後の半分）。"""
    T = np.asarray(table, float)
    y = p[:, 1]; yc = np.clip(y, T[0, 0], T[-1, 0])
    a = np.interp(yc, T[:, 0], T[:, 1]); zf = np.interp(yc, T[:, 0], T[:, 2]); zb = np.interp(yc, T[:, 0], T[:, 3])
    nf = np.interp(yc, T[:, 0], T[:, 4]); nb = np.interp(yc, T[:, 0], T[:, 5])
    zc = (zf + zb) * 0.5; hf = (zf - zb) * 0.5   # 楕円の中心と半奥
    x = np.abs(p[:, 0]); z = p[:, 2] - zc; ne = np.where(z > 0, nf, nb)
    r = (np.power(x / a, ne) + np.power(np.abs(z) / hf, ne)) ** (1.0 / ne)
    rho = np.sqrt(x * x + z * z)
    d = rho * (1.0 - 1.0 / np.maximum(r, 1e-6))
    dy = np.maximum(T[0, 0] - y, y - T[-1, 0])
    return np.where(dy > 0, np.sqrt(np.maximum(d, 0) ** 2 + dy * dy), d)
