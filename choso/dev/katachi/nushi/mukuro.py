# 引かれる骸（始まりの島。js/shima/hiki.js）：本物の人体（主と同じ下地）を寝かせ、裂けた服を着せる。管を継いだ形は、芋虫・イカ・縛ったハムに見えた（docs/80）
#  python3 mukuro.py [-m 画の頭]　→ shisan/assets/ba/mukuro.bin：[点 N, 服の三角, 肌の三角, 髪の三角]（u32×4）, 位置 i16×4（1/12000 m。4 つ目は陰 0..32767）, 法線 i8×4, 番号 u16
#  +z が足首（持たれる端）、-z が頭、+y が上。床は y=0
from nu import *
from geo import smooth, hemmed, cut_iso
J = {k: np.asarray(x, float) for k, x in base.rig().items()}; rg = np.random.default_rng(5); ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k
HIRAKU = dict(grip=(.046, .050))   # 手は握らせない
def made():
    b = tatsu(lv=1, **HIRAKU); v, q, G = b['v'].copy(), b['q'], b['G']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1); M, t = b['T']['head']; dy = -.0358; hd = g('head', 'neck'); p0 = b['v0']
    s9 = face.sculpt(p0 - [0, dy, 0], q, dict(gaunt=.9, age=.5, droop=.9, bag=.2, open=.014, brow=-.1, nose=.1)) + [0, dy, 0]; w = ss(.35, .9, g('head'))[:, None]; v = v * (1 - w) + (s9 @ M.T + t) * w
    # 服：体の表から浮かせた布。脇と膝裏にたるみ、袖口と裾は裂けている
    ude = lambda n: ((v - J['fore' + n]) @ nz(J['hand' + n] - J['fore' + n])) / np.linalg.norm(J['hand' + n] - J['fore' + n]); sune = lambda n: ((v - J['shin' + n]) @ nz(J['foot' + n] - J['shin' + n])) / np.linalg.norm(J['foot' + n] - J['shin' + n])
    sv = smooth(v, q, 60); sn = nz(smooth(vnorm(sv, tri(q)), q, 8)); jag = .16 * noise(v, 18., 7) + .10 * noise(v, 47., 8); fc = np.minimum((.42 - hd) * .1, 1.515 - v[:, 1] - .02 * noise(v, 14., 3))
    for n in 'LR': k = g('fore' + n, 'hand' + n) > .35; fc = np.where(k, np.minimum(fc, ((.62 if n == 'L' else .22) + jag - ude(n)) * .25), fc); k = g('shin' + n, 'foot' + n, *([] if 'toe' + n not in BN else ['toe' + n])) > .35; fc = np.where(k, np.minimum(fc, ((.72 if n == 'L' else .50) + jag - sune(n)) * .4), fc)
    fd = ridge(sv[:, 1] * 9 + 5 * sv[:, 0] + 1.1 * noise(sv, 5., 11), .7) * .55 + ridge(np.arctan2(sv[:, 0], sv[:, 2]) * 7 / PI + .8 * noise(sv, 5., 12), .7) * .6; of = .016 + .024 * fd + .010 * noise(sv, 9., 14); x, q2, _, G2 = cut_iso(sv + sn * of[:, None], q, fc, G); x, q2, G2 = hemmed(x, q2, G2, t=.004, lip=.008, r=.0018)
    # 姿勢：両腕は頭の先へ流れ（左は肘で折れる）、脚は持ち上げられて、頭は横へ倒れる
    def rab(a, b_): a, b_ = nz(a), nz(b_); c = np.cross(a, b_); s = np.linalg.norm(c); return rotv(c / s, np.arctan2(s, a @ b_)) if s > 1e-6 else np.eye(3)
    X = {k: (np.eye(3), np.zeros(3)) for k in BN}; mawaru = lambda pv, R: (R, pv - R @ pv); kake = lambda A, B: (A[0] @ B[0], A[0] @ B[1] + A[1])   # A の後に B を先に
    for n, s, d1, d2 in (('L', 1, V(.62, .78, .02), V(.50, .86, -.03)), ('R', -1, V(-.42, .90, .05), V(.10, .98, .02))):
        A = mawaru(J['arm' + n], rab(J['fore' + n] - J['arm' + n], d1)); X['arm' + n] = A; e = A[0] @ (J['hand' + n] - J['fore' + n]); B = kake(mawaru(A[0] @ J['fore' + n] + A[1], rab(e, d2)), A); X['fore' + n] = B; X['hand' + n] = B; k = 'clav' + n
        if k in X: X[k] = mawaru(J[k] if k in J else J['arm' + n] * [.2, 1, 1], rotv(V(0, 0, 1), s * .30))
        T = mawaru(J['thigh' + n], rab(V(0, -1, 0), V(.045 * -s, -1, .16 if n == 'L' else .20))); X['thigh' + n] = T; f = T[0] @ (J['foot' + n] - J['shin' + n]); U = kake(mawaru(T[0] @ J['shin' + n] + T[1], rab(f, V(-.02 * s, -1, .10))), T); X['shin' + n] = U
        F = kake(mawaru(U[0] @ J['foot' + n] + U[1], rotv(V(1, 0, 0), .55) @ rotv(V(0, 1, 0), s * .25)), U)
        for k in ('foot' + n, 'toe' + n):
            if k in X: X[k] = F
    X['head'] = mawaru(J['neck'] if 'neck' in J else V(0, 1.52, -.01), rotv(V(1, 0, 0), -.32) @ rotv(V(0, 1, 0), .85)); X['neck'] = mawaru(J['neck'] if 'neck' in J else V(0, 1.50, -.01), rotv(V(1, 0, 0), -.16) @ rotv(V(0, 1, 0), .35))
    def pose(P, W): o = np.zeros_like(P); [np.add(o, W[:, i:i + 1] * (P @ X[k][0].T + X[k][1]), out=o) for i, k in enumerate(BN)]; return o / W[:, :len(BN)].sum(1, keepdims=True)
    yoko = lambda P: np.stack([P[:, 0], P[:, 2], .98 - (P[:, 1] - .07)], 1); a, c = yoko(pose(v, G)), yoko(pose(x, G2)); y0 = np.percentile(c[(c[:, 2] > -.6) & (c[:, 2] < .1), 1], 4)
    def yuka(P, m): y = P[:, 1] - y0; k = np.maximum(m - y, 0); return np.stack([P[:, 0] * (1 + .55 * np.minimum(k, .12)), np.where(y < m, m - .35 * k * np.exp(-k * 9), y).clip(m * .3), P[:, 2]], 1)   # 床で潰れ、横へ逃げる
    a, c = yuka(a, .010), yuka(c, .004)
    # 腰布と綱の帯：寝間着に見せない。片側へめくれて、床へ落ちる
    bt = BVHTree.FromPolygons(c.tolist(), tri(q2).tolist()); ue = lambda X, Z: np.array([(lambda h: h[1] if h is not None else .012)(bt.ray_cast([float(a_), 1., float(b_)], [0, -1, 0], 2.)[0]) for a_, b_ in zip(X.ravel(), Z.ravel())]).reshape(X.shape)
    U, k = np.meshgrid(np.linspace(-1, 1, 46), np.linspace(0, 1, 40)); Xx = .035 + U * (.205 + .13 * k) + .10 * k ** 2; Zz = -.06 + .56 * k; from scipy.ndimage import gaussian_filter as gf; Yy = np.maximum(gf(ue(Xx, Zz), (2.2, 3.0)), ue(Xx, Zz)) + .016 + .014 * ridge(U * 4.5 + .6 * noise(np.stack([U * 2, k * 2, 0 * U], -1), 1.2, 21), .6) * (.3 + k); nm = noise(np.stack([U * 4, 0 * U, 0 * U], -1), 1., 22) * .16 + noise(np.stack([U * 13, 0 * U, 0 * U], -1), 1., 23) * .07; pg = np.stack([Xx, Yy, Zz], -1); ig = tri(grid(pg)[1]); ok = (k < .90 + nm).ravel(); ig = ig[ok[ig].all(1)]; ig = np.concatenate([ig, ig[:, ::-1] + pg.size // 3]); pg = np.concatenate([pg.reshape(-1, 3), pg.reshape(-1, 3) - [0, .004, 0]]); us, iv = np.unique(ig, return_inverse=True); nuno = (pg[us], iv.reshape(-1, 3))
    t = np.linspace(-1, 1, 40); bx = .185 * t; bz = -.055 + .02 * sin(t * 4); obi = [tube(np.stack([bx, ue(bx, bz + d) + .012, bz + d], 1), .0125, 6) for d in (0., .024)]; bx2 = np.linspace(.10, .36, 16); obi.append(tube(np.stack([bx2, ue(bx2, -.03 + .5 * (bx2 - .1)) + .010, -.03 + .5 * (bx2 - .1)], 1), np.linspace(.011, .006, 16), 5))
    # 肌は、服の下を捨てる
    inn = np.zeros(len(v), bool); inn |= fc > .012; qk, a2 = kiru(q, ~inn, a); sk = karu(a2, tri(qk), 5200); cl = karu(c, tri(q2), 5000); o = len(cl[0]); cp, ci = [cl[0]], [cl[1]]
    for p, i in [nuno] + obi: cp.append(p); ci.append(i + o); o += len(p)
    cl = (np.concatenate(cp), np.concatenate(ci))
    # 髪：頭の先の床へ流れる
    H = []; hc = a[g('head') > .9]; top = hc[hc[:, 2] < np.percentile(hc[:, 2], 22)]
    ko = hc[(hc[:, 2] < np.percentile(hc[:, 2], 46)) & ~((hc[:, 1] > np.percentile(hc[:, 1], 78)) & (hc[:, 2] > np.percentile(hc[:, 2], 20)))]; mid = hc.mean(0)
    for i in range(300): o = ko[rg.integers(len(ko))]; o = o + nz(o - mid) * .004; f = rg.normal(0, .035) + .06 * sin(i % 17 * 1.7); l = rg.uniform(.10, .30); u = np.linspace(0, 1, 5)[:, None]; e = np.array([o[0] + (o[0] - mid[0]) * .5 + f, .006 + .008 * rg.random(), min(o[2], mid[2]) - l]); m = np.array([o[0] + f * .3, max(o[1] * .8, .02), min(o[2], mid[2]) - .10]); L = (1 - u) ** 2 * o + 2 * u * (1 - u) * m + u * u * e; H.append(tube(L, np.array([.0046, .0052, .0042, .0030, .0006]) * rg.uniform(.7, 1.3), 3))
    o = 0; hp, hi = [], []
    for p, i in H: hp.append(p); hi.append(i + o); o += len(p)
    return cl, sk, (np.concatenate(hp), np.concatenate(hi))
if __name__ == '__main__':
    L = made(); P = np.concatenate([p for p, _ in L]); n = np.cumsum([0] + [len(p) for p, _ in L]); I = [i + o for (_, i), o in zip(L, n)]; N = np.concatenate([vnorm(p, i) for p, i in L])
    for k in range(2):   # 面の向き：外へ
        p, i = L[k]; c = p.mean(0) * [0, 1, 0] + p * [0, 0, 1]
        if k and (np.einsum('ij,ij->i', vnorm(p, i), p - c)).mean() < 0: I[k] = I[k][:, ::-1]; N[n[k]:n[k + 1]] *= -1
    ao = yami(P, N, np.concatenate(I), 40, .30, None, np.concatenate(I)); ao = clip(ao * ss(-.02, .10, P[:, 1]) * .6 + ao * .4, 0, 1); print('点', len(P), '三角', [len(i) for i in I], P.min(0).round(2), P.max(0).round(2))
    q = np.zeros((len(P), 4), np.int16); q[:, :3] = np.round(P * 12000); q[:, 3] = np.round(ao * 32767); nb = np.zeros((len(P), 4), np.int8); nb[:, :3] = np.round(N * 127); d = os.path.join(HERE, '../../shisan/assets/ba/mukuro.bin'); open(d, 'wb').write(np.array([len(P)] + [len(i) for i in I], np.uint32).tobytes() + q.tobytes() + nb.tobytes() + np.concatenate(I).astype(np.uint16).tobytes()); print(os.path.getsize(d))
    if '-m' in sys.argv: miru(dict(P=P, I=np.concatenate(I), N=N, ao=ao, am=np.stack([np.repeat([68, 54, 9], np.diff(n))] + [0 * ao] * 3, 1)), sys.argv[sys.argv.index('-m') + 1], [((0, .1, -.1), 1.2, .5, 2.6), ((0, .1, -.1), .3, .95, 2.9), ((0, .15, -.8), 2.4, .5, 1.1)], W=560, HH=760)
