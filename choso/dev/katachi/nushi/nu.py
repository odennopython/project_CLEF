# 主を彫る道具（docs/98）。人体の下地（CC0、tools/hero）から顔と手と腕を取り、襞・割れ・彫りを本当の形で起こす
#  準備：tools/hero/SOURCES.md の束を取り、CHOSO_HERO=<作業場> で extract.py → heat.py。書き出しは防具の形式 fmt 3（28B/点。js/yoroi.js の yomu）
import os, sys, json, zlib, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../../../tools/hero')); PI = np.pi; sin, cos, clip = np.sin, np.cos, np.clip
import bpy, base, face; from base import nz, ss, rotv, V; from geo import noise, fbm
import fast_simplification as FS
from skimage.measure import marching_cubes
from mathutils.bvhtree import BVHTree
DST = os.path.join(HERE, '../../shisan/assets/kami/')
BN = base.BONES; YU, NB = 21, 48   # NB：重みの列の数（41〜47 は、その形だけの揺れの骨。json の yu9 に付け根と先を書く。docs/96 §13）。 揺れの骨：腰の筋 k の節 i は YU+k*2+i、左右の袖 37・38、背 39、胸の前 40
def bone(**k):
    w = np.zeros(NB)
    for a, v in k.items(): w[YU + int(a[2:]) if a.startswith('yu') else BN.index(a)] = v
    return w
def tri(q): q = np.asarray(q); return q if q.shape[1] == 3 else np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def vnorm(P, I):
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); n = np.zeros_like(P)
    for k in range(3): np.add.at(n, I[:, k], f)
    return nz(n)
def karu(P, I, n, agg=3):  # 三角を n まで減らす
    P, I = np.asarray(P, np.float32), tri(I).astype(np.int32)
    if len(I) <= n: return P.astype(float), I
    p, i = FS.simplify(P, I, target_count=int(n), agg=agg); return p.astype(float), i
def sdf(f, lo, hi, h, n=None):  # 式 → 網（外向き）
    lo, hi = np.array(lo, float), np.array(hi, float); N = np.ceil((hi - lo) / h).astype(int) + 1; G = np.meshgrid(*[lo[i] + np.arange(N[i]) * h for i in range(3)], indexing='ij'); F = np.asarray(f(np.stack([g.ravel() for g in G], 1)), float).reshape(N)
    for a in range(3):
        for e in (0, -1): s = [slice(None)] * 3; s[a] = e; F[tuple(s)] = np.maximum(F[tuple(s)], h)
    p, i, _, _ = marching_cubes(F, 0., spacing=(h, h, h)); p = p + lo; vol = np.einsum('ij,ij->i', p[i[:, 0]], np.cross(p[i[:, 1]], p[i[:, 2]])).sum(); i = i if vol > 0 else i[:, ::-1]; return karu(p, i, n) if n else (p, i)
def grid(P, wrap=False, flip=False):
    r, c = P.shape[:2]; a = np.arange(r * c).reshape(r, c); b = np.roll(a, -1, 1) if wrap else None; A = a if wrap else a[:, :-1]; B = b if wrap else a[:, 1:]; q = np.stack([A[:-1].ravel(), A[1:].ravel(), B[1:].ravel(), B[:-1].ravel()], 1); I = tri(q); return P.reshape(-1, 3), I[:, ::-1] if flip else I
def tube(L, r, k=6, closed=False, flat=1., up=(.02, .03, 1.)):
    L = np.asarray(L, float); n = len(L); r = np.broadcast_to(r, (n,)); T = nz(np.roll(L, -1, 0) - np.roll(L, 1, 0)) if closed else nz(np.gradient(L, axis=0)); X = nz(np.cross(T, np.broadcast_to(np.asarray(up, float), L.shape))); Y = nz(np.cross(X, T)); a = np.arange(k) / k * 2 * PI; P = L[:, None] + (X[:, None] * cos(a)[None, :, None] * flat + Y[:, None] * sin(a)[None, :, None]) * r[:, None, None]
    if closed: P = np.concatenate([P, P[:1]])
    return grid(P, wrap=True, flip=False)
def seg(P, a, b): a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; t = clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1), t
def smin(a, b, k): h = clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def ell(P, c, r): r = np.asarray(r, float); q = np.linalg.norm((P - np.asarray(c)) / r, axis=1); return (q - 1) * r.min()
def boxd(P, c, r, e=0.): q = np.abs(P - np.asarray(c)) - np.asarray(r) + e; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - e
# ---- 人体の下地 ----
_B = {}
def karada(lv=2):
    if lv not in _B: v, d = base.raw(lv); _B[lv] = (v, d['q'], np.load(base.C + f'bw{lv}.npy').astype(float), list(np.load(base.C + 'bwn.npy')), base.src())
    return _B[lv]
def te_shirushi(n, ude, lv):
    """te と同じ並びの点に、爪（az 〜100）と手首の縄の跡（U.x 〜1）の印を付ける。az 1 は、ただ水にふやけた所"""
    P, I = te(n, [(0, 0, 0)] * 4, hiraki=0., oya=(0, 0, 0), ude=ude, lv=lv, tekubi=0.); A = karada(lv)[4]; w, m = A['hand' + n], A['middle0' + n]; Y = nz(m - w); X = A['index0' + n] - A['little0' + n]; X = nz(X - Y * (X @ Y)); Z = np.cross(X, Y) * (1 if n == 'L' else -1); F = np.stack([X, Y, Z], 0); loc = lambda p: (p - w) @ F.T
    up = -np.sign(loc((A['thumb2' + n] + A['thumb3' + n]) / 2)[2]); az = np.ones(len(P)); N = vnorm(P, tri(I) if np.asarray(I).shape[1] == 4 else I); Ns = -1 if (N * (P - P.mean(0)) * [0, 0, 1]).sum() < 0 else 1
    for f in ('index', 'middle', 'ring', 'little', 'thumb'):
        a, b = [loc(A[f'{f}{j}{n}']) * [1, 1, up] for j in (2, 3)]; d = nz(b - a); k = (P - a) @ d / np.linalg.norm(b - a); r = P - a - d * ((P - a) @ d)[:, None]; so = V(0, 0, 1.) if f != 'thumb' else nz(V(.75, 0, .66)); so = nz(so - d * (so @ d)); q = (nz(r) * so).sum(1); az = np.maximum(az, 100 * ss(.38, .50, k) * ss(1.5, 1.2, k) * ss(.55, .75, q) * (np.linalg.norm(r, axis=1) < .016))
    y = P[:, 1]; y9 = y + .004 * sin(np.arctan2(P[:, 0], P[:, 2]) * 2); return az, np.maximum(np.exp(-((y9 + .020) / .0060) ** 2), np.exp(-((y9 + .038) / .0060) ** 2))
def te(n='L', mage=None, hiraki=0., oya=(0, 0, 0), ude=.6, lv=1, tekubi=0.):
    """手と前腕。原点は手首、指は +y、甲は +z、（左手なら）親指は +x の側。mage：指ごとの節の曲がり（掌の側へ）。ude：前腕をどこまで残すか 0〜1。長さは m"""
    v, q, W, names, A = karada(lv); s = 1 if n == 'L' else -1; w, m = A['hand' + n], A['middle0' + n]; Y = nz(m - w); X = A['index0' + n] - A['little0' + n]; X = nz(X - Y * (X @ Y)); Z = np.cross(X, Y); Z = Z * (1 if n == 'L' else -1); F = np.stack([X, Y, Z], 0)
    loc = lambda p: (p - w) @ F.T; P = loc(v); el = loc(A['fore' + n]); T = {}
    pal = loc((A['thumb2' + n] + A['thumb3' + n]) / 2)[2]; up = -np.sign(pal) if abs(pal) > 1e-4 else 1.   # 親指の先は掌の側にある
    if up < 0: P[:, 2] *= -1; el = el * [1, 1, -1]
    fx = lambda p: loc(p) * ([1, 1, -1] if up < 0 else [1, 1, 1]); ID = (np.eye(3), np.zeros(3))
    for i, f in enumerate(('index', 'middle', 'ring', 'little')):
        J = [fx(A[f'{f}{j}{n}']) for j in range(4)]; R = rotv(V(0, 0, 1), -hiraki * (1.5 - i) * .16); c = J[0].copy(); pos = J[0].copy(); g = mage[i] if mage is not None else (0, 0, 0)
        for j in range(3): R = R @ rotv(V(1, 0, 0), -g[j]); T[f'{f}{j}{n}'] = (R.copy(), pos - R @ J[j]); pos = pos + R @ (J[j + 1] - J[j])
    J = [fx(A[f'thumb{j}{n}']) for j in range(4)]; R = np.eye(3); pos = J[0].copy()
    for j in range(3): R = R @ rotv(V(0, .3, 1.), -oya[j]) if j == 0 else R @ rotv(nz(V(.35, .2, 1.)), oya[j]); T[f'thumb{j}{n}'] = (R.copy(), pos - R @ J[j]); pos = pos + R @ (J[j + 1] - J[j])
    Rf = rotv(V(1, 0, 0), tekubi); T['fore' + n] = (Rf, 0 * pos)
    Q = np.zeros_like(P); kw = np.zeros(len(P))
    for i, nm in enumerate(names):
        k = W[:, i] > 0
        if nm in T: R, t = T[nm]
        elif nm == 'hand' + n: R, t = ID
        else: continue
        Q[k] += W[k, i:i + 1] * (P[k] @ R.T + t); kw[k] += W[k, i]
    ok = (kw > .98) & (P[:, 1] > el[1] * ude); K = ok[q].all(1); u, inv = np.unique(q[K], return_inverse=True); I = tri(inv.reshape(-1, 4)); p = Q[u] / kw[u][:, None]
    if np.einsum('ij,ij->i', p[I[:, 0]] - p.mean(0), np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]])).sum() < 0: I = I[:, ::-1]
    return p, I
def kao(o=None, lv=2, y0=1.43):
    """顔と頭。原点は両目の間、顔は +z。長さは m。o：face.sculpt の彫り"""
    v, q, W, names, A = karada(lv); iv = v[:, 1] > y0 - .04; K = iv[q].all(1); u, inv = np.unique(q[K], return_inverse=True); p, Q = v[u], inv.reshape(-1, 4)
    if o is not None: p = face.sculpt(p, Q, o)
    return p - V(0, 1.571, 0), Q
def tatsu(lv=2, **k):
    """遊びの骨の姿勢に立った裸の体。{v, q, G（点×21 の重み）, T（下地→姿勢の写し）, J}"""
    b = base.pose_body(lv=lv, **k); G = base.merge_w(b['W'], b['names']); return dict(v=b['v'], q=b['q'], G=np.concatenate([G, np.zeros((len(G), 20))], 1), T=b['T'], J=b['J'], K=b['K'], v0=b['v0'])
def utsusu(b, JG, fu):
    """下地の体を、ほかの体の骨 JG（json の joints）へ移す。fu：骨ごとの太さ"""
    J, v, G = {k: np.asarray(x) for k, x in base.rig().items()}, b['v'], b['G']; o = np.zeros_like(v); ko = dict(arm='fore', fore='hand', thigh='shin', shin='foot')
    for i, nm in enumerate(BN):
        w = G[:, i]; k = w > 1e-4
        if not k.any(): continue
        c, n = (nm[:-1], nm[-1]) if nm[-1] in 'LR' else (nm, ''); f = fu.get(c, 1.); l = v[k] - J[nm]
        if c in ko or c == 'hand':
            a, a2 = (J[ko[c] + n] - J[nm], JG[ko[c] + n] - JG[nm]) if c in ko else (J[nm] - J['fore' + n], JG[nm] - JG['fore' + n]); sc = np.linalg.norm(a2) / np.linalg.norm(a) if c in ko else f; a, a2 = nz(a), nz(a2); x = np.cross(a, a2); s = np.linalg.norm(x); R = rotv(x / s, np.arctan2(s, a @ a2)) if s > 1e-6 else np.eye(3); u = l @ a; p = np.outer(u * sc, a) + (l - np.outer(u, a)) * f; p = p @ R.T
        else: p = l * (V(f, 1 if c != 'foot' else .9, f) if c in ('foot', 'toe') else V(f, 1, f))
        o[k] += w[k, None] * (p + JG[nm])
    return o
def kiru(q, mk, *att):  # 点の真偽で面を残し、番号を詰める
    K = mk[q].all(1); u, inv = np.unique(q[K], return_inverse=True); return (inv.reshape(-1, q.shape[1]),) + tuple(a[u] for a in att)
def wYu(P, y0=.97, soto=1.):  # 腰から垂れる布の重み：腰 → 上の節 → 下の節。角度で隣の筋と分け合う
    a = np.arctan2(P[:, 0], P[:, 2]) / (PI / 4) % 8; k = np.floor(a).astype(int); f = (a - k)[:, None]; W = np.zeros((len(P), NB)); u = ss(y0 + .01, y0 - .13, P[:, 1:2]) * soto; m = ss(.80, .62, P[:, 1:2]); r = np.arange(len(P)); W[:, 0] = 1 - u[:, 0]
    for kk, w in ((k % 8, 1 - f), ((k + 1) % 8, f)): W[r, YU + kk * 2] += (u * w * (1 - m))[:, 0]; W[r, YU + kk * 2 + 1] += (u * w * m)[:, 0]
    return W
class Kata:
    def __init__(s): s.L = []
    def add(s, PI_, mat, W, wear=None, az=0., aw=1., U=None, ao=1., kage=1, mamoru=0):
        """形を足す。W：骨の重み（関数・一つ・点ごと）。wear：擦れ（無ければ凸の所から自動）。ao：掛ける陰"""
        P, I = PI_; assert not np.iscomplexobj(P), '負の数の端数乗'; P = np.asarray(P, float); I = np.asarray(I); w = np.asarray(W(P) if callable(W) else W); w = np.concatenate([w, np.zeros(w.shape[:-1] + (NB - w.shape[-1],))], -1); w = np.broadcast_to(w, (len(P), NB)).copy(); s.L.append(dict(mamoru=mamoru, kage=kage, P=P, I=I, mat=np.broadcast_to(mat, len(P)).astype(float), W=w, wear=wear, az=np.broadcast_to(az, len(P)).astype(float), aw=np.broadcast_to(aw, len(P)).astype(float), U=np.zeros((len(P), 2)) if U is None else np.asarray(U, float), ao=np.broadcast_to(ao, len(P)).astype(float))); return s
    def gen(s, PI_, n, mat, W, **k):
        """細かく作った形を n 三角へ減らして足す。W が点ごとの重みなら、一番近い点から写す"""
        P, I = PI_; assert not np.iscomplexobj(P), '負の数の端数乗'; p, i = karu(P, I, n)
        if not callable(W) and np.ndim(W) == 2:
            from scipy.spatial import cKDTree; W = np.asarray(W)[cKDTree(np.asarray(P)).query(p)[1]]
        return s.add((p, i), mat, W, **k)
    def yosan(s, n, sho=220):
        """全体を n 三角へ。大きい形ほど多く削る（面の広さの割合で配る）"""
        from scipy.spatial import cKDTree; T = np.array([len(d['I']) for d in s.L]); b = (T > sho) & ~np.array([bool(d['mamoru']) for d in s.L]); ta = T.sum(); f = (n - T[~b].sum()) / max(1, T[b].sum()); print('三角', ta, '→', n, 'うち小物', T[~b].sum(), '割合', round(f, 2))
        if f >= 1: return s
        for d, t, x in zip(s.L, T, b):
            if not x: continue
            p, i = karu(d['P'], d['I'], max(sho * .6, t * f)); k = cKDTree(d['P']).query(p)[1]
            for a in ('mat', 'W', 'az', 'aw', 'U', 'ao'): d[a] = d[a][k]
            if d['wear'] is not None and np.ndim(d['wear']): d['wear'] = np.asarray(d['wear'])[k]
            d['P'], d['I'] = p, i
        return s
    def matome(s, rays=36, far=.32, aomin=.0, hoka=None):
        o = 0; Is = []
        for d in s.L: Is.append(d['I'] + o); o += len(d['P'])
        P = np.concatenate([d['P'] for d in s.L]); I = np.concatenate(Is); N = np.concatenate([vnorm(d['P'], d['I']) for d in s.L]); cat = lambda k: np.concatenate([d[k] for d in s.L]); wr = []
        for d in s.L:
            if d['wear'] is not None: wr.append(np.broadcast_to(d['wear'], len(d['P'])).astype(float)); continue
            p, i = d['P'], d['I']; a = np.zeros_like(p); c = np.zeros(len(p))
            for x, y in ((0, 1), (1, 2), (2, 0)): np.add.at(a, i[:, x], p[i[:, y]]); np.add.at(c, i[:, x], 1); np.add.at(a, i[:, y], p[i[:, x]]); np.add.at(c, i[:, y], 1)
            m = a / np.maximum(c, 1)[:, None] - p; n = vnorm(p, i); e = np.linalg.norm(m, axis=1) + 1e-6; k = -(m * n).sum(1); el = np.sqrt(np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1)).mean(); wr.append(255 * clip(.18 + k / el * 2.6, 0, 1))
        ao = yami(P, N, I, rays, far, hoka, np.concatenate([i for d, i in zip(s.L, Is) if d['kage']]))  # kage=0 の形は、ほかへ陰を落とさない（揺れて離れる物）
        ao = ao * cat('ao'); ao = aomin + (1 - aomin) * ao; return dict(P=P, I=I, N=N, U=cat('U'), am=np.stack([cat('mat'), np.concatenate(wr), cat('az'), cat('aw')], 1), W=cat('W'), ao=ao)
    def out(s, name, extra=None, **k):
        d = s.matome(**k); P, I = d['P'], d['I']; n = len(P); assert n < 65536, n; ix = np.argsort(-d['W'], 1)[:, :4]; w = np.take_along_axis(d['W'], ix, 1); w = w / w.sum(1, keepdims=True); wb = np.round(w * 255).astype(int); wb[:, 0] += 255 - wb.sum(1); lo = P.min(0); sz = np.maximum(P.max(0) - lo, 1e-6)
        # 絵と点の並びを、描く順に近づける
        q = np.zeros((n, 4), np.uint16); q[:, :3] = np.round((P - lo) / sz * 65535); buf = q.tobytes() + d['U'].astype(np.float16).tobytes() + np.concatenate([np.round(d['N'] * 127), np.round(clip(d['ao'], 0, 1) * 127)[:, None]], 1).astype(np.int8).tobytes() + np.round(d['am']).clip(0, 255).astype(np.uint8).tobytes() + ix.astype(np.uint8).tobytes() + wb.astype(np.uint8).tobytes() + I.astype(np.uint16).tobytes()
        c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(buf) + c.flush(); assert z[:2] != b'\x1f\x8b'; f = DST + 'yo/' + name; open(f + '.bin', 'wb').write(z); json.dump({'v': n, 'i': int(I.size), 'fmt': 3, 'z': 1, 'lo': [round(float(x), 6) for x in lo], 'sz': [round(float(x), 6) for x in sz], 'parts': {}, **(extra or {})}, open(f + '.json', 'w')); print(name, '点', n, '三角', len(I), f'{len(z) // 1024}KB（ほどくと {len(buf) // 1024}KB）', flush=True); return d
    def buki(s, name, **k):  # 置き物・武器（28B/点。mat は arms.js の質の番号）
        d = s.matome(**k); P, I = d['P'], d['I']; n = len(P); assert n < 65536; N = d['N']; u = np.where(np.abs(N[:, 2]) >= np.abs(N[:, 0]), P[:, 0], P[:, 2]); am = np.stack([d['am'][:, 0], d['am'][:, 1], 0 * u, 0 * u], 1)
        buf = P.astype(np.float32).tobytes() + np.stack([u, P[:, 1]], 1).astype(np.float32).tobytes() + np.concatenate([np.round(N * 127), np.round((.12 + .88 * d['ao']) * 127)[:, None]], 1).astype(np.int8).tobytes() + np.round(am).clip(0, 255).astype(np.uint8).tobytes() + I.astype(np.uint16).tobytes(); open(DST + 'w/' + name + '.bin', 'wb').write(buf)
        json.dump({'v': n, 'i': int(I.size), 'len': round(float(P[:, 1].max()), 3), 'lo': [round(float(x), 3) for x in P.min(0)], 'hi': [round(float(x), 3) for x in P.max(0)], 'mats': sorted({int(x) & 15 for x in am[:, 0]})}, open(DST + 'w/' + name + '.json', 'w')); print(name, '点', n, '三角', len(I), len(buf) // 1024, 'KB', flush=True); return d
def bane(P, th, closed=False):  # 格子 [行,列,3] の表 → 厚みのある板（表・縁・裏）
    n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)); n = nz(n); Q = P - n * th
    if closed: a, i = grid(P, wrap=True); b, j = grid(Q, wrap=True, flip=True)
    else: a, i = grid(P); b, j = grid(Q, flip=True)
    r, c = P.shape[:2]; k = np.arange(r * c).reshape(r, c); e = [(k[0], 1), (k[-1], -1)] + ([] if closed else [(k[:, 0], -1), (k[:, -1], 1)]); F = []
    for l, s in e:
        x, y = (l, np.roll(l, -1)) if closed else (l[:-1], l[1:]); m = r * c; q = np.stack([x, y, y + m, x + m], 1); t = tri(q); F.append(t if s > 0 else t[:, ::-1])
    return np.concatenate([a, b]), np.concatenate([i, j + r * c] + F), n
def mokume(K, mat=64):
    """木の物ごとに、一番長い向きへ木目を走らせる。U＝(横の位置, 長い向きの位置)、aw 4（js/yoroi.js の質 64）。体の上下で描くと、傾いた板と樽で木目が山形に引き伸びた。U は半分の細かさの数で入るので、大きくずらさない（点線の縞が出る）"""
    for i, d in enumerate([d for d in K.L if d['mat'][0] == mat]):
        P = d['P']; c = P.mean(0); w, v = np.linalg.eigh(np.cov((P - c).T)); ax = v[:, 2]; X, Y = v[:, 1], v[:, 0]; l = P - c; d['U'] = np.stack([l @ X + .73 * (l @ Y) + .012 * (i % 5), l @ ax + .03 * (i % 7)], 1); d['aw'] = np.full(len(P), 4.)
    return K
def tama9(c, n, r, h=.6, k=8):  # 鋲の頭
    n = nz(n); x = nz(np.cross(n, V(.3, 1, .2))); y = np.cross(n, x); a = np.arange(k) / k * 2 * PI; R = [np.asarray(c) + (x * cos(a)[:, None] + y * sin(a)[:, None]) * r * q + n * r * h * z for q, z in ((1, -.3), (1, .2), (.72, .8), (.08, 1.))]; return grid(np.stack(R), wrap=True, flip=True)
def kusari(L, r, w, k=5, m=8):  # 鎖：線 L に沿って輪を並べる。r 輪の太さ、w 輪の長さ
    L = np.asarray(L, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; n = max(2, int(d[-1] / (w * .74))); s = np.linspace(0, d[-1], n); C = np.stack([np.interp(s, d, L[:, i]) for i in range(3)], 1); T = nz(np.gradient(C, axis=0)); O = []; o = 0; Is = []; Ps = []
    for i in range(n):
        x = nz(np.cross(T[i], V(.13, .21, .97) if abs(T[i][2]) < .9 else V(1, .1, 0))); y = np.cross(T[i], x); u = x if i % 2 else y; a = np.arange(m) / m * 2 * PI; R = C[i] + T[i] * (cos(a) * w * .5)[:, None] + u * (sin(a) * w * .30)[:, None]; p, j = tube(R, r, k, closed=True, up=np.cross(T[i], u)); Ps.append(p); Is.append(j + o); o += len(p)
    return np.concatenate(Ps), np.concatenate(Is)
class Itakin:
    """鉄の板を一枚ずつ足す。P(u,v)：u 横 0〜1、v 縦 0〜1（上から下）。縁に丸い折り返しと鋲"""
    def __init__(s, K, tetsu, kin, uti=1.): s.K, s.te, s.ki, s.uti = K, tetsu, kin, uti
    def __call__(s, P, W, nu=26, nv=16, th=.012, n=None, closed=False, heri=.0065, byou=0, br=.0085, mat=None, kin=None, tataki=.0022, sd=0, hs=(1, 1, 1, 1)):
        U, Vv = np.meshgrid(np.arange(nu) / nu if closed else np.linspace(0, 1, nu), np.linspace(0, 1, nv)); G = P(U, Vv); c9 = G.reshape(-1, 3).mean(0); n9 = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1)); G = G[:, ::-1] if (n9 * (G - c9)).sum() < -1e-9 else G  # 膨らんだ側を表に
        N = nz(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))); G = G + N * ((noise(G, 34., sd) + .5 * noise(G, 75., sd + 1)) * tataki * s.uti)[..., None]; p, i, _ = bane(G, th, closed); mat = s.te if mat is None else mat; kin = s.ki if kin is None else kin; s.K.gen((p, i), n or 10 ** 9, mat, W) if n else s.K.add((p, i), mat, W)
        if heri:
            for on, l, e in zip(hs, (G[0], G[-1], G[:, 0], G[:, -1]), (0, 0, 1, 1)):
                if on and not (closed and e): st = max(1, len(l) // 22); q = l if closed else np.concatenate([l[:-1:st], l[-1:]]); s.K.add(tube(q[::st] if closed else q, heri, 5, closed=closed), kin, W)
        if byou:
            for v0 in ((.10,) if byou > 0 else (.12, .88)):
                for u0 in np.linspace(.07, .93, abs(byou)) if not closed else np.arange(abs(byou)) / abs(byou): r, c = int(v0 * (nv - 1)), int(u0 * (nu - 1)); s.K.add(tama9(G[r, c], N[r, c], br, k=6), kin, W)
        return G, N
_G = {}
def _y1(r):
    T, P, N, D, far = _G['a']; o = np.empty(r[1] - r[0]); rng = np.random.default_rng(r[0])
    for i in range(*r):
        n = N[i]; a = V(0, 1, 0) if abs(n[1]) < .9 else V(1, 0, 0); x = np.cross(a, n); x /= np.linalg.norm(x) + 1e-9; y = np.cross(n, x); p = P[i] + n * .0018; t = rng.random() * 6.283; c, s = cos(t), sin(t); dd = (D[:, 0] * c - D[:, 1] * s)[:, None] * x + (D[:, 0] * s + D[:, 1] * c)[:, None] * y + D[:, 2:3] * n; k = 0.
        for q in dd:
            h = T.ray_cast(p, q, far)[3]
            if h is not None: k += 1 - .75 * (h / far) ** .7
        o[i - r[0]] = 1 - k / len(D)
    return o
def yami(P, N, I, rays, far, hoka=None, Io=None):  # 点ごとの陰（半球へ光線。塊どうしも見る）
    import multiprocessing as mp; P9, I9 = P, I if Io is None else Io
    if hoka is not None: I9 = np.concatenate([I9, hoka[1] + len(P)]); P9 = np.concatenate([P, hoka[0]])
    k = np.arange(rays) + .5; z = np.sqrt(1 - k / rays); a = k * 2.39996; r = np.sqrt(1 - z * z); D = np.stack([r * cos(a), r * sin(a), z], 1); _G['a'] = (BVHTree.FromPolygons(P9.tolist(), I9.tolist()), P, N, D, far); n = len(P); c = np.linspace(0, n, 17).astype(int)
    with mp.get_context('fork').Pool(4) as p: o = np.concatenate(p.map(_y1, [(int(c[i]), int(c[i + 1])) for i in range(16)]))
    return clip(o * 1.12, 0, 1)
def miru(d, out, V9, W=420, HH=560, spp=20):
    """粘土の画（Cycles）。V9：[(見る点, 向き(ラジアン、0 が正面), 高さの角, 離れ)…]"""
    import bpy; from mathutils import Matrix, Vector; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; me = bpy.data.meshes.new('m'); P = d['P']; me.from_pydata(np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).tolist(), [], d['I'].tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(d['I']), bool)); at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    IRO = {17: (.75, .47, .16), 52: (.75, .47, .16), 4: (.5, .46, .4), 53: (.16, .13, .11), 9: (.05, .05, .06), 1: (.2, .2, .22), 15: (1, .7, .3)}; m = d['am'][:, 0].round().astype(int); c = np.ones((len(P), 4)); c[:, :3] = [IRO.get(x, (.62, .59, .53)) for x in m]; c[:, :3] *= (.35 + .65 * d['ao'])[:, None]; at.data.foreach_set('color', c.ravel()); ob = bpy.data.objects.new('m', me); sc.collection.objects.link(ob); mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'c'; b = nt.nodes['Principled BSDF']; nt.links.new(vc.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6; me.materials.append(mt)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .65, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; L = bpy.data.lights.new('s', 'SUN'); L.energy = 3.6; L.angle = .03; L.color = (1, .92, .8); lo = bpy.data.objects.new('s', L); lo.rotation_euler = (.75, .25, .7); sc.collection.objects.link(lo); cam = bpy.data.cameras.new('c'); cam.lens = 60; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.render.resolution_x = W; sc.render.resolution_y = HH; sc.cycles.max_bounces = 3; sc.view_settings.view_transform = 'AgX'; F = []
    for i, (t, a, e, D) in enumerate(V9): t = Vector((t[0], -t[2], t[1])); q = t + Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e))) * D; co.location = q; co.rotation_euler = (t - q).to_track_quat('-Z', 'Y').to_euler(); f = f'{out}_{i}.png'; sc.render.filepath = f; bpy.ops.render.render(write_still=True); F.append(f)
    from PIL import Image; I = [Image.open(f).convert('RGB') for f in F]; o = Image.new('RGB', (W * len(I), HH)); [o.paste(x, (i * W, 0)) for i, x in enumerate(I)]; o.save(out + '.jpg', quality=88); [os.remove(f) for f in F]
def nunoban(K, P, th, mk, n, mat, W, soto=None, **k):
    """格子 P（行,列,3）の布を厚みのある板にし、mk（残す所）で裂いて足す。soto：表を向ける向き（無ければ軸から外）"""
    a, i, m = bane(P, th); o = P * [1, 0, 1] if soto is None else np.broadcast_to(np.asarray(soto, float), P.shape); f = (m * o).sum() > 0
    if not f: a, i = bane(P[:, ::-1], th)[:2]
    mk = np.tile((mk if f else mk[:, ::-1]).ravel(), 2); i = i[mk[i].all(1)]; u, iv = np.unique(i, return_inverse=True); K.gen((a[u], iv.reshape(-1, 3)), n, mat, W, **k)
def suso(K, y0, y1, r0, sp, fk, n9, nt, mat, seed, W, a0=0., a1=2 * PI, ushiro=0., th=.010, ana=9., yk=.09, **k):
    """腰から広がる裾。襞 n9 本、深さ fk、裾の裂け yk、ana を越える所は穴"""
    from geo import noise as N_; w = a1 - a0 > 6.2; nu = int(360 * (a1 - a0) / (2 * PI)); U, kk = np.meshgrid(np.linspace(0, 1, nu + w), np.linspace(0, 1, 130)); A = a0 + (a1 - a0) * U; P0 = np.stack([sin(A), kk * 1.4, cos(A)], -1); r9 = lambda t, e: np.abs(sin(PI * t)) ** e; f1 = r9(A * n9 / (2 * PI) + (.45 * N_(P0, 1.6, seed) + .16 * N_(P0, 5., seed + 1)) * (.4 + 1.3 * kk), .55) - .45; r = r0 + sp * kk ** 1.25 + (.006 + fk * kk ** .8) * f1 + .010 * N_(P0, 6., seed + 2) * kk; bk = clip(-cos(A), 0, 1); P = np.stack([sin(A) * r * 1.05, y0 - (y0 - y1) * kk, cos(A) * r * .96 - .006 - ushiro * bk * kk ** 2], -1); P = P + .003 * N_(P, 16., seed + 3)[..., None]; lim = 1 - yk * .7 + yk * N_(P0 * [1, 0, 1], 4., seed + 4) + yk * .5 * N_(P0 * [1, 0, 1], 14., seed + 5); an = N_(P0, 2.6, seed + 6) + .4 * N_(P0, 7., seed + 7); nunoban(K, P, th, (kk <= lim) & ~((an > ana) & (kk > .3)), nt, mat, W, **k); return P
