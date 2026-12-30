# 具足の検査：python3 kensa.py 骨の置き方.json[,もう一つ.json] [名,名…] [体=shujin|player]　
#  曲がり：鉄の塊を、それぞれ一番合う固い動きに当てた残り。5mm を超えた鉄の広さの割合と、いちばん大きい残り（mm）
#  刺さり（見える物だけ）：休めの姿で覆われていた柔らかい点（体・布）が、動くと 4mm より外へ出て、しかもその外にもう覆いが無い数。一コマの平均／いちばん悪いコマ
#  （鉄の段どうしが滑って重なり方を変えるのは、数えない。js/yure.js の、脚の外へ押し出す式も入れて測る）
import sys, json, numpy as np
from yomi import *
from scipy.spatial import cKDTree
from multiprocessing import Pool
KATAI = [0, 1, 2, 7, 8, 9, 10, 11, 12, 14, 16, 17, 24, 27, 28, 40, 41]; HITO = set(range(0, 0))
def ooi(T, p, n, c, P, N, cc=None, h0=.002, h1=.045, la=.012):  # 点 P の外側に、同じ向きの面が在るか。塊の番号（無ければ -1）
    d, q = T.query(P, k=40, distance_upper_bound=h1); out = np.full(len(P), -1); ok = np.isfinite(d); q2 = np.where(ok, q, 0); v = p[q2] - P[:, None]; h = (v * N[:, None]).sum(2); lat = np.linalg.norm(v - h[..., None] * N[:, None], axis=2); g = ok & (h > h0) & (lat < la) & ((n[q2] * N[:, None]).sum(2) > .2)
    if cc is not None: g &= c[q2] != cc[:, None]
    s = np.where(g, h, 9).argmin(1); a = g.any(1); out[a] = c[q2[np.arange(len(P)), s]][a]; return out
def osu(q, r, F, M):  # yure.js の YU_S：揺れる点を脚の外へ
    w = np.where((r['si'] >= 21) & (r['si'] <= 36), r['sw'], 0).sum(1) / 255. * (r['sw'][:, 0] < 252); A = np.array(M).reshape(-1, 16)[:, 12:15]; ix = {n: i for i, n in enumerate(F['na'])}
    for s in 'LR':
        for a, b, ra, rb in (('thigh', 'shin', .112, .122), ('shin', 'foot', .118, .070)):
            a, b = A[ix[a + s]], A[ix[b + s]]; d = b - a; t = (q - a) @ d / (d @ d); tc = np.clip(t, 0, 1); e = q - a - tc[:, None] * d; l = np.linalg.norm(e, axis=1); R = ra + (rb - ra) * tc; R1 = R + .045; tt = t + (.6 if ra > .1125 else 0); k = np.clip((tt - .20) / .35, 0, 1); k = w * k * k * (3 - 2 * k); z = np.clip((l / R - .04) / .22, 0, 1); k = k * z * z * (3 - 2 * z); f = 1 + ((R + .045 * l / R1) / np.maximum(l, .004) - 1) * k; m = (l < R1) & (t < 1.12) & (w > .01); q = np.where(m[:, None], a + tc[:, None] * d + e * f[:, None], q)
    return q
def men(p, i): return np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1) / 2
def hitotsu(a):
    na, FS, KT = a; r = yoroi(na); p = r['p']; c = tsunagi(p, r['i']); K = karada(KT); n0 = r['nao'][:, :3] / 127.; ar = men(p, r['i']); va = np.zeros(len(p)); np.add.at(va, r['i'].ravel(), np.repeat(ar / 3, 3)); ka = np.isin(r['am'][:, 0], KATAI); m = np.ones(len(K['i']), bool)
    for s, k in r['j'].get('hs' if KT == 'shujin' else 'hide', []): m[s:s + k] = 0
    use = np.unique(K['i'][m]); C = [np.flatnonzero((c == j) & ka) for j in np.unique(c[ka])]; C = [x for x in C if len(x) > 8]; kb = dict(p=K['p'][use], nao=K['nao'][use], si=K['si'][use], sw=K['sw'][use]); T = cKDTree(p)
    sf = np.flatnonzero(~ka); cb = ooi(T, p, n0, c, kb['p'], kb['nao'][:, :3] / 127.); cy = ooi(T, p, n0, c, p[sf], n0[sf], c[sf]); fr = np.zeros(len(p)); sb = []; sy = []; bui = [0, 0, 0]
    for F in FS:
        for M in F['k']:
            q, nq = ugokasu(r, M, F['na']); q = osu(q, r, F, M); qb, nb = ugokasu(kb, M, F['na']); TT = cKDTree(q)
            for x in C: a, b = p[x], q[x]; ca, cq = a.mean(0), b.mean(0); U, _, V = np.linalg.svd((a - ca).T @ (b - cq)); R = V.T @ np.diag([1, 1, np.sign(np.linalg.det(V.T @ U.T))]) @ U.T; fr[x] = np.maximum(fr[x], np.linalg.norm((a - ca) @ R.T + cq - b, axis=1))
            for P, N, cv, L, own in ((qb, nb, cb, sb, None), (q[sf], nq[sf], cy, sy, c[sf])):
                bad = np.zeros(len(P), bool)
                for j in np.unique(cv[cv >= 0]):
                    x = np.flatnonzero(cv == j); y = np.flatnonzero(c == j); d, w = cKDTree(q[y]).query(P[x]); y = y[w]; v = P[x] - q[y]; h = (v * nq[y]).sum(1); lat = np.sqrt(np.maximum(0, d * d - h * h)); bad[x] = (h > .004) & (h < .08) & (lat < .010)
                x = np.flatnonzero(bad)
                if len(x): bad[x[ooi(TT, q, nq, c, P[x], N[x], None if own is None else own[x], .001, .05, .015) >= 0]] = 0
                L.append(int(bad.sum())); pp = kb['p'] if own is None else p[sf]; ud = np.abs(pp[:, 0]) > .24; hi = pp[:, 1] < .98; bui[0] += int((bad & hi & ~ud).sum()); bui[1] += int((bad & ~hi & ~ud).sum()); bui[2] += int((bad & ud).sum())
    wa = va * ka; n = len(sb); return na, round(100 * wa[fr > .005].sum() / max(1e-9, wa.sum())), round(1000 * fr.max()), round(np.mean(sb)), max(sb), round(np.mean(sy)), max(sy), [round(b / n) for b in bui], len(use)
if __name__ == '__main__':
    A = sys.argv[1:]; FS = [json.load(open(f)) for f in A[0].split(',')]; L = A[1].split(',') if len(A) > 1 and A[1] else SOROI; KT = A[2] if len(A) > 2 else 'shujin'
    with Pool(4) as P: R = P.map(hitotsu, [(n, FS, KT) for n in L], chunksize=1)
    print('名　鉄の曲がり%　最大mm　体の刺さり 平均/最悪　布の刺さり 平均/最悪　[腰下,胴,腕]　体の残り点')
    for r in sorted(R, key=lambda r: -(r[1] * 2 + r[3] + r[5])): print(f'{r[0]:<14}{r[1]:>5}{r[2]:>6}{r[3]:>8}/{r[4]}{r[5]:>8}/{r[6]}  {r[7]} {r[8]}')
    print('平均', *[round(float(np.mean([r[k] for r in R])), 1) for k in range(1, 7)])
