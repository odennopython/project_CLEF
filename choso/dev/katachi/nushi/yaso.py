# 死者数えのヤゾフ（docs/83）：渡した死者を数え続ける渡し守。一人ごとに棺の板へ釘を打ち、その板を捨てられずに背負った。背は釘の山。頭巾は泥で固まり、目は銭で塞がれている
#  前は修道士の体を大きくしただけで、伏せた審査の四人とも「のっぺりした置物」。影は 前へ屈んだ細い人 ＋ 釘の突き出た板の甲羅
#  python3 yaso.py [-m 画の頭]
from nu import *
from geo import smooth, hemmed, cut_iso
HADA, NUNO, HO, KI, NAWA, TETSU, KAWA, ASA, DORO, KIN = 54, 56, 60, 64, 3, 55, 66, 68, 40, 52
HD, CH, HP, SP = bone(head=1), bone(chest=1), bone(hips=1), bone(chest=.5, spine=.5)
ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; rg = np.random.default_rng(87)
def make():
    K = Kata(); b = tatsu(grip=(.024, .030)); v, q, G, T, J = b['v'], b['q'], b['G'], b['T'], b['J']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1); M, t = T['head']; hd = g('head', 'neck'); H9 = lambda x, y, z=.1: M @ V(x, y, z) + t
    # ================= 顔：舟の上で干からびた老人。口は数の途中で開いたまま。目は落ち窪む（銭は遊びの側で載る）
    p = face.sculpt(b['v0'], q, dict(gaunt=1.15, age=1.1, brow=.7, droop=.6, bag=.8, neck=.9, nose=.35, open=.022, scale=dict(jaw=-.08, cheek=-.02))); w = ss(.35, .9, g('head'))[:, None]; v = v * (1 - w) + (p @ M.T + t) * w
    qq, x, W = kiru(q, (hd > .5) & (v[:, 2] > -.03) & (v[:, 1] > 1.50), v, G); K.gen((x, tri(qq)), 8000, HADA, W, wear=60, aw=0)
    my = H9(0, 1.503)[1]; tr = BVHTree.FromPolygons(v.tolist(), tri(q).tolist())
    def omo(x, y): h = tr.ray_cast([float(x), float(y), .6], [0, 0, -1], 1.)[0]; return V(*h) if h is not None else V(x, y, .08)
    for s9 in (1, -1):   # まぶた：銭を呑み込んで腫れた縁（遊びの側の銭は半径 .0155 ほど。眼窩に沈む）
        ey = H9(0, 1.571)[1]; o = V(s9 * .0315, ey, min(omo(s9 * .0315, ey - .021)[2], omo(s9 * .0315, ey + .020)[2])); print('目', o.round(3)); a9 = np.arange(18) / 18 * 2 * PI; K.add(tube(np.stack([o[0] + cos(a9) * .0190, o[1] + .001 + sin(a9) * .0165, o[2] + .0035 - .010 * np.abs(cos(a9)) ** 2 + .003 * (sin(a9) > .2)], 1), .0062 + .0016 * (sin(a9) > .2), 6, closed=True), HADA, HD, wear=60, aw=0)
    def kugi(o, n, L, r, x):  # 角釘：潰れた頭、四角い軸、針の先。半分だけ打ち込まれて残る
        n = nz(n); K.add(tube(o + n * np.array([-.01, .55 * L, L * .96, L * .97, L])[:, None] + x * (np.array([0, .25, 1, 1, 1]) * L * .10)[:, None], [r, r, r * .92, r * 1.5, r * 1.2], 4), TETSU, CH, wear=10); K.add(tama9(o + n * L + x * L * .10, n, r * 2.0, .28, 8), TETSU, CH, wear=0)
    # ================= 頭巾：泥と煤で固まった厚い布。前は深く張り出し、天辺は後ろへ潰れて垂れる（白く尖らせない。実在の集団の被り物に見える）。泥の筋が縁から垂れて乾く
    c = H9(0, 1.60, -.01)
    def zukin(P):
        l = P - c; x, y, z = l.T; f = ridge(np.arctan2(x, z + .05) * 2.3 + 3 * y + .5 * noise(P, 7., 3), .7); o = smin(ell(l, V(0, .012, -.012), V(.128, .168, .150)), seg(l, V(0, .060, -.06), V(.05, -.020, -.215))[0] - .052 * (1 - .30 * seg(l, V(0, .060, -.06), V(.05, -.020, -.215))[1]), .06); o = smin(o, ell(l, V(0, -.155, -.030), V(.185, .085, .150)), .05)
        o = smin(o, ell(l, V(0, .030, .100), V(.104 - .0 * x[0], .122, .110)), .05) - .007 * f - .004 * np.abs(noise(P, 24., 5)); u = ell(l, V(0, -.040, .150), V(.072, .108, .140)); i = smin(ell(l, V(0, .002, -.006), V(.108, .145, .124)), ell(l, V(0, .012, .085), V(.090, .108, .110)), .03); return np.maximum(np.maximum(o, -u), -np.maximum(i, -(y + .15)))
    K.add(sdf(zukin, c - V(.24, .27, .30), c + V(.24, .32, .28), .0066, 6500), 53, lambda P: bone(head=1) * (k := ss(-.17, -.06, P[:, 1:2] - c[1])) + bone(chest=.8, neck=.2) * (1 - k), wear=55)
    # 頭の板：割れた棺の板七枚を、頭巾の上から釘で留めた。高さは揃わず、前は庇のように張り出す（布の頭巾だけだと、実在の民族や信仰の装いに見えた。伏せた審査の二人）
    for i, (th, h1, h0, wd) in enumerate(((.98, .250, -.150, .30), (1.58, .300, -.175, .30), (2.18, .210, -.160, .31), (2.80, .330, -.150, .32), (-2.72, .270, -.165, .31), (-1.98, .360, -.150, .33), (-1.20, .215, -.185, .33), (-.55, .240, .088, .30), (.05, .190, .098, .32), (.56, .275, .090, .26))):
        U, k = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 30)); ha = .030 * noise(np.stack([U * 2.6 + i * 7, 0 * U, 0 * U], -1), 1., 61) + .024 * noise(np.stack([U * 7 + i * 3, 0 * U, 0 * U], -1), 1., 62); Y = h0 + U * (.016, -.010, .012, -.014, .010, .013, -.012, .022, -.017, .026)[i] + .004 * noise(np.stack([U * 1.5 + i * 5, 0 * U, 0 * U], -1), 1., 63) + (h1 + ha * 1.5 - h0) * k; A = th + U * wd * .94
        R = np.interp(Y, [-.19, -.08, .06, .16, .26, .38], [.172, .156, .150, .128, .104, .088]) + .006 * (i % 2) + .0035 * noise(np.stack([U * 9 + i * 3, Y * 4, 0 * U], -1), 1., 64); P = np.stack([sin(A) * R * .96, Y, cos(A) * R * 1.06 + .024 + .030 * ss(0, .9, cos(A)) * ss(-.05, .1, Y)], -1) + c; a9, i9, n9 = bane(P, .017); a9, i9 = (a9, i9) if (n9 * [sin(th), 0, cos(th)]).sum() > 0 else bane(P[:, ::-1], .017)[:2]; K.gen((a9, i9), 620, KI, HD, wear=70, aw=3)
        for y9, u9 in ((-.10, -.4), (-.09, .45), (.10, -.3), (.115, .4), (.17, .0)):
            if y9 < h0 + .03 or y9 > h1 - .05 or rg.random() < .2: continue
            a8 = th + u9 * wd; R8 = np.interp(y9, [-.19, -.08, .06, .16, .26], [.172, .156, .150, .128, .104]); n0 = len(K.L); kugi(c + V(sin(a8) * R8 * .96, y9, cos(a8) * R8 * 1.06 + .024 + .030 * ss(0, .9, cos(a8)) * ss(-.05, .1, y9)), V(sin(a8), rg.uniform(.0, .5), cos(a8)), rg.choice([.018, .030, .055]), .0058, V(rg.uniform(-1, 1), 0, 0)); [d.update(W=np.broadcast_to(HD, d['W'].shape).copy()) for d in K.L[n0:]]
    for i in range(0):   # 縁から垂れて乾いた泥
        a = np.linspace(-1.25, 1.25, 15)[i] + rg.uniform(-.05, .05); o = c + V(sin(a) * .080, -.040 + cos(a) * .104, .200 - .070 * (1 - cos(a))); L = rg.uniform(.02, .075) * (1 if abs(a) > .25 else .6); s = np.linspace(0, 1, 6); K.add(tube(o + V(0, .012, -.004) + np.stack([0 * s, -L * s, .004 * s], 1), rg.uniform(.007, .012) * np.array([.9, 1.2, .95, .8, .9, .1]), 6), NUNO, HD, wear=40)
    # ================= 胴：重く濡れた麻の上着。袖は肘まで捲る
    sv = smooth(v, q, 26); s1 = smooth(v, q, 420); w9 = (ss(.2, .8, g('chest', 'spine', 'hips', 'clavL', 'clavR')) * .95 + .6 * g('armL', 'armR'))[:, None]; sv = sv * (1 - w9) + s1 * w9; sn = nz(smooth(vnorm(sv, tri(q)), q, 6)); ar = g('armL', 'armR', 'foreL', 'foreR'); fo = g('foreL', 'foreR', 'handL', 'handR')
    fc = np.minimum.reduce([(ar - .30) * .12, (.35 - hd) * .1, (.42 - fo) * .12, 1.53 - sv[:, 1]]); kd = ridge(np.arctan2(sv[:, 0], sv[:, 2]) * 9 / PI + .7 * noise(sv, 5., 12), .7); kt = ridge(sv[:, 1] * 11 + 9 * np.abs(sv[:, 0]) + 1.1 * noise(sv, 5., 11), .7)
    of = .032 + .024 * kt * (.35 + ar) + .034 * kd * (1 - ar) * ss(1.46, 1.25, sv[:, 1]) + .012 * ar + .030 * ss(.25, .42, fo) * ss(.1, .4, ar); x, q2, _, G2 = cut_iso(sv + sn * of[:, None], q, fc, G); x, q2, G2 = hemmed(x, q2, G2, t=.006, lip=.010, r=.002); K.gen((x, tri(q2)), 5200, HO, G2, wear=45)
    # 胴：肩から掛けて帯で締めた厚い布。人の型に沿わせない（沿わせると、裸の腹の筋に見えた）
    from scipy.spatial import cKDTree; kd9 = cKDTree(v[::2]); G2_ = G[::2].copy(); tg = [BN.index(x) for x in ('armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'head')]; G2_[:, BN.index('chest')] += G2_[:, tg].sum(1); G2_[:, tg] = 0
    def wD(P): d, i = kd9.query(np.asarray(P), 16); w = 1 / (d + .02) ** 2; return (G2_[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    Ya, Rx, Rz, Cz = [.90, .965, 1.00, 1.08, 1.20, 1.34, 1.44, 1.50, 1.545, 1.575], [.215, .190, .186, .212, .226, .232, .222, .180, .125, .105], [.185, .158, .156, .184, .190, .182, .160, .132, .108, .098], [.0, .0, .0, .006, .008, .0, -.008, -.014, -.016, -.012]
    def doma(a0, a1, y0, y1, of, sd, n, mat, yk):
        U, k = np.meshgrid(np.linspace(0, 1, 190), np.linspace(0, 1, 120)); A = a0 + (a1 - a0) * U; Y = y1 + (y0 - y1) * k; P0 = np.stack([sin(A), Y * 1.2, cos(A)], -1); hi = ss(1.50, 1.30, Y); fd = ridge(A * 2.9 + 1.5 * (Y - 1.0) * np.sign(sin(A)) + .7 * noise(P0, 2.2, sd), .75) - .45; yo = ridge(Y * 6.5 + .8 * np.abs(sin(A)) + .9 * noise(P0, 2.6, sd + 1), .6) - .45; tarumi = .026 * np.exp(-((Y - 1.055) / .045) ** 2)   # 帯の上へ、たるんで被さる
        o = of + .036 * fd * hi * ss(.96, 1.06, Y) + .016 * yo + tarumi + .010 * noise(P0, 7., sd + 2); rx, rz, cz = np.interp(Y, Ya, Rx) + o, np.interp(Y, Ya, Rz) + o, np.interp(Y, Ya, Cz); P = np.stack([sin(A) * rx, Y, cos(A) * rz + cz], -1); ya = yk * np.abs(noise(np.stack([U * 11, 0 * U, 0 * U], -1), 1., sd + 3)) * 2; nunoban(K, P, .009, k < 1 - ya, n, mat, wD, wear=50, aw=3 if mat == NUNO else 1.)
    doma(-PI, PI, .93, 1.575, .004, 31, 7600, HO, 0.); doma(-.95, 2.1, 1.12, 1.560, .030, 34, 3000, NUNO, .16)   # 左肩から斜めに、もう一枚の黒い布
    for n in 'LR':   # 腕：筋の浮いた素肌。手首から肘へ、櫂の縄を巻く
        qq, x, W = kiru(q, g('fore' + n, 'hand' + n) > .30, v + vnorm(v, tri(q)) * .001, G); K.gen((x, tri(qq)), 5200, HADA, W, wear=60, aw=0); F, H = J['fore' + n], J['hand' + n]; ax = nz(H - F); L = np.linalg.norm(H - F); X = nz(np.cross(ax, V(0, 0, 1))); Y = np.cross(ax, X)
        a = np.linspace(0, 2 * PI * 9, 120); k = a / a[-1]; r = np.interp(k, [0, 1], [.047, .036]); K.add(tube(F + ax * ((.42 + .46 * k + .012 * sin(a * .37)) * L)[:, None] + (X * cos(a)[:, None] + Y * sin(a)[:, None]) * r[:, None], .0062, 5), NAWA, bone(**{'fore' + n: 1}), az=60)
    sf = BVHTree.FromPolygons(K.L[-5]['P'].tolist(), K.L[-5]['I'].tolist()) if False else None
    # ================= 脚：巻いた麻の股引、脛から下は乾いた泥
    for n, s in (('L', 1), ('R', -1)):
        m = (v[:, 1] < 1.0) & (v[:, 0] * s > -.012) & (g('thigh' + n, 'shin' + n, 'foot' + n, 'toe' + n, 'hips') > .5); ma = ridge(v[:, 1] * 15 + 5 * s * v[:, 0] + 3 * v[:, 2] + .3 * noise(v, 6., 4), .5); do = ss(.52, .30, v[:, 1] + .10 * noise(v, 5., 8)); o = .012 + .009 * ma * (1 - do) + do * (.016 + .014 * np.abs(noise(v, 13., 9)) - .010 * ss(.05, .0, np.abs(noise(v, 9., 10)))) ; o = np.where(v[:, 1] < .03, .002, o)
        qq, y, W, d9 = kiru(q, m, sv * .35 + v * .65 + vnorm(v, tri(q)) * o[:, None], G, do); y[:, 1] = np.maximum(y[:, 1], .003); p9, i9 = karu(y, tri(qq), 5600); from scipy.spatial import cKDTree; ix = cKDTree(y).query(p9)[1]; K.add((p9, i9), np.where(d9[ix] > .5, KAWA, NUNO), W[ix], wear=45)
    # ================= 裾：前は大きく割れて脚が出る。左右と後ろの、裂けた布。裾は泥を吸って重い
    def suso9(a0, a1, y1, r1, n9, n, mat, sd, yk, of=0.):  # 襞の幅も深さも揃えない。揃えると、干した葉か板の短冊に見えた（伏せた審査の二人とも）
        U, k = np.meshgrid(np.linspace(0, 1, 230), np.linspace(0, 1, 130)); A = a0 + (a1 - a0) * U; L = lambda q, m=0.: np.stack([q, 0 * q + m, 0 * q], -1); P0 = np.stack([sin(A), k * 1.2, cos(A)], -1)
        wr = U * n9 + 1.15 * noise(L(U * n9 * .45), 1., sd) + .30 * sin(k * 2.2 + sd) * k + .55 * noise(P0, 1.5, sd + 7) * k; de = .25 + .95 * np.abs(noise(L(U * n9 * .6, 3.), 1., sd + 8)) * 1.6; f = (np.abs(sin(PI * wr)) ** 1.25 - .5) * clip(de, .55, 1.25) + .22 * (np.abs(sin(PI * (wr * 2.3 + .8 * k))) - .5) * k
        yo = np.abs(noise(np.stack([A * 1.6, k * 5.5 - .9 * np.abs(sin(PI * wr)), 0 * A], -1), 1., sd + 9)); r = .165 + of + (r1 - .165) * k ** .9 + (.014 + .082 * k ** .8) * f + .030 * yo * ss(.05, .3, k) * (1 - .4 * k) + .008 * noise(P0, 6., sd + 1) + .004 * noise(P0, 15., sd + 2) + .020 * k ** 4 * noise(L(U * 9.), 1., sd + 5)
        dA = (.055 * noise(P0, 1.9, sd + 11) + .03 * f) * k; Y = 1.02 + (y1 - 1.02) * k + .030 * noise(L(U * 3.), 1., sd + 6) * k ** 2; P = np.stack([sin(A + dA) * r * 1.08, Y, cos(A + dA) * r - .010 - .05 * k * (cos(A) < 0)], -1)
        ya = .30 * yk * np.abs(noise(L(U * 6.), 1., sd + 2)) * 1.5 + .25 * yk * np.abs(noise(L(U * 60.), 1., sd + 3)) + 2.2 * yk * ss(.48, .92, np.abs(noise(L(U * 11.), 1., sd + 4)) * 1.7)   # 細かなほつれと、所々の深い裂け目
        hd9 = np.minimum(U, 1 - U) * (a1 - a0); mk = (k < 1 - ya) & (hd9 > .05 * np.abs(noise(L(k * 9.), 1., sd + 4)) * k); nunoban(K, P, .007, mk, n, mat, lambda Q: wYu(Q, .97, .92), wear=40, aw=3 if mat == NUNO else 1.)
    suso9(.42, 2.75, .17, .345, 6, 7400, NUNO, 21, .20); suso9(-2.75, -.50, .24, .335, 6, 7000, NUNO, 22, .24); suso9(2.2, 2 * PI - 2.2, .07, .400, 5, 6400, NUNO, 23, .18, .014); suso9(.20, 1.35, .60, .30, 3.5, 2900, HO, 24, .24, .028); suso9(-1.25, -.28, .50, .30, 3, 2600, HO, 25, .24, .026); suso9(-.40, .36, .56, .215, 2.4, 1100, NUNO, 26, .20, -.006)
    a = np.arange(56) / 56 * 2 * PI
    for y0, d9 in ((.985, 0), (1.018, .9), (.952, 1.7)):   # 帯の代わりの舫い綱、三巻き
        C = np.stack([sin(a) * .192, 0 * a + y0 + .010 * sin(a * 2 + d9), cos(a) * .158 + .002], 1)
        for j in range(2): h = a * 23 + j * PI; K.add(tube(C + nz(C * [1, 0, 1]) * (cos(h) * .0085)[:, None] + V(0, 1, 0) * (sin(h) * .0085)[:, None], .0098, 5, closed=True), NAWA, HP, az=60)
    # ================= 背：棺の板の甲羅。六枚を丸く並べ、上は割れて高さが揃わない。鉄の帯二本と、数えた釘
    TH = np.array([-1.02, -.62, -.21, .21, .62, 1.02]); TOP = [1.52, 1.70, 1.86, 2.02, 1.80, 1.56]; BOT = [1.10, .98, .90, .86, .95, 1.06]; HW = .205
    pr = lambda y: np.interp(y, [.8, .95, 1.15, 1.35, 1.52, 1.75, 2.05], [-.030, .004, .046, .066, .050, .006, -.060])
    def ita9(th, e, y):  # 甲羅の面の点と外向き
        r = .262 + pr(y); x, z = sin(th) * r * 1.16, -cos(th) * r - .030; n = nz(np.stack([sin(th) / 1.16, 0 * y + np.interp(y, [1.0, 1.35, 1.9], [-.35, .05, .45]), -cos(th)], -1)); return np.stack([x, y, z], -1) + n * np.asarray(e)[..., None], n
    for i, (th, yt, yb) in enumerate(zip(TH, TOP, BOT)):
        U, k = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(0, 1, 44)); ha = .052 * noise(np.stack([U * 2.2 + i * 7, 0 * U, 0 * U], -1), 1., 41) + .030 * noise(np.stack([U * 6 + i * 3, 0 * U, 0 * U], -1), 1., 42); hb = .035 * noise(np.stack([U * 4 + i * 5, 0 * U, 0 * U], -1), 1., 43); Y = (yb + hb) + (yt + ha * 1.6 - yb - hb) * k
        P0 = np.stack([U * .1 + i, Y * .5, 0 * U], -1); e = .008 * (i % 2) + .0045 * noise(np.stack([U * 9 + i * 3, Y * 1.3, 0 * U], -1), 1., 44) - .010 * ss(.86, 1., np.abs(U)) + .003 * noise(P0, 30., 45) + .012 * (i % 3 - 1) * ss(1.5, 2., Y); wd = HW * (1 - .05 * np.abs(noise(np.stack([0 * Y + i, Y * 3, 0 * Y], -1), 1., 46))) * .97; P, _ = ita9(th + U * wd, e, Y); a9, i9, n9 = bane(P, .026); 
        if (n9 * [sin(th), 0, -cos(th)]).sum() < 0: a9, i9 = bane(P[:, ::-1], .026)[:2]
        K.gen((a9, i9), 1450, KI, CH, wear=70, aw=3)
    for y0, t0, t1 in ((1.16, -1.18, 1.18), (1.47, -1.20, 1.16)):   # 板を締める鉄の帯
        U, k = np.meshgrid(np.linspace(t0, t1, 40), np.linspace(-1, 1, 5)); P, _ = ita9(U, 0 * U + .020 + .004 * (1 - k * k), y0 + k * .021 + .012 * sin(U * 3)); a9, i9, n9 = bane(P, .007); a9, i9 = (a9, i9) if (n9 * P * [1, 0, 1]).sum() > 0 else bane(P[:, ::-1], .007)[:2]; K.add((a9, i9), TETSU, CH)
    ct = 0
    for i, (th, yt, yb) in enumerate(zip(TH, TOP, BOT)):   # 五本ずつの束で数える（四本と、渡しの一本）
        for y in np.arange(yb + .07, yt - .09, .118):
            if min(abs(y - 1.16), abs(y - 1.47)) < .045: y = y + .05
            if rg.random() < .13: continue
            for j in range(5):
                u = (j - 1.5) * .085 if j < 4 else 0.; yy = y + (rg.uniform(-.008, .008) if j < 4 else .042); o, n = ita9(np.array(th + u * .95), np.array(.0), np.array(float(yy))); tl = V(rg.uniform(-.28, .28), rg.uniform(-.10, .40), rg.uniform(-.10, .10)); L = rg.choice([.045, .065, .085, .115, .155], p=[.18, .27, .27, .18, .10]) * (1.25 if yy > 1.45 else 1); kugi(o, n + tl, L, rg.uniform(.0052, .0076), V(rg.uniform(-1, 1), rg.uniform(-1, .2), 0)); ct += 1
    # 左の肩：後から足した板。瓦のように重ねて、外へ張り出す（正面からも、片側だけ尖った影になる）
    Sh = J['armL']; WS = bone(clavL=.55, chest=.25, armL=.20)
    for i, (y0, el, yw, L, wd) in enumerate(((1.475, .10, -.35, .40, .092), (1.520, .34, .10, .47, .098), (1.560, .60, -.12, .50, .090), (1.585, .92, .22, .44, .078), (1.600, 1.22, -.05, .47, .070))):
        D = V(cos(el) * cos(yw), sin(el), sin(yw) * cos(el)); up = nz(V(-sin(el), cos(el), 0)); Sd = nz(np.cross(D, up)); up = np.cross(Sd, D); tw = (.55, .85, .65, .95, .75)[i]; up, Sd = up * cos(tw) + Sd * sin(tw) * np.sign(Sd[2] + 1e-9), Sd * cos(tw) - up * sin(tw) * np.sign(Sd[2] + 1e-9); o = V(.085, y0, -.035); U, k = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(0, 1, 26)); ha = .050 * noise(np.stack([U * 2.4 + i * 9, 0 * U, 0 * U], -1), 1., 51) + .035 * noise(np.stack([U * 7 + i, 0 * U, 0 * U], -1), 1., 52)
        y = k * (L + ha * 1.5); P = o + D * y[..., None] + Sd * (U * wd * (1 + .06 * sin(k * 5 + i)))[..., None] + up * (.030 - .55 * y * y * (.5 - .3 * (i > 2)) + .0045 * noise(np.stack([U * 9 + i * 3, k * 1.3, 0 * U], -1), 1., 53))[..., None]; a9, i9, n9 = bane(P, .024); a9, i9 = (a9, i9) if (n9 @ up).sum() > 0 else bane(P[:, ::-1], .024)[:2]; K.gen((a9, i9), 760, KI, WS, wear=70, aw=3); N9 = nz(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); N9 = N9 * np.sign((N9 @ up).mean())
        for r9 in (9, 14, 19):
            for c9 in (1, 3, 5, 7, 9):
                if rg.random() < .30: continue
                n0 = len(K.L); kugi(P[min(25, r9 + rg.integers(-1, 2)), c9], N9[r9, c9] + V(rg.uniform(-.1, .35), rg.uniform(-.2, .2), rg.uniform(-.25, .25)), rg.choice([.05, .08, .11, .15]), rg.uniform(.0055, .0078), V(rg.uniform(-1, 1), 0, rg.uniform(-1, 1)));  [d.update(W=np.broadcast_to(WS, d['W'].shape).copy()) for d in K.L[n0:]]; ct += 1
    print('釘', ct)
    # 背負い縄：両肩から胸で結び、腰へ
    def mae(x, y, of=0.): h = tr9.ray_cast([float(x), float(y), 1.], [0, 0, -1], 1.4)[0]; return V(x, y, (h[2] if h is not None else .12) + of)
    d = [d for d in K.L if d['mat'][0] in (HO, NUNO)][1:3]; tr9 = BVHTree.FromPolygons(np.concatenate([d[0]['P'], d[1]['P']]).tolist(), np.concatenate([d[0]['I'], d[1]['I'] + len(d[0]['P'])]).tolist())
    for s in (1, -1):
        L = [V(s * .215, 1.30, -.20), V(s * .170, 1.50, -.15), V(s * .140, 1.565, -.03), V(s * .125, 1.525, .07)] + [mae(s * xx, yy, .030) for xx, yy in ((.118, 1.46), (.095, 1.39), (.055, 1.32), (.010, 1.26), (-.040, 1.20), (-.090, 1.13), (-.130, 1.06))]; L = np.array(L); t9 = np.linspace(0, 1, 60); ix = np.linspace(0, 1, len(L)); C = np.stack([np.interp(t9, ix, L[:, i]) for i in range(3)], 1); C[1:-1] = (C[:-2] + C[1:-1] * 2 + C[2:]) / 4; fr = nz(np.cross(np.gradient(C, axis=0), V(.1, .2, 1))); fu = np.cross(nz(np.gradient(C, axis=0)), fr)
        R9 = np.stack([C + fr * w9 + fu * .012 for w9 in np.linspace(-.021, .021, 4)], 1); a9, i9, n9 = bane(R9, .008); a9, i9 = (a9, i9) if (n9 * (R9 - V(0, 1.3, 0))).sum() > 0 else bane(R9[:, ::-1], .008)[:2]; K.add((a9, i9), KAWA, SP, wear=70); [K.add(tama9(C[q] + fu[q] * .016, fu[q] if (fu[q] @ (C[q] - V(0, 1.3, 0))) > 0 else -fu[q], .008, .6, 6), TETSU, SP) for q in range(6, 56, 8)]
    # ================= 名札：腰の左に大きな束、右に小さな束。裾と一緒に揺れる
    def fuda(o, L, r, n, sd):
        g9 = np.random.default_rng(sd)
        for i in range(n):
            e = o + V(g9.uniform(-.055, .055), -L * (.25 + .75 * i / n), g9.uniform(-.05, .05)); w, h, th = g9.uniform(.017, .024), g9.uniform(.052, .078), .0052; Rm = rotv(V(0, 1, 0), g9.uniform(-1, 1) + r) @ rotv(V(0, 0, 1), g9.uniform(-.35, .35)); B = np.array([[x, y, z] for z in (-th, th) for x, y in ((-w, -h), (w, -h), (w, h * .8), (w * .5, h), (-w * .5, h), (-w, h * .8))]) @ Rm.T + e
            I = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 5, 4], [6, 7, 8], [6, 8, 9], [6, 9, 10], [6, 10, 11]] + [x for j in range(6) for x in ([j, (j + 1) % 6, (j + 1) % 6 + 6], [j, (j + 1) % 6 + 6, j + 6])]; i9 = np.array(I); q9 = B[i9].reshape(-1, 3); K.add((q9, np.arange(len(q9)).reshape(-1, 3)), KI, lambda R: wYu(R, .97, .7), wear=90); K.add(tube([e + Rm @ V(0, h * .9, 0), (e + o) / 2 + V(0, h * .4, 0), o], .0030, 3), NAWA, lambda R: wYu(R, .97, .7))
    fuda(V(.215, .965, .075), .36, 1.1, 17, 5); fuda(V(-.205, .965, .050), .22, -1.1, 8, 6)
    return K
if __name__ == '__main__':
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; K.yosan(86000); mokume(K, KI); d = K.out('tk_yaso', dict(yu=1, hide=[]), rays=30, far=.28); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.02,0),.4,.02,4.6),((0,1.02,0),1.7,.03,4.6),((0,1.02,0),3.6,.1,4.6),((0,1.60,.05),.35,.02,1.5)]')), W=480, HH=760)
