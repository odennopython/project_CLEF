# 夜灼きのハルヴァン（docs/98 §14）：倒れた灯台の番人。頭は灯の部屋、体は塔。衣の裾まで積んだ石の段に、灯の漏れる窓と、下から胸まで巻き上がる石の階段。腕は、灯に焼かれ続けて炭になった
#  python3 halv.py [-m 画の頭] / -w（帆柱）　（骨は boss_salt。腕が長い）
from nu import *
from geo import smooth, hemmed, cut_iso
ISHI, KIN, KURO, TETSU, SHIO, HIK, SAKA, NUNO, NAWA, HO = 51, 52, 53, 55, 38, 18, 65, 57, 3, 60
HD, CH, HP, SP = bone(head=1), bone(chest=1), bone(hips=1), bone(chest=.5, spine=.5); ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; rg = np.random.default_rng(61)
JS = {k: V(*x) for k, x in dict(hips=(0, 1, 0), spine=(0, 1.14, -.004), chest=(0, 1.32, -.01), neck=(0, 1.535, -.012), head=(0, 1.628, .012)).items()}
for k, x in dict(clav=(.056, 1.492, .004), arm=(.245, 1.468, -.012), fore=(.462, 1.19, -.018), hand=(.655, .925, .006), thigh=(.112, .952, .004), shin=(.132, .512, .012), foot=(.142, .09, -.016), toe=(.154, .026, .112)).items():
    for n, s in (('L', 1), ('R', -1)): JS[k + n] = V(s * x[0], x[1], x[2])
def make():
    K = Kata(); b = tatsu(lv=2, grip=(.036, .032)); q, G, J = b['q'], b['G'], JS; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1); v = utsusu(b, JS, dict(arm=1.25, fore=1.45, hand=1.55, foot=1.4, toe=1.4, shin=1.2, clav=1.1)); n9 = vnorm(v, tri(q)); a48 = np.arange(48) / 48 * 2 * PI
    for n in 'LR':  # 炭の腕と足
        cr = np.abs(noise(v, 11., 22)); vv = v + n9 * (.004 * noise(v, 16., 23) - .006 * ss(.03, 0, cr))[:, None]; ud = ((v - J['fore' + n]) @ nz(J['hand' + n] - J['fore' + n])); qq, x, W = kiru(q, (g('fore' + n, 'hand' + n) > .5) & (ud > .04), vv, G); K.gen((x, tri(qq)), 7500, SAKA, W, aw=2); qq, x, W = kiru(q, (g('shin' + n, 'foot' + n, 'toe' + n) > .5) & (v[:, 1] < .30), vv, G); K.gen((x, tri(qq)), 1700, SAKA, W, aw=2)
    # ================= 灯の部屋の頭：八角の硝子の小屋。中に蜂の巣のようなレンズの輪、上に銅の丸屋根と風見、下に手すりの回廊
    C = V(0, 1.923, .012); r8 = lambda a, r: r / cos((a + PI / 8) % (PI / 4) - PI / 8); yb, yt = 1.735, 2.120; o = V(0, 0, .012)
    kan = lambda y, r, n=48: np.stack([sin(a48) * r8(a48, r), 0 * a48 + y, cos(a48) * r8(a48, r) + .012], 1)
    for y, r, t in ((yb, .172, .016), (yb + .028, .165, .009), (yt, .172, .015), (yt - .030, .165, .008), (C[1] - .070, .160, .0062), (C[1] + .070, .160, .0062)): K.add(tube(kan(y, r), t, 6, closed=True), KIN if t > .01 else TETSU, HD)
    for i in range(8): a = PI / 8 + i * PI / 4; d = V(sin(a), 0, cos(a)); c = d * .178 + o; K.add(tube([c + V(0, y, 0) for y in (yb, yb + .05, C[1], yt - .05, yt)], [.014, .0095, .0105, .0095, .014], 7), TETSU, HD); K.add(tama9(c + V(0, yb + .03, 0) + d * .008, d, .013, .8, 7), KIN, HD)
    for i in range(8):   # 斜めの細い桟
        for s in (1, -1): a0, a1 = PI / 8 + i * PI / 4, PI / 8 + (i + 1) * PI / 4; P0, P1 = (V(sin(a) * .174, 0, cos(a) * .174) + o for a in ((a0, a1) if s > 0 else (a1, a0))); K.add(tube([P0 + V(0, yb + .03, 0), P1 + V(0, yt - .03, 0)], .0030, 4), TETSU, HD)
    for i, y in enumerate(np.linspace(-.135, .135, 13)):  # レンズ：三角の断面の硝子の輪。灯に近いほど広がる
        r = .078 + .046 * cos(y / .135 * 1.25); t = np.sign(y) * ss(.02, .10, abs(y)) * .010; h = .0072; R = lambda rr, yy: np.stack([sin(a48) * rr, 0 * a48 + C[1] + yy, cos(a48) * rr + .012], 1); K.add(grid(np.stack([R(r, y + h), R(r + .013, y - t), R(r, y - h), R(r, y + h)]), wrap=True, flip=True), HIK if abs(i - 6) < 5 else 22, HD, aw=2, ao=1., kage=0)
    for i in range(4): a = PI / 4 + i * PI / 2; K.add(tube([V(sin(a) * r, C[1] + y, cos(a) * r) + o for y, r in ((-.16, .080), (-.09, .128), (0, .142), (.09, .128), (.16, .080))], .0052, 5), KIN, HD)
    # 屋根：八枚の銅板、襟、通風の玉、風見
    y9 = np.array([yt + .010, yt + .012, yt + .035, yt + .075, yt + .115, yt + .150, yt + .168, yt + .180, yt + .205, yt + .230, yt + .245]); rr = np.array([.170, .232, .222, .178, .118, .062, .040, .036, .054, .036, .010]); a = np.arange(96) / 96 * 2 * PI; P = np.stack([np.stack([sin(a) * (r8(a, r) if r > .05 else r) * (1 + .020 * (np.abs(((a / (PI / 4) + .5) % 1) - .5) > .46) * (r > .05)), 0 * a + y + .004 * noise(np.stack([sin(a) * 3, 0 * a + y * 9, cos(a) * 3], 1), 1.5, 5), cos(a) * (r8(a, r) if r > .05 else r) + .012], 1) for y, r in zip(y9, rr)]); K.add(grid(P, wrap=True, flip=False), KIN, HD, wear=None)
    K.add(tube(kan(yt + .012, .232), .0105, 6, closed=True), KIN, HD); K.add(tube([[0, yt + .24, .012], [0, yt + .40, .012], [.006, yt + .52, .012]], [.0095, .0065, .0012], 6), TETSU, HD)
    for s in (1, -1): K.add(tube([[0, yt + .330, .012], [s * .10, yt + .334, .012]], .0042, 5), TETSU, HD)
    def tori(p): x, y, z = p.T; y = y - yt - .395; z = z - .012; d = np.minimum(np.maximum(np.abs(y - .02 * sin(x * 30)) - .020 * (1 - np.abs(x + .02) / .12), np.abs(x) - .12), np.maximum(np.abs(y - .30 * (x + .13)) - .030, np.abs(x + .12) - .035)); return np.maximum(d, np.abs(z) - .006) * .7
    K.add(sdf(tori, (-.17, yt + .32, -.01), (.14, yt + .47, .034), .0048, 420), KIN, HD)
    # 回廊：床、持ち送り、手すり。塩の柱が下がる
    f = lambda p: np.maximum((lambda a, r: r * cos((a + PI / 8) % (PI / 4) - PI / 8))(np.arctan2(p[:, 0], p[:, 2] - .012), np.hypot(p[:, 0], p[:, 2] - .012)) - .285, np.abs(p[:, 1] - 1.700) - .015) + .002 * noise(p, 40., 6); K.add(sdf(f, (-.33, 1.67, -.32), (.33, 1.73, .34), .0085, 1700), ISHI, HD, aw=2)
    for y, r, t in ((1.795, .280, .0062), (1.845, .283, .0085)): K.add(tube(kan(y, r), t, 6, closed=True), TETSU, HD)
    for i in range(32): a = i / 32 * 2 * PI; r = r8(np.array(a), .280); t = .010 if i % 4 == 2 else .0048; K.add(tube([[sin(a) * r, y, cos(a) * r + .012] for y in (1.71, 1.78, 1.848)], t, 5), TETSU, HD); i % 4 == 2 and K.add(tama9([sin(a) * r, 1.850, cos(a) * r + .012], [0, 1, 0], .015, 1.2, 7), KIN, HD)
    for i in range(16): a = i / 16 * 2 * PI + .1; d = V(sin(a), 0, cos(a)); K.add(tube([o + d * .250 + V(0, 1.69, 0), o + d * .215 + V(0, 1.625, 0), o + d * .130 + V(0, 1.575, 0)], [.018, .016, .010], 6, flat=.6), ISHI, HD, aw=2)
    def turara(p, L, r, W, m=SHIO): s = np.array([0, .12, .35, .6, .85, 1.]); K.add(tube(np.asarray(p) + V(0, -1, 0) * (s * L)[:, None], r * np.array([1.5, 1.05, .8, .55, .28, .03]), 6), m, W, wear=60)
    for i in range(44): a = rg.uniform(0, 6.28); r = r8(np.array(a), .283); turara([sin(a) * r, 1.692, cos(a) * r + .012], rg.uniform(.03, .14), rg.uniform(.007, .014), HD)
    f = lambda p: ell(p, V(0, 1.60, .0), (.115, .10, .115)) + .006 * noise(p, 20., 7); K.add(sdf(f, (-.14, 1.48, -.14), (.14, 1.72, .14), .011, 700), ISHI, bone(head=.6, neck=.4), aw=2)
    # ================= 塔の体：石を積んだ衣。上は胸、下は裾へ広がる。石の目は一段ごとにずれる
    R0 = lambda y: np.interp(y, [.02, .30, .70, 1.0, 1.10, 1.25, 1.40, 1.50, 1.56], [.420, .345, .272, .222, .212, .228, .232, .185, .120]); hy = .078
    def ishi(P, r, y, a, sd=0):   # 積み石の面：目地と、石ごとの出入り
        ro = np.floor(y / hy); n = np.round(2 * PI * R0(np.clip(y, .02, 1.56)) / .135).clip(6, 40); u = a / (2 * PI) * n + .5 * (ro % 2) + .13 * sin(ro * 7.3); me = np.minimum((y / hy) % 1, 1 - (y / hy) % 1) * hy; mv = np.minimum(u % 1, 1 - u % 1) * .135; m = np.minimum(me, mv); st = noise(np.stack([ro * 7.1, np.floor(u) * 3.3, 0 * y], -1), 1.3, 17 + sd); return .013 * ss(.0, .009, m) + .014 * st + .0035 * noise(P, 26., 18) + .0015 * noise(P, 70., 19), st
    mado = [(.35, .80, .034), (-.75, .52, .034), (2.5, .66, .034), (-2.3, .90, .032), (1.35, .36, .036), (-.05, .30, .036), (.0, 1.235, .040)]
    nu, nv = 560, 250; U, k = np.meshgrid(np.arange(nu) / nu, np.linspace(0, 1, nv)); A = U * 2 * PI - PI; y = 1.555 - 1.525 * k; ov = 1 - .16 * ss(1.0, 1.4, y); d0 = np.stack([sin(A), 0 * A, cos(A) * ov], -1); P0 = d0 * R0(y)[..., None] + np.stack([0 * y, y, 0 * y - .004], -1); h, st = ishi(P0.reshape(-1, 3), None, y.ravel(), A.ravel()); h = h.reshape(y.shape); st = st.reshape(y.shape); f9 = (ridge(U * 7 + .25 * noise(P0 * [1, .4, 1], 2.2, 31), .7) - .5) * .060 * ss(.95, .1, y) ; hk = 0 * y
    for a0, y0, w in mado: x = (((A - a0 + PI) % (2 * PI)) - PI) * R0(np.array(y0)); z = np.maximum(np.abs(x) - w * .62, np.where(y > y0 + .02, np.hypot(x, (y - y0 - .02) * .8) - w * .62, np.abs(y - y0 + .02) - .060)); hk = np.maximum(hk, ss(.004, -.004, z)); h = np.where((z > .002) & (z < .020), .024, h)
    lim = .965 + .05 * noise(d0 * [1, 0, 1], 3.2, 33) + .035 * np.floor(4 * noise(d0 * [1, 0, 1], 11., 34)) / 4; ana = (noise(P0, 3.1, 35) + .35 * st > .74) & (y < .85) & (y > .12); P = P0 + d0 * (h + f9 - .040 * hk)[..., None]; a, i, m = bane(P, .022, True); f = (m * d0).sum() > 0; a, i = (a, i) if f else bane(P[:, ::-1], .022, True)[:2]; ma = np.where(hk > .5, HIK, ISHI); mk = (k <= lim) & ~ana; T2 = lambda M: np.tile((M if f else M[:, ::-1]).ravel(), 2); mk2, ma2 = T2(mk), T2(ma); i = i[mk2[i].all(1)]; u9, iv = np.unique(i, return_inverse=True); a = a[u9]; ma2 = ma2[u9]; i = iv.reshape(-1, 3)
    def wT(R): w = wYu(R, .93, .55); u = ss(1.02, 1.12, R[:, 1:2]); t = ss(1.12, 1.30, R[:, 1:2]); return w * (1 - u) + (bone(spine=1) * (1 - t) + CH * t) * u
    hi = ma2[i].min(1) == HIK
    for sel, m9, n9_ in ((~hi, ISHI, 40000), (hi, HIK, 900)): u9, iv = np.unique(i[sel], return_inverse=True); K.gen((a[u9], iv.reshape(-1, 3)), n9_, m9, wT, aw=2, ao=1.)
    for a0, y0, w in mado:   # 窓の鉄格子
        c = lambda x, yy, of=.018: (lambda aa: V(sin(aa), 0, cos(aa) * (1 - .16 * ss(1.0, 1.4, yy))) * (R0(np.array(yy)) + of) + V(0, yy, -.004))(a0 + x / R0(np.array(y0))); [K.add(tube([c(x, y0 - .075), c(x, y0 + .040)], .0040, 5), TETSU, wT) for x in (-.010, .010)]; K.add(tube([c(-.022, y0 - .015), c(.022, y0 - .015)], .0036, 5), TETSU, wT)
    # 石の階段：裾から胸まで、一巡り半。段は塔から突き出し、外の縁に細い手すり
    n = 50; rails = []
    for i in range(n):
        t = i / (n - 1); a0 = 2.7 - t * 9.2; y0 = .13 + 1.02 * t; r = R0(np.array(y0)) + .012; d = V(sin(a0), 0, cos(a0) * (1 - .16 * ss(1.0, 1.4, y0))); s = V(cos(a0), 0, -sin(a0)); c = d * (r + .034) + V(0, y0, -.004)
        if rg.random() < .10 and 4 < i < 46: continue
        f = lambda p: (lambda l: boxd(l, V(0, 0, 0), V(.036, .0125, .062), .004) + .003 * noise(p, 40., i))(np.stack([(p - c) @ s, p[:, 1] - c[1], (p - c) @ d], 1)); K.add(sdf(f, c - .085, c + .085, .0085, 130), ISHI, wT, aw=2); e = c + d * .052; i % 3 == 0 and K.add(tube([e, e + V(0, .075, 0)], .0040, 5), TETSU, wT); rails.append(e + V(0, .076, 0))
    K.add(tube(rails, .0048, 5), TETSU, wT)
    # ================= 腕の袖：帆布を縄で縛る。肩は、崩れた塔の胸壁
    sv = smooth(v, q, 30); sn = nz(smooth(vnorm(sv, tri(q)), q, 6))
    for n, s in (('L', 1), ('R', -1)):
        A0, F, H = J['arm' + n], J['fore' + n], J['hand' + n]; ud = ((v - F) @ nz(H - F)) / .33; ua = ((v - A0) @ nz(F - A0)) / .35; fc = np.minimum.reduce([(g('arm' + n, 'clav' + n, 'fore' + n) - .5) * .1, (ua + .15) * .3, (.18 + .12 * noise(v, 20., 41) - ud) * .3, np.abs(v[:, 0]) - .15]); kt = ridge(ua * 5 + .8 * noise(v, 9., 42), .6); x, q2, _, G2 = cut_iso(sv + sn * (.020 + .014 * kt)[:, None], q, fc, G); x, q2, G2 = hemmed(x, q2, G2, t=.006, lip=.010, r=.002); K.gen((x, tri(q2)), 3400, HO, G2, wear=50)
        ax = nz(F - A0); X = nz(np.cross(ax, V(0, 0, 1))); Y = np.cross(ax, X)
        for t, r in ((.42, .083), (.72, .078)): h = np.arange(36) / 36 * 2 * PI; [K.add(tube(A0 + (F - A0) * t + ax * z + (X * cos(h)[:, None] + Y * sin(h)[:, None]) * r, .0095, 5, closed=True, up=ax), NAWA, bone(**{'arm' + n: 1}), az=120) for z in (-.010, .010)]
        Wa = bone(**{'clav' + n: .62, 'arm' + n: .38}); c = V(s * .250, 1.505, -.010)   # 肩の胸壁
        def mune9(p, s=s, c=c): l = p - c; l = l @ rotv(V(0, 0, 1), -s * .30).T.T; x, y, z = l.T; r = np.hypot(x, z); an = np.arctan2(x, z); cr = ((an / (2 * PI) * 7 + .25) % 1) < .55; top = np.where(cr, .088, .046) + .012 * noise(p, 30., 44); d = np.maximum(r - .150 - .015 * ss(.0, .03, y), np.maximum(-.050 - y, y - top)); d = np.maximum(d, -np.maximum(r - .112, .015 - y)); ro = np.floor(y / .045); u = an / (2 * PI) * 12 + .5 * (ro % 2); m = np.minimum(np.minimum((y / .045) % 1, 1 - (y / .045) % 1) * .045, np.minimum(u % 1, 1 - u % 1) * .075); return d * .85 - .006 * ss(0, .007, m) + .004 * noise(p, 24., 45)
        K.add(sdf(mune9, c - .21, c + .21, .0078, 5200), ISHI, Wa, aw=2)
        for i in range(12): a = rg.uniform(0, 6.28); turara(c + V(sin(a) * .150, -.040, cos(a) * .150), rg.uniform(.04, .15), rg.uniform(.008, .015), Wa)
    # 腰の太い綱と、灯守の鍵束・油の缶
    for y in (1.045, 1.012):
        for j in range(3): h = a48 * 20 + j * 2.094; C1 = np.stack([sin(a48) * .245, 0 * a48 + y, cos(a48) * .240 - .004], 1); C1 = np.stack([np.interp(np.arange(160) / 160 * 48, np.arange(49), np.r_[C1[:, i], C1[0, i]]) for i in range(3)], 1); h = np.arange(160) / 160 * 2 * PI * 20 + j * 2.094; K.add(tube(C1 + nz(C1 * [1, 0, 1]) * (cos(h) * .012)[:, None] + V(0, 1, 0) * (sin(h) * .012)[:, None], .012, 5, closed=True), NAWA, HP, az=120)
    Wq = lambda R: wYu(R, .93, .6); c = V(-.225, .80, .200); K.add(kusari(np.stack([V(-.18, 1.01, .175), c + V(0, .09, 0)]), .0048, .030), TETSU, Wq); K.add(sdf(lambda p: np.maximum(np.hypot(p[:, 0] - c[0], p[:, 2] - c[2]) - np.interp(p[:, 1] - c[1], [-.07, .03, .06, .08], [.055, .055, .022, .018]), np.abs(p[:, 1] - c[1]) - .078) + .001 * noise(p, 50., 9), c - .095, c + .095, .0065, 700), KIN, Wq); K.add(tube([c + V(.050, -.03, 0), c + V(.085, .03, 0), c + V(.110, .085, 0)], [.010, .007, .005], 6), KIN, Wq)
    for i in range(5): a = -.9 - .06 * i; o9 = V(sin(a) * .262, .985, cos(a) * .255); K.add(tube([o9, o9 + V(-.004, -.06, .012), o9 + V(-.006 + .006 * i, -.15 - .02 * (i % 2), .016)], .0045, 5), TETSU, Wq)
    return K
def horabashira():  # 灯台の竿：帆柱を継いだ長柄。頭に油差しの鉤と、籠の灯（丈は前の帆柱と同じ）
    K = Kata(); B = bone(hips=1); MOKU, TE, NA, SIO = 3, 1, 5, 7; f = lambda p: np.maximum(np.hypot(p[:, 0] - .008 * sin(p[:, 1] * 2.2), p[:, 2] - .005 * sin(p[:, 1] * 3.1)) - (.047 - .005 * np.abs(p[:, 1] - .3)) - .0035 * noise(p * [1, .10, 1], 46., 3) - .004 * noise(p, 9., 4), np.maximum(-1.05 - p[:, 1], p[:, 1] - 2.15 - .03 * noise(p * [1, 0, 1], 40., 5))); K.add(sdf(f, (-.07, -1.08, -.07), (.07, 2.20, .07), .0088, 5200), MOKU, B)
    for y in (-1.0, -.66, -.34, .40, .78, 1.16, 1.54, 1.92, 2.10): K.add(sdf(lambda p: np.maximum(np.abs(np.hypot(p[:, 0], p[:, 2]) - .049) - .011, np.abs(p[:, 1] - y) - .024) + .002 * noise(p, 60., 7), (-.08, y - .04, -.08), (.08, y + .04, .08), .0072, 420), TE, B)
    t = np.linspace(-.26, .28, 90); K.add(tube(np.stack([cos(t * 150) * .053, t, sin(t * 150) * .053], 1), .0095, 5, up=(0, 1, 0)), NA, B); t = np.linspace(1.26, 1.44, 50); K.add(tube(np.stack([cos(t * 150) * .052, t, sin(t * 150) * .052], 1), .0095, 5, up=(0, 1, 0)), NA, B)
    a = np.linspace(-.3, 3.5, 24); K.add(tube(np.stack([.155 - .125 * cos(a) - .05, 2.16 + .105 * sin(a) * 1.3, 0 * a], 1), np.linspace(.026, .010, 24), 8), TE, B); K.add(sdf(lambda p: np.maximum(np.abs(p[:, 0]) / .055 + np.abs(p[:, 2]) / .020 - clip((2.555 - p[:, 1]) / .30, 0, 1), np.maximum(2.12 - p[:, 1], p[:, 1] - 2.556)) * .02, (-.075, 2.10, -.03), (.075, 2.57, .03), .0062, 900), 0, B)
    for y, L in ((1.72, .30), (1.36, .22)): s = np.linspace(0, 1, 8); K.add(tube(np.stack([.05 + .16 * s, y + .05 * s + .04 * sin(s * 3), 0 * s], 1), np.linspace(.020, .009, 8), 6), TE, B); K.add(kusari(np.stack([[.20, y + .05, 0], [.205, y - L + .05, .01]]), .0065, .042), TE, B)
    rg = np.random.default_rng(8)
    for i in range(46): a = rg.uniform(0, 6.28); y = rg.choice([-.95, -.80, 1.05, 1.30, 1.62, 1.85]) + rg.normal(0, .06); n = V(sin(a), 0, cos(a)); r = rg.uniform(.010, .026); R9 = rotv(nz(rg.normal(0, 1, 3)), rg.uniform(0, 1.5)); c = n * .050 + V(0, y, 0); K.add(sdf(lambda p: boxd((p - c) @ R9, V(0, 0, 0), V(r, r, r), .001), c - r * 1.8, c + r * 1.8, r / 2.2, 60), SIO, B)
    K.yosan(10500, 150); K.buki('horabashira', rays=30, far=.12)
if __name__ == '__main__':
    if '-w' in sys.argv: horabashira(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; K.yosan(97000); d = K.out('tk_halv', dict(yu=1, hide=[]), rays=30, far=.28); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.2,0),.4,.02,5.0),((0,1.2,0),3.6,.1,5.0),((0,1.80,.0),.35,.02,2.0)]')), W=560, HH=760)
