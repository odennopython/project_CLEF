# 引かれる骸（始まりの島。js/shima/hiki.js、docs/105 の末尾）：難破船の帆の切れ端を二枚重ねて巻き、縄で三か所括った、人の長さの物。
#  布の上から分かるのは、頭・肩・膝・足の太さと重さだけ。胸・腰・尻の形は作らない。出るのは足の裏だけ（本物の人体の足）。床に着く所は平たく潰れる
#  捨てた形：管を継いだ物（芋虫・縛ったハム）、着衣の人体（足へ手を伸ばすコマで嫌な連想）
#  python3 mukuro.py [-m 画の頭]　→ shisan/assets/ba/mukuro.bin：[点 N, 帆布の三角, 縄の三角, 肌の三角]（u32×4）, 位置 i16×4（1/12000 m。4 つ目は陰 0..32767）, 法線 i8×4, 番号 u16
#  +z が足（引かれる端）、-z が頭、+y が上。床は y=0。陰に、泥の擦れ（暗い）と塩の輪（明るい）も入れてある
from nu import *
J = {k: np.asarray(x, float) for k, x in base.rig().items()}; rg = np.random.default_rng(5); ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; G1 = lambda x, w: np.exp(-(x / w) ** 2)
def cap(P, a, b, ra, rb): d, t = seg(P, a, b); return d - (ra + (rb - ra) * t)
KUKU = ((-.375, .007, .050), (.060, .010, .060), (.790, .010, .045))   # 括る所：胸の上・腰・足首（z、締まりの深さ、幅）。首では絞らない（くびれた筒と丸い先が、嫌な形に見えた）
def sin9(z): return V(.012, .105 + .035 * G1(z - .44, .14), 0)   # 芯の線
def maki(P, uchi=0.):   # 巻いた帆布の表。角は布の張り
    x, y, z = P.T; q = P.copy(); q[:, 0] = x / (1 + .26 * np.exp(-np.maximum(y, 0) / .035)); d = ell(q, V(.030, .098, -.770), V(.112, .098, .118)); d = smin(d, np.maximum(ell(q, V(.015, .020, -.72), V(.275, .118, .330)), -9.), .16); k = .13   # 頭は、肩幅のままの布の下の、低い起伏だけ（丸い先を作らない）
    d = smin(d, ell(q, V(0, .118, -.460), V(.252, .112, .175)), k); d = smin(d, cap(q, V(0, .108, -.42), V(0, .100, .16), .150, .130), k)
    for s in (1, -1): d = smin(d, cap(q, V(.185 * s, .092, -.44), V(.120 * s, .078, .12), .064, .058), k); d = smin(d, cap(q, V(.062 * s, .098, .10), V(.060 * s, .136, .430), .092, .076), k); d = smin(d, ell(q, V(.060 * s, .148 + .010 * s, .435), V(.070, .066, .085)), .08); d = smin(d, cap(q, V(.066 * s, .135, .45), V(.056 * s, .108, .800), .070, .050), k); d = smin(d, cap(q, V(.056 * s, .108, .80), V(.060 * s, .150, .925), .054, .075), .06)
    # 余った布：両脇と頭の先へ、平たく床に広がる。輪郭を筒にしない。縄の所だけ寄る
    A9 = np.stack([np.sign(x), 0 * x, z * 1.6], -1); hb = .300 + .055 * noise(A9, 1.5, 51) + .022 * noise(A9, 5., 52) + .030 * G1(z + .92, .20) + .085 * G1(z - .36, .16) * (x > 0) - .5 * ss(.62, .84, z); hb = hb - sum(.115 * G1(z - z9, .075) for z9, _, _ in KUKU)
    e8 = np.abs(x); ue = .016 + .016 * ridge(z * 6.5 + 2.2 * e8 + .8 * noise(P, 2.3, 53), .8) * ss(.10, .24, e8) + .012 * noise(P, 3.7, 54) + .030 * ss(.30, .42, x) * G1(z - .36, .16) + .022 * ss(-.92, -1.06, z) * (.5 + noise(P, 3., 55)); hz = np.maximum(-z - 1.115 - .05 * noise(np.stack([x * 3, 0 * x, 0 * x], -1), 1., 56), z - .80)
    d = smin(d, np.maximum(np.maximum((e8 - hb) * .8, y - ue), hz), .055)
    a = np.arctan2(x - .01, y - .10); w = noise(P, 3.1, 11) * 1.4
    for z9, fk, h in KUKU: g = G1(z - z9, h); d = d + fk * g * 1.15; e = np.abs(z - z9); d = d - .0105 * (ridge(a * 13 / (2 * PI) * 2 + w * .5 + z9 * 9, .7) - .5) * np.exp(-e / .11) * ss(.006, .03, e)   # 縄へ集まる襞
    # 皺：縄から縄へ、縦に走る鋭い襞だけ。横へ丸く膨らむ皺は作らない（胸や筋に見えた）
    t = a * 11 / (2 * PI) + .55 * noise(np.stack([sin(a), cos(a), z * 1.5], -1), 1.5, 14) + .35 * sin(z * 3.1 + 1); f1 = 1 - np.abs(np.mod(t, 1.) * 2 - 1); t2 = a * 23 / (2 * PI) + .8 * noise(np.stack([sin(a), cos(a), z * 2.4], -1), 2.1, 16); f2 = 1 - np.abs(np.mod(t2, 1.) * 2 - 1)
    kao = ss(-.62, -.74, z); fuk = (1 - .75 * kao) * (.45 + .55 * clip(noise(np.stack([sin(a) * 2, cos(a) * 2, z * 2], -1), 1.3, 18) + .5, 0, 1)); d = d - kao * .0045 * (1 - np.abs(sin(PI * (3.6 * x + 2.2 * z + .8 * noise(P, 2.4, 19)))) ** .6 - .4) * ss(.02, .06, y); d = d - (.0150 * (f1 ** 1.6 - .38) + .0065 * (f2 ** 1.4 - .4)) * fuk * ss(.03, .09, y) - .0022 * noise(P, 21., 13)
    d = d + .020 * np.exp(-((x / .030) ** 2)) * np.exp(-((z - .22) / .20) ** 2) * ss(.08, .14, y)   # 二本の脚の間へ落ちる布   # 斜めの皺と、濡れて重い布の凹み
    m = 1.05 + .75 * z + .10 * sin(z * 9); kasa = ss(m - .02, m + .02, a) * ss(3.1, 2.6, a); d = d - .0085 * kasa   # 二枚目の縁：左の肩から右の脛へ、斜めに走る段
    return np.maximum(d, z - (.945 + .020 * noise(np.stack([a * 2, 0 * a, 0 * a], 1), 1., 15) + .012 * sin(a * 5)))
def yuka(P): return P * V(1, 1, 1)   # 縁は床の下まで入れて、斜面でも浮かせない
def made():
    f = lambda P: np.maximum(np.maximum(maki(P), -.030 - P[:, 1]), (P[:, 2] - .905 + .5 * np.maximum(0, .05 - np.hypot(P[:, 0] * .55, P[:, 1] - .13)))); p, i = sdf(f, V(-.50, -.03, -1.22), V(.52, .33, 1.0), .0074); p, i = karu(p, i, 12200); bt = BVHTree.FromPolygons(p.tolist(), i.tolist()); nuno = [(yuka(p), i)]; nawa = []
    def wa(z0, o, z1=None, a0=0., a1=2 * PI, n=60):   # 体のまわりの一筋：芯から外へ当てる
        a = np.linspace(a0, a1, n); z = z0 + ((z1 if z1 is not None else z0) - z0) * np.linspace(0, 1, n) + .006 * sin(a * 2 + z0 * 30); R = []
        for x, zz in zip(a, z): c = V(.01, .085, zz); d = V(sin(x), cos(x), 0); h = bt.ray_cast((c + d * .5).tolist(), (-d).tolist(), .5)[0]; h = V(*h) if h is not None else c + d * .1; R.append(h + d * o)
        R = np.array(R); R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; return R
    def yori(L, r, closed=False, n=2):   # 二つ撚りの縄
        L = np.asarray(L, float); T = nz(np.gradient(L, axis=0)); X = nz(np.cross(T, V(.03, .05, 1.) if abs(T[len(T) // 2] @ V(0, 0, 1)) < .8 else V(1., .05, 0))); Y = np.cross(T, X); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; m = max(10, int(s[-1] / .0220)); t = np.linspace(0, s[-1], m); I3 = lambda A: np.stack([np.interp(t, s, A[:, c]) for c in range(3)], 1); L, X, Y = I3(L), nz(I3(X)), nz(I3(Y))
        for k in range(n): h = t / .052 * 2 * PI + k * 2 * PI / n; nawa.append(tube(L + (X * cos(h)[:, None] + Y * sin(h)[:, None]) * r * .52, r * .64, 4))
    for z9, fk, h in KUKU:
        for o in range(3 if z9 < .5 else 4): yori(yuka(wa(z9 - .020 + .021 * o, .006 + .003 * (o % 2), z9 - .014 + .021 * o)), .0125)
        c = wa(z9, .024, n=9, a0=.35, a1=.36)[4]; b = np.linspace(0, 2.6 * PI, 26); yori(np.stack([c[0] + .026 * cos(b) * (1 - .2 * b / 8), c[1] + .014 * sin(b * 1.5) + .004, c[2] + .024 * sin(b)], 1), .0120)   # 結び目
        for e, l in ((.45, .10), (.75, .07)): u = np.linspace(0, 1, 9)[:, None]; q = np.stack([c[0] + u[:, 0] * l * 1.2 * sin(e + 1), np.maximum(c[1] + .010 - .9 * l * u[:, 0] ** 1.6, .014), c[2] + u[:, 0] * l * cos(e * 3)], 1); yori(q, .0085)
    # 引くための縄：足首の下で輪にし、結び目を作って、先は足の前へ出る（続きは引き手の側が描く）
    b = np.linspace(-.9, .9, 22) * PI; yori(np.stack([.060 * sin(b), .125 + .030 * cos(b), .845 + .050 * cos(b)], 1), .0135); b = np.linspace(0, 3.2 * PI, 34); yori(np.stack([.030 * cos(b), .225 + .012 * sin(b * 1.4), .905 + .026 * sin(b)], 1), .0135); yori(np.array([[0, .150, .80], [0, .200, .86], [.004, .228, .91], [.002, .245, .98], [0, .262, 1.06]]), .0140)
    # 縫い目：段の縁を、粗い糸でまつる。それと、横に走る継ぎ目が一本
    for z in np.arange(-.60, .74, .030):
        m = 1.05 + .75 * z + .10 * sin(z * 9)
        if min(abs(z - k[0]) for k in KUKU) < .06: continue
        nawa.append(tube(yuka(wa(z - .008, .0028, z + .010, m - .13, m + .15, 5)), np.array([.0012, .0032, .0034, .0032, .0012]), 3))
    # 足：本物の人体の足。踵を揃え、つま先は上へ、少し外へ倒れる
    b = tatsu(lv=2, grip=(.018, .018)); v, q, G = b['v'], b['q'], b['G']; ashi = []
    for n, s in (('L', 1), ('R', -1)):
        m = (G[:, BN.index('foot' + n)] + G[:, BN.index('toe' + n)]) > .55; qq, x = kiru(q, m, v); x = x - J['foot' + n]; y = np.stack([x[:, 0], x[:, 2], -x[:, 1]], 1) @ rotv(V(1, 0, 0), .30 + .10 * s).T @ rotv(V(0, 0, 1), -.30 * s).T; ashi.append((y * 1.02 + V(.060 * s, .118, .880 + .012 * s), tri(qq)))
    def matome(L): o = 0; P, I = [], []; [(P.append(p), I.append(np.asarray(i) + sum(len(x) for x in P[:-1]))) for p, i in L]; return np.concatenate(P), np.concatenate(I)
    a, b9, c = matome(nuno), matome(nawa), matome(ashi); c = karu(*c, 2200); return a, b9, c
if __name__ == '__main__':
    L = made(); P = np.concatenate([p for p, _ in L]); n = np.cumsum([0] + [len(p) for p, _ in L]); I = [i + o for (_, i), o in zip(L, n)]; N = np.concatenate([vnorm(p, i) for p, i in L])
    if np.einsum('ij,ij->i', vnorm(*L[2]), L[2][0] - L[2][0].mean(0)).mean() < 0: I[2] = I[2][:, ::-1]; N[n[2]:] *= -1
    ao = yami(P, N, np.concatenate(I), 40, .30, None, np.concatenate(I)); x, y, z = P.T; doro = clip(ss(.060, .0, y + .030 * noise(P, 7., 41)) * .62 + ss(.28, .42, np.abs(x) + .05 * noise(P, 6., 47)) * .35 + ss(.35, .95, z + .25 * noise(P, 5., 42)) * .55, 0, 1); shio = np.zeros(len(P)); [np.maximum(shio, G1(np.linalg.norm((P - c) * [1, .6, 1], axis=1) - r - .012 * noise(P, 15., 43), .0075) * (noise(P, 11., 44) > -.35), out=shio) for c, r in ((V(-.09, .22, -.36), .085), (V(.06, .22, .16), .070), (V(.10, .20, -.60), .055), (V(-.05, .20, .55), .050))]
    ka = np.arange(len(P)) < n[1]; Ia = I[0]; m0 = np.zeros_like(P); ct = np.zeros(len(P))   # 皺の谷：隣の点の真ん中より凹んでいる所を暗く、山は擦れて明るく
    for a_, b_ in ((0, 1), (1, 2), (2, 0)): np.add.at(m0, Ia[:, a_], P[Ia[:, b_]]); np.add.at(ct, Ia[:, a_], 1); np.add.at(m0, Ia[:, b_], P[Ia[:, a_]]); np.add.at(ct, Ia[:, b_], 1)
    cav = np.where(ct > 0, ((m0 / np.maximum(ct, 1)[:, None] - P) * N).sum(1), 0.)
    for _ in range(2): t9 = np.zeros(len(P)); [(np.add.at(t9, Ia[:, a_], cav[Ia[:, b_]]), np.add.at(t9, Ia[:, b_], cav[Ia[:, a_]])) for a_, b_ in ((0, 1), (1, 2), (2, 0))]; cav = .5 * cav + .5 * t9 / np.maximum(ct, 1)
    ao = np.where(ka, clip(ao * (1 - 150 * cav), .10, 1.12), ao); ao = np.where(ka, np.minimum(ao, 1 - .42 * ss(-.60, -.95, z) - .25 * ss(.05, .0, y)), ao); ao = ao * np.where(ka & (z > .878) & (N[:, 2] > .4), .12, 1.); ao = np.where(ka, clip(ao * (.70 - .52 * doro) + .42 * shio * (1 - doro) + .10 * noise(P, 4., 45) - .16 * ss(.1, .6, noise(P, 6.5, 46)), .06, 1), np.where(np.arange(len(P)) < n[2], ao * (.95 - .45 * doro), ao * (.92 - .30 * ss(.10, .0, np.abs(z - .99)) * 0))); print('点', len(P), '三角', [len(i) for i in I], P.min(0).round(2), P.max(0).round(2))
    q = np.zeros((len(P), 4), np.int16); q[:, :3] = np.round(P * 12000); q[:, 3] = np.round(ao * 32767); nb = np.zeros((len(P), 4), np.int8); nb[:, :3] = np.round(N * 127); d = os.path.join(HERE, '../../shisan/assets/ba/mukuro.bin'); open(d, 'wb').write(np.array([len(P)] + [len(i) for i in I], np.uint32).tobytes() + q.tobytes() + nb.tobytes() + np.concatenate(I).astype(np.uint16).tobytes()); print(os.path.getsize(d))
    if '-m' in sys.argv: miru(dict(P=P, I=np.concatenate(I), N=N, ao=ao, am=np.stack([np.repeat([68, 3, 54], np.diff(n))] + [0 * ao] * 3, 1)), sys.argv[sys.argv.index('-m') + 1], [((0, .1, 0), 1.25, .45, 2.7), ((0, .1, 0), .25, .95, 2.9), ((0, .12, .75), .5, .35, 1.0)], W=560, HH=760)
