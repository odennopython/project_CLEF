# 巨像の体を彫り直す（docs/121 §14）：座らず立って、剣に両手を重ね、うつむいて泣く王。当たり（zou.bin の高さの地図）は変えず、その中に収めて彫る
#  置く体は zou_ou.py　→ shisan/assets/zou_mae.bin。座標：像の置き場が原点、x 正面から見て右、y 上、z 手前（m）
import sys, os, json, struct, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../nushi'); from nu import *; from geo import noise, fbm, smooth
MUKI = dict(shio=3.0, oto=2.62, kuro=3.45, sake=.7, shimo=1.95, ashi=1.72)   # 正面の向き（像の顔と胸の向き。ラジアン）
ATAMA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zou_atama.json')))
def atari(D, id):  # 当たり：高さの地図を、正面を向いた座標で読む
    q = {q['id']: q for q in json.load(open(D + '/assets/zou.json'))}[id]; b = open(D + '/assets/zou.bin', 'rb').read(); w = q['w']; h = np.frombuffer(b, np.uint16, w * w, q['oh']).reshape(w, w) / 100; a = MUKI[id]; R = (w - 1) / 2 * q['c']
    def f(X, Z):
        u = (X * cos(a) + Z * sin(a) + R) / q['c']; v = (-X * sin(a) + Z * cos(a) + R) / q['c']; i = np.floor(u).astype(int); j = np.floor(v).astype(int); ok = (i >= 0) & (j >= 0) & (i < w - 1) & (j < w - 1); i = i.clip(0, w - 2); j = j.clip(0, w - 2); s, t = u - i, v - j
        return np.where(ok, (h[j, i] * (1 - s) + h[j, i + 1] * s) * (1 - t) + (h[j + 1, i] * (1 - s) + h[j + 1, i + 1] * s) * t, 0.)
    return f
def atama(id):  # 頭の骨の置き方を、正面を向いた座標へ。返り：真ん中、[右, 上, 前]
    A = np.array(ATAMA[id]); a = MUKI[id]; l = lambda v: V(v[0] * cos(a) - v[2] * sin(a), v[1], v[0] * sin(a) + v[2] * cos(a)); return l(A[9:12]), np.stack([nz(l(A[6 - 6:3])), nz(l(A[3:6])), nz(l(A[6:9]))])
NURE = []   # 濡れて染みた筋（点の列）
ridge = lambda t, k=.7: np.abs(sin(PI * t)) ** k
def jiku(P, a, b): a, b = V(*a), V(*b); t = clip((P[:, 1] - a[1]) / (b[1] - a[1]), 0, 1)[:, None]; return (a + (b - a) * t) * [1, 0, 1]
def kakera(P, c, n, r, sd):  # 欠けた角：荒れた面で断つ（中は塊のまま。薄い板にならない）
    n = nz(V(*n)); return (P - V(*c)) @ n + .55 * noise(P, .55, sd) + .22 * noise(P, 1.6, sd + 1)
def hibi(P, L, w, sd, oku=-4.):  # 割れ目：前から見た荒れた線に沿って、奥（z=oku）まで断つ。両側に石の厚みが出る
    q = P + np.stack([noise(P, .45, sd) + .35 * noise(P, 1.3, sd + 3), noise(P, .45, sd + 1), 0 * P[:, 0]], 1) * .55; d = np.full(len(P), 99.); q = q[:, :2]
    for a, b in zip(L[:-1], L[1:]): d = np.minimum(d, seg(q, a[:2], b[:2])[0] - np.interp(seg(q, a[:2], b[:2])[1], (0, 1), (a[2], b[2])) * w)
    return np.minimum(-d, P[:, 2] - oku)
def herasu(P, I, t):  # 離れた小さな屑を捨て、狙いの数まで減らす
    import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc; n = len(P); E = np.concatenate([I[:, :2], I[:, 1:]]); _, l = cc(sp.coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (n, n)), directed=False); c = np.bincount(l[I[:, 0]], minlength=l.max() + 1); I = I[c[l[I[:, 0]]] > max(60, len(I) * .004)]
    u, iv = np.unique(I, return_inverse=True); P, I = P[u], iv.reshape(-1, 3)
    for a in (4, 6, 8, 10):
        if len(I) > t * 1.05: P, I = karu(P, I, t, agg=a)
    import pyfqmr
    if len(I) > t * 1.08: m = pyfqmr.Simplify(); m.setMesh(P, I); m.simplify_mesh(target_count=int(t), aggressiveness=8, preserve_border=False, verbose=0); P, I, _ = m.getMesh()
    return np.asarray(P, float), np.asarray(I, int)
def nuno(id, sw=(1.62, 1.62), fuchi=0):  # 焼いた外套（zou_nuno.bin）のうち、背の側だけ（前の薄い板は捨てる）。js/kyozou_mae.js の切り方と同じ
    b = zlib.decompress(open(DST + '../zou_nuno.bin', 'rb').read(), -15); at = 0; DS = .75; a9 = MUKI[id]
    for k in ('shio', 'oto', 'kuro', 'sake', 'shimo', 'ashi'):
        w, n = np.frombuffer(b, np.int32, 2, at); at += 8; f = np.frombuffer(b, np.float32, 3 + n * 3, at); at += f.nbytes; P = np.frombuffer(b, np.int16, w * n * 3, at).reshape(-1, 3) / 200.; at += (w * n * 6 + 3) & ~3; at += w * n * 4
        if k != id: continue
        Le = f[3:3 + n]; I = []
        for i in range(n - 1):
            a = ((i + .5) / (n - 1) * 2 - 1) * 2.8
            if not -sw[0] < a < sw[1]: continue
            for j in range(w - 1):
                A, B, l = i * w + j, i * w + j + w, j * DS
                if l < Le[i]: I.append((A, A + 1, B))
                if l < Le[i + 1]: I.append((B, A + 1, B + 1))
        return np.stack([P[:, 0] * cos(a9) - P[:, 2] * sin(a9), P[:, 1], P[:, 0] * sin(a9) + P[:, 2] * cos(a9)], 1), np.array(I)
def heri(id, sw):  # 残した布の縁（裾と両脇）を、細かい点の列に。登る道の近くは外す（足もとが持ち上がらないように）
    import re; P, I = nuno(id, sw); E = np.sort(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), 1); P9, iv = np.unique(np.round(P, 2), axis=0, return_inverse=True); E = np.sort(iv.ravel()[E], 1); u, c = np.unique(E, axis=0, return_counts=True); u = u[c == 1]; A, B = P9[u[:, 0]], P9[u[:, 1]]; t = np.linspace(0, 1, 5)[None, :, None]; Q = (A[:, None] * (1 - t) + B[:, None] * t).reshape(-1, 3)
    m = michi(id); m = np.concatenate([m[:-1] + (m[1:] - m[:-1]) * k for k in (0, .5)]); d = np.linalg.norm(Q[:, None, [0, 2]] - m[None], axis=2).min(1); return Q[(d > 2.6) & (Q[:, 1] > -1)]
def michi(id):  # 登る道の点（正面を向いた座標の x,z）
    import re; m = np.array(json.loads(re.search(r'"?' + id + r'"?:(\[[^\]]*\])', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../js/tenkuu/zou_michi.js')).read()).group(1))).reshape(-1, 2); a = MUKI[id]; return np.stack([m[:, 0] * cos(a) - m[:, 1] * sin(a), m[:, 0] * sin(a) + m[:, 1] * cos(a)], 1)
def dan(h, id, iki, ue=30.):  # 背の段のうち、焼いた布に覆われない所（登る道と、iki<=0 の脇）を、当たりの地図のまま、中の詰まった石に起こす
    from scipy.spatial import cKDTree; m = michi(id); m = np.concatenate([m[:-1] + (m[1:] - m[:-1]) * k for k in (0, .33, .67)]); m = m[h(m[:, 0], m[:, 1]) < ue - .5]; T = cKDTree(m)
    def f(P): x, z = P[:, 0], P[:, 2]; H = sum(h(x + a, z + b) for a, b in ((0, 0), (.25, 0), (-.25, 0), (0, .25), (0, -.25))) / 5; g = T.query(P[:, [0, 2]])[0]; H = np.where((g < 14) & (P[:, 1] < ue) & (H > .6), H, -9); return np.maximum((P[:, 1] - H - .05) * .45, np.minimum(iki(x, z), g - 4.))
    return f
def ashimoto(h, y=7.):  # 当たりの足もとの外へ、どれだけ出たか m（すり抜ける石を作らないため）
    from scipy.ndimage import distance_transform_edt as E, map_coordinates as M; u = np.arange(-30, 30, .25); X, Z = np.meshgrid(u, u, indexing='ij'); F = h(X, Z) > y; d = (E(~F) - E(F)) * .25; return lambda P: M(d, [(P[:, 0] + 30) / .25, (P[:, 2] + 30) / .25], order=1, mode='nearest')
def noboru(id, h, r0=2.4, r1=3.6):  # 登る道のまわりでは、石を当たりの高さまでで断つ式（道から離れるほど許す）
    from scipy.spatial import cKDTree; m = michi(id); m = np.concatenate([m[:-1] + (m[1:] - m[:-1]) * k for k in (0, .33, .67)]); T = cKDTree(m)
    def f(P, d, yu=0.): g = T.query(P[:, [0, 2]])[0]; return np.maximum(d, (P[:, 1] - h(P[:, 0], P[:, 2]) - yu) * .5 - 30 * ss(r0, r1, g))
    return f
def narabe(I):  # 点を共有する三角が続くように並べる（縮みやすい）。返り：元の点の番号、新しい三角
    from collections import defaultdict; U = defaultdict(list); [U[v].append(t) for t, f in enumerate(I) for v in f]; done = np.zeros(len(I), bool); new = {}; out = []
    for s in range(len(I)):
        st = [s]
        while st:
            t = st.pop()
            if done[t]: continue
            done[t] = 1; f = list(I[t]); k = max(range(3), key=lambda i: new.get(f[i], -1)); f = f[k:] + f[:k]; [new.setdefault(v, len(new)) for v in f]; out.append([new[v] for v in f]); st += [x for v in f[::-1] for x in U[v] if not done[x]]
    inv = np.empty(len(new), int); inv[list(new.values())] = list(new.keys()); return inv, np.array(out)
def tsumeru(P, N, I):  # P 整数（1/200 m）×3、N 整数×4、I → 隣との差を、桁ごとに分けて並べた 6n + 4n + 2i バイト。ほどくのは js/kyozou_mae.js
    v, I = narabe(I); d = lambda A: np.diff(A, axis=0, prepend=0); b2 = lambda A: np.concatenate([(A.T & 255).ravel(), (A.T >> 8 & 255).ravel()]).astype('u1').tobytes(); P, N = P[v].astype(int), N[v].astype(int); i = I.ravel(); hi = np.maximum.accumulate(np.r_[-1, i])[:-1] + 1; return b2(d(P) & 65535) + (d(N).T & 255).astype('u1').tobytes() + b2((hi - i)[:, None])
def hodoku9(b, n, i):
    u = np.frombuffer(b, 'u1').astype(int); P = (u[:3 * n] | u[3 * n:6 * n] << 8).reshape(3, n).T.cumsum(0) & 65535; P = np.where(P > 32767, P - 65536, P) / 200.; N = u[6 * n:10 * n].reshape(4, n).T.cumsum(0) & 255; N = np.where(N > 127, N - 256, N); c = u[10 * n:10 * n + i] | u[10 * n + i:10 * n + 2 * i] << 8; I = np.empty(i, int); hi = 0
    for k in range(i): I[k] = hi - c[k]; hi = max(hi, I[k] + 1)
    return P, N, I.reshape(-1, 3)
def yaku(id, L, D, arg):
    PP, NN, AA, II, n = [], [], [], [], 0; W9 = os.environ.get('W9', '/tmp')
    for (P, I), t, nu, nm in L:
        N0 = vnorm(P, I); p, i = herasu(P, I, t); print('  ', nm, len(i), end=''); N1 = vnorm(p, i); from scipy.spatial import cKDTree; dd, j = cKDTree(P).query(p, k=4); m = nz(N0[j].mean(1)); ok = (m * N1).sum(1) > .3; N1[ok] = nz(m[ok] * .75 + N1[ok] * .25); PP.append(p); NN.append(N1); AA.append(np.full(len(p), -1. if nu else 1.)); II.append(i + n); n += len(p)
    P, N, A, I = np.concatenate(PP), np.concatenate(NN), np.concatenate(AA), np.concatenate(II); print('合わせて', len(P), '点', len(I), '三角'); hk = None
    hk = nuno(id, sys.modules['__main__'].SW) if 'nashi' not in arg else None
    ao = yami(P + N * .05, N, I, 48, 9., hk); ao = clip(.10 + .95 * ao, .05, 1.)
    from scipy.spatial import cKDTree; T9 = np.concatenate([l[:-1] + (l[1:] - l[:-1]) * k for l in NURE for k in (0, .33, .67)]); d9 = cKDTree(T9).query(P)[0]; ao = ao * (1 - .62 * ss(.62, .18, d9))   # 涙の筋の染み
    an = np.arctan2(P[:, 0] - P[:, 0].mean(), P[:, 2] - P[:, 2].mean()); su = fbm(np.stack([an * 9, P[:, 1] * .10, 0 * an], 1), 1., 2, 9); ao = ao * (1 - (.20 if id in ('shio', 'shimo') else .42) * ss(15, 2, P[:, 1] + 7 * su)) * (1 - .30 * ss(.15, .7, su) * ss(36, 28, P[:, 1]))   # 地から上がった汚れと、雨の筋
    if '-m' in arg:
        out = arg[arg.index('-m') + 1]; q = P, I, ao
        if hk is not None: q = np.concatenate([P, hk[0]]), np.concatenate([I, hk[1] + len(P)]), np.concatenate([ao, np.full(len(hk[0]), .8)])
        V9 = eval(os.environ['V9']) if 'V9' in os.environ else [((-4, 20, 0), a, e, 95) for a, e in ((0, -.28), (.6, -.25), (-.7, -.25), (3.1, .1))]; miru(dict(P=q[0], I=q[1], ao=q[2], am=np.full((len(q[0]), 1), 99.)), out, V9, W=int(os.environ.get('WW', 460)), HH=int(os.environ.get('HH', 620)), spp=16)
    if '-w' in arg:
        a = MUKI[id]; r = lambda p: np.stack([p[:, 0] * cos(a) + p[:, 2] * sin(a), p[:, 1], -p[:, 0] * sin(a) + p[:, 2] * cos(a)], 1); f = DST + '../zou_mae.bin'; T = {}   # 置く：一つの束に全部の像。{名: [点, 番号, 布を残す角]} の見出し（json）＋ 中身
        if os.path.exists(f): b = zlib.decompress(open(f, 'rb').read(), -15); m = struct.unpack_from('<I', b)[0]; J = json.loads(b[4:4 + m]); T = {k: (v, b[4 + m + v['at']:4 + m + v['at'] + v['len']]) for k, v in J.items()}
        sw = sys.modules['__main__'].SW; body = tsumeru(np.round(r(P) * 200), np.concatenate([np.round(r(N) * 126), np.round(ao * A * 127)[:, None]], 1), I); T[id] = (dict(n=int(len(np.unique(I))), i=I.size, sw=sw), body); at = 0; J = {}
        for k in T: J[k] = {**T[k][0], 'at': at, 'len': len(T[k][1])}; at += len(T[k][1])
        h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(struct.pack('<I', len(h)) + h + b''.join(v[1] for v in T.values())) + c.flush(); open(f, 'wb').write(z); print('置いた', f, len(z))
