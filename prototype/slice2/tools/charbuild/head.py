# head.py：凪の頭（顔の肌）のメッシュを、的の曲線（target.py）の断面から直接組む（docs/95 §9。距離の場＋QuadriFlow の作り方をやめた）。
#   行＝高さごとの水平の断面（顔の所を細かく）、列＝断面のまわり。前の半分の列は「x／顔の半幅」の比で置く（鼻の稜線に列が並ぶ）。
#   目のまわりは格子を抜いて、目の開き（案 C のアーモンド）から外へ広がる 5 本の輪（目の環）に替え、格子の穴の縁と縫う。
#   輪 0（目の開き）は穴：白目・虹彩はその奥に置く（目の面が頭の面より奥に沈み、虹彩は瞼に自然に隠れる）。瞬きは上の輪を下へ寄せる形のキー（face.py）。
#   UV：格子の (列, 行) をそのまま (u, v) に（頭のまわりで重ならない。継ぎ目は後ろの真ん中で、頂点を分ける）。目の環の頂点も同じ写像で (x/半幅, y) から引く。
#   head_sdf：髪（hair.py）が頭へめり込まないための近似の距離（頭の中心からの球の角度の表）。単位は形の座標（m、見本 B の大きさ）。
import numpy as np
import target as T

CM = T.CM2M

# ── 列：前の半分は ξ＝x/半幅（中心が細かい）、後ろの半分は角度 ──
XI_F = np.array([0, 0.05, 0.11, 0.18, 0.26, 0.35, 0.44, 0.53, 0.62, 0.71, 0.79, 0.86, 0.92, 0.965, 1.0])
T_B = np.radians([110, 130, 150, 170])   # 後ろ（髪の下。粗くてよい）
def columns():
    """列ごとの (種類, 値)：凪の右の後ろ → 右 → 正面 → 左 → 左の後ろ。両端は後ろの真ん中（±180°、継ぎ目）。"""
    return ([('b', -np.pi)] + [('b', -t) for t in T_B[::-1]] + [('f', -x) for x in XI_F[::-1][:-1]] + [('f', 0.0)]
            + [('f', x) for x in XI_F[1:]] + [('b', t) for t in T_B] + [('b', np.pi)])


def rows(n=42):
    """行の高さ（cm）：顎先の少し上 → 頭頂の少し下。顔は細かく、頭頂は弧の長さで。"""
    ys = np.linspace(T.Y_CHIN, T.Y_TOP, 4000)
    xs = T.hw(ys); zfs = T.zf(ys); zbs = T.zb(ys)
    dl = np.sqrt(np.diff(ys) ** 2 + 0.5 * np.diff(xs) ** 2 + 0.25 * np.diff(zfs) ** 2 + 0.25 * np.diff(zbs) ** 2)
    ym = (ys[1:] + ys[:-1]) / 2
    w = 1 + 1.35 * np.exp(-((ym - 141.5) / 4.6) ** 4) + 0.6 * np.exp(-((ym - 135.6) / 0.9) ** 2) + 1.2 * np.exp(-((ym - 146.3) / 1.6) ** 2)
    L = np.concatenate([[0], np.cumsum(dl * w)])
    s = np.linspace(0, L[-1], n + 2)[1:-1]
    return np.interp(s, L, ys)


def t_of(kind, val, y):
    """列の値 → 断面の角度 t（高さ y で）。前の列は x＝ξ·半幅 になる t。"""
    if kind == 'b': return np.full(np.shape(y), val)
    n = T.nf(y); return np.sign(val) * np.arcsin(np.clip(abs(val), 0, 1) ** (n / 2))


def z_on(x, y):
    """前の面の上の (x, y) の z（cm）。"""
    x = np.asarray(x, float); y = np.asarray(y, float); sh = np.broadcast(x, y).shape
    x = np.broadcast_to(x, sh).ravel(); y = np.broadcast_to(y, sh).ravel()
    # 3 周目：断面の上を密に引いて x→z を引く（前の逆算 arcsin は超楕円で 0.1cm 以上ずれ、睫毛の板が肌に埋もれた）
    ts = np.linspace(-np.pi / 2 + 1e-3, np.pi / 2 - 1e-3, 721)
    S = T.surface(y[:, None] + 0 * ts[None], ts[None] + 0 * y[:, None])
    out = np.array([np.interp(x[i], S[i, :, 0], S[i, :, 2]) if np.all(np.diff(S[i, :, 0]) > 0) else np.interp(x[i], *zip(*sorted(zip(S[i, :, 0], S[i, :, 2])))) for i in range(len(x))])
    return out.reshape(sh)


# ── 目の環（凪の左目。右は鏡）──
NE = 24                                    # 輪の点の数（上 12・下 12）
RING_D = [0.0, 0.13, 0.36, 0.66, 1.0]      # 目の開きから外への距離（cm）
RING_B = [0.0, 0.15, 0.4, 0.68, 0.9]       # 楕円へ寄せる量（外ほど丸く）
EYE_C = np.array([T.EYE_X + 0.15, T.Y_EYE + 0.15])


def _resample(P, m):
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); s = np.linspace(0, d[-1], m + 1)
    return np.stack([np.interp(s, d, P[:, 0]), np.interp(s, d, P[:, 1])], 1)


def eye_open(up=None, lo=None, n=NE):
    """目の開きの点の列：0＝目頭 → 上の縁 → n/2＝目尻 → 下の縁 → 目頭の手前。"""
    up = T.path(T.EYE_UP, 200) if up is None else up; lo = T.path(T.EYE_LO, 200) if lo is None else lo
    U = _resample(up, n // 2); L = _resample(lo, n // 2)[::-1]
    return np.concatenate([U[:-1], L[:-1]])


def eye_rings():
    """輪 k の点 (NE,2)（cm、凪の左目）。外の輪は外向きの法線へずらし、楕円へ寄せる。"""
    P = eye_open(); out = []
    ang = np.arctan2(P[:, 1] - EYE_C[1], P[:, 0] - EYE_C[0])
    for d, b in zip(RING_D, RING_B):
        if d == 0: out.append(P.copy()); continue
        tg = np.roll(P, -1, 0) - np.roll(P, 1, 0); nrm = np.stack([tg[:, 1], -tg[:, 0]], 1); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
        if np.mean(np.sum(nrm * (P - EYE_C), 1)) < 0: nrm = -nrm
        off = P + nrm * d
        E = EYE_C + np.stack([(1.98 + d * 0.86) * np.cos(ang), (1.15 + d * 0.95) * np.sin(ang)], 1)
        out.append(off * (1 - b) + E * b)
    return out


def _inside(pts, poly):
    x, y = pts[:, 0], pts[:, 1]; px, py = poly[:, 0], poly[:, 1]; c = np.zeros(len(pts), bool)
    j = len(poly) - 1
    for i in range(len(poly)):
        cond = ((py[i] > y) != (py[j] > y)) & (x < (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i] + 1e-12) + px[i])
        c ^= cond; j = i
    return c


def _zip(A, B, PA, PB):
    """二つの閉じた輪（頂点の番号の列 A・B、2D の位置 PA・PB。同じ回り方向）を三角形で縫う。"""
    j0 = int(np.argmin(np.linalg.norm(PB - PA[0], axis=1)))
    na, nb = len(A), len(B); i = j = 0; F = []
    while i < na or j < nb:
        a0, a1 = A[i % na], A[(i + 1) % na]; b0, b1 = B[(j0 + j) % nb], B[(j0 + j + 1) % nb]
        pa0, pa1 = PA[i % na], PA[(i + 1) % na]; pb0, pb1 = PB[(j0 + j) % nb], PB[(j0 + j + 1) % nb]
        if j >= nb or (i < na and np.linalg.norm(pa1 - pb0) <= np.linalg.norm(pb1 - pa0)):
            F.append([a0, a1, b0]); i += 1
        else:
            F.append([a0, b1, b0]); j += 1
    return F


def _area(P):
    return 0.5 * np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1])


def _loops(F):
    from collections import defaultdict
    ec = defaultdict(int)
    for f in F:
        for m in range(len(f)): ec[tuple(sorted((f[m], f[(m + 1) % len(f)])))] += 1
    adj = defaultdict(list)
    for (a, b), c in ec.items():
        if c == 1: adj[a].append(b); adj[b].append(a)
    seen = set(); loops = []
    for a in list(adj):
        if a in seen: continue
        loop = [a]; seen.add(a); prev, cur = None, a
        while True:
            nx = [w for w in adj[cur] if w != prev and w not in seen]
            if not nx: break
            prev, cur = cur, nx[0]; loop.append(cur); seen.add(cur)
        loops.append(loop)
    return loops


def build():
    """頭のメッシュ。戻り値 dict：V（m）、F（面の頂点番号の list）、UV、rings（[左, 右] の輪ごとの頂点番号）、info。"""
    cols = columns(); ys = rows(); NC = len(cols); NR = len(ys)
    ucol = np.linspace(0, 1, NC)
    vrow = (ys - T.Y_CHIN) / (T.Y_TOP - T.Y_CHIN)
    P = np.zeros((NR, NC, 3))
    for j, (k, v) in enumerate(cols):
        P[:, j] = T.surface(ys, t_of(k, v, ys))
    V = [P.reshape(-1, 3)]; UV = [np.stack(np.meshgrid(ucol, vrow), -1).reshape(-1, 2)]
    idx = lambda i, j: i * NC + j
    quads = [[idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)] for i in range(NR - 1) for j in range(NC - 1)]
    n0 = NR * NC
    yb = T.Y_CHIN; zb_ = (T.zf(yb) + T.zb(yb)) / 2
    V.append(np.array([[0, yb, zb_], [0, T.Y_TOP, T.zf(T.Y_TOP)]])); UV.append(np.array([[0.5, 0.0], [0.5, 1.0]]))
    caps = [[n0, idx(0, j + 1), idx(0, j)] for j in range(NC - 1)] + [[n0 + 1, idx(NR - 1, j), idx(NR - 1, j + 1)] for j in range(NC - 1)]
    n0 += 2
    Vg = np.concatenate(V)
    xi_cols = np.array([v if k == 'f' else np.nan for k, v in cols]); fm = ~np.isnan(xi_cols)
    def uv_of(x, y):
        return np.stack([np.interp(x / T.hw(y), xi_cols[fm], ucol[fm]), np.interp(y, ys, vrow)], 1)
    rings = eye_rings(); keep = np.ones(len(quads), bool); q = np.array(quads)
    newV = []; newUV = []; ringidx = []
    for sx in (1, -1):
        R = [np.stack([r[:, 0] * sx, r[:, 1]], 1) for r in rings]
        c = EYE_C * np.array([sx, 1]); big = c + (R[-1] - c) * 1.06
        inside_v = _inside(Vg[:, :2], big) & (Vg[:, 2] > 0) & (np.abs(Vg[:, 0]) > 0.6)   # 鼻筋の列は残す（左右の穴がつながらない）
        keep &= ~inside_v[q].any(1)
        base = n0 + sum(len(v) for v in newV); ri = []
        for k, r in enumerate(R):
            newV.append(np.stack([r[:, 0], r[:, 1], z_on(r[:, 0], r[:, 1])], 1)); newUV.append(uv_of(r[:, 0], r[:, 1]))
            ri.append(list(range(base + k * NE, base + (k + 1) * NE)))
        ringidx.append(ri)
    Vall = np.concatenate([Vg] + newV); UVall = np.concatenate(UV + newUV)
    F = [f for f, k in zip(quads, keep) if k] + caps
    holes = _loops(F)
    import os
    if os.environ.get("HDBG"): print("holes", [len(l) for l in holes], [np.round(Vg[l, :2].mean(0), 2) for l in holes])
    for ri in ringidx:
        for k in range(len(ri) - 1):
            a, b = ri[k], ri[k + 1]
            F += [[a[m], a[(m + 1) % NE], b[(m + 1) % NE], b[m]] for m in range(NE)]
    for ri in ringidx:
        oc = Vall[ri[-1], :2].mean(0)
        hole = min([l for l in holes if len(l) > 6], key=lambda l: np.linalg.norm(Vall[l, :2].mean(0) - oc))
        A = list(ri[-1]); B = list(hole); PA = Vall[A, :2]; PB = Vall[B, :2]
        if np.sign(_area(PA)) != np.sign(_area(PB)): B = B[::-1]; PB = PB[::-1]
        F += _zip(A, B, PA, PB)
    out = []
    for f in F:
        p = Vall[f]; nrm = np.cross(p[1] - p[0], p[2] - p[0])
        if len(f) == 4: nrm = nrm + np.cross(p[2] - p[0], p[3] - p[0])
        c = p.mean(0); ctr = np.array([0, np.clip(c[1], 137.0, 153.0), -1.0])
        out.append(f if nrm @ (c - ctr) >= 0 else f[::-1])
    info = dict(rows=NR, cols=NC, faces=len(out), tris=sum(len(f) - 2 for f in out))
    return dict(V=Vall * CM, Vcm=Vall, F=out, UV=UVall, rings=ringidx, ring_xy=rings, ys=ys, cols=cols, info=info)


# ── 髪のための近似の距離（m）：頭の中心からの角度の表で、面までの半径を引く ──
_HC = np.array([0.0, 146.2, -1.0])
_TAB = None
def _table():
    global _TAB
    if _TAB is not None: return _TAB
    ys = np.linspace(T.Y_CHIN + 0.02, T.Y_TOP - 0.005, 300); ts = np.linspace(-np.pi, np.pi, 541)
    Y, Tt = np.meshgrid(ys, ts, indexing='ij'); S = T.surface(Y, Tt).reshape(-1, 3)
    d = S - _HC; r = np.linalg.norm(d, axis=1); az = np.arctan2(d[:, 0], d[:, 2]); el = np.arcsin(d[:, 1] / r)
    NA, NEL = 241, 161
    ia = ((az + np.pi) / (2 * np.pi) * (NA - 1)).round().astype(int); ie = ((el + np.pi / 2) / np.pi * (NEL - 1)).round().astype(int)
    R = np.zeros((NEL, NA)); np.maximum.at(R, (ie, ia), r)
    from scipy import ndimage
    m = R > 0; ii = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); R = R[tuple(ii)]
    R = ndimage.grey_closing(R, size=3)
    _TAB = R; return R


def head_sdf(p):
    p = np.atleast_2d(np.asarray(p, float)) / CM; R = _table(); NEL, NA = R.shape
    d = p - _HC; r = np.linalg.norm(d, axis=1) + 1e-9; az = np.arctan2(d[:, 0], d[:, 2]); el = np.arcsin(np.clip(d[:, 1] / r, -1, 1))
    fa = (az + np.pi) / (2 * np.pi) * (NA - 1); fe = (el + np.pi / 2) / np.pi * (NEL - 1)
    a0 = np.clip(np.floor(fa).astype(int), 0, NA - 2); e0 = np.clip(np.floor(fe).astype(int), 0, NEL - 2); ta = fa - a0; te = fe - e0
    Rs = R[e0, a0] * (1 - ta) * (1 - te) + R[e0, a0 + 1] * ta * (1 - te) + R[e0 + 1, a0] * (1 - ta) * te + R[e0 + 1, a0 + 1] * ta * te
    return (r - Rs) * 0.92 * CM


EYE_Y = T.Y_EYE * CM
