"""四つ足の重みをならす（docs/83）： python3 omomi.py <project_soul の写し> <出す所> 名前…
 骨の重みが境目で急に切り替わると、首の付け根や股が角に折れる。皮の上を伝わる広がり（熱の式）でなだらかにし、帯や布は下の皮と同じ重みにする。形・絵・大きさは変えない"""
import sys, json, numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
SRC, DST = sys.argv[1] + '/assets/chars/', sys.argv[2] + '/'
def yomu(n):
    j = json.load(open(SRC + n + '.json')); b = bytearray(open(SRC + n + '.bin', 'rb').read()); N = j['verts']; o = 0; at = {}
    for k, t, s in (('p', np.float32, 3), ('uv', np.float32, 2), ('n', np.int8, 4), ('si', np.uint8, 4), ('sw', np.uint8, 4), ('tk', np.uint8, 4)):
        at[k] = np.frombuffer(b, t, N * s, o).reshape(N, s); o += N * s * at[k].itemsize
    return j, b, at, np.frombuffer(b, np.uint32, j['index'], o).reshape(-1, 3)
def hirogeru(P, T, W, t):  # W を面の上で、長さ t（m）ぶん広げる。t は点ごと
    u, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); m = len(u); F = inv[T]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); L = np.linalg.norm(u[e[:, 0]] - u[e[:, 1]], axis=1) + 1e-6; h = np.median(L)
    A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)); A = ((A + A.T) > 0).astype(np.float64).tocsr(); d = np.asarray(A.sum(1)).ravel(); A = sp.diags(1 / np.maximum(d, 1)) @ A; X = np.zeros((m, W.shape[1])); c = np.bincount(inv, minlength=m); np.add.at(X, inv, W); X /= c[:, None]; tt = np.zeros(m); np.add.at(tt, inv, t); tt /= c; it = np.minimum((tt / h) ** 2, 260)
    for k in range(int(it.max())): a = np.clip(it - k, 0, 1)[:, None] * .5; X = X * (1 - a) + (A @ X) * a
    return X[inv]
for n in sys.argv[3:]:
    j, b, a, T = yomu(n); N = j['verts']; B = j['bones']; ix = {k: i for i, k in enumerate(B)}; P = a['p'].astype(np.float64); W = np.zeros((N, len(B))); [np.add.at(W, (np.arange(N), a['si'][:, k]), a['sw'][:, k] / 255.) for k in range(4)]; W /= W.sum(1, keepdims=True); W0 = W.copy()
    g = np.cumsum([0] + list(np.array(j['groups']) // 3)); K = P[:, 1].max() / 2.0; J = {k: np.array(v) for k, v in j['joints'].items()}; w0 = set(T[g[0]:g[1]].ravel()); kawa = np.zeros(N, bool); kawa[list(w0)] = True
    y = P[:, 1] / J['thighL'][1]; t = np.interp(y, [.45, .62, .80, 1.2], [.0, .010, .055, .070]); hd = W[:, [ix[k] for k in ('head', 'jaw') if k in ix]].sum(1); t = t * (1 - .92 * np.clip(hd * 1.6, 0, 1)); tl = W[:, [i for k, i in ix.items() if k.startswith('tail')]].sum(1); t *= 1 - .7 * tl
    Tk = T[g[0]:g[1]]; Wk = hirogeru(P, Tk, W, t); W[kawa] = Wk[kawa]
    if len(g) > 2:  # 馬具：皮から 3cm までの帯・布は、下の皮に合わせる。鞍と鐙は固いまま
        q = np.unique(T[g[1]:g[2]]); d, i = cKDTree(P[kawa]).query(P[q], k=6); kz = np.nonzero(kawa)[0]; w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); S = (W[kz[i]] * w[..., None]).sum(1); st = W0[q][:, [ix[k] for k in ('stirL', 'stirR') if k in ix]].sum(1) if 'stirL' in ix else 0; hq = W0[q][:, [ix[k] for k in ('head', 'jaw')]].sum(1); sad = (W0[q][:, ix['thorax']] > .9) & (P[q, 1] > J['thorax'][1] + .02 if 0 else P[q, 1] > np.quantile(P[q, 1], .0)) & (d[:, 0] > .022); mae = np.clip((P[q, 2] - (np.quantile(P[kawa][W0[kawa][:, ix['thorax']] > .5, 2], .90) - .10)) / .06, 0, 1) * (P[q, 1] < J['thorax'][1] + .10); f = np.clip((.034 + .07 * mae - d[:, 0]) / .012, 0, 1) * (1 - np.clip(st * 2, 0, 1)) * (1 - np.clip(hq * 2, 0, 1)) * (~sad); W[q] = W0[q] * (1 - f[:, None]) + S * f[:, None]
        print(n, '馬具', len(q), '合わせた', int((f > .5).sum()))
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); r = np.floor(w * 255).astype(int); r[:, 0] += 255 - r.sum(1); a['si'].flags.writeable = a['sw'].flags.writeable = True; a['si'][:] = o; a['sw'][:] = r; open(DST + n + '.bin', 'wb').write(b); print(n, N, '動いた重みの平均', round(float(np.abs(W - W0).sum(1).mean()), 3), 'K', round(K, 2))
