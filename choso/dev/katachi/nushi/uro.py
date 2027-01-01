# 海呑みのウルゴーン（docs/98 §10）：裂け目の底で海を呑み干した大男。顎は外れて胸まで垂れ、鯨の喉のような襞のある袋が、喉から腹まで膨れている。背には、呑みきれなかった船の荷
#  python3 uro.py [-m 画の頭] / -w（衝角の丸太）
from nu import *
from geo import smooth, hemmed, cut_iso
KIN, KURO, HADA, KAWA, IWA, FUJI, KONBU, KI, HONE, TETSU, NAWA, HO = 52, 53, 54, 59, 40, 34, 42, 64, 14, 55, 3, 60; MIZU = 18
HD, CH, HP, SP = bone(head=1), bone(chest=1), bone(hips=1), bone(chest=.5, spine=.5)
ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; rg = np.random.default_rng(31); J = base.rig()
def futoru(b):  # 腕と脚を太く。手と足は大きく
    v, G = b['v'].copy(), b['G']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1)
    for n in 'LR':
        for x, a, c, f in (('arm', 'arm', 'fore', 1.75), ('fore', 'fore', 'hand', 1.85), ('thigh', 'thigh', 'shin', 1.35), ('shin', 'shin', 'foot', 1.55)):
            A, C = J[a + n], J[c + n]; ax = nz(C - A); m = g(x + n); p = v - A; r = p - np.outer(p @ ax, ax); v += r * (m * (f - 1))[:, None]
        h = J['hand' + n]; m = g('hand' + n); v += (v - h) * (m * .70)[:, None]; f = J['foot' + n]; m = g('foot' + n, 'toe' + n); v += (v - f * [1, 0, 1]) * (m * .75)[:, None] * [1, .8, 1]
    t = g('clavL', 'clavR'); v += v * [1, 0, 1] * (t * .25)[:, None]; return v
def make():
    from scipy.spatial import cKDTree
    K = Kata(); b = tatsu(lv=2, grip=(.036, .034)); q, G, T = b['q'], b['G'], b['T']; v = futoru(b); g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1); M, t = T['head']; hd = g('head', 'neck'); kd9 = cKDTree(v[::3]); G3 = G[::3]
    def wB(P):  # 体の重みを、近い所からなめらかに写す。顎は胸へ
        d, i = kd9.query(np.asarray(P), 24); w = 1 / (d + .02) ** 2; W = (G3[i] * w[..., None]).sum(1) / w.sum(1)[:, None]; k = ['armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR']; ix = [BN.index(x) for x in k]; c = P[:, 1]; core = ss(.30, .20, np.abs(P[:, 0]))[:, None]; m = W[:, ix].sum(1, keepdims=True) * core; W[:, ix] *= 1 - core;  W[:, BN.index('chest')] += m[:, 0] * ss(1.15, 1.3, c); W[:, BN.index('spine')] += m[:, 0] * ss(1.3, 1.15, c) * ss(1., 1.1, c); W[:, 0] += m[:, 0] * ss(1.1, 1., c); 
        for n in 'LR':  # 腋の下の胴は、腕に引かれない
            ia = [BN.index(x + n) for x in ('fore', 'hand')]; m = W[:, ia].sum(1); W[:, ia] = 0; ia = BN.index('arm' + n); f9 = ss(.17, .27, np.abs(P[:, 0])) * ss(1.24, 1.38, P[:, 1]); m = m + W[:, ia] * (1 - f9); W[:, ia] *= f9; W[:, BN.index('chest')] += m
        W = W / W.sum(1, keepdims=True); return np.concatenate([W, np.zeros((len(W), NB - W.shape[1]))], 1)
    # ================= 胴：背は瘤、前は喉の袋。式で一つの塊にする
    def hara(P):  # 喉から腹への袋の表（襞の前）
        d = ell(P, V(0, 1.065, .185), V(.365, .315, .365)); d = smin(d, ell(P, V(0, 1.335, .165), V(.215, .215, .205)), .13); return d
    def do_(P):
        x, y, z = P.T; h = hara(P); a = np.arctan2(x, z + .10); a = np.arctan2(x, z + .10 + .10 * ss(1.2, 1.5, y)); f = ridge(a * 33 / PI + .10 * noise(P * [1, .4, 1], 7., 3), .42); up = ss(.80, .92, y) * ss(1.58, 1.50, y) * ss(.0, .08, z); h = h - .0150 * (f - .62) * up - .010 * ridge(y * 5.2 + .6 * np.abs(x) * 4 + .8 * noise(P, 4., 15), .8) * up
        s = smin(ell(P, V(0, 1.36, -.09), V(.300, .245, .225)), ell(P, V(0, 1.50, -.155), V(.215, .165, .170)), .10)
        for n, e in (('L', 1), ('R', -1)): s = smin(s, seg(P, V(e * .13, 1.49, -.05), J['arm' + n] + V(e * .035, .0, 0))[0] - .125, .08)
        s = smin(s, ell(P, V(0, 1.02, -.02), V(.225, .165, .190)), .08); d = smin(h, s, .055); sj = ridge(y * 9 + .5 * noise(P, 4., 5), .7) * ss(.02, -.12, z); return d - .007 * sj + .008 * noise(P, 11., 6) + .0030 * noise(P, 34., 7)
    K.add(sdf(do_, (-.42, .70, -.42), (.42, 1.72, .60), .0070, 30000), KAWA, wB)
    # 腕・脚：太い縄のような筋。皮は鯨
    n9 = vnorm(v, tri(q)); vv = v + n9 * (.006 * noise(v, 14., 9) + .010 * ridge(v[:, 1] * 10 + noise(v, 5., 8), .7) * g('foreL', 'foreR', 'shinL', 'shinR'))[:, None]
    for n in 'LR':
        qq, x, W = kiru(q, g('arm' + n, 'fore' + n, 'hand' + n) > .35, vv, G); K.gen((x, tri(qq)), 9000, KAWA, W); qq, x, W = kiru(q, (g('thigh' + n, 'shin' + n, 'foot' + n, 'toe' + n) > .35) & (v[:, 1] < .92), vv, G); K.gen((x, tri(qq)), 5000, KAWA, W)
    # ================= 頭：前へ突き出した小さな顔。目は白く、上の顎から髭板が簾のように垂れ、下の顎は外れて袋の縁になっている
    p = face.sculpt(b['v0'], q, dict(gaunt=1., age=1., brow=1.6, droop=1., bag=1., nose=1.2, open=.010, scale=dict(jaw=.10, cheek=.10, brow=.06))); C0 = V(0, 1.545, .03); Hs = 1.36; Tf = lambda P: ((P - C0) * Hs) @ rotv(V(1, 0, 0), .16).T + V(0, 1.715, .125); hv = Tf(p); hn = vnorm(hv, tri(q)); hv = hv + hn * (-.0050 * ss(.050, .0, np.abs(noise(hv, 17., 71))) * ss(.1, .5, noise(hv, 5., 72) + .45) - .0020 * ss(.06, .0, np.abs(noise(hv, 38., 73))) + .0016 * noise(hv, 70., 74))[:, None]; b0 = np.load(base.C + 'body0.npz')['v']; c0 = (b0[:, 0].min() + b0[:, 0].max()) / 2; ME9 = sorted([Tf(np.load(base.C + nm + '.npz')['v'].astype(float).mean(0) - [c0, 0, 0] + V(0, 0, .010)) for nm in ('eyeL', 'eyeR')], key=lambda q: -q[0]); print('目', np.round(ME9, 3).tolist())
    for o9, e in zip(ME9, (1, -1)):   # 目の穴：眼窩ごと抜け落ちて、頬まで裂けた暗い窪み
        l9 = (hv - o9) * V(1 / .037, 1 / .046, 1 / .060); l9[:, 1] = np.where(l9[:, 1] < 0, l9[:, 1] * .78, l9[:, 1]); d9 = np.linalg.norm(l9, axis=1); hv = hv + V(-e * .006, .004, -.085) * ss(1.05, .35, d9)[:, None] + nz(hv - o9) * V(1, 1, .2) * (.007 * np.exp(-((d9 - 1.12) / .16) ** 2))[:, None]
    kao_ = (b['G'][:, BN.index('head')] > .5) & (p[:, 1] > 1.508 + .10 * np.maximum(0, .03 - p[:, 2])) & (p[:, 1] > 1.44); qq, x = kiru(q, kao_, hv); K.gen((x, tri(qq)), 9500, HADA, HD, wear=60, aw=0)
    for o9 in ME9: K.add(sdf(lambda P, o9=o9: ell(P, o9 + V(0, -.004, -.060), V(.034, .042, .030)), o9 - .12, o9 + .06, .0075, 260), KURO, HD, wear=0)   # 穴の奥の闇
    my = Tf(V(0, 1.506, .09)); K.add(sdf(lambda P: ell(P, V(0, 1.665, .03), V(.105, .14, .125)), (-.12, 1.5, -.14), (.12, 1.83, .17), .014, 500), KAWA, bone(neck=.6, chest=.4))   # 首の中
    # 口の中：暗い喉
    for (y, r1, r2, zc) in ((1.545, .150, .160, .170),):
        a = np.arange(40) / 40 * 2 * PI; R = [np.stack([sin(a) * r1 * s, 0 * a + y - d, zc + cos(a) * r2 * s], 1) for s, d in ((1.0, 0), (.9, .015), (.70, .05), (.35, .09), (.02, .10))]; K.add(grid(np.stack(R), wrap=True, flip=True), KURO, CH, ao=.5)
    # 下の顎：鯨の顎の骨。耳の下から前へ大きく張り、先で合わさる
    for s in (1, -1):
        t9 = np.linspace(0, 1, 26); L = np.stack([s * (.120 * (1 - t9 ** 2.2) + .075 * sin(PI * t9)), 1.668 - .215 * t9 ** .8, .020 + .420 * t9 ** .9], 1); L[-1, 0] = 0; r = .022 + .012 * sin(PI * t9) + .010 * t9 ** 6; r[-1] = .006; K.add(tube(L, r, 9), HONE, bone(chest=.75, neck=.25), wear=None, ao=.6)
        for i in range(3, 24, 2): o = L[i]; h9 = rg.uniform(.050, .115) * (.75 + .5 * (i > 14)); K.add(tube([o + V(0, .012, 0), o + V(-s * .006, .012 + h9 * .6, .004), o + V(-s * .016, .015 + h9, .010)], [.0135, .0095, .0008], 6), HONE, bone(chest=.75, neck=.25))   # 歯
        # 唇の皮：骨と袋をつなぐ
        U, k = np.meshgrid(t9, np.linspace(0, 1, 7)); P = np.stack([np.interp(U, t9, L[:, 0]) * (1 + .06 * sin(PI * k)), np.interp(U, t9, L[:, 1]) - .13 * k, np.interp(U, t9, L[:, 2]) - .070 * k * U + .02 * sin(PI * k)], -1); a, i, m9 = bane(P, .010); a, i = (a, i) if (m9 * (P - V(0, 1.6, .15)) * [1, 0, 1]).sum() > 0 else bane(P[:, ::-1], .010)[:2]; K.gen((a, i), 700, KAWA, bone(chest=.85, neck=.15))
    # 水：呑んだ海が、目の穴の縁から細い筋になって滲み出し、頬の面を伝い、顎の口の上で千切れて滴る。太さの揃った二本の流れは、歯磨き粉か靴下に見えた（伏せた審査の二人）。U.y は流れに沿った長さ（js/yoroi.js の質 18・aw 5 が時刻で流し、下ほど千切る）
    Tk = BVHTree.FromPolygons(x.tolist(), tri(qq).tolist()); rw = np.random.default_rng(19)
    def hyo(x9, y9): h = Tk.ray_cast([float(x9), float(y9), .75], [0, 0, -1], 1.)[0]; return h[2] if h is not None else None
    for o9, e in zip(ME9, (1, -1)):
        for j in range(13):
            u9 = (j / 12 - .5) * 2; x0 = o9[0] + u9 * .034 + rw.normal(0, .0015); y0 = o9[1] - .030 * np.sqrt(max(0, 1 - u9 ** 2)) - .002; C = [V(x0, y0 + .012, o9[2] - .040), V(x0, y0 + .004, o9[2] - .018)]; xx, zz = x0, None; yy = y0; dr = rw.normal(0, .10) + .12 * u9 * e * 0
            while yy > my[1] - .012:
                z9 = hyo(xx, yy)
                if z9 is None or (zz is not None and z9 < zz - .030): break
                zz = z9; C.append(V(xx, yy, z9 + .0022)); yy -= .0085; xx += .0085 * (dr + .35 * noise(np.array([[xx * 8, yy * 8, j]]), 2., 5)[0])
            L9 = rw.uniform(.03, .17) * (1.2 - .5 * abs(u9)); n9_ = max(3, int(L9 / .011)); C += [C[-1] + V(0, -L9 * (k_ + 1) / n9_, .004 * (k_ + 1) / n9_) for k_ in range(n9_)]; C = np.array(C)
            if len(C) < 7: continue
            C[1:-1] = (C[:-2] + C[1:-1] * 2 + C[2:]) / 4; t9 = np.linspace(0, 1, len(C)); R9 = rw.uniform(.0022, .0052) * (1 + .45 * sin(t9 * rw.uniform(14, 26) + j)) * np.interp(t9, [0, .1, .6, .93, 1], [.6, 1.2, 1., .9, .1]); ln = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
            K.add(tube(C, R9, 6, flat=1.5), MIZU, HD, wear=0, aw=5, ao=1., mamoru=1, kage=0, U=np.stack([np.tile(np.arange(6) / 6 + j * .37, len(C)), np.repeat(ln, 6)], 1))
    # 髭板：上の唇の線に沿って、薄い板が並ぶ
    for i in range(58):
        a = (i / 57 - .5) * 3.3 + rg.normal(0, .02); o = V(sin(a) * .080, my[1] + .010 + .012 * abs(a), .060 + cos(a) * (.112 - .008 * (i % 2))); L9 = (.085 + .085 * cos(a * .8)) * rg.uniform(.55, 1.30); d = nz(V(sin(a) * .28 + rg.normal(0, .07), -1, cos(a) * .22 + .05 + rg.normal(0, .06))); sd = nz(V(cos(a), 0, -sin(a))); ot = nz(np.cross(sd, d)); u = np.array([0, .35, .75, 1.]); w9 = np.array([.020, .015, .008, .0006]); S = np.stack([np.stack([o + d * L9 * x + ot * y, o + d * L9 * x + sd * .0022, o + d * L9 * x - ot * y, o + d * L9 * x - sd * .0022]) for x, y in zip(u, w9)]); K.add(grid(S, wrap=True), HONE if i % 5 else KONBU, HD, wear=30, ao=.75)
    for i in range(22):   # 頬の皮：上と下の顎のあいだで、千切れかけて伸びる
        s = [-1, 1][i % 2]; j = i // 2; a = .95 + .10 * j; A0 = V(s * sin(a) * .092, my[1] + .018 + .004 * j, .050 + cos(a) * .118); u = .36 - .030 * j; B0 = V(s * (.120 * (1 - u ** 2.2) + .075 * sin(PI * u)), 1.668 - .215 * u ** .8, .020 + .420 * u ** .9); t9 = np.linspace(0, 1, 8); c = A0 + (B0 - A0) * t9[:, None] + V(s * .012, 0, 0) * sin(PI * t9)[:, None]; K.add(tube(c, .0045 + .0125 * np.abs(2 * t9 - 1) ** 1.6 + .004 * rg.random(), 6, flat=.6), KAWA, bone(head=.5, chest=.4, neck=.1))
    # ================= 富士壺と岩：頭の上から背、肩、腕へ群れる
    tr = BVHTree.FromPolygons(np.concatenate([d['P'] for d in K.L[:9]]).tolist(), np.concatenate([d['I'] + o for d, o in zip(K.L[:9], np.r_[0, np.cumsum([len(d['P']) for d in K.L[:9]])[:-1]])]).tolist())
    def fuji(o, n, r, W): x = nz(np.cross(n, V(.3, 1, .2))); y = np.cross(n, x); a = np.arange(12) / 12 * 2 * PI + rg.random() * 6; h = rg.uniform(.7, 1.5); w = 1 + .10 * np.where(np.arange(12) % 2, 1, -1) + .10 * rg.normal(0, 1, 12); R = [np.asarray(o) + (x * cos(a)[:, None] + y * sin(a)[:, None]) * (r * qq * w)[:, None] + n * r * z * h for qq, z in ((1.25, -.25), (1.02, .30), (.74, .85), (.52, 1.05), (.38, .95), (.30, .30))]; K.add(grid(np.stack(R), wrap=True, flip=True), FUJI, W); K.add(tama9(np.asarray(o) + n * r * .25 * h, n, r * .36, .4, 6), KURO, W, wear=0)
    def mure(c, sp, m, rr, W):
        for _ in range(m):
            d0 = nz(rg.normal(0, 1, 3)); o9 = np.asarray(c) + rg.normal(0, sp, 3); h = tr.find_nearest(o9.tolist())
            if h[0] is None: continue
            o, n = V(*h[0]), V(*h[1]); fuji(o, n, rg.uniform(*rr), W(o[None])[0] if callable(W) else W)
    mure((0, 1.60, -.28), .10, 26, (.014, .034), CH); mure((.27, 1.52, -.02), .055, 16, (.012, .028), wB); mure((-.30, 1.46, .02), .055, 14, (.012, .026), wB); mure((.40, 1.18, .02), .05, 12, (.010, .022), wB); mure((-.22, 1.12, .28), .05, 9, (.010, .020), wB); mure((.16, .98, .33), .05, 8, (.010, .020), wB); mure((-.14, .50, .06), .05, 7, (.010, .018), wB)
    T2 = BVHTree.FromPolygons(x.tolist(), tri(qq).tolist()); C9 = Tf(V(0, 1.62, .02))
    for i in range(46):   # 頭の貝の群れ：右の側頭から後ろへ片寄せる（天辺に固まると、髷に見えた。目のまわりには付けない）
        a = rg.normal(-1.75, .55); h9 = rg.uniform(.10, 1.05); d = V(sin(a) * cos(h9), sin(h9), cos(a) * cos(h9)); h = T2.ray_cast((C9 + d * .4).tolist(), (-d).tolist(), .5); h[0] is not None and fuji(V(*h[0]), nz(V(*h[1]) * (1 if V(*h[1]) @ d > 0 else -1) + d), rg.uniform(.012, .030) * (1.25 if h9 > .9 else 1), HD)
    # ================= 背の荷：船の腹の切れ端、樽、鐘、櫃、錨の腕。鎖と網で縛りつけてある
    BK = bone(chest=1); Cn = V(0, 1.60, -.42)
    def hako(c, r, R, m, n, h, sd, e=.006, kane=1):
        R = np.asarray(R); f = lambda P: (lambda l: boxd(l, V(0, 0, 0), V(*r), e) + .006 * (np.abs(((l[:, 1] / (r[1] * .5)) % 1) - .5) > .46) + .003 * noise(l * [.3, 1, 1], 34., sd))((P - c) @ R); e9 = np.linalg.norm(r) + .02; K.add(sdf(f, c - e9, c + e9, h, n), m, BK)
        if kane:
            for x in (-.72, .72): q9 = np.array([[x * r[0], y * r[1] * 1.05, z * r[2] * 1.05] for y, z in ((1, 1), (1, -1), (-1, -1), (-1, 1))]); K.add(tube(q9 @ R.T + c, .011, 5, closed=True, up=(1, .1, .1)), TETSU, BK)
    hako(V(.13, 1.545, -.40), (.155, .100, .115), rotv(V(0, 0, 1), -.22) @ rotv(V(0, 1, 0), .2), KI, 1100, .009, 61)
    def taru(c, ax, L, r, sd):
        ax = nz(ax); f = lambda P: (lambda l, y: np.maximum(np.linalg.norm(l - np.outer(y, ax), axis=1) * (1 + .010 * (np.abs(((np.arctan2((l @ nz(np.cross(ax, V(.1, .2, 1)))), l @ np.cross(ax, nz(np.cross(ax, V(.1, .2, 1))))) * 14 / (2 * PI)) % 1) - .5) > .45)) - r * (1 - .28 * (y / L) ** 2), np.abs(y) - L + .012 * (np.linalg.norm(l - np.outer(y, ax), axis=1) < r * .68)))(P - c, (P - c) @ ax) + .0025 * noise(P, 40., sd); e9 = max(L, r) + .06; K.add(sdf(f, c - e9, c + e9, .0095, 1500), KI, BK)
        X = nz(np.cross(ax, V(.1, .2, 1))); Y = np.cross(ax, X); a = np.arange(20) / 20 * 2 * PI
        for y in (-.8, -.35, .35, .8): K.add(tube(c + ax * y * L + (X * cos(a)[:, None] + Y * sin(a)[:, None]) * (r * (1 - .28 * y * y) + .004), .0095, 5, closed=True), TETSU, BK)
    taru(V(-.175, 1.560, -.385), V(.55, .75, -.1), .175, .130, 62); taru(V(.03, 1.800, -.330), V(1, .12, .15), .165, .115, 63); taru(V(-.02, 1.330, -.420), V(1, -.10, .0), .185, .120, 64)
    # 船の腹：肋材と外板。左の肩の上へ帆のように突き出す
    for i in range(5):
        x0 = .16 + .062 * i; t9 = np.linspace(0, 1, 14); L = np.stack([x0 + .24 * t9 ** 1.5 + .02 * i * t9, 1.40 + .72 * t9 - .10 * i * t9, -.36 - .13 * sin(PI * t9 * .8) + .10 * t9 ** 2], 1); L = L[:rg.integers(10, 15)]; K.add(tube(L, np.linspace(.026, .017, len(L)), 6), KI, BK)
    for j in range(6):
        y0 = .16 + .13 * j; t9 = np.linspace(-.05, 1.08 - .11 * j * rg.uniform(.6, 1.3), 12); x9 = lambda u, w: V(.16 + .25 * u + .24 * w ** 1.5 + .08 * u * w, 1.40 + .72 * w - .40 * u * w, -.375 - .13 * sin(PI * w * .8) + .10 * w ** 2 - .012); U, k = np.meshgrid(t9, np.linspace(0, 1, 4)); P = np.stack([[x9(u, y0 + .115 * w) + V(0, 0, -.006 * sin(9 * u + j)) for u in t9] for w in np.linspace(0, 1, 4)]); a, i, m9 = bane(P, .017); K.add((a, i), KI, BK, kage=1)
    # 鐘：右の腰の後ろへ下がる
    c = V(-.30, 1.245, -.300); a = np.arange(28) / 28 * 2 * PI; R = [np.stack([c[0] + sin(a) * r, 0 * a + c[1] + y, c[2] + cos(a) * r], 1) for y, r in ((.115, .010), (.112, .045), (.085, .068), (.02, .080), (-.05, .092), (-.095, .118), (-.112, .126), (-.110, .112), (-.06, .078), (.03, .066))]; K.add(grid(np.stack(R), wrap=True, flip=True), KIN, BK); [K.add(tube(np.stack([c[0] + sin(a) * r, 0 * a + c[1] + y, c[2] + cos(a) * r], 1), .0055, 5, closed=True), KIN, BK) for y, r in ((.06, .078), (-.075, .108))]; K.add(tube([c + V(0, .10, 0), c + V(0, .16, .02), c + V(.02, .22, .05)], .014, 6), TETSU, BK)
    # 錨の腕：右の肩越しに爪が見える
    a9 = np.linspace(-1.25, 1.25, 26); o = V(-.265, 1.760, -.345); L = np.stack([o[0] - .245 * sin(a9), o[1] + .245 * cos(a9) - .10, o[2] + .02 * a9], 1); K.add(tube(L, .034 - .010 * np.abs(a9) / 1.25, 8), TETSU, BK); K.add(tube([o + V(.0, .13, 0), o + V(.06, -.20, -.01), o + V(.13, -.52, -.02)], [.036, .031, .028], 8), TETSU, BK)
    for s in (0, -1): d = nz(L[s] - L[4 if s == 0 else -5]); w9 = nz(np.cross(d, V(0, 0, 1))) * (1 if s else -1); c = L[s]; P = np.stack([np.stack([c - d * .06 + w9 * x * .062 * k + V(0, 0, z) + d * .125 * (1 - k) for x, z in ((-1, 0), (0, .013), (1, 0), (0, -.013))]) for k in (1., .55, .04)]); K.add(grid(P, wrap=True), TETSU, BK)
    # 鎖：荷を回して、胸の袋に食い込む
    a = np.linspace(0, 2 * PI, 60)[:-1]
    for y0, tl, r9 in ((1.52, .16, .0125), (1.30, -.13, .0115)):
        L = []
        for x in a:
            d = V(sin(x), 0, cos(x)); o9 = V(0, y0 + tl * sin(x) * .8, -.10); h = tr.ray_cast((o9 + d * .8).tolist(), (-d).tolist(), .8); rr = np.linalg.norm(V(*h[0]) - o9) if h[0] is not None else .3; rr = max(rr, .46 * ss(-.2, -.8, cos(x))); L.append(o9 + d * (rr + .010))
        K.add(kusari(np.array(L + L[:1]), r9, .072), TETSU, lambda P: wB(P) * ss(-.26, -.14, P[:, 2:3]) + BK * (1 - ss(-.26, -.14, P[:, 2:3])))
    # 昆布：荷と肩から垂れる
    for i in range(18):
        bk = i < 13; o = V(rg.uniform(-.34, .42), rg.uniform(1.35, 1.95), rg.uniform(-.56, -.34)) if bk else V([-1, 1][i % 2] * rg.uniform(.16, .30), rg.uniform(1.48, 1.60), rg.uniform(-.08, .14)); L9 = rg.uniform(.25, .75) if bk else rg.uniform(.14, .34); s = np.linspace(0, 1, 12); w9 = rg.uniform(.014, .030); ph = rg.uniform(0, 6); d = V(sin(ph) * .06, -1, -.10 if bk else .10); cn = o + d * (s * L9)[:, None] + np.stack([.020 * sin(s * 9 + ph), 0 * s, .024 * cos(s * 8 + ph)], 1); sd = nz(V(1, 0, .4 * sin(ph))); w = w9 * (np.minimum(1, s * 5 + .3)) * (1 - s ** 4 * .9) * (1 + .3 * sin(s * 24 + ph)); P = np.stack([cn - sd * w[:, None], cn + V(0, 0, .004), cn + sd * w[:, None]], 1); a_, i_, _ = bane(P, .003); K.add((a_, i_), KONBU, (lambda R, o=o, L9=L9: (lambda k: CH * (1 - k) + bone(yu18=1) * k)(clip((o[1] - R[:, 1:2]) / L9, 0, 1) * .8)) if bk else CH, U=np.stack([np.tile([0, .5, 1], 24)[:len(a_)] * w9 * 2, np.repeat(np.r_[s, s], 3)[:len(a_)]], 1), kage=0, az=128)
    # ================= 腰：濡れた帆布の腰巻と、太い綱の帯
    a = np.arange(64) / 64 * 2 * PI
    for y, r9 in ((.905, .0), (.868, .006)):
        C1 = np.stack([sin(a) * (.262 + r9), 0 * a + y + .012 * sin(a * 2), cos(a) * (.270 + r9) + .050], 1); fr = nz(C1 * [1, 0, 1]); hh = a * 26
        for j in range(3): h = hh + j * 2.094; K.add(tube(C1 + fr * (cos(h) * .013)[:, None] + V(0, 1, 0) * (sin(h) * .013)[:, None], .013, 5, closed=True), NAWA, HP, az=90)
    U, k = np.meshgrid(np.linspace(0, 1, 240), np.linspace(0, 1, 90)); A = 2 * PI * U; P0 = np.stack([sin(A), k * 1.2, cos(A)], -1); f9 = ridge(A * 13 / (2 * PI) + .7 * noise(P0, 1.7, 71) * (1 + k), .55) - .45; r = .245 + .11 * k ** .8 + (.012 + .050 * k ** .9) * f9 + .008 * noise(P0, 7., 72); Ln = .56 + .10 * noise(P0 * [1, 0, 1], 1.7, 73) + .06 * np.abs(sin(A * 2.5)); P = np.stack([sin(A) * r * 1.04, .905 - Ln * k, cos(A) * r * 1.02 + .040], -1); P += .003 * noise(P, 18., 74)[..., None]; lim = .90 + .12 * noise(P0 * [1, 0, 1], 4., 75) + .07 * noise(P0 * [1, 0, 1], 13., 76); an = noise(P0, 3., 77) + .4 * noise(P0, 8., 78); mk = (k <= lim) & ~((an > .62) & (k > .3)); a_, i_, n9 = bane(P, .010); f = (n9 * P * [1, 0, 1]).sum() > 0; a_, i_ = (a_, i_) if f else bane(P[:, ::-1], .010)[:2]; mk = np.tile((mk if f else mk[:, ::-1]).ravel(), 2); i_ = i_[mk[i_].all(1)]; u9, iv = np.unique(i_, return_inverse=True); K.gen((a_[u9], iv.reshape(-1, 3)), 13000, HO, lambda R: wYu(R, .90), wear=60)
    # 手首と足首の、千切れた鎖
    for n, s in (('L', 1), ('R', -1)):
        for A0, A1, tt, rr, W in ((J['fore' + n], J['hand' + n], .80, .078, bone(**{'fore' + n: 1})), (J['shin' + n], J['foot' + n], .82, .088, bone(**{'shin' + n: 1}))):
            ax = nz(A1 - A0); c = A0 + (A1 - A0) * tt; X = nz(np.cross(ax, V(.1, 0, 1))); Y = np.cross(ax, X); h = np.arange(26) / 26 * 2 * PI; [K.add(tube(c + ax * z + (X * cos(h)[:, None] + Y * sin(h)[:, None]) * rr, r9, 6, closed=True), TETSU, W) for z, r9 in ((-.022, .011), (0, .016), (.022, .011))]; o = c + X * rr * s; K.add(kusari(np.stack([o + X * s * .012 * min(1, j) + V(0, -.026, 0) * j for j in range(7)]), .0085, .046), TETSU, W)
    return K
def shoukaku():  # 衝角の丸太：船の舳先ごと折り取った。青銅の嘴、鉄の輪、富士壺（丈と太さは前の丸太に合わせる）
    K = Kata(); B = bone(hips=1); MOKU, TE, SE, NA, SIO = 3, 1, 1, 5, 7; r0 = lambda y: np.interp(y, [-.38, -.05, .11, .28, .6, .76, 1.25], [.056, .056, .062, .085, .125, .145, .150])
    K.add(sdf(lambda p: np.maximum(np.maximum(np.abs(p[:, 0]) * .72 + np.abs(p[:, 2]) * .72, np.hypot(p[:, 0], p[:, 2])) - r0(p[:, 1]) - .006 * noise(p * [1, .12, 1], 34., 3) - .004 * noise(p, 9., 4), np.maximum(-.37 - p[:, 1] - .02 * noise(p, 30., 5), p[:, 1] - 1.22)), (-.19, -.42, -.19), (.19, 1.24, .19), .0115, 3600), MOKU, B)
    def hasi(p): x, y, z = p.T; k = clip((y - .96) / .46, 0, 1); w = .165 * (1 - k ** 2.2) + .004; d = np.maximum(np.abs(z) - (.150 * (1 - k) ** .8 + .010 * (1 - k)), np.abs(x - .055 * k) - w * 1.12); fin = np.maximum(np.maximum(np.abs(np.abs(x - .04) - 0) - .235 * (1 - k * .9), np.abs(np.abs(z) - .055) - .012 * (1 - k * .5)), np.maximum(1.02 - y, y - 1.36)); d = np.maximum(d, np.maximum(.96 - y, y - 1.418)); return np.minimum(d, fin) * .75 - .006 * (np.abs(y - 1.0) < .018) + .002 * noise(p, 40., 6)
    K.add(sdf(hasi, (-.28, .93, -.18), (.30, 1.44, .18), .0095, 3600), SE, B)
    for y in (.30, .52, .74, .90): K.add(sdf(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - r0(y) - .010) - .012, np.abs(p[:, 1] - y) - .026) + .002 * noise(p, 50., 7), (-.2, y - .04, -.2), (.2, y + .04, .2), .0095, 520), TE, B); [K.add(tama9([sin(a) * (r0(y) + .022), y, cos(a) * (r0(y) + .022)], [sin(a), 0, cos(a)], .014, .7, 6), TE, B) for a in np.arange(7) / 7 * 2 * PI]
    t = np.linspace(-.24, .20, 70); K.add(tube(np.stack([cos(t * 140) * .064, t, sin(t * 140) * .064], 1), .0105, 5, up=(0, 1, 0)), NA, B)
    for i in range(34): a = rg.uniform(0, 6.28); y = rg.choice([.42, .63, .82]) + rg.normal(0, .05); n = V(sin(a), 0, cos(a)); o = n * r0(y) * .97 + V(0, y, 0); r = rg.uniform(.012, .026); x = V(cos(a), 0, -sin(a)); h = np.arange(8) / 8 * 2 * PI; K.add(grid(np.stack([o + (x * cos(h)[:, None] + V(0, 1, 0) * sin(h)[:, None]) * r * q9 + n * r * z for q9, z in ((1.2, -.2), (1., .3), (.7, .9), (.48, 1.), (.32, .4))]), wrap=True, flip=True), SIO, B)
    K.yosan(8000, 150); K.buki('shoukaku', rays=30, far=.14)
if __name__ == '__main__':
    if '-w' in sys.argv: shoukaku(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; [d.update(wear=60) for d in K.L if d['wear'] is None and d['mat'][0] == TETSU]; [d.update(aw=np.full(len(d['P']), 3.)) for d in K.L if d['mat'][0] == KI]; K.yosan(92000); d = K.out('tk_uro', dict(yu=1, hide=[]), rays=30, far=.28); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.05,0),.4,.02,4.2),((0,1.05,0),3.6,.1,4.2),((0,1.60,.1),.35,.02,1.9)]')), W=560, HH=760)
