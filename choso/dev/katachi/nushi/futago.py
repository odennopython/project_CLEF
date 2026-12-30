# 独りの双騎士（docs/98 §12）：溺れた相方と背中合わせに鎖で縛られた騎士。後ろから見れば、錆びた空の具足がもう一人、こちらを向いて垂れている。兜の面は目の孔の無い鏡で、水の輪が彫ってある
#  python3 futago.py [-m 画の頭] / -w（二枚刃の剣）
from nu import *
from geo import smooth, hemmed, cut_iso
KIN, KURO, KAGAMI, TETSU, HO, KONBU, KUSARI, FUJI, KAWA, NAWA = 52, 53, 62, 55, 60, 42, 63, 34, 4, 3
CH, HP, SP, HD = bone(chest=1), bone(hips=1), bone(chest=.5, spine=.5), bone(head=1); ridge = lambda t, k=.6: np.abs(sin(PI * t)) ** k; rg = np.random.default_rng(41)
def yoroi(K, J, W, T=None, ushi=1., te_=None, ashi=True, kan=1, sd=0, KAGAMI=KAGAMI, KIN=KIN):
    """具足一揃い。J：関節の点、W(名)：重み、T：胴と兜を動かす剛体の写し（相方は姿勢ごと傾く）"""
    I9 = Itakin(K, KAGAMI, KIN, .2 if ushi > 0 else 1.); mz = V(1, 1, ushi); T = T or (lambda P: P)
    def T2(f): return lambda U, V_: T(f(U, V_))
    def wan(A, C, ref, r, t0, t1, f0, f1, ov=(1, 1), hire=0., nm=7):
        ax = nz(C - A); L = np.linalg.norm(C - A); X = nz(np.asarray(ref, float) - ax * (np.asarray(ref, float) @ ax)); Y = np.cross(ax, X)
        def P(U, k): f = np.deg2rad(f0 + (f1 - f0) * U); R = np.interp(k, np.linspace(0, 1, len(r)), r) + hire * (ridge(U * nm, .5) - .5) * sin(PI * clip(k, 0, 1)) ** .5; return A + ax * ((t0 + (t1 - t0) * k) * L)[..., None] + (X * (cos(f) * ov[0])[..., None] + Y * (sin(f) * ov[1])[..., None]) * R[..., None]
        return P
    def dou(y0, y1, rx, rz, a0, a1, hire=0., nm=9, zf=0., keel=0.):
        def P(U, k): a = np.deg2rad(a0 + (a1 - a0) * U); y = y0 + (y1 - y0) * k; X = np.interp(k, np.linspace(0, 1, len(rx)), rx); Z = np.interp(k, np.linspace(0, 1, len(rz)), rz); h = hire * (ridge(U * nm + .5, .5) - .5) * sin(PI * clip(k * .9 + .1, 0, 1)); return np.stack([sin(a) * (X + h), y + 0 * a, cos(a) * (Z + h) + keel * np.exp(-(sin(a) / .18) ** 2) * (cos(a) > 0) * sin(PI * k) + zf], -1)
        return T2(P)
    # 胴：細い腰、張った胸、放射の畝
    I9(dou(1.520, 1.155, [.124, .203, .216, .180, .140], [.094, .160, .190, .152, .120], -92, 92, .016, 11, keel=.020), W('chest'), 130, 36, sd=sd + 1, n=4600, hs=(1, 1, 1, 1)); I9(dou(1.520, 1.155, [.124, .200, .212, .176, .138], [.099, .150, .160, .136, .114], 88, 272, .012, 11), W('chest'), 110, 28, sd=sd + 2, n=3200)
    for j, (y0, y1, a, b) in enumerate(((1.175, 1.110, .143, .146), (1.125, 1.060, .147, .152), (1.075, 1.005, .153, .165))): I9(dou(y0, y1, [a, b], [a * .86, b * .86], 0, 360 * 63 / 64), W('spine' if j < 2 else 'hips'), 64, 6, closed=True, sd=sd + 5 + j, hs=(0, 1, 0, 0), heri=.0045)
    I9(dou(1.590, 1.500, [.078, .086, .125], [.082, .090, .120], 0, 360 * 47 / 48), W('neck'), 48, 9, closed=True, sd=sd + 9, hs=(1, 0, 0, 0))   # 喉
    # 兜：細く高い。面は孔の無い鏡、水の輪。頭頂から後ろへ、割れた鰭のような立物（一人に半分ずつ）
    C = V(0, 1.695, .018)
    def kabu(p):
        x, y, z = p.T; k = clip((y - .02) / .135, 0, 1); q = clip((-.02 - y) / .115, 0, 1); sx = .096 * (1 - .32 * q ** 1.6); sz = .118 * (1 - .14 * q); r = np.sqrt((x / sx) ** 2 + (z / sz) ** 2); r = np.where(z > 0, np.maximum(r, (np.abs(x) / sx * .62 + z / sz * .86)), r); d = (r - np.sqrt(np.maximum(1 - k ** 2, 1e-4))) * .10; d = np.maximum(d, np.maximum(y - .158, -.136 - y - .10 * np.maximum(0, z) * 2)); cr = np.maximum(np.abs(x) - .006 - .10 * np.maximum(0, .16 - y) * (np.abs(y - .08) < .08) * .3, np.maximum(np.hypot(y + .02, z * .92) - .182, .135 - np.hypot(y + .02, z * .92))); d = smin(d, np.maximum(cr, z - .07), .012)
        rr = np.hypot(x, y + .005); d = d - .0022 * ridge(rr / .0195, 1.5) * (z > .045) * ss(.080, .070, rr) + .005 * (np.abs(y - .068 + 2. * x * x) < .0028) * (z > .0) + .004 * (np.abs(np.abs(x) - .083) < .002) * (np.abs(y) < .1); return d
    p, i = sdf(kabu, (-.13, -.18, -.20), (.13, .19, .16), .0040, 6500); K.add((T(p + C), i), KAGAMI, W('head'), mamoru=1)
    for y0, k in ((.070, 1.), (-.128, .72)): a = np.arange(48) / 48 * 2 * PI; K.add(tube(T(C + np.stack([sin(a) * .099 * k, y0 - (2. * (sin(a) * .099) ** 2 if k == 1 else .015 * cos(a)), cos(a) * .120 * (k + .12 if k < 1 else 1)], 1)), .0046, 5, closed=True), KIN, W('head'))
    s9 = kan   # 立物：この者の側だけに残る、水鳥の片羽
    for i in range(9): L = .40 - .028 * i; a0 = .25 + .17 * i; o = C + V(s9 * .088, .060 - .010 * i, -.020 - .012 * i); d = nz(V(s9 * .42, cos(a0), -sin(a0) * .95)); t9 = np.linspace(0, 1, 9); c = o + d * (t9 * L)[:, None] + V(0, -.10 * L, -.25 * L) * (t9 ** 2)[:, None]; w9 = nz(np.cross(d, V(s9, .1, 0))); u = np.array([0, .012, .017, .019, .019, .018, .015, .010, .002]); P = np.stack([c - w9 * u[:, None], c + V(s9 * .005, 0, 0), c + w9 * u[:, None]], 1); a, i_, _ = bane(P, .0045); K.add((T(a), i_), KIN if i % 3 == 0 else KAGAMI, W('head'))
    for n, s in (('L', 1), ('R', -1)):
        A, F, H = J['arm' + n], J['fore' + n], J['hand' + n]; ax = nz(F - A); up = nz(V(s * .80, .70, 0)); Wa, Wb, Wf = W('kata' + n), W('arm' + n), W('fore' + n)
        for j, (t0, t1, r, sp) in enumerate(((-.36, .20, [.030, .098, .124], 112), (.02, .36, [.112, .118], 100), (.24, .54, [.098, .096], 92))): I9(wan(A, F, up, r, t0, t1, -sp, sp, (1.05, 1.12), .008 if j == 0 else .003, 7), Wa if j == 0 else Wb, 46, 13 if j == 0 else 8, th=.009, sd=sd + 20 + j, n=1100 if j == 0 else 600, hs=(0, 1, 1, 1), heri=.0052)
        I9(wan(A, F, up, [.064, .060], .42, .88, -178, 178), Wb, 32, 8, th=.007, sd=sd + 30, n=420, heri=.004); c = F + nz(V(s * .3, .1, -ushi)) * .012
        K.add(sdf(lambda p: np.maximum(ell(p, c, (.066, .070, .062)), -ell(p, c, (.056, .060, .052))) - .004 * ridge(np.linalg.norm(p - c, axis=1) * 60, 1.), c - .085, c + .085, .0085, 700), KAGAMI, W('hiji' + n)); I9(wan(F, H, V(s, .3, 0), [.066, .074, .058, .050], .10, .84, -172, 172, (1, 1), .005, 9), Wf, 44, 14, th=.008, sd=sd + 33, n=900, heri=.0045); I9(wan(F, H, V(s, .3, 0), [.054, .072, .088], .74, 1.02, -165, 165), Wf, 34, 7, th=.007, sd=sd + 34, n=480, hs=(0, 1, 1, 1), heri=.005)
        te_ and te_(n, s)
        if not ashi: continue
        Th, S, Ft, To = J['thigh' + n], J['shin' + n], J['foot' + n], J['toe' + n]; fr = nz(V(s * .16, 0, ushi)); I9(wan(Th, S, fr, [.108, .104, .086], .12, .88, -125, 125, (1, 1), .005, 7), W('thigh' + n), 42, 14, th=.009, sd=sd + 40, n=1000); I9(wan(S, Ft, fr, [.076, .082, .074, .056], .08, .96, -172, 172, (1.05, 1), .005, 9), W('shin' + n), 44, 18, th=.009, sd=sd + 42, n=1200); c = S + nz(np.cross(np.cross(nz(Ft - S), fr), nz(Ft - S))) * .038; K.add(sdf(lambda p: np.maximum(ell(p, c, (.070, .080, .062)), -ell(p, c - (p[0] * 0), (.060, .070, .052))) - .005 * np.exp(-((p[:, 0] - c[0]) / .008) ** 2), c - .095, c + .095, .0088, 760), KAGAMI, W('hiza' + n))
        ft = np.array([Ft + V(0, .012, -.05), Ft + V(0, .03, .02), Ft + (To - Ft) * .6 + V(0, .012, 0), To + V(0, .010, .02), To + (To - Ft) * [.05, .02, .75]]); r = [.046, .056, .056, .048, .016]
        def kutsu(p): d = np.min([seg(p, ft[i], ft[i + 1])[0] - (r[i] + (r[i + 1] - r[i]) * seg(p, ft[i], ft[i + 1])[1]) for i in range(4)], 0); d = d - .008 * (((p - Ft) @ nz(To - Ft) * 26) % 1) * ((p - Ft) @ nz(To - Ft) > .0); return np.maximum(d, -(p[:, 1] - .004)) if ushi > 0 else d
        lo = np.minimum(Ft, To) - .11; hi = np.maximum(Ft, To) + .14; K.add(sdf(kutsu, lo, hi, .0078, 1000), KAGAMI, W('foot' + n) if ushi < 0 else (lambda P, Ft=Ft, n=n: (lambda k: bone(**{'foot' + n: 1}) * (1 - k) + bone(**{'toe' + n: 1}) * k)(ss(Ft[2] + .10, Ft[2] + .16, P[:, 2:3]))))
def make():
    K = Kata(); b = tatsu(lv=1, grip=(.020, .030)); v, q, G = b['v'], b['q'], b['G']; g = lambda *n: G[:, [BN.index(x) for x in n]].sum(1); J = {k: np.asarray(x) for k, x in base.rig().items()}
    def W(n):
        for a, m in (('kata', dict(arm=.55, clav=.45)), ('hiji', dict(arm=.5, fore=.5)), ('hiza', dict(thigh=.5, shin=.5))):
            if n.startswith(a): return bone(**{k + n[-1]: x for k, x in m.items()})
        return {'neck': bone(chest=.6, neck=.4), 'spine': SP}.get(n, bone(**{n: 1}) if n in BN else HP)
    nv = vnorm(v, tri(q)); qq, x, w = kiru(q, (g('head') < .4) & (v[:, 1] > .09) & (g('handL', 'handR') < .5) & ~((np.abs(v[:, 0]) < .165) & (v[:, 1] > 1.04) & (v[:, 1] < 1.50)), v + nv * .010, G); K.gen((x, tri(qq)), 5200, KUSARI, w, ao=.85)   # 鎖帷子
    def te1(n, s): qq, x, w = kiru(q, g('hand' + n) > .45, v + nv * .006, G); K.gen((x, tri(qq)), 2300, KAGAMI, w)
    yoroi(K, J, W, te_=te1, kan=-1)
    # ================= 相方：空の具足。背にもたれ、両の腕を首へ回す
    R = rotv(V(0, 1, 0), PI) @ rotv(V(1, 0, 0), .10) @ rotv(V(0, 0, 1), .07); o0, o1 = V(0, 1.32, 0), V(-.012, 1.262, -.335)
    RH = rotv(V(0, 1, 0), PI + .22) @ rotv(V(1, 0, 0), .62) @ rotv(V(0, 0, 1), .30); h0, h1 = V(0, 1.60, .01), V(-.030, 1.535, -.385)
    def T(P):  # 兜は、うなだれて別に傾く
        P = np.asarray(P, float); k = ss(1.545, 1.575, P[..., 1:2]); return ((P - o0) @ R.T + o1) * (1 - k) + ((P - h0) @ RH.T + h1) * k
    J2 = dict(armL=V(.182, 1.405, -.335), foreL=V(.262, 1.130, -.395), handL=V(.205, .865, -.470), armR=V(-.205, 1.385, -.345), foreR=V(-.300, 1.120, -.350), handR=V(-.285, .850, -.400))
    J2.update(thighL=V(.088, .905, -.345), shinL=V(.112, .505, -.420), footL=V(.095, .130, -.355), toeL=V(.105, .055, -.470), thighR=V(-.110, .900, -.350), shinR=V(-.135, .500, -.395), footR=V(-.150, .120, -.330), toeR=V(-.175, .050, -.440))
    Wasi = lambda R9: (lambda k: CH * (1 - k) + bone(hips=1) * k)(ss(1.10, .80, R9[:, 1:2]))
    def W2(n): return Wasi if n[:3] in ('thi', 'shi', 'foo', 'hiz') or n == 'hips' else CH
    def te2(n, s):  # 力の抜けた籠手
        m = 'R' if n == 'L' else 'L'; p, i = te(m, [(.25, .30, .2), (.32, .38, .25), (.38, .45, .3), (.45, .5, .3)], hiraki=.25, oya=(.0, .2, .1), ude=.05); H, F = J2['hand' + n], J2['fore' + n]; Y = nz(nz(H - F) + V(0, -.5, 0)); X = V(-s * .35, 0, -1); X = nz(X - Y * (X @ Y)); Z = np.cross(X, Y); Z = Z if Z @ V(s, 0, 0) > 0 else -Z; f = np.stack([X, Y, Z]); P = (p * 1.15) @ f + H; f9 = np.linalg.det(f) > 0; K.gen((P, i if f9 else i[:, ::-1]), 1500, TETSU, CH, wear=70)
    yoroi(K, J2, W2, T=T, ushi=-1., te_=te2, kan=-1, sd=100, KAGAMI=TETSU, KIN=TETSU)
    for s, y0 in ((1, 1.20), (-1, 1.24)):   # 肘と肘を縛る鎖
        a = np.arange(26) / 26 * 2 * PI; K.add(kusari(np.stack([s * (.285 + .060 * cos(a)), y0 + .03 * sin(2 * a), -.200 + .235 * sin(a)], 1), .0075, .048), TETSU, CH, wear=60)
    # 相方の襟と腰と膝の中は、暗い空ろ。水草が溢れる
    for c, r, W9 in ((T(V(0, 1.565, 0)), .072, CH), (T(V(0, 1.03, 0)), .120, CH)): K.add(sdf(lambda p: ell(p, c, (r, r * .5, r)), c - r * 1.2, c + r * 1.2, .014, 200), KURO, W9, ao=.3)
    for n in 'LR':
        for a, b_, r in (('thigh', 'shin', .058), ('shin', 'foot', .042), ('arm', 'fore', .050), ('fore', 'hand', .038)): K.add(tube([J2[a + n] + (J2[b_ + n] - J2[a + n]) * t for t in (.0, .3, .7, 1.)], r, 8), KURO, Wasi if a in ('thigh', 'shin') else CH, ao=.4)
    for i in range(30):
        o = [T(V(rg.normal(0, .06), 1.50, .11)), T(V(rg.normal(0, .10), 1.02, rg.normal(0, .08))), J2['shinL'], J2['shinR'], J2['foreL']][i % 5 if i < 20 else 1] + rg.normal(0, .02, 3); L = rg.uniform(.12, .42); s = np.linspace(0, 1, 10); ph = rg.uniform(0, 6); c = o + V(sin(ph) * .05, -1, -.10) * (s * L)[:, None] + np.stack([.016 * sin(s * 9 + ph), 0 * s, .018 * cos(s * 8 + ph)], 1); w = rg.uniform(.007, .016) * np.minimum(1, s * 5 + .3) * (1 - s ** 4 * .9); P = np.stack([c - V(1, 0, .3) * w[:, None], c + V(0, 0, .003), c + V(1, 0, .3) * w[:, None]], 1); a, j, _ = bane(P, .003); K.add((a, j), KONBU, (lambda R9, o=o, L=L: CH * (1 - clip((o[1] - R9[:, 1:2]) / L, 0, 1) * .8) + bone(yu18=1) * clip((o[1] - R9[:, 1:2]) / L, 0, 1) * .8), kage=0, az=128, U=np.stack([np.tile([0, .5, 1], 20)[:len(a)] * .02, np.repeat(np.r_[s, s], 3)[:len(a)]], 1))
    # 背負い綱：二人を結ぶ鎖
    for y0, tl in ((1.36, .06), (1.12, -.05)): a = np.linspace(0, 2 * PI, 44)[:-1]; P = np.stack([.05 * (cos(a) < 0) + sin(a) * (.225 + .04 * (cos(a) < 0)), y0 + tl * sin(a), np.where(cos(a) > 0, cos(a) * .195, cos(a) * .53)], 1); K.add(kusari(np.concatenate([P, P[:1]]), .0078, .050), TETSU, CH)
    # 陣羽織：前と後ろの長い布。半分ずつの紋、裾は水に溶けた
    for a0, wd, L0, sd, op in ((0., .62, .80, 1, .0), (PI, .60, .40, 2, 0.), (1.45, .42, .60, 3, 0), (-1.45, .42, .66, 4, 0)):
        U, k = np.meshgrid(np.linspace(-1, 1, 80), np.linspace(0, 1, 100)); P0 = np.stack([U * 2, k * 2, 0 * U + sd * 3], -1); f9 = ridge(U * 3.2 * wd / .6 + .6 * noise(P0, 1.4, 101) * (1 + k), .55) - .45; aa = a0 + U * wd * (1 + .05 * k); r = .172 + .13 * k ** 1.1 + (.006 + .040 * k ** .8) * f9 + .004 * noise(P0, 6., 102); P = np.stack([sin(aa) * r * 1.05, 1.020 - L0 * k, cos(aa) * r * .95 - .004], -1); P += .0025 * noise(P, 18., 103)[..., None]; lim = .86 + .13 * noise(P0 * [2.2, 0, 1], 1.5, 104) + .07 * noise(P0 * [7, 0, 1], 1.5, 105); an = noise(P0, 1.9, 106) + .4 * noise(P0, 5., 107); mk = (k <= lim) & ~((an > .62) & (k > .4)); a, i, m = bane(P, .007); f = (m * P * [1, 0, 1]).sum() > 0; a, i = (a, i) if f else bane(P[:, ::-1], .007)[:2]; mk = np.tile((mk if f else mk[:, ::-1]).ravel(), 2); i = i[mk[i].all(1)]; u9, iv = np.unique(i, return_inverse=True); K.gen((a[u9], iv.reshape(-1, 3)), 3600, HO, lambda Q: wYu(Q, .98), wear=60, aw=3)
    a = np.arange(56) / 56 * 2 * PI; [K.add(tube(np.stack([sin(a) * .176, 0 * a + y, cos(a) * .156 - .004], 1), r9, 7, closed=True), m, HP) for y, r9, m in ((1.022, .0075, KIN), (1.004, .0135, KAWA), (.986, .0075, KIN))]
    return K
def futatsuba():  # 二枚刃の剣：二本の剣を一つの鍔へ溶かし合わせた。間を水が通る（丈は前の剣と同じ）
    K = Kata(); B = bone(hips=1); w = lambda y: np.interp(y, [.16, .30, .80, 1.02, 1.135], [.050, .040, .034, .030, .012])
    def ha(p):
        x, y, z = p.T; d = np.full(len(p), 9.)
        for s, tp in ((1, 1.135), (-1, 1.02)): c = s * (.040 - .006 * clip((y - .2) / .9, 0, 1)); l = x - c; k = clip((tp - y) / .16, 0, 1) ** .7; W9 = .0265 * k + 1e-4; e = np.maximum(np.abs(l) / W9 + np.abs(z) / (.0095 * (.4 + .6 * k)) - 1, -1) * .0090; e = np.maximum(e, np.maximum(y - tp, .10 - y)); e = e + .0022 * np.exp(-(l / .005) ** 2) * (y < tp - .25); d = np.minimum(d, e)
        for y0 in (.30, .52, .74): d = np.minimum(d, np.maximum(np.maximum(np.abs(y - y0 - .4 * x * x * 40 * .05) - .010, np.abs(z) - .005), np.abs(x) - .03))
        return d
    K.add(sdf(ha, (-.09, .09, -.02), (.09, 1.15, .02), .0042, 5200), 0, B)
    def tsuba(p): x, y, z = p.T; d = np.maximum(np.maximum(np.abs(y - .100 - .55 * x * x * 4) - .017 + .05 * np.abs(x) * .6, np.abs(z) - .020 + .04 * np.abs(x)), np.abs(x) - .185); r = np.hypot(np.abs(x) - .172, y - .165); d = np.minimum(d, np.maximum(np.abs(r - .024) - .0075, np.abs(z) - .010)); return np.minimum(d, ell(p, V(0, .105, 0), (.040, .036, .030)))
    K.add(sdf(tsuba, (-.22, .05, -.045), (.22, .215, .045), .0050, 1700), 2, B); t = np.linspace(-.17, .075, 60); K.add(tube(np.stack([0 * t, t, 0 * t], 1), .0135 + .003 * sin((t + .17) * 13), 9), 4, B); K.add(tube(np.stack([cos(t * 170) * .0165, t, sin(t * 170) * .0165], 1), .0022, 4, up=(0, 1, 0)), 2, B); K.add(sdf(lambda p: np.minimum(ell(p, V(.016, -.205, 0), (.022, .030, .020)), ell(p, V(-.016, -.205, 0), (.022, .030, .020))), (-.05, -.245, -.03), (.05, -.165, .03), .0055, 500), 2, B); K.yosan(8000, 150); K.buki('futatsuba', rays=30, far=.10)
if __name__ == '__main__':  # tk_futago_k：水の影（同じ形を半分の三角で。二人が同時に出るので）
    if '-w' in sys.argv: futatsuba(); sys.exit()
    K = make(); a = sys.argv; m = a[a.index('-m') + 1] if '-m' in a else None; K.yosan(100000); d = K.out('tk_futago', dict(yu=1, hide=[]), rays=30, far=.26); '-m' in a or (K.yosan(46000), K.out('tk_futago_k', dict(yu=1, hide=[]), rays=24, far=.26)); m and miru(d, m, eval(os.environ.get('V9', '[((0,1.0,0),.4,.02,3.6),((0,1.0,0),3.6,.1,3.6),((0.05,1.55,.05),.35,.02,1.6)]')), W=560, HH=760)
